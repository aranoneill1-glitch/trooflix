"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { Home, Search, User, MessageCircle, ChevronDown } from "lucide-react";
import { getCachedUser } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";

/* ------------------------------------------------------------------ */
/* Instagram-style swipe between the 5 bottom tabs                     */
/*                                                                     */
/* Non-destructive: no markup/layout changes. We listen for a clear    */
/* horizontal flick and router.push() to the prev/next tab. Swipes     */
/* that start on interactive elements, inside horizontal scrollers,    */
/* inner pagers (SwipeTabs/Embla), modal dialogs, or at screen edges   */
/* are ignored so existing gestures keep working.                      */
/* ------------------------------------------------------------------ */

const TAB_COUNT = 5;
// Order matches the rendered nav: Home, Search, Dashboard, Messages, Profile.
const TAB_HREFS_STATIC = ["/", "/search", "/dashboard", "/messages"];

const SWIPE_MIN_DISTANCE_PX = 70; // required horizontal travel
const SWIPE_HORIZONTAL_RATIO = 1.5; // dx must exceed dy * ratio (reject scrolls/diagonals)
const SWIPE_EDGE_GUARD_PX = 24; // ignore gestures starting at screen edge (native back, etc.)
const SWIPE_DEDUPE_MS = 600; // guard against duplicate mounts / repeated events

const SWIPE_IGNORE_SELECTOR = [
  "input",
  "textarea",
  "select",
  "option",
  "[contenteditable='true']",
  "[contenteditable='']",
  "[role='slider']",
  "[role='textbox']",
  "[role='tab']",
  "[role='tablist']",
  "video",
  "audio",
  "canvas",
  "iframe",
  "[aria-modal='true']",
  "[role='dialog']",
  // app-level opt-outs + inner pagers
  "[data-no-tab-swipe]",
  "[data-embla-no-drag]",
  "[data-watch-drag='false']",
  ".swipe-tabs",
  ".swipe-tabs__viewport",
  ".swipe-tabs__container",
  ".bottom-tab-bar",
].join(",");

// Module-level dedupe so multiple <MobileBottomNav/> mounts can't double-navigate.
let lastHandledTouchEnd: Event | null = null;
let lastTabNav = { href: "", time: 0 };

/** Which bottom tab is active; -1 when not on one of the 5 tab roots. */
function getActiveTabIndex(pathname: string | null): number {
  const p = pathname || "/";
  if (p === "/") return 0;
  if (p === "/search") return 1;
  if (p === "/dashboard") return 2;
  if (p === "/messages") return 3;
  // Profile tab root (query params like ?studioTab=profile are not part of pathname)
  if (p === "/creator-dashboard" || p.startsWith("/profile/")) return 4;
  return -1;
}

/** True if `start` or any ancestor can scroll horizontally right now. */
function isInsideHorizontallyScrollable(start: Element): boolean {
  let el: Element | null = start;
  while (el) {
    if (el instanceof HTMLElement) {
      const overflowX = window.getComputedStyle(el).overflowX;
      if (
        (overflowX === "auto" || overflowX === "scroll" || overflowX === "overlay") &&
        el.scrollWidth > el.clientWidth + 1
      ) {
        return true;
      }
    }
    if (el === document.body || el === document.documentElement) break;
    el = el.parentElement;
  }
  return false;
}

function shouldIgnoreSwipeTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest(SWIPE_IGNORE_SELECTOR)) return true;
  return isInsideHorizontallyScrollable(target);
}

