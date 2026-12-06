"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowLeft, Flag, Flame, MessageCircle, MoreHorizontal, Settings2, ShieldOff, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import VerifiedBadge from "@/components/VerifiedBadge";

type Card = {
  user_id: string;
  display_name: string;
  photo_url: string;
  bio: string;
  tags: string[];
  username?: string | null;
  verification_tick?: string | null;
};

export default function CollaboratePage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [deck, setDeck] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<{ user: Card; matchId: string } | null>(null);
  const [matchCount, setMatchCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-320, 0, 320], [-11, 0, 11]);
  const likeOpacity = useTransform(x, [30, 140], [0, 1]);
  const passOpacity = useTransform(x, [-140, -30], [1, 0]);

  const card = deck[index];

  useEffect(() => {
    getCachedUser()
      .then(async (u) => {
        setMe(u);
        setReady(true);
        if (!u) return;
        const r = await fetch("/api/collaborate/deck", { cache: "no-store" });
        const d = await r.json();
        setProfile(d.profile || null);
        setDeck(Array.isArray(d.deck) ? d.deck : []);
        setMatchCount(Number(d.matchCount) || 0);
      })
      .catch(() => setReady(true));
  }, []);

  useEffect(() => {
    x.set(0);
  }, [index, x]);

  const commit = (action: "like" | "pass") => {
    if (!card || busy) return;
    setBusy(true);
    setMenuOpen(false);
    animate(x, action === "like" ? 720 : -720, { duration: 0.24, ease: "easeOut" });
    fetch("/api/collaborate/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: card.user_id, action }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.matched && d?.match) {
          setMatch({ user: card, matchId: d.match.id });
          setMatchCount((c) => c + 1);
        }
      })
      .catch(() => {});
    window.setTimeout(() => {
      x.set(0);
      setIndex((i) => i + 1);
      setBusy(false);
    }, 250);
  };

  const skipCard = () => {
    x.set(0);
    setIndex((i) => i + 1);
    setMenuOpen(false);
  };

  const blockCreator = async () => {
    if (!card || !me) return;
    setMenuOpen(false);
    try {
      await fetch("/api/users/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockerId: me.id, blockedId: card.user_id }),
      });
      toast.success("Creator blocked");
      skipCard();
    } catch {
      toast.error("Couldn't block this creator");
    }
  };

  const reportCreator = async (reason: string) => {
    if (!card || !me) return;
    setReportOpen(false);
    setMenuOpen(false);
    try {
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterUserId: me.id,
          contentType: "collaborate_profile",
          contentId: card.user_id,
          reason,
        }),
      });
      toast.success("Report sent - thanks for flagging it");
      skipCard();
    } catch {
      toast.error("Couldn't send the report");
    }
  };

  const openProfile = () => {
    if (card?.username) router.push(`/profile/${card.username}`);
    else toast.error("This creator has no public profile link yet");
  };

  if (!ready) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-black">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
      </main>
    );
  }

  if (!me) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-black px-6 text-center text-white">
        <Users size={44} className="text-white/20" />
        <h1 className="text-2xl font-black">Collaborate</h1>
        <p className="max-w-xs text-sm text-white/50">Sign in to meet creators and build something together.</p>
        <Link href="/login" className="rounded-full bg-[#E53945] px-8 py-3 text-sm font-bold text-white">Sign in</Link>
      </main>
    );
  }

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-black text-white">
      {/* Desktop ambient backdrop */}
      {card?.photo_url && (
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
          <img src={card.photo_url} alt="" className="h-full w-full scale-110 object-cover opacity-30 blur-3xl" />
          <div className="absolute inset-0 bg-black/60" />
        </div>
      )}

      {/* Card layer */}
      <div className="absolute inset-0 lg:flex lg:items-center lg:justify-center">
        {card ? (
          <motion.div
            key={card.user_id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.75}
            style={{ x, rotate }}
            onDragEnd={(_, info) => {
              if (info.offset.x > 110 || info.velocity.x > 520) commit("like");
              else if (info.offset.x < -110 || info.velocity.x < -520) commit("pass");
              else animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
            }}
            className="relative h-full w-full cursor-grab touch-pan-y overflow-hidden bg-[#101014] active:cursor-grabbing lg:h-[calc(100%-190px)] lg:w-[460px] lg:rounded-[32px] lg:ring-1 lg:ring-white/10"
          >
            {card.photo_url ? (
              <img src={card.photo_url} alt={card.display_name} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1c1c1e] to-black text-6xl font-black text-white/20">
                {card.display_name?.[0] || "T"}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/90" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 to-transparent" />

            {/* Swipe stamps */}
            <motion.div style={{ opacity: likeOpacity }} className="pointer-events-none absolute left-6 top-24 rotate-[-12deg] rounded-lg border-4 border-[#E53945] px-3 py-1 text-2xl font-black uppercase tracking-widest text-[#E53945]">
              Interested
            </motion.div>
            <motion.div style={{ opacity: passOpacity }} className="pointer-events-none absolute right-6 top-24 rotate-[12deg] rounded-lg border-4 border-white/70 px-3 py-1 text-2xl font-black uppercase tracking-widest text-white/70">
              Pass
            </motion.div>

            {/* Creator info */}
            <div className="absolute inset-x-0 bottom-0 px-5 pb-36 lg:pb-8">
              <button type="button" onClick={openProfile} className="flex max-w-full items-center gap-2 text-left">
                <span className="truncate text-[34px] font-black leading-tight tracking-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.7)] lg:text-3xl">
                  {card.display_name}
                </span>
                {card.verification_tick && card.verification_tick !== "none" && (
                  <VerifiedBadge size={22} variant={card.verification_tick as any} />
                )}
              </button>
              {card.username && <p className="mt-0.5 text-sm font-medium text-white/50">@{card.username}</p>}

              <div className="mt-3 flex flex-wrap gap-2">
                {card.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">
                    {tag}
                  </span>
                ))}
              </div>

              <p className="mt-4 line-clamp-4 max-w-md text-[13.5px] leading-relaxed text-white/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
                {card.bio}
              </p>
            </div>
          </motion.div>
        ) : profile ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#121216] to-black px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.06] ring-1 ring-white/10">
              <Sparkles size={26} className="text-[#E53945]" />
            </div>
            <h2 className="text-2xl font-black">You&apos;re all caught up</h2>
            <p className="max-w-xs text-sm text-white/45">
              No new creators right now. Check your connections or come back when more creators join.
            </p>
            <div className="mt-2 flex gap-3">
              <Link href="/collaborate/connections" className="rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-black">My connections</Link>
              <Link href="/collaborate/profile" className="rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-[13px] font-bold text-white">Edit profile</Link>
            </div>
          </div>
        ) : null}
      </div>

      {/* Header */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-4">
        <button onClick={() => router.push("/creator-dashboard")} aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md ring-1 ring-white/10">
          <ArrowLeft size={19} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-black/35 px-4 py-2 backdrop-blur-md ring-1 ring-white/10">
          <Flame size={15} className="text-[#E53945]" fill="currentColor" />
          <span className="text-[12px] font-black uppercase tracking-[0.18em]">Collaborate</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/collaborate/connections" aria-label="My connections" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md ring-1 ring-white/10">
            <MessageCircle size={18} />
            {matchCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#E53945] px-1 text-[10px] font-bold text-white">
                {matchCount}
              </span>
            )}
          </Link>
          <Link href="/collaborate/profile" aria-label="My Collaborate profile" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md ring-1 ring-white/10">
            <Settings2 size={18} />
          </Link>
          {card && (
            <button onClick={() => setMenuOpen(true)} aria-label="More options" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md ring-1 ring-white/10">
              <MoreHorizontal size={18} />
            </button>
          )}
        </div>
      </header>

      {/* Action buttons */}
      {card && (
        <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-center gap-7 pb-[calc(env(safe-area-inset-bottom)+26px)] pt-4">
          <button
            onClick={() => commit("pass")}
            disabled={busy}
            aria-label="Pass"
            className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/80 backdrop-blur-xl transition active:scale-90 hover:bg-white/[0.18] disabled:opacity-50"
          >
            <X size={28} strokeWidth={2.4} />
          </button>
          <button
            onClick={() => commit("like")}
            disabled={busy}
            aria-label="Interested"
            className="flex h-[80px] w-[80px] items-center justify-center rounded-full bg-white text-black shadow-[0_20px_50px_-12px_rgba(255,255,255,0.5)] transition active:scale-90 hover:bg-white/95 disabled:opacity-50"
          >
            <Flame size={34} fill="currentColor" />
          </button>
          <button
            onClick={() => router.push(`/messages/${card.user_id}`)}
            aria-label="Message"
            className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/80 backdrop-blur-xl transition active:scale-90 hover:bg-white/[0.18]"
          >
            <MessageCircle size={26} strokeWidth={2} />
          </button>
        </div>
      )}

      {/* Create-profile prompt (no Collaborate profile yet) */}
      {!profile && (
        <div className="absolute inset-x-0 top-1/2 z-40 mx-5 -translate-y-1/2 rounded-3xl border border-white/10 bg-black/70 p-6 text-center backdrop-blur-2xl lg:mx-auto lg:w-[420px]">
          <h2 className="text-xl font-black">Create your Collaborate profile</h2>
          <p className="mt-2 text-sm text-white/50">
            Meet creators. Share ideas. Make something great together.
          </p>
          <Link href="/collaborate/profile" className="mt-5 inline-flex rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">
            Set it up
          </Link>
        </div>
      )}

      {/* Options sheet */}
      <AnimatePresence>
        {menuOpen && card && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-sm" />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed inset-x-0 bottom-0 z-[401] rounded-t-3xl border-t border-white/10 bg-[#101014]/95 p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] backdrop-blur-2xl lg:left-1/2 lg:w-[420px] lg:-translate-x-1/2 lg:rounded-3xl lg:bottom-6"
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20 lg:hidden" />
              <p className="mb-4 text-center text-sm font-bold text-white/70">{card.display_name}</p>
              <div className="space-y-2">
                <button onClick={() => { setMenuOpen(false); setReportOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-white/80 transition hover:bg-white/[0.06]">
                  <Flag size={18} className="text-orange-400" /> Report this creator
                </button>
                <button onClick={blockCreator} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-red-400 transition hover:bg-red-500/10">
                  <ShieldOff size={18} /> Block this creator
                </button>
                <button onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-white/50 transition hover:bg-white/[0.06]">
                  <X size={18} /> Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Report reasons */}
      <AnimatePresence>
        {reportOpen && card && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReportOpen(false)} className="fixed inset-0 z-[410] bg-black/60 backdrop-blur-sm" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="fixed left-1/2 top-1/2 z-[411] w-[min(92vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-[#101014] p-5"
            >
              <h3 className="mb-4 text-base font-black">Why are you reporting this?</h3>
              <div className="space-y-2">
                {["Inappropriate photo", "Harassment or hate", "Spam or scam", "Something else"].map((reason) => (
                  <button key={reason} onClick={() => reportCreator(reason)} className="w-full rounded-xl border border-white/10 px-4 py-3 text-left text-[13.5px] font-semibold text-white/75 transition hover:border-white/20 hover:bg-white/[0.05]">
                    {reason}
                  </button>
                ))}
              </div>
              <button onClick={() => setReportOpen(false)} className="mt-4 w-full py-2 text-center text-xs font-semibold text-white/40">Cancel</button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* IT'S A MATCH celebration */}
      <AnimatePresence>
        {match && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[600] flex flex-col items-center justify-center overflow-hidden bg-black/92 px-6 text-center backdrop-blur-2xl"
          >
            <div className="pointer-events-none absolute inset-0">
              {[...Array(18)].map((_, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 20, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], y: [-10, -120 - (i % 4) * 40], scale: [0.4, 1, 0.6] }}
                  transition={{ duration: 1.8 + (i % 3) * 0.4, delay: 0.15 + (i % 6) * 0.12, repeat: Infinity, repeatDelay: 0.6 }}
                  className="absolute rounded-full"
                  style={{
                    left: `${8 + (i * 89) % 88}%`,
                    top: `${55 + (i % 5) * 8}%`,
                    width: 6 + (i % 3) * 3,
                    height: 6 + (i % 3) * 3,
                    background: i % 3 === 0 ? "#E53945" : i % 3 === 1 ? "#ffffff" : "#FF9AA0",
                    boxShadow: "0 0 14px rgba(229,57,69,0.7)",
                  }}
                />
              ))}
            </div>

            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-[11px] font-bold uppercase tracking-[0.35em] text-[#E53945]">
              Mutual interest
            </motion.p>
            <motion.h1
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 14, stiffness: 200, delay: 0.05 }}
              className="mt-3 bg-gradient-to-r from-white via-[#ffb3b8] to-[#E53945] bg-clip-text text-[52px] font-black italic leading-none tracking-tighter text-transparent sm:text-[64px]"
            >
              IT&apos;S A MATCH!
            </motion.h1>

            <div className="relative mt-8 flex items-center justify-center">
              <motion.div initial={{ x: -40, rotate: -8, opacity: 0 }} animate={{ x: 0, rotate: -6, opacity: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 220 }} className="h-[116px] w-[116px] overflow-hidden rounded-full border-[3px] border-[#E53945] bg-[#1c1c1e] shadow-[0_0_40px_rgba(229,57,69,0.5)] sm:h-[132px] sm:w-[132px]">
                {match.user.photo_url && <img src={match.user.photo_url} alt="" className="h-full w-full object-cover" />}
              </motion.div>
              <motion.div initial={{ x: 40, rotate: 8, opacity: 0 }} animate={{ x: 0, rotate: 6, opacity: 1 }} transition={{ delay: 0.28, type: "spring", stiffness: 220 }} className="-ml-8 h-[116px] w-[116px] overflow-hidden rounded-full border-[3px] border-white bg-[#1c1c1e] shadow-[0_0_40px_rgba(255,255,255,0.25)] sm:h-[132px] sm:w-[132px]">
                {profile?.photo_url ? <img src={profile.photo_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-4xl font-black text-white/30">{(profile?.display_name || "T")[0]}</div>}
              </motion.div>
              <div className="absolute -bottom-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E53945] ring-4 ring-black">
                <Flame size={22} className="text-white" fill="currentColor" />
              </div>
            </div>

            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-8 max-w-xs text-sm text-white/55">
              You and <span className="font-bold text-white">{match.user.display_name}</span> both want to collaborate.
            </motion.p>

            <motion.button
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              onClick={() => router.push(`/messages/${match.user.user_id}`)}
              className="mt-7 rounded-full bg-white px-9 py-4 text-[13px] font-black uppercase tracking-[0.14em] text-black shadow-[0_20px_50px_-12px_rgba(255,255,255,0.45)] transition active:scale-95 hover:bg-white/90"
            >
              Start conversation
            </motion.button>
            <button onClick={() => setMatch(null)} className="mt-4 text-[12px] font-semibold text-white/40 transition hover:text-white/70">
              Keep browsing
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
