"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, Settings, CreditCard, LayoutDashboard, MessageCircle, ShoppingBag, Wallet, Palette, RefreshCw, Sparkles, ChevronDown } from "lucide-react";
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
        className="inline-flex items-center justify-center text-white/70 hover:text-white transition focus:outline-none p-0.5"
        aria-label="Open account menu"
        aria-expanded={isOpen}
      >
        <ChevronDown size={22} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="absolute left-1/2 top-full mt-3 -translate-x-1/2 z-[300] w-56">
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="w-full bg-[#1c1c1e]/90 backdrop-blur-2xl backdrop-saturate-150 border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex items-center gap-3">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-full overflow-hidden bg-white/10 flex items-center justify-center text-white/70 shrink-0">
                  <User size={18} />
                </div>
              )}
              <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{profile?.display_name || profile?.username}</p>
              <p className="text-xs text-white/50 truncate">@{profile?.username}</p>
              {isCreator && (
                <span className="inline-block mt-2 text-[9px] font-bold text-blue-400 bg-blue-400/10 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                  Creator
                </span>
              )}
              </div>
            </div>

            <div className="p-2">
              <button
                onClick={() => { setIsOpen(false); window.location.reload(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition text-sm text-white/80 hover:text-white"
              >
                <RefreshCw size={16} />
                Refresh site
              </button>

              <div className="h-px bg-white/5 my-1" />

              <Link
                href="/guide"
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition text-sm text-white/80 hover:text-white"
              >
                <Sparkles size={16} />
                Trooflix
              </Link>

              <div className="h-px bg-white/5 my-1" />

              <Link
                href="/creator-dashboard/theme"
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition text-sm text-white/80 hover:text-white"
              >
                <Palette size={16} />
                App Theme
              </Link>

              <div className="h-px bg-white/5 my-1" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-500/10 transition text-sm text-red-500"
              >
                <LogOut size={16} />
                Log Out
              </button>
            </div>
          </motion.div>
          </div>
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
