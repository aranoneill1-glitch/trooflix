"use client";

import { useRouter } from "next/navigation";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { ArrowLeft, ShoppingBag, Search, X, Plus, ArrowRight, Heart } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import OpportunityCard from "@/components/opportunities/OpportunityCard";

export default function MerchandisePage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"All" | "Merchandise" | "Opportunities">("All");
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [basket, setBasket] = useState<any[]>([]);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [wishlistedIds, setWishlistedIds] = useState<number[]>([]);
  const [showWishlist, setShowWishlist] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.from("profiles").select("user_id, username, avatar_url, display_name").not("avatar_url", "is", null)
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
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        fetch(`/api/wishlist?userId=${data.user.id}`)
          .then(r => r.json())
          .then(d => {
            if (d.items) setWishlistedIds(d.items.map((i: any) => i.id));
          });
      }
    });
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("trooflix_basket");
    if (stored) {
      try { setBasket(JSON.parse(stored)); } catch (e) {}
    }
  }, []);

  const [showBuyModal, setShowBuyModal] = useState(false);
  const [buyLoading, setBuyLoading] = useState(false);
  const [shipping, setShipping] = useState({ name: "", address: "", city: "", postalCode: "", country: "" });
  const [buyError, setBuyError] = useState("");

  const openBuyModal = () => {
    setShowBuyModal(true);
    setBuyError("");
  };

  const handleBuyCoins = async () => {
    if (!selectedProduct) return;
    if (!shipping.name || !shipping.address || !shipping.city || !shipping.postalCode || !shipping.country) {
      setBuyError("Please fill in all shipping details.");
      return;
    }
    setBuyLoading(true);
    setBuyError("");
    try {
      const user = await createClient().auth.getUser();
      if (!user.data.user) { router.push("/login"); return; }
      const res = await fetch("/api/wallet/buy-merch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.data.user.id, productId: selectedProduct.id, shipping }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Order placed! Order code: " + data.orderCode);
        setShowBuyModal(false);
        setSelectedProduct(null);
        window.location.href = "/orders";
      } else {
        setBuyError(data.error || "Purchase failed.");
      }
    } catch (e: any) { setBuyError("Network error."); }
    finally { setBuyLoading(false); }
  };

  const addToBasket = (product: any) => {
    const newBasket = [...basket];
    const existing = newBasket.find(item => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      newBasket.push({ ...product, quantity: 1, metadata: product.metadata || {} });
    }
    setBasket(newBasket);
    localStorage.setItem("trooflix_basket", JSON.stringify(newBasket));
    alert(`Added "${product.name}" to your basket!`);
  };

  const toggleWishlist = async (e: React.MouseEvent, productId: number) => {
    e.stopPropagation();
    if (!user) return alert("Please log in to add to wishlist.");
    
    const isWishlisted = wishlistedIds.includes(productId);
    setWishlistedIds(prev => isWishlisted ? prev.filter(id => id !== productId) : [...prev, productId]);
    
    try {
      if (isWishlisted) {
        await fetch(`/api/wishlist?userId=${user.id}&productId=${productId}`, { method: "DELETE" });
      } else {
        await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id, productId })
        });
      }
    } catch (e) { console.error("Wishlist error:", e); }
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => p.type?.toLowerCase() !== "book");
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p => p.name?.toLowerCase().includes(q) || p.creatorName?.toLowerCase().includes(q));
    }
    if (showWishlist) {
      result = result.filter(p => wishlistedIds.includes(p.id));
    }
    return result;
  }, [products, searchQuery, showWishlist, wishlistedIds]);

  const filteredOpportunities = useMemo(() => {
    let result = opportunities.filter(o => o.status === "open" || o.myApplication || o.owner_id === user?.id);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(o => o.title?.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q));
    }
    return result;
  }, [opportunities, searchQuery, user?.id]);

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-24 lg:pb-20 font-sans selection:bg-[#E53945]/30">
      <TopBar />
      
      <div className="pt-[calc(env(safe-area-inset-top)+72px)] px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-[10px] md:text-xs tracking-[0.35em] text-[#E53945] font-semibold mb-1 uppercase">Explore Merchandise</p>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">
              Creators <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-[#E53945]">Market</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0 pt-1">
            <button
              onClick={() => setShowWishlist((v) => !v)}
              aria-label="Show wishlist"
              className={`relative p-2.5 border rounded-full transition ${showWishlist ? "bg-[#E53945]/20 border-[#E53945] text-[#F06A72]" : "bg-white/[0.04] border-white/10 text-white/70 hover:bg-white/10 hover:text-white"}`}
            >
              <Heart size={18} fill={showWishlist ? "currentColor" : "none"} />
              {wishlistedIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#E53945] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#09090B]">
                  {wishlistedIds.length}
                </span>
              )}
            </button>
            <Link href="/basket" aria-label="Open basket" className="relative p-2.5 bg-white/[0.04] border border-white/10 rounded-full hover:bg-white/10 transition text-white/70 hover:text-white">
              <ShoppingBag size={18} />
              {basket.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#E53945] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#09090B]">
                  {basket.length}
                </span>
              )}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          {(["All", "Merchandise", "Opportunities"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={"px-4 py-2 rounded-full font-bold text-sm transition " + (activeTab === tab ? "bg-white text-black" : "bg-white/[0.04] border border-white/10 text-white/70 hover:text-white hover:bg-white/10")}>{tab}</button>
          ))}
        </div>
      </div>

      {/* SEARCH & ACTIONS ROW */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-2">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10">
          
          {/* Search Bar */}
          <div className="relative w-full max-w-lg group">
            <div className="absolute inset-0 bg-[#E53945]/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full pointer-events-none" />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-[#E53945] transition-colors z-10" size={18} />
            <input
              type="text"
              placeholder={`Search ${activeTab === "All" ? "the marketplace" : activeTab.toLowerCase()}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="relative z-10 w-full bg-[#0f0f12] border border-white/10 rounded-full py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#E53945] transition-all shadow-xl"
            />
          </div>
          
          {/* Item count */}
          <div className="text-xs font-bold text-white/40 uppercase tracking-widest hidden md:block">
            {activeTab === "Opportunities" ? filteredOpportunities.length : filteredProducts.length} Items
          </div>
        </div>

      </div>

      {/* MARKETPLACE CONTENT */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {(activeTab === "All" || activeTab === "Opportunities") && (
            <div className="max-w-7xl mx-auto px-4 md:px-8 mb-10">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-black text-white">Opportunities</h2>
                {activeTab === "All" && (
                  <button onClick={() => setActiveTab("Opportunities")} className="text-xs font-bold text-white/40 transition hover:text-white">View all →</button>
                )}
              </div>
              {filteredOpportunities.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center text-sm text-white/35">
                  No opportunities yet.
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(activeTab === "All" ? filteredOpportunities.slice(0, 4) : filteredOpportunities).map((o) => (
                    <OpportunityCard key={o.id} o={o} />
                  ))}
                </div>
              )}
              {activeTab === "Opportunities" && (
                <Link href="/opportunities/new" className="mt-3 flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] py-3.5 text-[13px] font-bold text-white transition hover:bg-white/[0.1]">
                  <Plus size={15} /> Post an opportunity
                </Link>
              )}
            </div>
          )}

          {(activeTab === "All" || activeTab === "Merchandise") && (
            <>
              {activeTab === "All" && (
                <div className="max-w-7xl mx-auto px-4 md:px-8">
                  <h2 className="mb-4 text-lg font-black text-white">Merchandise</h2>
                </div>
              )}
              {filteredProducts.length === 0 ? (
                <div className="text-center py-24 px-4">
                  <ShoppingBag className="mx-auto text-white/20 mb-4" size={48} />
                  <h3 className="text-xl font-bold text-white mb-2">No items found</h3>
                  <p className="text-white/50 text-sm">
                    {searchQuery ? `We couldn't find anything matching "${searchQuery}".` : `No merchandise listed yet.`}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-[2px] lg:gap-3">
                  {filteredProducts.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => { setSelectedProduct(p); setSelectedImageIdx(0); }}
                      className="relative aspect-square bg-[#141418] cursor-pointer overflow-hidden"
                    >
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        className={`absolute top-2 right-2 p-1.5 rounded-full shadow-md transition ${wishlistedIds.includes(p.id) ? "bg-[#E53945] text-white" : "bg-black/45 text-white"}`}
                        onClick={(e) => toggleWishlist(e, p.id)}
                        aria-label={wishlistedIds.includes(p.id) ? "Remove from wishlist" : "Add to wishlist"}
                      >
                        <Heart size={12} fill={wishlistedIds.includes(p.id) ? "currentColor" : "none"} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* PRODUCT MODAL */}
      {showBuyModal && selectedProduct && (
        <div className="fixed inset-0 z-[10000] bg-black/90 flex items-center justify-center p-4" onClick={() => setShowBuyModal(false)}>
          <div className="bg-[#1c1c1e] border border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h2 className="text-lg font-black text-white">Buy {selectedProduct.name}</h2>
              <button onClick={() => setShowBuyModal(false)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full">
                <X size={18} className="text-white" />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="bg-black/40 border border-white/10 rounded-xl p-4">
                <p className="text-xs text-white/50 mb-1">Total</p>
                <p className="text-2xl font-black text-green-400">${(selectedProduct.price_cents / 100).toFixed(2)}</p>
              </div>

              <div>
                <p className="text-xs font-bold text-white/60 uppercase tracking-wider mb-2">Shipping Details</p>
                <div className="space-y-2">
                  <input placeholder="Full Name" value={shipping.name} onChange={e => setShipping({...shipping, name: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#E53945]" />
                  <input placeholder="Address" value={shipping.address} onChange={e => setShipping({...shipping, address: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#E53945]" />
                  <div className="flex gap-2">
                    <input placeholder="City" value={shipping.city} onChange={e => setShipping({...shipping, city: e.target.value})} className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#E53945]" />
                    <input placeholder="Postal Code" value={shipping.postalCode} onChange={e => setShipping({...shipping, postalCode: e.target.value})} className="w-1/2 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#E53945]" />
                  </div>
                  <input placeholder="Country" value={shipping.country} onChange={e => setShipping({...shipping, country: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#E53945]" />
                </div>
              </div>

              {buyError && <p className="text-xs text-red-400 font-semibold">{buyError}</p>}

              <div className="pt-2">
                <button onClick={handleBuyCoins} disabled={buyLoading} className="w-full py-3.5 bg-[#D4AF37] hover:bg-[#b8952b] disabled:opacity-50 text-black font-bold text-sm rounded-xl transition flex items-center justify-center gap-2">
                  <ShoppingBag size={16} /> {buyLoading ? "Processing..." : "Pay with TrooCoins"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (() => {
        const meta = selectedProduct.metadata && typeof selectedProduct.metadata === "object" ? selectedProduct.metadata : {};
        const images = [selectedProduct.image_url, ...(Array.isArray(meta.images) ? meta.images : [])].filter(Boolean);
        const activeImage = images[selectedImageIdx] || images[0];
        const shippingLocal = meta.shipping_local_cents != null ? Number(meta.shipping_local_cents) / 100 : null;
        const shippingIntl = meta.shipping_international_cents != null ? Number(meta.shipping_international_cents) / 100 : null;
        return (
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setSelectedProduct(null)}>
          <div className="bg-white/[0.08] backdrop-blur-2xl border border-white/15 rounded-t-[30px] sm:rounded-[30px] w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col relative shadow-[0_24px_80px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]" onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedProduct(null)} className="absolute top-3 right-3 z-20 p-2 bg-black/45 hover:bg-black/65 border border-white/10 rounded-full text-white transition">
              <X size={18} />
            </button>

            <div className="overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
                <div className="bg-black/30">
                  <div className="aspect-square relative">
                    {activeImage ? <img src={activeImage} alt={selectedProduct.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-white/20"><ShoppingBag size={40} /></div>}
                  </div>
                  {images.length > 1 && (
                    <div className="flex gap-2 p-3 overflow-x-auto">
                      {images.map((img: string, idx: number) => (
                        <button key={idx} onClick={() => setSelectedImageIdx(idx)} className={`w-14 h-14 rounded-xl overflow-hidden border shrink-0 ${idx === selectedImageIdx ? "border-[#E53945]" : "border-white/10"}`}>
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-5 md:p-6">
                  <p className="text-2xl font-black text-[#1DB954] mb-1">${(selectedProduct.price_cents / 100).toFixed(2)}</p>
                  <h2 className="text-xl font-bold text-white mb-2 leading-tight">{selectedProduct.name}</h2>
                  <p className="text-sm text-white/60 mb-4 leading-relaxed">{selectedProduct.description || "No description provided."}</p>

                  <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Condition</p><p className="font-semibold text-white capitalize">{meta.condition || "new"}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Quantity</p><p className="font-semibold text-white">{selectedProduct.stock ?? selectedProduct.inventory_count ?? 0} available</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Size</p><p className="font-semibold text-white">{meta.size || "—"}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Colour</p><p className="font-semibold text-white">{meta.colour || "—"}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Local shipping</p><p className="font-semibold text-white">{shippingLocal == null ? "—" : `$${shippingLocal.toFixed(2)}`}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">International shipping</p><p className="font-semibold text-white">{shippingIntl == null ? "—" : `$${shippingIntl.toFixed(2)}`}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Age restricted</p><p className="font-semibold text-white">{meta.age_restricted ? "Yes" : "No"}</p></div>
                    <div className="bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2"><p className="text-white/40 mb-0.5">Returns</p><p className="font-semibold text-white">{meta.returns_accepted === false ? "No returns" : "Accepts returns"}</p></div>
                  </div>

                  <Link href={`/profile/${selectedProduct.creatorSlug}`} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10 hover:bg-white/[0.08] transition group mb-4">
                    <div className="flex items-center gap-2.5">
                      {selectedProduct.creatorPhoto ? (
                        <img src={selectedProduct.creatorPhoto} className="w-9 h-9 rounded-full object-cover border border-white/10" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#E53945] flex items-center justify-center font-bold text-white text-xs">
                          {selectedProduct.creatorName?.charAt(0) || "C"}
                        </div>
                      )}
                      <div className="flex flex-col">
                        <p className="text-sm font-bold text-white group-hover:text-[#E53945] transition-colors">{selectedProduct.creatorName}</p>
                        <p className="text-[11px] text-white/50">Visit Store</p>
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-white/30 group-hover:text-white transition" />
                  </Link>

                  <div className="flex gap-2">
                    <button onClick={() => addToBasket(selectedProduct)} className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-white/[0.08] hover:bg-white/[0.12] text-white text-sm font-bold rounded-xl transition border border-white/10">
                      <Plus size={16} /> Add to Basket
                    </button>
                    <button onClick={openBuyModal} className="flex-1 py-3 bg-[#E53945] hover:bg-[#d12e39] text-white text-sm font-bold rounded-xl transition shadow-[0_0_15px_rgba(229,57,69,0.3)]">
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      <MobileBottomNav />
    </main>
  );
}
