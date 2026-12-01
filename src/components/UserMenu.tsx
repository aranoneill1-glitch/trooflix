"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, ChevronDown, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getCachedUser, clearUserCache } from "@/lib/cache";
import { motion, AnimatePresence } from "framer-motion";
import StudioWidgets from "@/components/StudioWidgets";
import FollowStats from "@/components/FollowStats";

export default function UserMenu() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getCachedUser().then((u) => {
      if (!u) {
        setLoading(false);
        return;
      }
      setUser(u);
      fetch(`/api/profile?user_id=${u.id}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.profile) setProfile(d.profile);
        })
        .finally(() => setLoading(false));
    });
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    clearUserCache();

    // Show confirmation for 1.2 seconds before redirecting
    setTimeout(() => {
      window.location.href = "/";
    }, 1200);
  };

  if (loading) {
    return <div className="w-9 h-9 rounded-full bg-white/10 animate-pulse" />;
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center justify-center rounded-full bg-[#E53945] hover:bg-[#d12e39] px-4 py-1.5 text-[13px] font-bold text-white shadow-[0_8px_24px_rgba(229,57,69,0.4)] transition"
      >
        Sign In
      </Link>
    );
  }

  const isCreator = profile?.tier === 'creator' || profile?.tier === 'podcaster' || profile?.tier === 'pro';
  const profileLink = isCreator ? "/creator-dashboard" : `/profile/${profile?.username || ""}`;
  const displayName = profile?.display_name || profile?.username || user.email || "User";
  const handle = profile?.username ? `@${profile.username}` : user.email || "";
  const initial = (displayName?.[0] || "U").toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition focus:outline-none"
        aria-label="Open account shortcuts"
        aria-expanded={isOpen}
      >
        <ChevronDown size={20} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="fixed inset-0 z-[310] overflow-y-auto bg-[#07070A]/95 text-white backdrop-blur-2xl"
          >
            {/* fullscreen ambient */}
            <div
              aria-hidden
              className="pointer-events-none fixed inset-0 z-0"
              style={{
                background: [
                  "radial-gradient(1000px 520px at 50% -10%, rgba(229,57,69,0.24), transparent 62%)",
                  "radial-gradient(800px 480px at 108% 28%, rgba(255,255,255,0.08), transparent 58%)",
                  "radial-gradient(900px 520px at -8% 78%, rgba(255,106,42,0.12), transparent 62%)",
                  "linear-gradient(180deg,#0E0E13 0%,#07070A 55%,#050507 100%)",
                ].join(", "),
              }}
            />

            <div className="relative z-10 mx-auto min-h-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-[calc(env(safe-area-inset-top)+84px)]">
              {/* header: name + handle + logout */}
              <div className="mb-7 flex items-start gap-4">
                <div className="relative shrink-0">
                  <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-br from-white/[0.14] to-white/[0.03] shadow-[0_18px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center bg-white/10 text-2xl font-black text-white/80">{initial}</span>
                    )}
                  </div>
                  {isCreator && <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-[#E53945] ring-4 ring-[#07070A]" />}
                </div>

                <div className="min-w-0 flex-1 pt-1">
                  <p className="truncate text-[26px] font-black leading-tight tracking-tight text-white">{displayName}</p>
                  <p className="mt-1 truncate text-sm font-medium text-white/50">{handle}</p>
                  {isCreator && (
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#E53945]/30 bg-[#E53945]/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ff9aa4]">
                      Creator
                    </span>
                  )}
                  <div className="mt-3"><FollowStats userId={user.id} /></div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/70 transition hover:bg-white/[0.12] hover:text-white active:scale-95"
                  aria-label="Close shortcuts"
                >
                  <X size={18} />
                </button>
              </div>

              {/* iPhone-style home-screen grid */}
              <div className="rounded-[28px] border border-white/10 bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_70px_rgba(0,0,0,0.4)] backdrop-blur-xl">
                <StudioWidgets
                  active="dashboard"
                  className="mb-0"
                  dashboardLocked={false}
                  onViewChange={(section) => {
                    setIsOpen(false);
                    router.push(`/creator-dashboard?studioTab=${section}`);
                  }}
                />
              </div>

              {/* logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/[0.08] px-4 py-3.5 text-sm font-bold text-red-400 transition hover:bg-red-500/15 hover:text-red-300 active:scale-[0.98]"
              >
                <LogOut size={17} />
                Log Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOGGING OUT OVERLAY */}
      <AnimatePresence>
        {loggingOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/90 flex flex-col items-center justify-center min-h-[100dvh] px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 20, stiffness: 200 }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 bg-[#E53945]/20 rounded-full flex items-center justify-center mb-6">
                <LogOut size={32} className="text-[#E53945]" />
              </div>
              <h2 className="text-2xl font-black text-white mb-2">Logged Out</h2>
              <p className="text-sm text-white/50 mb-6">See you next time.</p>
              <button
                onClick={() => { window.location.href = "/"; }}
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-full transition"
              >
                Return to Homepage
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
