"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Menu, Mic, Plus, Search, Video, Radio, X, Play, Tag, ShoppingBag, Sparkles, ArrowLeft, Bell, Images } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import NotificationBell from "@/components/NotificationBell";


import { getCachedUser, getCachedVideos, getSyncCachedVideos, onVideosChange } from "@/lib/cache";

function SearchParamsSync({ onQ }: { onQ: (q: string) => void }) {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";
  useEffect(() => { onQ(q); }, [q, onQ]);
  return null;
}

type Props = {
  onMenu?: () => void;
};

export default function TopBar({ onMenu }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const [isCreator, setIsCreator] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [desktopQuery, setDesktopQuery] = useState("");

  useEffect(() => {
    if (!searchOpen) return;
    const refresh = (list: any[]) => {
      const q = searchQuery.trim().toLowerCase();
      const base = Array.isArray(list) ? list : [];
      setSearchResults(q
        ? base.filter((v: any) => String(v.title || "").toLowerCase().includes(q)).slice(0, 30)
        : base.slice().sort((a: any, b: any) => b.id - a.id).slice(0, 30));
    };
    refresh(getSyncCachedVideos() || []);
    getCachedVideos().then(refresh).catch(() => {});
    const off = onVideosChange(refresh);
    return () => { off(); };
  }, [searchOpen, searchQuery]);

  // Check if we are on the search page
  const isSearchPage = pathname === "/search";
  const isHome = pathname === "/";
  const barInvisible = isHome && !interacted;

  useEffect(() => {
    const openCreateMenu = async () => {
      window.dispatchEvent(new Event("trooflix:pause-home-previews"));
      const u = await getCachedUser();
      if (!u) { window.dispatchEvent(new Event("trooflix:resume-home-previews")); router.push("/login"); return; }
      setShowCreateMenu(true);
    };
    const closeCreateMenu = () => {
      setShowCreateMenu(false);
      window.dispatchEvent(new Event("trooflix:resume-home-previews"));
    };
    document.addEventListener("open-create-menu", openCreateMenu);
    window.addEventListener("close-create-menu", closeCreateMenu);
    return () => {
      document.removeEventListener("open-create-menu", openCreateMenu);
      window.removeEventListener("close-create-menu", closeCreateMenu);
    };
  }, [router]);

  useEffect(() => {
    if (!showCreateMenu) return;
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") window.dispatchEvent(new Event("close-create-menu")); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [showCreateMenu]);

  useEffect(() => {
    getCachedUser().then((u) => {
      if (u) {
        setIsSignedIn(true);
        fetch(`/api/profile?user_id=${u.id}`)
          .then((r) => r.json())
          .then((d) => {
            const tier = d.profile?.tier?.toLowerCase();
            if (tier === 'creator' || tier === 'podcaster' || tier === 'pro') {
              setIsCreator(true);
            }
          })
          .catch(() => {});
      } else {
        setIsSignedIn(false);
      }
    });
  }, []);
  
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setInteracted(true);
      if (pathname === "/" && !searchOpen) {
        const delta = y - lastScrollY.current;
        if (Math.abs(delta) > 8) {
          if (delta > 0 && y > 80) setHidden(true);
          else if (delta < 0) setHidden(false);
          lastScrollY.current = y;
        }
      } else {
        setHidden(false);
        lastScrollY.current = y;
      }
    };
    lastScrollY.current = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
    const onTouch = () => setInteracted(true);
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("pointerdown", onTouch, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("touchstart", onTouch); window.removeEventListener("pointerdown", onTouch); };
  }, [pathname, searchOpen]);

  const syncSearchQ = useCallback((q: string) => {
    if (window.location.pathname === "/search") setSearchQuery(q);
  }, []);

  useEffect(() => {
    if (isSearchPage) {
      setSearchOpen(true);
    } else {
      setSearchOpen(false);
      setSearchQuery("");
    }
  }, [isSearchPage, pathname]);

  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

  const updateSearch = (q: string) => {
    setSearchQuery(q);
    if (isSearchPage) {
      const trimmed = q.trim();
      router.replace(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search", { scroll: false });
    }
  };

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (trimmed) router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    else router.push("/search");
  };

  const closeSearch = () => {
    if (isSearchPage) {
      router.push("/");
    } else {
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <>
      {isSearchPage && (
        <Suspense fallback={null}>
          <SearchParamsSync onQ={syncSearchQ} />
        </Suspense>
      )}
      <div
        className="fixed top-0 left-0 lg:left-[248px] right-0 z-[200] transition-transform duration-300 ease-out"
        style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(-100%)" : "translateY(0)" }}
      >
        <div
          className={barInvisible ? "" : "bg-[#09090B]/10 backdrop-blur-xl"}
          style={{ height: "env(safe-area-inset-top)" }}
          aria-hidden="true"
        />
        <nav
          className={`relative flex items-center gap-3 px-4 md:px-6 h-[56px] lg:gap-4 lg:px-8 lg:bg-[#070709]/70 lg:backdrop-blur-xl transition-colors duration-300 ${barInvisible ? "" : "bg-[#09090B]/10 backdrop-blur-xl backdrop-saturate-150"}`}
        >
        {searchOpen ? (
          <>
            {!isSearchPage && (
              <button
                type="button"
                onClick={closeSearch}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition shrink-0"
                aria-label="Back"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <form
              className="flex-1 min-w-0 lg:max-w-2xl"
              onSubmit={(e) => { e.preventDefault(); submitSearch(searchQuery); }}
            >
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => updateSearch(e.target.value)}
                  placeholder="Search Trooflix..."
                  className="w-full h-10 bg-white/[0.08] border border-white/10 rounded-full pl-9 pr-9 text-sm text-white placeholder:text-white/40 outline-none focus:outline-none focus:ring-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => { updateSearch(""); searchInputRef.current?.focus(); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </form>
            <div className="flex items-center gap-0.5 md:gap-1 shrink-0" />
          </>
        ) : (
          <>
            {/* LEFT: logo + menu + add content (mobile) / search (desktop) */}
            <div className="flex items-center gap-2 shrink-0 lg:min-w-0 lg:flex-1">
              <Link href="/" aria-label="Trooflix home" className="shrink-0 lg:hidden">
                <img src="/trooflix-logo.png" alt="Trooflix" className="h-8 w-auto object-contain" />
              </Link>
              {onMenu && (
                <button
                  onClick={onMenu}
                  className="lg:hidden text-white/90 hover:text-white transition"
                  aria-label="Open menu"
                >
                  <Menu size={22} />
                </button>
              )}
              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => document.dispatchEvent(new Event("open-create-menu"))}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition shrink-0 lg:hidden"
                  aria-label="Add content"
                >
                  <Plus size={24} />
                </button>
              )}
              {!isSearchPage && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = desktopQuery.trim();
                    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
                  }}
                  className="hidden lg:flex h-9 w-full max-w-[420px] items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.05] px-3.5 transition focus-within:border-white/20 focus-within:bg-white/[0.08] hover:bg-white/[0.07]"
                >
                  <Search size={15} className="shrink-0 text-white/35" />
                  <input
                    value={desktopQuery}
                    onChange={(e) => setDesktopQuery(e.target.value)}
                    placeholder="Search videos, creators, podcasts…"
                    aria-label="Search Trooflix"
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-white placeholder:text-white/30 outline-none"
                  />
                </form>
              )}
            </div>


            {/* RIGHT */}
            <div className="ml-auto flex items-center gap-0.5 md:gap-1 shrink-0">

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition"
                aria-label="Search"
              >
                <Search size={21} />
              </button>

              <Link href="/merchandise" className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition" aria-label="Shop">
                <ShoppingBag size={18} />
              </Link>

              {isSignedIn ? (
                <div className="w-9 h-9 flex items-center justify-center"><NotificationBell /></div>
              ) : (
                <Link href="/login" className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-bold text-black transition hover:bg-white/90">
                  Sign in
                </Link>
              )}
            </div>
          </>
        )}
      </nav>
      </div>


      {/* INSTAGRAM-STYLE SEARCH RESULTS GRID */}
      {searchOpen && !isSearchPage && (
        <div className="fixed inset-x-0 bottom-0 z-[199] bg-[#09090B] overflow-y-auto" style={{ top: "calc(env(safe-area-inset-top) + 56px)", paddingBottom: "calc(env(safe-area-inset-bottom) + 72px)" }}>
          <div className="px-4 md:px-6 py-4">
            {searchResults.length === 0 ? (
              <p className="text-center text-sm text-white/40 py-8">No videos found.</p>
            ) : (
              <div className="grid grid-cols-3 gap-1 md:gap-2">
                {searchResults.map((v: any) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => { setSearchOpen(false); setSearchQuery(""); router.push(`/podcast/${v.id}`); }}
                    className="relative aspect-[3/4] overflow-hidden bg-[#141418]"
                  >
                    <img src={v.posterUrl || v.backdropUrl} alt={v.title || ""} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE / ADD CONTENT BOTTOM SHEET */}
      <AnimatePresence>
        {showCreateMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => window.dispatchEvent(new Event("close-create-menu"))}
              className="fixed inset-0 z-[300] bg-black/50"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 z-[301] bg-[#141419] rounded-t-[32px] border-t border-white/15 p-6 pb-28 lg:max-w-md lg:mx-auto lg:rounded-[32px] lg:bottom-10 shadow-[0_-20px_60px_rgba(0,0,0,0.6)] max-h-[85vh] overflow-y-auto"
            >
              <div className="w-12 h-1.5 bg-white/25 rounded-full mx-auto mb-6 lg:hidden" />
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-black text-white tracking-tight">Add Content</h3>
                <button onClick={() => window.dispatchEvent(new Event("close-create-menu"))} className="p-2.5 bg-white/10 rounded-full hover:bg-white/15 transition text-white border border-white/15">
                  <X size={18} />
                </button>
              </div>
              
              <div className="flex flex-col gap-3">
                <Link
                  href="/creator-dashboard/upload/photos"
                  onClick={() => window.dispatchEvent(new Event("close-create-menu"))}
                  className="group relative flex items-center gap-4 bg-[#1d1d24] hover:bg-[#24242d] border border-white/10 hover:border-sky-400/30 p-4 rounded-2xl transition-all duration-300 overflow-hidden text-left"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-500/20 flex items-center justify-center flex-shrink-0 border border-white/10">
                    <Images className="text-sky-400" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">Upload photo</h4>
                    <p className="text-xs text-white/50">Add multiple photos with slide &amp; dots</p>
                  </div>
                </Link>

                <Link 
                  href="/creator-dashboard/upload"
                  onClick={async () => { const u = await getCachedUser(); if (!u) { router.push("/login"); return; } window.dispatchEvent(new Event("close-create-menu")); }}
                  className="group relative flex items-center gap-4 bg-[#1d1d24] hover:bg-[#24242d] border border-white/10 hover:border-white/20 p-4 rounded-2xl transition-all duration-300 overflow-hidden"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#E53945]/20 flex items-center justify-center flex-shrink-0 border border-white/10">
                    <Video className="text-[#E53945]" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">Upload Video</h4>
                    <p className="text-xs text-white/50">Video, podcast, film or documentary</p>
                  </div>
                </Link>

                <Link 
                  href="/creator-dashboard/live"
                  onClick={() => window.dispatchEvent(new Event("close-create-menu"))}
                  className="group relative flex items-center gap-4 bg-[#1d1d24] hover:bg-[#24242d] border border-white/10 hover:border-[#E53945]/30 p-4 rounded-2xl transition-all duration-300 overflow-hidden"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#E53945]/20 flex items-center justify-center flex-shrink-0 border border-white/10">
                    <Radio className="text-[#E53945]" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">Go Live</h4>
                    <p className="text-xs text-white/50">Stream a live Q&A with your fans</p>
                  </div>
                </Link>

                <Link 
                  href="/creator-dashboard/shop"
                  onClick={() => window.dispatchEvent(new Event("close-create-menu"))}
                  className="group relative flex items-center gap-4 bg-[#1d1d24] hover:bg-[#24242d] border border-white/10 hover:border-purple-400/30 p-4 rounded-2xl transition-all duration-300 overflow-hidden"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0 border border-white/10 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                    <Tag className="text-purple-400" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">Upload Merch</h4>
                    <p className="text-xs text-white/50">Add an item to your store</p>
                  </div>
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