export default function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  // Framer Motion active-tab indicator (matches BottomTabBar; layout-safe `absolute`, never `fixed`+`transform`).
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorSpring = useSpring(0, { stiffness: 520, damping: 48, mass: 0.75 });
  // Refs for the once-attached swipe listener (always read latest values).
  const routerRef = useRef<ReturnType<typeof useRouter> | null>(null);
  const pathnameRef = useRef<string | null>(null);
  const profileHrefRef = useRef<string>("/login");
  const navVisibleRef = useRef(true);
  const touchStartRef = useRef<{ id: number; x: number; y: number; ignore: boolean } | null>(null);
  const [isTVApp, setIsTVApp] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileHref, setProfileHref] = useState("/login");
  const [hidden, setHidden] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleOpen = () => setIsPlayerOpen(true);
    const handleClose = () => setIsPlayerOpen(false);
    document.addEventListener("player-open", handleOpen);
    document.addEventListener("player-close", handleClose);
    return () => {
      document.removeEventListener("player-open", handleOpen);
      document.removeEventListener("player-close", handleClose);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent || "";
      if (/AFT|Silk|Android TV|BRAVIA|HbbTV|SmartTV|Tizen|Web0S|FireTV/i.test(ua)) {
        setIsTVApp(true);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const user = await getCachedUser();
        if (!user) {
          if (mounted) {
            setAvatarUrl(null);
            setProfileHref("/login");
          }
          return;
        }
        const supabase = createClient();
        const { data } = await supabase
          .from("profiles")
          .select("avatar_url")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!mounted) return;
        setAvatarUrl(data?.avatar_url || null);
        setProfileHref("/creator-dashboard?studioTab=profile");
      } catch {
        if (mounted) setProfileHref("/login");
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadUnread = async () => {
      try {
        const user = await getCachedUser();
        if (!user?.id) { if (mounted) setUnreadAlerts(0); return; }
        const res = await fetch(`/api/notifications?userId=${encodeURIComponent(user.id)}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!mounted) return;
        const items = Array.isArray(data?.notifications) ? data.notifications : [];
        setUnreadAlerts(items.filter((n: any) => !n?.is_read).length);
      } catch {}
    };
    loadUnread();
    const onFocus = () => loadUnread();
    const onVis = () => { if (document.visibilityState === "visible") loadUnread(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    const t = setInterval(loadUnread, 45000);
    return () => { mounted = false; window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onVis); clearInterval(t); };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (pathname === "/") {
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
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    if (path === "/login") return pathname === "/login";
    return pathname === path || pathname.startsWith(path + "/");
  };

  const profileActive = pathname === "/creator-dashboard" || pathname.startsWith("/creator-dashboard/") || pathname.startsWith("/profile/");

  const isFeed = pathname === "/feed" || pathname.startsWith("/feed/");

  // Whether the nav is rendered and tab-swiping should respond.
  const navVisible = !isTVApp && !isPlayerOpen && !isFeed;

  // Which tab is active (0-4), for the sliding indicator + link transition types.
  const currentIndex = getActiveTabIndex(pathname);

  // Directional slide type for tapping a nav tab (no-op when already on it / off-tab).
  const tabTransition = (target: number): string[] | undefined =>
    currentIndex < 0 || currentIndex === target
      ? undefined
      : [target > currentIndex ? "nav-forward" : "nav-back"];

  // Measured geometry for the Framer Motion active-tab indicator.
  const [cellWidth, setCellWidth] = useState(0);
  const [firstLeft, setFirstLeft] = useState(4);
  const indicatorWidth = Math.max(1, cellWidth - 8);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const first = track.querySelector<HTMLElement>('[data-tab-index="0"]');
      if (first) {
        const tRect = track.getBoundingClientRect();
        const fRect = first.getBoundingClientRect();
        setCellWidth(fRect.width);
        setFirstLeft(fRect.left - tRect.left);
      } else {
        setCellWidth(track.clientWidth / TAB_COUNT);
        setFirstLeft(0);
      }
    };
    // No sync setState in effect body; ResizeObserver fires once on observe (async)
    // and on resize, and the `resize` listener covers viewport changes.
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  // Drive the spring (instant under reduced motion). `x` is a CSS transform
  // on an `absolute` span — it never re-parents `fixed` children.
  useEffect(() => {
    if (currentIndex < 0) return;
    const x = firstLeft + currentIndex * cellWidth + 4;
    if (reducedMotion) indicatorSpring.jump(x);
    else indicatorSpring.set(x);
  }, [firstLeft, currentIndex, cellWidth, reducedMotion, indicatorSpring]);

  // Keep refs fresh for the once-attached document listener.
  useEffect(() => {
    routerRef.current = router;
    pathnameRef.current = pathname;
    profileHrefRef.current = profileHref;
    navVisibleRef.current = navVisible;
  });

  // Attach swipe-to-switch-tabs once. Never prevents vertical scrolling;
  // only acts on a clear horizontal flick and swallows the trailing click.
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (!navVisibleRef.current) { touchStartRef.current = null; return; }
      if (e.touches.length !== 1) { touchStartRef.current = null; return; } // ignore multi-touch
      const t = e.touches[0];
      // Reserve screen edges for native gestures (iOS back, etc.)
      if (t.clientX <= SWIPE_EDGE_GUARD_PX || t.clientX >= window.innerWidth - SWIPE_EDGE_GUARD_PX) {
        touchStartRef.current = null;
        return;
      }
      touchStartRef.current = {
        id: t.identifier,
        x: t.clientX,
        y: t.clientY,
        ignore: shouldIgnoreSwipeTarget(e.target),
      };
    };

    const onTouchEnd = (e: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || start.ignore) return;
      if (!navVisibleRef.current) return;
      if (e === lastHandledTouchEnd) return; // dedupe duplicate mounts
      if (e.touches.length > 0) return; // another finger still down

      let end: Touch | null = null;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === start.id) { end = e.changedTouches[i]; break; }
      }
      if (!end) return;

      const dx = end.clientX - start.x;
      const dy = end.clientY - start.y;
      if (Math.abs(dx) < SWIPE_MIN_DISTANCE_PX) return;
      if (Math.abs(dx) < Math.abs(dy) * SWIPE_HORIZONTAL_RATIO) return;

      const currentIndex = getActiveTabIndex(pathnameRef.current);
      if (currentIndex < 0) return;
      const targetIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1; // swipe left → next tab
      if (targetIndex < 0 || targetIndex >= TAB_COUNT) return; // no wrap-around (Instagram-style)

      const href = targetIndex < TAB_HREFS_STATIC.length
        ? TAB_HREFS_STATIC[targetIndex]
        : profileHrefRef.current; // last tab = Profile
      if (!href) return;

      lastHandledTouchEnd = e;
      const now = Date.now();
      if (lastTabNav.href === href && now - lastTabNav.time < SWIPE_DEDUPE_MS) return;
      lastTabNav = { href, time: now };

      // Swallow the synthetic click that would follow the flick.
      e.preventDefault();
      // Beautiful directional slide via React View Transitions:
      // swipe left → next tab = "nav-forward"; swipe right → prev = "nav-back".
      const transitionType = dx < 0 ? "nav-forward" : "nav-back";
      routerRef.current?.push(href, { transitionTypes: [transitionType] });
    };

    const onTouchCancel = () => { touchStartRef.current = null; };

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: false });
    document.addEventListener("touchcancel", onTouchCancel, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("touchcancel", onTouchCancel);
    };
  }, []);

  if (!navVisible) return null;

  return (
    <nav
      className={`lg:hidden fixed inset-x-0 bottom-0 z-[250] bg-[#09090B]/35 backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 ease-out`}
      style={{ transform: hidden ? "translateY(100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(100%)" : "translateY(0)", viewTransitionName: "mobile-bottom-nav" }}
    >
      <div ref={trackRef} className="relative flex items-center justify-around px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <Link href="/" transitionTypes={tabTransition(0)} data-tab-index={0} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Home size={22} className={isActive("/") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/") ? "text-white" : "text-white/45"}`}>Home</span>
        </Link>

        <Link href="/search" transitionTypes={tabTransition(1)} data-tab-index={1} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Search size={22} strokeWidth={1.7} className={isActive("/search") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/search") ? "text-white" : "text-white/45"}`}>Search</span>
        </Link>

        <Link
          href="/dashboard"
          transitionTypes={tabTransition(2)}
          data-tab-index={2}
          className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0"
          aria-label="Open dashboard page"
        >
          <div className={`w-7 h-7 rounded-full bg-white/[0.08] border flex items-center justify-center ${isActive("/dashboard") ? "border-white/30" : "border-white/15"}`}>
            <ChevronDown size={18} className={isActive("/dashboard") ? "text-white" : "text-white/70"} />
          </div>
          <span className={`text-[11px] font-medium ${isActive("/dashboard") ? "text-white" : "text-white/70"}`}>Dashboard</span>
        </Link>

        <Link href="/messages" transitionTypes={tabTransition(3)} data-tab-index={3} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0" aria-label="Messages">
          <MessageCircle size={22} strokeWidth={1.7} className={isActive("/messages") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/messages") ? "text-white" : "text-white/45"}`}>Messages</span>
        </Link>

        <Link href={profileHref} transitionTypes={tabTransition(4)} data-tab-index={4} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <div className={`w-[22px] h-[22px] rounded-full overflow-hidden border ${profileActive ? "border-white" : "border-white/30"} bg-white/10 flex items-center justify-center`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={13} className={profileActive ? "text-white" : "text-white/55"} />
            )}
          </div>
          <span className={`text-[11px] font-medium ${profileActive ? "text-white" : "text-white/45"}`}>Profile</span>
        </Link>

        {/* Framer Motion sliding active-tab indicator (matches BottomTabBar `#E53945`).
            `absolute`, NOT `fixed`; transform on this span never re-parents fixed children. */}
        {currentIndex >= 0 && (
          <motion.span
            aria-hidden
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: 2,
              width: indicatorWidth,
              borderRadius: 999,
              background: "#E53945",
              boxShadow: "0 0 12px rgba(229,57,69,0.55)",
              x: indicatorSpring,
              willChange: "transform",
              pointerEvents: "none",
            }}
          />
        )}
      </div>
    </nav>
  );
}
