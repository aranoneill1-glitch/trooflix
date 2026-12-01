"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, LayoutDashboard, Wallet, ChevronDown } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getCachedUser, clearUserCache } from "@/lib/cache";
import { motion, AnimatePresence } from "framer-motion";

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

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition focus:outline-none"
        aria-label="Open account menu"
        aria-expanded={isOpen}
      >
        <ChevronDown size={20} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+56px)] z-[310] border-b border-white/15 bg-[#0a0a0c]/90 px-3 py-3 shadow-[0_28px_80px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl backdrop-saturate-150 sm:px-5"
          >
            <div className="mx-auto grid max-w-5xl grid-cols-4 gap-2 sm:gap-3">
              {[
                { id: "profile", label: "Profile", icon: User, href: profileLink },
                { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/creator-dashboard?studioTab=dashboard" },
                { id: "bank", label: "TrooBank", icon: Wallet, href: "/wallet" },
                { id: "logout", label: "Log Out", icon: LogOut, href: null },
              ].map((item) => {
                const Icon = item.icon;
                const pillClass = "group relative flex min-w-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] px-2 py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.09] active:scale-[0.97]";
                const inner = (
                  <>
                    <span className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.12] to-white/[0.03] text-white shadow-[0_10px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition duration-200 group-hover:scale-105 group-hover:border-[#E53945]/35 group-hover:text-[#E53945]">
                      <Icon size={21} strokeWidth={2} />
                    </span>
                    <span className="max-w-full truncate text-[11px] font-bold tracking-tight text-white/80 sm:text-xs">{item.label}</span>
                  </>
                );

                if (item.id === "logout") {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => { setIsOpen(false); handleLogout(); }}
                      className={`${pillClass} hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300`}
                    >
                      {inner}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href || "/"}
                    onClick={() => setIsOpen(false)}
                    className={pillClass}
                  >
                    {inner}
                  </Link>
                );
              })}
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
