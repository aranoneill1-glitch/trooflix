"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Home, Search, User, MessageCircle } from "lucide-react";
import { getCachedUser } from "@/lib/cache";
import { DashboardHeartIcon } from "@/components/StudioWidgets";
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

  if (isTVApp || isPlayerOpen) return null;
  if (isFeed) return null;

  return (
    <nav
      className={`lg:hidden fixed inset-x-0 bottom-0 z-[250] bg-[#09090B]/35 backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 ease-out`}
      style={{ transform: hidden ? "translateY(100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(100%)" : "translateY(0)" }}
    >
      <div className="flex items-center justify-around px-2 pt-[5px] pb-[calc(env(safe-area-inset-bottom)+18px)]">
        <Link href="/" className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Home">
          <Home size={26} className={isActive("/") ? "text-white" : "text-white/45"} />
        </Link>

        <Link
          href="/dashboard"
          className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0"
          aria-label="Open dashboard page"
        >
          <div className={`w-8 h-8 rounded-full bg-white/[0.08] border flex items-center justify-center ${isActive("/dashboard") ? "border-white/30" : "border-white/15"}`}>
            <DashboardHeartIcon size={20} className={isActive("/dashboard") ? "text-white" : "text-white/70"} />
          </div>
        </Link>

        <Link href="/search" className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Search">
          <Search size={26} strokeWidth={1.7} className={isActive("/search") ? "text-white" : "text-white/45"} />
        </Link>

        <Link href="/messages" className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Messages">
          <MessageCircle size={26} strokeWidth={1.7} className={isActive("/messages") ? "text-white" : "text-white/45"} />
        </Link>

        <Link href={profileHref} className="flex items-center justify-center min-w-0 flex-1 pt-1.5 pb-0" aria-label="Profile">
          <div className={`w-[26px] h-[26px] rounded-full overflow-hidden border ${profileActive ? "border-white" : "border-white/30"} bg-white/10 flex items-center justify-center`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={16} className={profileActive ? "text-white" : "text-white/55"} />
            )}
          </div>
        </Link>
      </div>
    </nav>
  );
}
