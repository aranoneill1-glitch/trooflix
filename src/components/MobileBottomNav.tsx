"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { Home, User, MessageCircle } from "lucide-react";
import { getCachedUser } from "@/lib/cache";
import { DashboardHeartIcon } from "@/components/StudioWidgets";
import { createClient } from "@/utils/supabase/client";

/** Hand-drawn / sketched play button for the Reels tab. */
function SketchedPlayIcon({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* rough, slightly imperfect hand-drawn circle */}
      <path
        d="M12.1 2.4C17.9 2.2 21.8 6.1 21.7 11.9c.2 5.7-3.8 9.8-9.6 9.7-5.8.2-9.9-3.9-9.8-9.6-.2-5.8 3.9-9.9 9.8-9.6Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* subtle second sketch stroke */}
      <path
        d="M4.2 7.6C6 4.3 8.8 2.8 12.4 2.8"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* sketched play triangle */}
      <path
        d="M9.7 8.3c2.1-1.1 4.3.2 5.7 1.9.9 1.1.9 2-.1 3-1.3 1.4-3.2 2.4-5.4 1.6-.5-.2-.6-.8-.5-1.7.1-1.4.1-3.3.3-4.8Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isTVApp, setIsTVApp] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileHref, setProfileHref] = useState("/login");
  const [hidden, setHidden] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  // Framer Motion active-tab spring indicator (matches BottomTabBar; `absolute`, never `fixed`+`transform`).
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorSpring = useSpring(0, { stiffness: 520, damping: 48, mass: 0.75 });
  const [cellWidth, setCellWidth] = useState(0);
  const [firstLeft, setFirstLeft] = useState(4);
  const indicatorWidth = Math.max(1, cellWidth - 8);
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
      // always keep the bottom bar visible (never hide on scroll)
      setHidden(false);
      lastScrollY.current = y;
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

  // measure + drive spring + prefetch
  const currentIndex =
    pathname === "/" ? 0
      : isActive("/feed") ? 1
        : isActive("/dashboard") ? 2
          : isActive("/messages") ? 3
            : profileActive ? 4
              : -1;
  const isFeed2 = pathname === "/feed" || pathname.startsWith("/feed/");
  const navVisible = !isTVApp && !isPlayerOpen && !isFeed2;

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const first = track.querySelector<HTMLElement>('[data-tab-index="0"]');
      if (first) { const t = track.getBoundingClientRect(); const f = first.getBoundingClientRect(); setCellWidth(f.width); setFirstLeft(f.left - t.left); }
      else { setCellWidth(track.clientWidth / 5); setFirstLeft(0); }
    };
    const ro = new ResizeObserver(measure); ro.observe(track); window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    if (currentIndex < 0) return;
    const x = firstLeft + currentIndex * cellWidth + 4;
    if (reducedMotion) indicatorSpring.jump(x); else indicatorSpring.set(x);
  }, [firstLeft, currentIndex, cellWidth, reducedMotion, indicatorSpring]);

  // instant switches: prefetch all tabs once
  useEffect(() => {
    const profile = profileHref || "/creator-dashboard?studioTab=profile";
    ["/", "/feed", "/dashboard", "/messages", profile].forEach((href) => { try { router.prefetch(href); } catch {} });
  }, [profileHref, router]);

  if (isTVApp || isPlayerOpen) return null;

  return (
    <nav
      className={`lg:hidden fixed inset-x-0 bottom-0 z-[250] bg-black transition-transform duration-300 ease-out`}
      style={{ transform: hidden ? "translateY(100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(100%)" : "translateY(0)" }}
    >
      <div ref={trackRef} className="relative flex items-center justify-around px-2 pt-[5px] pb-[calc(env(safe-area-inset-bottom)+18px)]">
        <Link href="/" data-tab-index={0} className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Home">
          <Home size={26} className={isActive("/") ? "text-white" : "text-white/45"} />
        </Link>

        <Link href="/feed" data-tab-index={1} className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Reels">
          <SketchedPlayIcon size={26} className={isActive("/feed") ? "text-white" : "text-white/45"} />
        </Link>

        <Link
          href="/dashboard" data-tab-index={2}
          className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0"
          aria-label="Open dashboard page"
        >
          <div className={`w-8 h-8 rounded-full bg-white/[0.08] border flex items-center justify-center ${isActive("/dashboard") ? "border-white/30" : "border-white/15"}`}>
            <DashboardHeartIcon size={20} className={isActive("/dashboard") ? "text-white" : "text-white/70"} />
          </div>
        </Link>

        <Link href="/messages" data-tab-index={3} className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Messages">
          <MessageCircle size={26} strokeWidth={1.7} className={isActive("/messages") ? "text-white" : "text-white/45"} />
        </Link>

        <Link href={profileHref} data-tab-index={4} className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Profile">
          <div className={`w-[26px] h-[26px] rounded-full overflow-hidden border ${profileActive ? "border-white" : "border-white/30"} bg-white/10 flex items-center justify-center`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={16} className={profileActive ? "text-white" : "text-white/55"} />
            )}
          </div>
        </Link>

        {currentIndex >= 0 && (
          <motion.span aria-hidden style={{ position: "absolute", left: 0, top: 0, height: 2, width: indicatorWidth, borderRadius: 999, background: "#E53945", boxShadow: "0 0 12px rgba(229,57,69,0.55)", x: indicatorSpring, willChange: "transform", pointerEvents: "none" }} />
        )}
      </div>
    </nav>
  );
}
