"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronRight, Flag, Flame, MessageCircle, MoreHorizontal, Settings2, ShieldOff, Sparkles, UserCheck, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import VerifiedBadge from "@/components/VerifiedBadge";
import { CollabMark } from "@/components/collaborate/CollabUI";

type Card = {
  user_id: string;
  display_name: string;
  photo_url: string;
  bio: string;
  tags: string[];
  username?: string | null;
  verification_tick?: string | null;
};

const NAV = [
  { label: "Discover", href: "/collaborate" },
  { label: "Connections", href: "/collaborate/connections" },
  { label: "My Profile", href: "/collaborate/profile" },
];

export default function CollaboratePage() {
  const router = useRouter();
  const pathname = usePathname();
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
  const [fireBurst, setFireBurst] = useState(false);
  const [entered, setEntered] = useState(false);
  const [followState, setFollowState] = useState<Record<string, boolean>>({});

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-320, 0, 320], [-9, 0, 9]);
  const likeGlow = useTransform(x, [20, 200], [0, 0.6]);
  const passGlow = useTransform(x, [-200, -20], [0.35, 0]);

  const card = deck.length ? deck[index % deck.length] : undefined;
  const following = card ? Boolean(followState[card.user_id]) : false;
  const nextCard = deck.length ? deck[(index + 1) % deck.length] : undefined;
  const advanceToken = useRef(0);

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

  // Is this creator already followed?
  useEffect(() => {
    if (!me || !card) return;
    const id = card.user_id;
    if (followState[id] !== undefined) return;
    fetch(`/api/user-follows?user_id=${me.id}&target_id=${id}`)
      .then((r) => r.json())
      .then((d) => setFollowState((s) => ({ ...s, [id]: Boolean(d.following) })))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.user_id, me?.id]);

  const toggleFollow = async () => {
    if (!card || !me) return;
    const target = card.user_id;
    const prev = Boolean(followState[target]);
    const next = !prev;
    setFollowState((s) => ({ ...s, [target]: next }));
    try {
      const r = await fetch("/api/user-follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followerId: me.id, followingId: target }),
      });
      if (!r.ok) throw new Error();
      const d = await r.json().catch(() => null);
      if (typeof d?.following === "boolean") setFollowState((s) => ({ ...s, [target]: d.following }));
      toast.success(next ? "Following" : "Unfollowed");
    } catch {
      setFollowState((s) => ({ ...s, [target]: prev }));
      toast.error("Couldn't update follow");
    }
  };

  const commit = (action: "like" | "pass") => {
    if (!card || busy) return;
    setBusy(true);
    setMenuOpen(false);
    const swiped = card;

    // Fly the card out, then immediately put the next creator in place.
    x.stop();
    animate(x, action === "like" ? 760 : -760, { duration: 0.22, ease: "easeOut" });
    if (action === "like") {
      setFireBurst(true);
      window.setTimeout(() => setFireBurst(false), 800);
    }
    window.setTimeout(() => {
      x.set(0);
      setIndex((i) => i + 1);
      setBusy(false);
    }, 230);

    // Persist in the background; roll back only if nothing else was swiped since.
    const token = ++advanceToken.current;
    fetch("/api/collaborate/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: swiped.user_id, action }),
    })
      .then((r) => {
        if (!r.ok) throw new Error("Action failed");
        return r.json();
      })
      .then((d) => {
        if (d?.matched && d?.match) {
          setMatch({ user: swiped, matchId: d.match.id });
          setMatchCount((c) => c + 1);
        }
      })
      .catch(() => {
        toast.error("Couldn't save that swipe");
        if (advanceToken.current === token) setIndex((i) => Math.max(0, i - 1));
      });
  };

  const skipCard = () => {
    x.set(0);
    setIndex((i) => i + 1);
    setMenuOpen(false);
  };

  // Swipe right = undo the last swipe.
  const undo = async () => {
    if (index === 0 || busy) return;
    setBusy(true);
    setMenuOpen(false);
    const prev = deck[(index - 1) % deck.length];
    try {
      const r = await fetch("/api/collaborate/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: prev.user_id }),
      });
      const d = await r.json().catch(() => null);
      if (d?.matched) {
        toast("You already matched with " + prev.display_name, { description: "Find them in My Connections." });
        animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
        setBusy(false);
        return;
      }
      if (!d?.undone) {
        toast.error("Nothing to undo");
        animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
        setBusy(false);
        return;
      }
      animate(x, 760, { duration: 0.18, ease: "easeOut" });
      window.setTimeout(() => {
        x.set(0);
        setIndex((i) => Math.max(0, i - 1));
        setBusy(false);
      }, 190);
    } catch {
      toast.error("Couldn't undo that");
      animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
      setBusy(false);
    }
  };

  const blockCreator = async () => {
    if (!card || !me) return;
    setMenuOpen(false);
    try {
      const r = await fetch("/api/users/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockerId: me.id, blockedId: card.user_id }),
      });
      if (!r.ok) throw new Error();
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
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterUserId: me.id,
          contentType: "collaborate_profile",
          contentId: card.user_id,
          reason,
        }),
      });
      if (!r.ok) throw new Error();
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

  const enter = () => {
    setEntered(true);
  };

  const infoBody = card ? (
    <>
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={openProfile} className="group flex min-w-0 items-center gap-2.5 text-left">
          <span className="truncate text-[26px] font-black leading-none tracking-[-0.03em] lg:text-[40px]">
            {card.display_name}
          </span>
          {card.verification_tick && card.verification_tick !== "none" && (
            <VerifiedBadge size={20} variant={card.verification_tick as any} />
          )}
          <ChevronRight size={18} className="shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-white/60" />
        </button>
      </div>
      {card.username && <p className="mt-1.5 text-[13px] font-medium text-white/40">@{card.username}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {card.tags.map((tag) => (
          <span key={tag} className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11.5px] font-semibold text-white/85">
            {tag}
          </span>
        ))}
      </div>

      <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-white/55 lg:line-clamp-5 lg:text-[14px]">
        {card.bio}
      </p>
    </>
  ) : null;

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
        <span className="text-[#E53945]"><CollabMark size={52} /></span>
        <h1 className="text-2xl font-black">Collaborate</h1>
        <p className="max-w-xs text-sm text-white/50">Sign in to meet creators and build something together.</p>
        <Link href="/login" className="rounded-full bg-[#E53945] px-8 py-3 text-sm font-bold text-white">Sign in</Link>
      </main>
    );
  }

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#050506] text-white">
      {/* Desktop ambient photography (no blur - a soft dark wash instead) */}
      {card?.photo_url && (
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
          <img src={card.photo_url} alt="" className="h-full w-full scale-125 object-cover opacity-[0.10]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050506]/80 via-[#050506]/90 to-[#050506]" />
          <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_40%,transparent,rgba(5,5,6,0.9))]" />
        </div>
      )}

      {/* Floating glass header */}
      <header className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+10px)] z-[300] lg:inset-x-0 lg:top-6">
        <div className="mx-auto flex items-center gap-1 p-1.5 lg:w-[min(94%,1150px)]">
          <button
            onClick={() => router.push("/")}
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft size={18} />
          </button>
          <Link href="/collaborate" className="flex items-center gap-1.5 px-2 text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
            <span><CollabMark size={13} /></span>
            <span className="text-[10px] font-black uppercase tracking-[0.22em]">Collaborate</span>
          </Link>

          <div className="ml-auto hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                    active ? "bg-white/[0.09] text-white" : "text-white/45 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-0.5 lg:ml-2">
            <Link href="/collaborate/connections" aria-label="My connections" className="relative flex h-9 w-9 items-center justify-center rounded-full text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] transition hover:bg-white/10 hover:text-white lg:hidden">
              <MessageCircle size={17} />
              {matchCount > 0 && (
                <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#E53945] px-1 text-[10px] font-black leading-none text-white ring-2 ring-black">
                  {matchCount}
                </span>
              )}
            </Link>
            <Link href="/collaborate/profile" aria-label="My Collaborate profile" className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] transition hover:bg-white/10 hover:text-white lg:hidden">
              <Settings2 size={17} />
            </Link>
            {card && (
              <button onClick={() => setMenuOpen(true)} aria-label="More options" className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] transition hover:bg-white/10 hover:text-white">
                <MoreHorizontal size={17} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Opening screen */}
      <AnimatePresence>
        {!entered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-30 overflow-hidden bg-[#050506]"
          >
            <motion.div initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.3, ease: "easeOut" }} className="absolute inset-0">
              <img src="/colab.jpg" alt="" className="h-full w-full object-cover brightness-110" />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#050506]/30 via-[#050506]/50 to-[#050506]" />
            <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_15%,transparent,rgba(5,5,6,0.65))]" />

            <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-[calc(env(safe-area-inset-bottom)+30px)] pt-[calc(env(safe-area-inset-top)+96px)] lg:items-center lg:justify-center lg:text-center">
              <div className="max-w-xl">
                <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#E53945]">
                  Trooflix Collaborate
                </motion.p>
                <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }} className="mt-3 text-[40px] font-black leading-[0.95] tracking-[-0.04em] lg:text-[64px]">
                  Find people to <span className="text-[#E53945]">collaborate</span> with.
                </motion.h1>
                <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-4 text-[14px] leading-relaxed text-white/50 lg:mx-auto lg:max-w-md lg:text-[15px]">
                  Looking for new ways to expand your reach? Discover creators who want to link up and make awesome content together. Show interest - and when it&apos;s mutual, you match.
                </motion.p>
                <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }} className="mt-7 flex flex-col gap-4 lg:items-center">
                  <button
                    onClick={() => (profile ? enter() : router.push("/collaborate/profile"))}
                    className="group flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-[13px] font-black uppercase tracking-[0.14em] text-black shadow-[0_20px_50px_-12px_rgba(255,255,255,0.45)] transition hover:bg-white/90 active:scale-95"
                  >
                    {profile ? "Start discovering" : "Create my profile"}
                    <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                  </button>
                  <div className="flex items-center justify-center gap-4 text-[12px] font-semibold text-white/40">
                    <Link href="/collaborate/connections" className="transition hover:text-white">My connections</Link>
                    {profile && (
                      <>
                        <span className="text-white/15">·</span>
                        <Link href="/collaborate/profile" className="transition hover:text-white">Edit profile</Link>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage */}
      <div className="relative z-10 flex h-full flex-col lg:mx-auto lg:max-w-[1160px] lg:flex-row lg:items-center lg:gap-14 lg:px-10">
        {/* Card area */}
        <div className="absolute inset-0 lg:relative lg:h-[min(74vh,650px)] lg:w-[420px] lg:shrink-0">
          {/* Next card peeking behind */}
          {nextCard && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-none lg:rounded-[34px]">
              {nextCard.photo_url ? (
                <img src={nextCard.photo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-[#101014]" />
              )}
            </div>
          )}

          {card ? (
            <motion.div
              key={card.user_id}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.75}
              dragMomentum={false}
              style={{ x, rotate }}
              onDragEnd={(_, info) => {
                if (busy) {
                  x.stop();
                  animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
                  return;
                }
                if (info.offset.x > 110 || info.velocity.x > 520) undo();
                else if (info.offset.x < -110 || info.velocity.x < -520) commit("pass");
                else {
                  x.stop();
                  animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
                }
              }}
              className="relative h-full w-full cursor-grab touch-pan-y overflow-hidden bg-[#0c0c0f] ring-1 ring-white/[0.06] active:cursor-grabbing lg:rounded-[34px] lg:shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)]"
            >
              {card.photo_url ? (
                <img
                  src={card.photo_url}
                  alt={card.display_name}
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1c1c1e] to-black text-6xl font-black text-white/20">
                  {card.display_name?.[0] || "T"}
                </div>
              )}

              {/* Cinematic gradients */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/[0.04] to-black/80" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_8%,transparent_45%,rgba(0,0,0,0.5))]" />

              {/* Swipe feedback: red glow right, white fade left */}
              <motion.div style={{ opacity: likeGlow }} className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_85%_45%,rgba(255,255,255,0.32),transparent_65%)]" />
              <motion.div style={{ opacity: passGlow }} className="pointer-events-none absolute inset-0 bg-white" />

              {/* Small photo credit / hint */}

              {/* Creator info travels with the card on mobile */}
              <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-[calc(env(safe-area-inset-bottom)+116px)] lg:hidden">
                <div className="rounded-[26px] border border-white/10 bg-black/35 p-5 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.95)]">
                  {infoBody}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="flex h-full w-full items-center justify-center px-6 pb-40 pt-24 lg:pb-0">
              <div className="w-full max-w-sm rounded-[28px] border border-white/10 bg-white/[0.03] p-7 text-center">
                {profile ? (
                  <>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.06] ring-1 ring-white/10">
                      <Sparkles size={24} className="text-[#E53945]" />
                    </div>
                    <h2 className="text-xl font-black">You&apos;re all caught up</h2>
                    <p className="mt-2 text-sm text-white/45">No new creators right now. Check back soon or manage your connections.</p>
                    <div className="mt-5 flex flex-col gap-2">
                      <Link href="/collaborate/connections" className="rounded-full bg-white px-5 py-3 text-[13px] font-bold text-black">My connections</Link>
                      <Link href="/collaborate/profile" className="rounded-full border border-white/15 bg-white/[0.05] px-5 py-3 text-[13px] font-bold text-white">Edit my profile</Link>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E53945]/15 ring-1 ring-[#E53945]/30">
                      <Users size={24} className="text-[#E53945]" />
                    </div>
                    <h2 className="text-xl font-black">Create your Collaborate profile</h2>
                    <p className="mt-2 text-sm text-white/45">Meet creators. Share ideas. Make something great together.</p>
                    <Link href="/collaborate/profile" className="mt-5 inline-flex rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">Set it up</Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Info panel + actions */}
        {card && (
          <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] lg:relative lg:inset-auto lg:flex-1 lg:px-0 lg:pb-0">
            <div className="hidden rounded-[26px] border border-white/10 bg-white/[0.035] p-8 lg:block">
              {infoBody}
            </div>

            <div className="mt-5 flex items-center justify-center gap-6 lg:mt-8 lg:justify-start lg:gap-7">
              <button
                onClick={() => commit("pass")}
                disabled={busy}
                aria-label="Pass"
                className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white/70 transition hover:bg-white/[0.13] hover:text-white active:scale-90 disabled:opacity-40"
              >
                <X size={26} strokeWidth={2.2} />
              </button>

              <button
                onClick={() => commit("like")}
                disabled={busy}
                aria-label="Interested"
                className="group relative flex h-[74px] w-[74px] items-center justify-center rounded-full bg-white text-[#0a0a0c] shadow-[0_20px_55px_-12px_rgba(255,255,255,0.4)] transition hover:scale-[1.04] active:scale-90 disabled:opacity-40"
              >
                <span className="pointer-events-none absolute -inset-3 rounded-full bg-[#E53945]/25 opacity-0 transition group-hover:opacity-100" />
                <Flame size={32} fill="currentColor" className="relative" />
              </button>

              <button
                onClick={toggleFollow}
                aria-label={following ? "Unfollow" : "Follow"}
                className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white/70 transition hover:bg-white/[0.13] hover:text-white active:scale-90"
              >
                {following ? <UserCheck size={24} strokeWidth={1.9} /> : <UserPlus size={24} strokeWidth={1.9} />}
              </button>
            </div>

            <p className="mt-5 hidden text-[11px] font-medium text-white/20 lg:block">
              Drag the card or use the buttons - left to pass, right to go back.
            </p>
          </div>
        )}
      </div>

      {/* Fire burst on interest */}
      <AnimatePresence>
        {fireBurst && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-[300] flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.3, y: 60, opacity: 0 }}
              animate={{ scale: [0.3, 1.4, 1], y: -30, opacity: [0, 1, 0] }}
              transition={{ duration: 0.75, ease: "easeOut" }}
              className="text-[#E53945] drop-shadow-[0_0_60px_rgba(229,57,69,0.8)]"
            >
              <Flame size={170} fill="currentColor" />
            </motion.div>
            {[...Array(9)].map((_, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: Math.cos((i / 9) * Math.PI * 2) * (70 + (i % 3) * 30),
                  y: Math.sin((i / 9) * Math.PI * 2) * (70 + (i % 3) * 30) - 20,
                  scale: [0.5, 1.1, 0.4],
                }}
                transition={{ duration: 0.7, delay: 0.04 * i, ease: "easeOut" }}
                className="absolute h-2 w-2 rounded-full bg-[#ff6b4a] shadow-[0_0_12px_rgba(255,107,74,0.9)]"
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Options sheet */}
      <AnimatePresence>
        {menuOpen && card && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[400] bg-black/60" />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed inset-x-0 bottom-0 z-[401] rounded-t-3xl border-t border-white/10 bg-[#101014]/95 p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] lg:bottom-6 lg:left-1/2 lg:w-[420px] lg:-translate-x-1/2 lg:rounded-3xl"
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20 lg:hidden" />
              <p className="mb-4 text-center text-sm font-bold text-white/70">{card.display_name}</p>
              <div className="space-y-2">
                <button onClick={() => { setMenuOpen(false); router.push(`/messages/${card.user_id}`); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-white/80 transition hover:bg-white/[0.06]">
                  <MessageCircle size={18} className="text-sky-400" /> Send message
                </button>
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
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReportOpen(false)} className="fixed inset-0 z-[410] bg-black/60" />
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
            className="fixed inset-0 z-[600] flex flex-col items-center justify-center overflow-hidden bg-black/90 px-6 text-center"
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
                    left: `${8 + ((i * 89) % 88)}%`,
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
              className="mt-3 max-w-full whitespace-nowrap bg-gradient-to-r from-white via-[#ffb3b8] to-[#E53945] bg-clip-text text-[clamp(30px,10vw,64px)] font-black italic leading-none tracking-tighter text-transparent"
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
              className="mt-7 rounded-full bg-white px-9 py-4 text-[13px] font-black uppercase tracking-[0.14em] text-black shadow-[0_20px_50px_-12px_rgba(255,255,255,0.45)] transition hover:bg-white/90 active:scale-95"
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
