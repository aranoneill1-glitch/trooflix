"use client";

/**
 * Trooflix Desktop Shell
 * ----------------------
 * The desktop-only (lg+) navigation rail. Rendered from the root layout.
 * Mobile is untouched: this component is `hidden` below the lg breakpoint and
 * the mobile chrome (TopBar / MobileBottomNav) is hidden at lg+.
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Compass,
  Home,
  Library,
  LogIn,
  LogOut,
  MessageCircle,
  Mic2,
  Play,
  Plus,
  Radio,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Upload,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { clearUserCache, getCachedUser } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";
import { isBareChromeRoute } from "@/lib/chrome";
import CommandPalette from "@/components/CommandPalette";
import DesktopVideoModal from "@/components/DesktopVideoModal";
import { AnimatePresence, motion } from "framer-motion";

type NavItem = {
  label: string;
  href: string;
  icon: any;
  exact?: boolean;
  badge?: "live";
};

type NavSection = {
  label: string;
  items: NavItem[];
};

const SHORTCUTS: [string, string][] = [
  ["⌘ K", "Command palette"],
  ["?", "Keyboard shortcuts"],
  ["Esc", "Close overlays"],
  ["Right-click", "Card actions"],
  ["Hover", "Preview a video"],
];

const SECTIONS: NavSection[] = [
  {
    label: "Browse",
    items: [
      { label: "Home", href: "/", icon: Home, exact: true },
      { label: "Search", href: "/search", icon: Search },
      { label: "Shorts & Feed", href: "/feed", icon: Play },
      { label: "Creators", href: "/creators", icon: Mic2 },
      { label: "Marketplace", href: "/merchandise", icon: ShoppingBag },
      { label: "Books", href: "/books", icon: BookOpen },
      { label: "My List", href: "/my-list", icon: Star },
    ],
  },
  {
    label: "Library",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: Compass },
      { label: "Messages", href: "/messages", icon: MessageCircle },
      { label: "Notifications", href: "/notifications", icon: Bell },
      { label: "Wallet", href: "/wallet", icon: Wallet },
      { label: "Orders", href: "/orders", icon: Library },
    ],
  },
  {
    label: "Creator",
    items: [
      { label: "Creator Studio", href: "/creator-dashboard", icon: Sparkles },
      { label: "Collaborate", href: "/collaborate", icon: Users },
      { label: "Upload", href: "/creator-dashboard/upload", icon: Upload },
      { label: "Go Live", href: "/creator-dashboard/live", icon: Radio, badge: "live" },
    ],
  },
];

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  if (item.href === "/creator-dashboard") {
    return pathname === "/creator-dashboard" || pathname.startsWith("/creator-dashboard/");
  }
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

export default function DesktopShell() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<any>(null);

  // Global chrome should not cover immersive / special surfaces.
  const hidden = isBareChromeRoute(pathname);

  useEffect(() => {
    getCachedUser()
      .then((u) => {
        if (!u) return;
        return fetch(`/api/profile?user_id=${u.id}`)
          .then((r) => r.json())
          .then((d) => setUser(d.profile))
          .catch(() => {});
      })
      .catch(() => {})
      .finally(() => setAuthResolved(true));
  }, []);

  // ⌘K / Ctrl+K opens the command palette (desktop only).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (!window.matchMedia("(min-width: 1024px)").matches) return;
        if (isBareChromeRoute(window.location.pathname)) return;
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") setShortcutsOpen(false);
      if (e.key !== "?" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      if (isBareChromeRoute(window.location.pathname)) return;
      e.preventDefault();
      setShortcutsOpen((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Global theater overlay: any desktop surface can open a video.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.video) setActiveVideo(detail.video);
    };
    window.addEventListener("open-desktop-video", onOpen);
    return () => window.removeEventListener("open-desktop-video", onOpen);
  }, []);

  const handleLogout = async () => {
    try {
      await createClient().auth.signOut();
    } catch {}
    clearUserCache();
    setUser(null);
    router.push("/");
    router.refresh();
  };

  const initials = useMemo(() => {
    const name = user?.display_name || user?.username || "";
    return name.trim()?.[0]?.toUpperCase() || "";
  }, [user]);

  if (hidden) {
    // Bare routes (auth, TV, admin) are full-bleed: cancel the rail gutter that
    // the root layout reserves for every other page.
    return (
      <style>{`@media (min-width: 1024px) { .tf-content { padding-left: 0 !important; } }`}</style>
    );
  }

  return (
    <>
    <aside
      aria-label="Desktop navigation"
      className="hidden lg:flex fixed inset-y-0 left-0 z-[100] w-[248px] flex-col border-r border-white/[0.06] bg-[#070709]/95 backdrop-blur-2xl"
    >
      {/* ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(120%_100%_at_20%_0%,rgba(229,57,69,0.16),transparent_60%)]"
      />

      {/* Brand */}
      <Link href="/" className="relative flex h-[76px] shrink-0 items-center gap-3 px-5" aria-label="Trooflix home">
        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#ff5a64] to-[#c1121f] shadow-[0_10px_30px_-10px_rgba(229,57,69,0.9)]">
          <Play size={15} fill="white" className="text-white translate-x-[1px]" />
        </span>
        <span className="text-[18px] font-black leading-none tracking-[-0.045em] text-white">
          TROO<span className="text-[#ff4d57]">FLIX</span>
        </span>
      </Link>

      {/* Search → command palette */}
      <div className="relative px-3 pb-1">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search Trooflix"
          className="group flex h-9 w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-3 text-left transition hover:border-white/15 hover:bg-white/[0.08]"
        >
          <Search size={15} className="shrink-0 text-white/35" />
          <span className="min-w-0 flex-1 truncate text-[13px] text-white/30">Search Trooflix</span>
          <kbd className="hidden shrink-0 rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-white/35 xl:block">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-1.5 pt-5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/25">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname || "", item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href as any}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition-colors duration-200 ${
                      active
                        ? "bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                        : "text-white/45 hover:bg-white/[0.04] hover:text-white/90"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-r-full bg-[#ff4d57] shadow-[0_0_12px_rgba(229,57,69,0.8)]" />
                    )}
                    <Icon
                      size={18}
                      strokeWidth={active ? 2.1 : 1.8}
                      className={active ? "text-[#ff4d57]" : "text-white/40 transition-colors group-hover:text-white/70"}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.badge === "live" && (
                      <span className="ml-auto flex items-center gap-1 rounded-full bg-[#E53945]/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#ff6b74]">
                        <span className="h-1 w-1 rounded-full bg-[#ff4d57]" />
                        Live
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Creator callout */}
        <Link
          href="/creator-dashboard"
          className="group relative mt-6 block overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#E53945]/25 via-[#7c1220]/10 to-transparent p-3.5 transition hover:border-white/[0.16]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold text-white">Creator Studio</span>
            <ArrowUpRight size={14} className="text-white/40 transition group-hover:text-white" />
          </div>
          <p className="mt-1 text-[11px] leading-snug text-white/45">
            Upload, go live and grow your audience.
          </p>
        </Link>

        <p className="mt-4 px-3 text-[10px] font-medium text-white/20">
          Press{" "}
          <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1 py-0.5 text-[9px] text-white/35">?</kbd>{" "}
          for shortcuts
        </p>
      </nav>

      {/* Account */}
      <div className="relative shrink-0 border-t border-white/[0.06] p-3">
        {authResolved && !user ? (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ff4d57] to-[#d61f2b] text-[13px] font-bold text-white shadow-[0_10px_30px_-12px_rgba(229,57,69,0.9)] transition hover:brightness-110"
            >
              <LogIn size={16} /> Sign in
            </Link>
            <Link
              href="/signup"
              className="flex h-10 items-center justify-center rounded-xl border border-white/10 px-3 text-[12px] font-semibold text-white/60 transition hover:border-white/25 hover:text-white"
            >
              Join
            </Link>
          </div>
        ) : user ? (
          <div className="flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-white/[0.04]">
            <Link href="/creator-dashboard?studioTab=profile" className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-white/10 text-xs font-bold text-white/70">
                  {initials || <User size={15} />}
                </span>
              )}
            </Link>
            <Link href="/creator-dashboard?studioTab=profile" className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-bold leading-tight text-white">
                {user.display_name || user.username || "My account"}
              </p>
              <p className="truncate text-[10.5px] leading-tight text-white/35">
                {user.username ? `@${user.username}` : user.tier || "Viewer"}
              </p>
            </Link>
            <Link
              href="/account"
              aria-label="Account settings"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/10 hover:text-white"
            >
              <Settings size={14} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/10 hover:text-[#ff6b74]"
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <div className="h-[52px] animate-pulse rounded-xl bg-white/[0.04]" />
        )}
      </div>
    </aside>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <AnimatePresence>
        {shortcutsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[520] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm"
            onClick={() => setShortcutsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.99 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0b0b0e]/95 text-white shadow-[0_50px_140px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                <h2 className="text-[14px] font-bold">Keyboard shortcuts</h2>
                <button
                  onClick={() => setShortcutsOpen(false)}
                  aria-label="Close"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="p-2">
                {SHORTCUTS.map(([keys, label]) => (
                  <div
                    key={keys}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] text-white/60 transition hover:bg-white/[0.04]"
                  >
                    <span>{label}</span>
                    <kbd className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white/50">
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/[0.08] px-5 py-3 text-[10px] text-white/25">
                Trooflix Desktop · press ? anytime
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {activeVideo && (
          <DesktopVideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
