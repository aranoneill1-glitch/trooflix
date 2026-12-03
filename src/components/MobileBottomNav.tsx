"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { Home, Search, User, MessageCircle, ChevronDown } from "lucide-react";
import { getCachedUser } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";

export default function MobileBottomNav() {
  const pathname = usePathname();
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

  // Framer Motion active-tab spring indicator (matches BottomTabBar; `absolute`, never `fixed`+`transform`).
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorSpring = useSpring(0, { stiffness: 520, damping: 48, mass: 0.75 });
  const [cellWidth, setCellWidth] = useState(0);
  const [firstLeft, setFirstLeft] = useState(4);
  const indicatorWidth = Math.max(1, cellWidth - 8);
  const currentIndex =
    pathname === "/" ? 0
      : isActive("/search") ? 1
        : isActive("/dashboard") ? 2
          : isActive("/messages") ? 3
            : profileActive ? 4
              : -1;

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
        setCellWidth(track.clientWidth / 5);
        setFirstLeft(0);
      }
    };
    const ro = new ResizeObserver(measure); // fires once on observe (async)
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    if (currentIndex < 0) return;
    const x = firstLeft + currentIndex * cellWidth + 4;
    if (reducedMotion) indicatorSpring.jump(x);
    else indicatorSpring.set(x);
  }, [firstLeft, currentIndex, cellWidth, reducedMotion, indicatorSpring]);

  if (isTVApp || isPlayerOpen) return null;
  if (isFeed) return null;

  return (
    <nav
      className={`lg:hidden fixed inset-x-0 bottom-0 z-[250] bg-[#09090B]/35 backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 ease-out`}
      style={{ transform: hidden ? "translateY(100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(100%)" : "translateY(0)" }}
    >
      <div ref={trackRef} className="relative flex items-center justify-around px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <Link href="/" data-tab-index={0} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Home size={22} className={isActive("/") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/") ? "text-white" : "text-white/45"}`}>Home</span>
        </Link>

        <Link href="/search" data-tab-index={1} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Search size={22} strokeWidth={1.7} className={isActive("/search") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/search") ? "text-white" : "text-white/45"}`}>Search</span>
        </Link>

        <Link
          href="/dashboard" data-tab-index={2}
          className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0"
          aria-label="Open dashboard page"
        >
          <div className={`w-7 h-7 rounded-full bg-white/[0.08] border flex items-center justify-center ${isActive("/dashboard") ? "border-white/30" : "border-white/15"}`}>
            <ChevronDown size={18} className={isActive("/dashboard") ? "text-white" : "text-white/70"} />
          </div>
          <span className={`text-[11px] font-medium ${isActive("/dashboard") ? "text-white" : "text-white/70"}`}>Dashboard</span>
        </Link>

        <Link href="/messages" data-tab-index={3} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0" aria-label="Messages">
          <MessageCircle size={22} strokeWidth={1.7} className={isActive("/messages") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/messages") ? "text-white" : "text-white/45"}`}>Messages</span>
        </Link>

        <Link href={profileHref} data-tab-index={4} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <div className={`w-[22px] h-[22px] rounded-full overflow-hidden border ${profileActive ? "border-white" : "border-white/30"} bg-white/10 flex items-center justify-center`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={13} className={profileActive ? "text-white" : "text-white/55"} />
            )}
          </div>
          <span className={`text-[11px] font-medium ${profileActive ? "text-white" : "text-white/45"}`}>Profile</span>
        </Link>

        {/* Framer Motion sliding active-tab indicator (matches BottomTabBar `#E53945`). */}
        {currentIndex >= 0 && (
          <motion.span
            aria-hidden
            style={{ position: "absolute", left: 0, top: 0, height: 2, width: indicatorWidth, borderRadius: 999, background: "#E53945", boxShadow: "0 0 12px rgba(229,57,69,0.55)", x: indicatorSpring, willChange: "transform", pointerEvents: "none" }}
          />
        )}
      </div>
    </nav>
  );
}
