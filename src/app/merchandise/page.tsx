"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { createClient } from "@/utils/supabase/client";
import {
  ArrowLeft, Search, X, Heart, Share2, ShoppingBag, Plus, MapPin,
  Star, BadgeCheck, Calendar, Clock, Package, Download, Video, Users,
  ChevronRight, SlidersHorizontal, Bookmark, Sparkles, Store
} from "lucide-react";

type ListingType = "physical" | "digital" | "course" | "live_session" | "one_on_one" | "service" | "opportunity";

type FeedItem = {
  key: string;
  kind: "product" | "opportunity";
  id: string | number;
  type: ListingType;
  title: string;
  description: string;
  priceLabel: string;
  priceCents?: number;
  media: string[];
  sellerId?: string | number;
  sellerName: string;
  sellerAvatar: string;
  sellerSlug: string;
  sellerVerified?: boolean;
  socialProof: string;
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: string;
  location?: string;
  stock?: number;
  raw: any;
};

const TYPE_FILTERS = [
  { key: "all", label: "All" },
  { key: "physical", label: "Merch" },
  { key: "digital", label: "Digital" },
  { key: "course", label: "Courses" },
  { key: "live_session", label: "Live & 1:1" },
  { key: "opportunity", label: "Opportunities" },
] as const;

function normalizeType(p: any): ListingType {
  const t = String(p?.type || p?.metadata?.listing_type || "physical").toLowerCase();
  if (t.includes("digital")) return "digital";
  if (t.includes("course") || t.includes("workshop")) return "course";
  if (t.includes("live")) return "live_session";
  if (t.includes("one") || t.includes("1:1") || t.includes("service") || t.includes("coaching")) return "one_on_one";
  if (t.includes("opportun")) return "opportunity";
  return "physical";
}

function typeLabel(type: ListingType) {
  switch (type) {
    case "digital": return "Digital";
    case "course": return "Course";
    case "live_session": return "Live session";
    case "one_on_one": return "1:1 service";
    case "service": return "Service";
    case "opportunity": return "Opportunity";
    default: return "Merch";
  }
}

function ctaLabel(type: ListingType) {
  switch (type) {
    case "digital": return "Get instant access";
    case "course": return "View course";
    case "live_session": return "Book spot";
    case "one_on_one": return "Book session";
    case "service": return "Book";
    case "opportunity": return "View opportunity";
    default: return "Buy";
  }
}

function TypeIcon({ type, size = 14 }: { type: ListingType; size?: number }) {
  const cls = "shrink-0";
  if (type === "digital") return <Download size={size} className={cls} />;
  if (type === "course") return <Sparkles size={size} className={cls} />;
  if (type === "live_session") return <Video size={size} className={cls} />;
  if (type === "one_on_one") return <Users size={size} className={cls} />;
  if (type === "opportunity") return <Store size={size} className={cls} />;
  return <Package size={size} className={cls} />;
}

function money(cents?: number, currency = "£") {
  if (cents == null || Number.isNaN(Number(cents))) return "Free";
  return `${currency}${(Number(cents) / 100).toFixed(2)}`;
}

function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function productSocialProof(p: any) {
  const sales = Number(p?.metadata?.sales_count || p?.sales_count || 0);
  if (sales > 0) return `${sales.toLocaleString()} sold`;
  const stock = Number(p?.inventory_count ?? p?.stock ?? 0);
  if (stock > 0 && stock <= 10) return `Only ${stock} left`;
  if (p?.created_at) return `Listed ${timeAgo(p.created_at)}`;
  return "New on Trooflix";
}

function opportunityPriceLabel(o: any) {
  if (o.compensation === "paid") return o.amount_tc ? `${Number(o.amount_tc).toLocaleString()} TC` : "Paid";
  if (o.compensation === "revshare") return "Revenue share";
  if (o.compensation === "unpaid") return "Unpaid";
  return "Open to discuss";
}

