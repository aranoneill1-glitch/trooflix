"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Home, Search, Plus, Bell, User } from "lucide-react";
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

  if (isTVApp || isPlayerOpen) return null;

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    if (path === "/login") return pathname === "/login";
    return pathname === path || pathname.startsWith(path + "/");
  };

  const profileActive = pathname === "/creator-dashboard" || pathname.startsWith("/creator-dashboard/") || pathname.startsWith("/profile/");

  const isFeed = pathname === "/feed" || pathname.startsWith("/feed/");
  if (isFeed) return null;

  return (
    <nav
      className={`lg:hidden fixed inset-x-0 bottom-0 z-[250] bg-[#09090B]/35 backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 ease-out`}
      style={{ transform: hidden ? "translateY(100%)" : "translateY(0)", WebkitTransform: hidden ? "translateY(100%)" : "translateY(0)" }}
    >
      <div className="flex items-center justify-around px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <Link href="/" className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Home size={22} className={isActive("/") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/") ? "text-white" : "text-white/45"}`}>Home</span>
        </Link>

        <Link href="/search" className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <Search size={22} strokeWidth={1.7} className={isActive("/search") ? "text-white" : "text-white/45"} />
          <span className={`text-[11px] font-medium ${isActive("/search") ? "text-white" : "text-white/45"}`}>Search</span>
        </Link>

        <button
          type="button"
          onClick={() => document.dispatchEvent(new CustomEvent("open-create-menu"))}
          className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0"
          aria-label="Create"
        >
          <div className="w-7 h-7 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center">
            <Plus size={18} className="text-white" />
          </div>
          <span className="text-[11px] font-medium text-white/70">Create</span>
        </button>

        <Link href="/notifications" className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <div className="relative">
            <Bell size={22} className={isActive("/notifications") ? "text-white" : "text-white/45"} />
            {unreadAlerts > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 bg-[#E53945] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none border border-[#09090B]">
                {unreadAlerts > 99 ? "99+" : unreadAlerts}
              </span>
            )}
          </div>
          <span className={`text-[11px] font-medium ${isActive("/notifications") ? "text-white" : "text-white/45"}`}>Alerts</span>
        </Link>

        <Link href={profileHref} className="flex flex-col items-center justify-center gap-0 min-w-0 flex-1 pt-1.5 pb-0">
          <div className={`w-[22px] h-[22px] rounded-full overflow-hidden border ${profileActive ? "border-white" : "border-white/30"} bg-white/10 flex items-center justify-center`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={13} className={profileActive ? "text-white" : "text-white/55"} />
            )}
          </div>
          <span className={`text-[11px] font-medium ${profileActive ? "text-white" : "text-white/45"}`}>Profile</span>
        </Link>
      </div>
    </nav>
  );
}