function MediaBlock({ item, priority = false }: { item: FeedItem; priority?: boolean }) {
  const src = item.media[0] || "";
  const video = /\.(mp4|webm|mov)(\?|$)/i.test(src);
  const ref = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => { setFailed(false); }, [src]);

  useEffect(() => {
    if (!video || !ref.current || failed) return;
    const el = ref.current;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { el.play().catch(() => {}); }
        else { el.pause(); }
      });
    }, { threshold: 0.35 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [video, failed, src]);

  if (!src || failed) {
    return (
      <div className="absolute inset-0 bg-gradient-to-br from-[#2a1a1c] via-[#18181b] to-[#0a0a0b] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white/25">
          <ShoppingBag size={34} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">Trooflix Marketplace</span>
        </div>
      </div>
    );
  }

  if (video) {
    return (
      <video
        ref={ref}
        src={src}
        muted
        loop
        playsInline
        preload={priority ? "metadata" : "metadata"}
        poster={item.media[1] || undefined}
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }

  return <img src={src} alt={item.title} className="absolute inset-0 h-full w-full object-cover" loading={priority ? "eager" : "lazy"} onError={() => setFailed(true)} />;
}

export default function MarketplacePage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof TYPE_FILTERS)[number]["key"]>("all");
  const [followedOnly, setFollowedOnly] = useState(false);
  const [selected, setSelected] = useState<FeedItem | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [basket, setBasket] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [wishlistedIds, setWishlistedIds] = useState<number[]>([]);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [buyLoading, setBuyLoading] = useState(false);
  const [shipping, setShipping] = useState({ name: "", address: "", city: "", postalCode: "", country: "" });
  const [buyError, setBuyError] = useState("");
  const [showBasket, setShowBasket] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.from("profiles").select("user_id, username, avatar_url, display_name, verification_tick").not("avatar_url", "is", null)
      .then(({ data }) => { if (data) setCreatorProfiles(data); });

    fetch("/api/products/global")
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {})
      .finally(() => setLoading(false));

    fetch("/api/opportunities")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setOpportunities(Array.isArray(d?.opportunities) ? d.opportunities : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUser(data.user);
      fetch(`/api/wishlist?userId=${data.user.id}`)
        .then(r => r.json())
        .then(d => { if (d.items) setWishlistedIds(d.items.map((i: any) => i.id)); })
        .catch(() => {});
      // best-effort follows (may not exist in all schemas)
      try {
        const { data: follows } = await supabase.from("follows").select("following_id").eq("follower_id", data.user.id);
        if (Array.isArray(follows)) setFollowingIds(new Set(follows.map((f: any) => String(f.following_id))));
      } catch {}
    });
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("trooflix_basket");
    if (stored) { try { setBasket(JSON.parse(stored)); } catch {} }
    const saved = localStorage.getItem("trooflix_market_saved");
    if (saved) { try { setSavedKeys(new Set(JSON.parse(saved))); } catch {} }
  }, []);

  const profileMap = useMemo(() => {
    const m = new Map<string, any>();
    for (const p of creatorProfiles) m.set(String(p.user_id), p);
    return m;
  }, [creatorProfiles]);

  const feedItems: FeedItem[] = useMemo(() => {
    const items: FeedItem[] = [];

    for (const p of products) {
      const type = normalizeType(p);
      const profile = profileMap.get(String(p.creator_id));
      const sellerName = p.creatorName || profile?.display_name || profile?.username || "Trooflix Creator";
      const sellerAvatar = p.creatorPhoto || profile?.avatar_url || "";
      const sellerSlug = p.creatorSlug || profile?.username || "";
      const media = [p.image_url, ...(Array.isArray(p?.metadata?.images) ? p.metadata.images : [])].filter(Boolean);
      const ratingAvg = Number(p?.metadata?.rating_avg || 0) || undefined;
      const ratingCount = Number(p?.metadata?.rating_count || 0) || undefined;
      items.push({
        key: `product-${p.id}`,
        kind: "product",
        id: p.id,
        type,
        title: p.name || "Untitled listing",
        description: p.description || "",
        priceLabel: money(p.price_cents),
        priceCents: p.price_cents,
        media,
        sellerId: p.creator_id,
        sellerName,
        sellerAvatar,
        sellerSlug,
        sellerVerified: Boolean(profile?.verification_tick && profile.verification_tick !== "none"),
        socialProof: ratingCount ? `${ratingAvg?.toFixed(1)} ★ (${ratingCount})` : productSocialProof(p),
        ratingAvg,
        ratingCount,
        createdAt: p.created_at,
        stock: p.inventory_count ?? p.stock,
        raw: p,
      });
    }

    for (const o of opportunities) {
      const owner = o.owner || {};
      items.push({
        key: `opportunity-${o.id}`,
        kind: "opportunity",
        id: o.id,
        type: "opportunity",
        title: o.title || "Opportunity",
        description: o.description || "",
        priceLabel: opportunityPriceLabel(o),
        media: [],
        sellerId: owner.user_id,
        sellerName: owner.display_name || "Trooflix Creator",
        sellerAvatar: owner.avatar_url || "",
        sellerSlug: owner.username || "",
        socialProof: o.location ? `${o.location === "remote" ? "Remote" : o.location === "hybrid" ? "Hybrid" : "In person"}${o.created_at ? ` · ${timeAgo(o.created_at)}` : ""}` : (o.created_at ? `Posted ${timeAgo(o.created_at)}` : "Open now"),
        createdAt: o.created_at,
        location: o.location,
        raw: o,
      });
    }

    // Ranking: followed sellers first, then rating/sales signal, then recency
    return items.sort((a, b) => {
      const af = a.sellerId && followingIds.has(String(a.sellerId)) ? 1 : 0;
      const bf = b.sellerId && followingIds.has(String(b.sellerId)) ? 1 : 0;
      if (bf !== af) return bf - af;
      const as = (a.ratingCount || 0) + (Number(a.raw?.metadata?.sales_count || 0) > 0 ? 5 : 0);
      const bs = (b.ratingCount || 0) + (Number(b.raw?.metadata?.sales_count || 0) > 0 ? 5 : 0);
      if (bs !== as) return bs - as;
      const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bt - at;
    });
  }, [products, opportunities, profileMap, followingIds]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feedItems.filter((item) => {
      const typeMatch =
        activeFilter === "all" ? true :
        activeFilter === "live_session" ? (item.type === "live_session" || item.type === "one_on_one" || item.type === "service") :
        item.type === activeFilter;
      if (!typeMatch) return false;
      if (followedOnly && !(item.sellerId && followingIds.has(String(item.sellerId)))) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.description} ${item.sellerName} ${typeLabel(item.type)} ${item.raw?.category || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [feedItems, searchQuery, activeFilter, followedOnly, followingIds]);

  const toggleSave = async (e: React.MouseEvent | null, item: FeedItem) => {
    e?.preventDefault();
    e?.stopPropagation();
    // for real merch products keep existing wishlist API
    if (item.kind === "product") {
      if (!user) { alert("Please log in to save items."); return; }
      const productId = Number(item.id);
      const isWishlisted = wishlistedIds.includes(productId);
      setWishlistedIds(prev => isWishlisted ? prev.filter(id => id !== productId) : [...prev, productId]);
      await fetch("/api/wishlist", {
        method: isWishlisted ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, productId }),
      }).catch(() => {});
      return;
    }
    // opportunities/local save
    setSavedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(item.key)) next.delete(item.key); else next.add(item.key);
      try { localStorage.setItem("trooflix_market_saved", JSON.stringify([...next])); } catch {}
      return next;
    });
  };

  const isSaved = (item: FeedItem) => item.kind === "product" ? wishlistedIds.includes(Number(item.id)) : savedKeys.has(item.key);

  const shareItem = async (e: React.MouseEvent | null, item: FeedItem) => {
    e?.preventDefault();
    e?.stopPropagation();
    const url = item.kind === "opportunity"
      ? `${window.location.origin}/opportunities/${item.id}`
      : `${window.location.origin}/merchandise?item=${item.id}`;
    const title = item.title;
    if (navigator.share) {
      try { await navigator.share({ title, text: item.description?.slice(0, 120) || title, url }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(url); alert("Link copied"); } catch {}
  };

  const openBuyModal = () => { setShowBuyModal(true); setBuyError(""); };

  const handleBuyCoins = async () => {
    if (!selected || selected.kind !== "product") return;
    if (!shipping.name || !shipping.address || !shipping.city || !shipping.postalCode || !shipping.country) {
      setBuyError("Please fill in all shipping details.");
      return;
    }
    setBuyLoading(true);
    setBuyError("");
    try {
      const auth = await createClient().auth.getUser();
      if (!auth.data.user) { router.push("/login"); return; }
      const res = await fetch("/api/wallet/buy-merch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: auth.data.user.id, productId: selected.id, shipping }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Order placed! Order code: " + data.orderCode);
        setShowBuyModal(false);
        setSelected(null);
        window.location.href = "/orders";
      } else {
        setBuyError(data.error || "Purchase failed.");
      }
    } catch { setBuyError("Network error."); }
    finally { setBuyLoading(false); }
  };

  const addToBasket = (product: any) => {
    const newBasket = [...basket];
    const existing = newBasket.find((item) => item.id === product.id);
    if (existing) existing.quantity += 1;
    else newBasket.push({ ...product, quantity: 1, metadata: product.metadata || {} });
    setBasket(newBasket);
    localStorage.setItem("trooflix_basket", JSON.stringify(newBasket));
  };

  const handlePrimaryAction = (item: FeedItem) => {
    if (item.kind === "opportunity") {
      router.push(`/opportunities/${item.id}`);
      return;
    }
    if (item.type === "physical") {
      setSelected(item);
      setSelectedImageIdx(0);
      openBuyModal();
      return;
    }
    // Digital/course/live/1:1: open detail with clear next step (booking/access flow phase 2)
    setSelected(item);
    setSelectedImageIdx(0);
  };

  const basketCount = basket.reduce((s, i) => s + (i.quantity || 1), 0);

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-24 font-sans">
      <TopBar />

      <div className="relative z-10 w-full max-w-[760px] mx-auto px-0 sm:px-4 pt-[calc(env(safe-area-inset-top)+56px)] lg:pt-20">
        {/* Header */}
        <div className="px-4 sm:px-0 mb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff8a91]/80">Trooflix</p>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">Marketplace</h1>
              <p className="text-[12px] text-white/40 mt-1">Buy from people you follow. Sell what you create.</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/creator-dashboard/merch" className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/10 px-3 py-2 text-[12px] font-bold text-white/80 hover:bg-white/[0.1] transition">
                <Plus size={14} /> Sell
              </Link>
              <button onClick={() => setShowBasket(v => !v)} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-white/80 hover:bg-white/[0.1] transition" aria-label="Basket">
                <ShoppingBag size={18} />
                {basketCount > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-[#E53945] px-1 text-[10px] font-bold text-white flex items-center justify-center">{basketCount}</span>}
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mt-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, courses, creators..."
                className="w-full rounded-2xl bg-white/[0.05] border border-white/10 pl-9 pr-9 py-3 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-white/20"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white" aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              onClick={() => setFollowedOnly(v => !v)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-2xl border px-3 py-3 text-[12px] font-bold transition ${followedOnly ? "bg-[#E53945]/15 border-[#E53945]/40 text-[#ffb3b8]" : "bg-white/[0.05] border-white/10 text-white/60 hover:text-white"}`}
              title="From people you follow"
            >
              <Users size={15} />
              <span className="hidden sm:inline">Following</span>
            </button>
          </div>

          {/* Filters */}
          <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {TYPE_FILTERS.map((f) => {
              const active = activeFilter === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setActiveFilter(f.key)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-bold transition ${active ? "bg-white text-black" : "bg-white/[0.06] text-white/70 hover:bg-white/[0.1] hover:text-white border border-white/[0.06]"}`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Basket drawer */}
        {showBasket && (
          <div className="mx-4 sm:mx-0 mb-4 rounded-2xl border border-white/10 bg-[#141418] p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-black text-white">Basket</h2>
              <button onClick={() => setShowBasket(false)} className="text-white/40 hover:text-white"><X size={16} /></button>
            </div>
            {basket.length === 0 ? (
              <p className="text-sm text-white/40">Your basket is empty.</p>
            ) : (
              <div className="space-y-3">
                {basket.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-white/5 overflow-hidden shrink-0">
                      {item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                      <p className="text-xs text-white/45">Qty {item.quantity} · {money(item.price_cents)}</p>
                    </div>
                    <button onClick={() => {
                      const next = basket.filter((b) => b.id !== item.id);
                      setBasket(next); localStorage.setItem("trooflix_basket", JSON.stringify(next));
                    }} className="text-white/35 hover:text-white"><X size={14} /></button>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-sm text-white/60">Total</span>
                  <span className="text-sm font-black text-white">{money(basket.reduce((s, i) => s + (Number(i.price_cents) || 0) * (i.quantity || 1), 0))}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Feed */}
        {loading ? (
          <div className="space-y-4 px-4 sm:px-0">
            {[0,1,2].map((i) => (
              <div key={i} className="overflow-hidden rounded-none sm:rounded-3xl border-y sm:border border-white/[0.06] bg-[#141418] animate-pulse">
                <div className="aspect-[4/5] bg-white/[0.05]" />
                <div className="p-4 space-y-3">
                  <div className="h-4 w-2/3 rounded bg-white/[0.06]" />
                  <div className="h-3 w-1/3 rounded bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mx-4 sm:mx-0 rounded-3xl border border-white/[0.07] bg-[#141418] px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.05] text-white/40">
              <ShoppingBag size={24} />
            </div>
            <h2 className="text-lg font-black text-white">Nothing here yet</h2>
            <p className="mt-2 text-sm text-white/45 max-w-sm mx-auto">
              {searchQuery ? `No results for "${searchQuery}". Try a different search or filter.` : "Be the first to list something on the Trooflix marketplace."}
            </p>
            <Link href="/creator-dashboard/merch" className="inline-flex mt-5 items-center gap-2 rounded-full bg-[#E53945] px-5 py-3 text-sm font-bold text-white hover:bg-[#d32f3c] transition">
              <Plus size={16} /> Create a listing
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:gap-5">
            {filtered.map((item, index) => (
              <article key={item.key} className="overflow-hidden rounded-none sm:rounded-3xl border-y sm:border border-white/[0.07] bg-[#111113] shadow-[0_10px_40px_rgba(0,0,0,0.25)]">
                {/* Media */}
                <button
                  type="button"
                  onClick={() => { setSelected(item); setSelectedImageIdx(0); }}
                  className="relative block w-full aspect-[4/5] sm:aspect-[4/4.6] bg-[#18181b] overflow-hidden text-left"
                  aria-label={`Open ${item.title}`}
                >
                  <MediaBlock item={item} priority={index < 2} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/10" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white/90">
                      <TypeIcon type={item.type} size={12} />
                      {typeLabel(item.type)}
                    </span>
                    {item.sellerId && followingIds.has(String(item.sellerId)) && (
                      <span className="inline-flex items-center rounded-full bg-[#E53945]/85 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-white">Following</span>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={(e) => toggleSave(e, item)}
                      className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md border transition ${isSaved(item) ? "bg-[#E53945] border-[#E53945] text-white" : "bg-black/35 border-white/15 text-white hover:bg-black/55"}`}
                      aria-label={isSaved(item) ? "Saved" : "Save"}
                    >
                      <Heart size={18} fill={isSaved(item) ? "currentColor" : "none"} />
                    </button>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <div className="flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="text-[20px] sm:text-[24px] font-black leading-tight text-white line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">{item.title}</h2>
                        <p className="mt-1.5 text-[12px] sm:text-[13px] text-white/75 line-clamp-1">{item.socialProof}</p>
                      </div>
                      <div className="shrink-0 rounded-2xl bg-black/45 backdrop-blur-md border border-white/10 px-3 py-2">
                        <p className="text-[17px] sm:text-[20px] font-black text-white leading-none">{item.priceLabel}</p>
                      </div>
                    </div>
                  </div>
                </button>

                {/* Seller + actions */}
                <div className="px-4 py-3.5 sm:px-5">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={item.sellerSlug ? `/profile/${item.sellerSlug}` : "#"}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3 min-w-0"
                    >
                      <div className="h-9 w-9 rounded-full overflow-hidden bg-white/10 border border-white/10 shrink-0">
                        {item.sellerAvatar ? (
                          <img src={item.sellerAvatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-xs font-bold text-white/50">{(item.sellerName || "T")[0]}</div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-bold text-white truncate">{item.sellerName}</span>
                          {item.sellerVerified && <BadgeCheck size={14} className="text-[#4da3ff] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-white/40 truncate">
                          {item.sellerSlug ? `@${item.sellerSlug}` : "Trooflix creator"}
                          {item.location ? ` · ${item.location}` : ""}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => shareItem(e, item)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] border border-white/10 text-white/70 hover:text-white hover:bg-white/[0.09] transition"
                        aria-label="Share"
                      >
                        <Share2 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrimaryAction(item)}
                        className="inline-flex items-center gap-2 rounded-full bg-white text-black px-4 py-2.5 text-[12px] font-black hover:bg-white/90 transition"
                      >
                        {ctaLabel(item.type)}
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Floating sell CTA (mobile) */}
        <Link
          href="/creator-dashboard/merch"
          className="sm:hidden fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+86px)] z-[120] inline-flex items-center gap-2 rounded-full bg-[#E53945] px-4 py-3 text-sm font-black text-white shadow-[0_10px_30px_rgba(229,57,69,0.35)]"
        >
          <Plus size={16} /> Sell
        </Link>
      </div>

      {/* Listing detail */}
      {selected && !showBuyModal && (
        <div className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#121214] border border-white/10 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-[#121214]/95 backdrop-blur border-b border-white/[0.06]">
              <button onClick={() => setSelected(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/80 hover:text-white"><ArrowLeft size={18} /></button>
              <div className="flex items-center gap-2">
                <button onClick={(e) => shareItem(e, selected)} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/80 hover:text-white" aria-label="Share"><Share2 size={16} /></button>
                <button onClick={(e) => toggleSave(e, selected)} className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${isSaved(selected) ? "bg-[#E53945] border-[#E53945] text-white" : "bg-white/[0.06] border-white/10 text-white/80 hover:text-white"}`} aria-label="Save">
                  <Heart size={16} fill={isSaved(selected) ? "currentColor" : "none"} />
                </button>
              </div>
            </div>

            <div className="relative aspect-[4/5] sm:aspect-[4/4.2] bg-[#18181b]">
              <MediaBlock item={{ ...selected, media: [selected.media[selectedImageIdx] || selected.media[0] || "", ...selected.media.slice(1)] }} priority />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
              {selected.media.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {selected.media.slice(0, 6).map((_, i) => (
                    <button key={i} onClick={() => setSelectedImageIdx(i)} className={`h-1.5 rounded-full transition-all ${i === selectedImageIdx ? "w-5 bg-white" : "w-1.5 bg-white/40"}`} aria-label={`Image ${i + 1}`} />
                  ))}
                </div>
              )}
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
                    <TypeIcon type={selected.type} size={12} /> {typeLabel(selected.type)}
                  </span>
                  <h2 className="mt-3 text-2xl font-black text-white leading-tight">{selected.title}</h2>
                  <p className="mt-2 text-[13px] text-white/55">{selected.socialProof}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-black text-white">{selected.priceLabel}</p>
                  {selected.stock != null && selected.type === "physical" && (
                    <p className="mt-1 text-[11px] text-white/40">{selected.stock > 0 ? `${selected.stock} in stock` : "Sold out"}</p>
                  )}
                </div>
              </div>

              {/* Seller */}
              <Link href={selected.sellerSlug ? `/profile/${selected.sellerSlug}` : "#"} className="mt-5 flex items-center gap-3 rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3">
                <div className="h-11 w-11 rounded-full overflow-hidden bg-white/10 border border-white/10 shrink-0">
                  {selected.sellerAvatar ? <img src={selected.sellerAvatar} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-sm font-bold text-white/50">{(selected.sellerName || "T")[0]}</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white truncate">{selected.sellerName}</span>
                    {selected.sellerVerified && <BadgeCheck size={15} className="text-[#4da3ff] shrink-0" />}
                  </div>
                  <p className="text-[12px] text-white/40 truncate">{selected.sellerSlug ? `@${selected.sellerSlug}` : "Trooflix creator"} · View profile</p>
                </div>
                <ChevronRight size={16} className="text-white/30 shrink-0" />
              </Link>

              {/* Description */}
              <div className="mt-5">
                <h3 className="text-sm font-bold text-white mb-2">About this listing</h3>
                <p className="text-[14px] leading-relaxed text-white/68 whitespace-pre-wrap">{selected.description || "No description provided yet."}</p>
              </div>

              {/* Type-specific info */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mb-1">Type</p>
                  <p className="text-sm font-semibold text-white flex items-center gap-2"><TypeIcon type={selected.type} size={14} /> {typeLabel(selected.type)}</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mb-1">{selected.kind === "opportunity" ? "Location" : "Delivery"}</p>
                  <p className="text-sm font-semibold text-white">
                    {selected.kind === "opportunity"
                      ? (selected.location === "remote" ? "Remote" : selected.location === "hybrid" ? "Hybrid" : "In person")
                      : selected.type === "physical" ? "Physical delivery / pickup"
                      : selected.type === "digital" ? "Instant digital access"
                      : selected.type === "course" ? "Online access"
                      : "Booking / scheduling"}
                  </p>
                </div>
              </div>

              {/* Trust */}
              <div className="mt-5 rounded-2xl bg-white/[0.03] border border-white/[0.06] p-4">
                <div className="flex items-center gap-2 text-[#ffcf70] mb-2">
                  <Star size={14} fill="currentColor" />
                  <span className="text-sm font-bold text-white">{selected.ratingAvg ? selected.ratingAvg.toFixed(1) : "New"}</span>
                  <span className="text-xs text-white/35">{selected.ratingCount ? `(${selected.ratingCount} reviews)` : "No reviews yet"}</span>
                </div>
                <p className="text-[12px] text-white/40 leading-relaxed">Reviews and seller ratings appear here after purchases are completed. Trooflix protects buyers with order records and support.</p>
              </div>

              {/* Actions */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {selected.kind === "product" && selected.type === "physical" && (
                  <button
                    onClick={() => addToBasket(selected.raw)}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-5 py-3.5 text-sm font-bold text-white hover:bg-white/[0.09] transition"
                  >
                    <ShoppingBag size={16} /> Add to basket
                  </button>
                )}
                <button
                  onClick={() => handlePrimaryAction(selected)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#E53945] px-5 py-3.5 text-sm font-black text-white hover:bg-[#d32f3c] transition"
                >
                  {ctaLabel(selected.type)} <ChevronRight size={16} />
                </button>
              </div>

              {selected.kind === "product" && selected.type !== "physical" && (
                <p className="mt-3 text-[11px] text-white/35 leading-relaxed">
                  Digital access, course delivery, and booking flows are being rolled out. For now, this listing opens the details and the seller can fulfill access manually after purchase/contact.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Buy / shipping modal (physical merch) */}
      {showBuyModal && selected && selected.kind === "product" && (
        <div className="fixed inset-0 z-[450] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setShowBuyModal(false); }}>
          <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#121214] border border-white/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">Checkout</h3>
                <p className="text-xs text-white/40 mt-0.5">Pay with Trooflix coins</p>
              </div>
              <button onClick={() => setShowBuyModal(false)} className="h-9 w-9 rounded-full bg-white/[0.06] flex items-center justify-center text-white/70 hover:text-white"><X size={16} /></button>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3 mb-4">
              <div className="h-14 w-14 rounded-xl bg-white/5 overflow-hidden shrink-0">
                {selected.media[0] ? <img src={selected.media[0]} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{selected.title}</p>
                <p className="text-xs text-white/45 truncate">{selected.sellerName}</p>
              </div>
              <p className="text-sm font-black text-white">{selected.priceLabel}</p>
            </div>

            <div className="space-y-3">
              {([
                ["name", "Full name"],
                ["address", "Address"],
                ["city", "City"],
                ["postalCode", "Postal code"],
                ["country", "Country"],
              ] as const).map(([key, label]) => (
                <input
                  key={key}
                  value={(shipping as any)[key]}
                  onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))}
                  placeholder={label}
                  className="w-full rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-white/20"
                />
              ))}
            </div>

            {buyError && <p className="mt-3 text-sm text-red-400">{buyError}</p>}

            <button
              onClick={handleBuyCoins}
              disabled={buyLoading}
              className="mt-5 w-full rounded-2xl bg-[#E53945] px-5 py-3.5 text-sm font-black text-white hover:bg-[#d32f3c] transition disabled:opacity-60"
            >
              {buyLoading ? "Placing order..." : `Pay ${selected.priceLabel}`}
            </button>
            <p className="mt-3 text-[11px] text-white/30 text-center leading-relaxed">Your order will be recorded and the seller will be notified. Shipping details are shared for fulfillment.</p>
          </div>
        </div>
      )}

      <MobileBottomNav />
    </main>
  );
}
