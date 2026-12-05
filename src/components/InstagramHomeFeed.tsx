"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Flame, Headphones, Heart, MessageCircle, MoreHorizontal, Repeat2, Send, Trash2, User, Volume2, VolumeX } from "lucide-react";
import QuickAccessTour, { QUICK_TOUR_REPLAY_EVENT, QUICK_TOUR_SEEN_KEY } from "@/components/QuickAccessTour";
import LikeButton from "@/components/LikeButton";
import FollowButton from "@/components/FollowButton";
import CommentSheet from "@/components/CommentSheet";
import ReportModal from "@/components/ReportModal";
import ViewCount from "@/components/ViewCount";
import { getCachedUser } from "@/lib/cache";

import { X as XIcon } from "lucide-react";
import { ALL_CATEGORIES, normalizeMainType, type MainType } from "@/lib/videoTypes";

type Props = {
  videos: any[];
  creators: any[];
  onVideoSelect: (video: any) => void;
  showWelcome?: boolean;
};

type Post = {
  video: any;
  creator: any;
  commentCount: number;
};

function haptic() { try { (navigator as any).vibrate?.(10); } catch {} }

function formatCount(n: number) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}m`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}
function timeAgo(date: any) {
  if (!date) return "";
  const d = new Date(date).getTime();
  if (!isFinite(d)) return "";
  const days = Math.max(0, Math.floor((Date.now() - d) / 86400000));
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  return `${Math.floor(days / 7)}w ago`;
}

// Global preference: once the user unmutes, every video in the feed stays unmuted.
let feedMuted = true;
const feedMuteListeners = new Set<(muted: boolean) => void>();
function setFeedMuted(muted: boolean) {
  feedMuted = muted;
  try { localStorage.setItem("trooflix:feedMuted", muted ? "1" : "0"); } catch {}
  feedMuteListeners.forEach(fn => fn(muted));
}
if (typeof window !== "undefined") {
  try { feedMuted = localStorage.getItem("trooflix:feedMuted") !== "0"; } catch {}
}

function PostMedia({ video, onOpen, onLike, isActive, onRegister, shouldLoad = true }: { video: any; onOpen: () => void; onLike: () => void; isActive: boolean; onRegister?: (id: number, el: HTMLVideoElement | null) => void; shouldLoad?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(feedMuted);
  const [isLandscape, setIsLandscape] = useState(false);
  const lastTap = useRef(0);
  const tapTimeout = useRef<NodeJS.Timeout | null>(null);
  const autoplayBlockedRef = useRef(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    const fn = (m: boolean) => setMuted(m);
    feedMuteListeners.add(fn);
    return () => { feedMuteListeners.delete(fn); if (tapTimeout.current) clearTimeout(tapTimeout.current); };
  }, []);

  useEffect(() => {
    onRegister?.(video.id, ref.current);
    return () => onRegister?.(video.id, null);
  }, [onRegister, video.id, video.videoUrl, video.bitchuteUrl]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (isActive) {
      const wantMuted = feedMuted;
      autoplayBlockedRef.current = false;
      setAutoplayBlocked(false);
      if (muted !== wantMuted) setMuted(wantMuted);
      v.muted = wantMuted;
      v.play().then(() => setPlaying(true)).catch(() => {
        if (!v.muted) {
          v.muted = true;
          autoplayBlockedRef.current = true;
          setAutoplayBlocked(true);
          v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
          setPlaying(false);
        }
      });
    } else {
      v.pause();
      try { v.currentTime = 0; } catch {}
      setPlaying(false);
    }
  }, [isActive, muted]);

  const handleTap = () => {
    const v = ref.current;
    if (!v) { onOpen(); return; }
    const now = Date.now();
    if (now - lastTap.current < 300) {
      if (tapTimeout.current) clearTimeout(tapTimeout.current);
      onLike();
      lastTap.current = 0;
      return;
    }
    lastTap.current = now;
    if (tapTimeout.current) clearTimeout(tapTimeout.current);
    tapTimeout.current = setTimeout(() => {
      onOpen();
      lastTap.current = 0;
    }, 280);
  };

  const toggleMute = () => {
    const v = ref.current;
    if (!v) return;
    setFeedMuted(!feedMuted);
  };

  const src = video.videoUrl || video.bitchuteUrl;

  return (
    <div className={`relative w-full ${isLandscape ? "aspect-video" : "aspect-[4/5]"} bg-black overflow-hidden`}>
      <img src={video.posterUrl || video.backdropUrl} alt="" className={`absolute inset-0 h-full w-full ${isLandscape ? "object-contain" : "object-cover"}`} loading="lazy" />
      {src && shouldLoad && (
        <video
          ref={ref}
          src={src}
          muted={muted || autoplayBlocked}
          playsInline
          loop
          preload={isActive ? "auto" : "metadata"}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.videoWidth && v.videoHeight) setIsLandscape(v.videoWidth > v.videoHeight);
          }}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={`absolute inset-0 h-full w-full ${isLandscape ? "object-contain" : "object-cover"}`}
        />
      )}
      <button
        className="absolute inset-0"
        aria-label="Open video"
        onClick={handleTap}
      />
      <span className="absolute bottom-3 left-3 z-10 text-[11px] font-semibold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] pointer-events-none">
        {timeAgo(video.createdAt)}
      </span>
      {src && (
        <button
          onClick={(e) => { e.stopPropagation(); toggleMute(); }}
          aria-label={muted ? "Unmute" : "Mute"}
          className="absolute bottom-3 right-3 z-10 p-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      )}
    </div>
  );
}



export default function InstagramHomeFeed({ videos, creators, onVideoSelect, showWelcome = false }: Props) {
  const [commentCounts, setCommentCounts] = useState<Record<number, number>>({});
  const [tipCounts, setTipCounts] = useState<Record<string, number>>({});
  const [repostCounts, setRepostCounts] = useState<Record<string, number>>({});
  const [repostedIds, setRepostedIds] = useState<number[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [sheetVideo, setSheetVideo] = useState<number | null>(null);
  const [reportVideoId, setReportVideoId] = useState<number | null>(null);
  const [postMenu, setPostMenu] = useState<{ videoId: number; targetUserId: string | null; creatorName: string } | null>(null);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [likedLocal, setLikedLocal] = useState<number[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const postRefs = useRef<Map<number, HTMLElement>>(new Map());
  const [activeType, setActiveType] = useState<MainType | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const mediaRefs = useRef<Map<number, HTMLVideoElement | null>>(new Map());
  const registerMedia = React.useCallback((id: number, el: HTMLVideoElement | null) => {
    if (el) mediaRefs.current.set(id, el);
    else mediaRefs.current.delete(id);
  }, []);

  // Remember where the user was so returning from the full-screen shorts
  // player restores the exact scroll position and active filter.
  const openShortsPlayer = (id: number) => {
    try {
      sessionStorage.setItem("trooflix:feedReturn", JSON.stringify({
        scrollY: window.scrollY,
        activeType,
        activeCategory,
      }));
    } catch {}
    const el = mediaRefs.current.get(id);
    const t = el && Number.isFinite(el.currentTime) ? Math.max(0, el.currentTime) : 0;
    const params = new URLSearchParams({ reel: String(id), t: t.toFixed(3), muted: "0", playing: "1" });
    window.location.href = `/feed?${params.toString()}`;
  };

  useEffect(() => {
    let saved: { scrollY?: number; activeType?: MainType | null; activeCategory?: string | null } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem("trooflix:feedReturn") || "null"); } catch {}
    if (saved) {
      if (saved.activeType !== undefined) setActiveType(saved.activeType ?? null);
      if (saved.activeCategory !== undefined) setActiveCategory(saved.activeCategory ?? null);
      try { sessionStorage.removeItem("trooflix:feedReturn"); } catch {}
      const y = Number(saved.scrollY) || 0;
      const restore = () => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      requestAnimationFrame(() => requestAnimationFrame(restore));
      const t = setTimeout(restore, 400);
      return () => clearTimeout(t);
    }
  }, []);

  const posts: Post[] = useMemo(() => {
    let usable = videos.filter((v: any) => (v.videoUrl || v.bitchuteUrl) && v.type?.toLowerCase() !== "tweet" && !deletedIds.includes(v.id));
    if (activeType) usable = usable.filter((v: any) => normalizeMainType(v) === activeType);
    if (activeCategory) usable = usable.filter((v: any) => String(v.category || "") === activeCategory);
    return usable.slice().sort((a: any, b: any) => b.id - a.id).slice(0, 40).map((video: any) => {
      const creator = creators.find((c: any) =>
        (video.creatorId && c.id === video.creatorId) ||
        (video.uploaderUserId && (c.ownerUserId === video.uploaderUserId || c.user_id === video.uploaderUserId))
      ) || null;
      return { video, creator, commentCount: commentCounts[video.id] || 0 };
    });
  }, [videos, creators, commentCounts, activeType, activeCategory, deletedIds]);

  const activeIndex = posts.findIndex((p) => p.video.id === activeId);

  useEffect(() => {
    const nodes = Array.from(postRefs.current.values());
    if (!nodes.length) return;
    if (typeof IntersectionObserver === "undefined") { setActiveId(posts[0]?.video.id ?? null); return; }
    const observer = new IntersectionObserver((entries) => {
      // The post whose center is closest to the viewport center wins.
      const center = window.innerHeight / 2;
      let bestId: number | null = null;
      let bestDistance = Infinity;
      entries.forEach((entry) => {
        const id = Number((entry.target as HTMLElement).dataset.postId);
        if (!entry.isIntersecting) return;
        const rect = entry.boundingClientRect;
        const distance = Math.abs(rect.top + rect.height / 2 - center);
        if (distance < bestDistance) { bestDistance = distance; bestId = id; }
      });
      if (bestId !== null) setActiveId(bestId);
    }, { rootMargin: "-20% 0px -20% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] });
    nodes.forEach(n => observer.observe(n));
    return () => observer.disconnect();
  }, [posts]);

  // First-run intro: spotlight tour over the 4 quick-access tiles.
  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(QUICK_TOUR_SEEN_KEY) === "1"; } catch {}
    let t: ReturnType<typeof setTimeout> | null = null;
    if (!seen) t = setTimeout(() => setTourOpen(true), 950);
    const onReplay = () => setTourOpen(true);
    window.addEventListener(QUICK_TOUR_REPLAY_EVENT, onReplay);
    return () => {
      if (t) clearTimeout(t);
      window.removeEventListener(QUICK_TOUR_REPLAY_EVENT, onReplay);
    };
  }, []);

  useEffect(() => {
    fetch("/api/comment-counts", { cache: "no-store" })
      .then(r => r.json())
      .then(d => setCommentCounts(d?.counts || {}))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const ids = posts.map(p => p.video.id).filter(Boolean);
    if (ids.length === 0) return;
    fetch(`/api/tips/counts?videoIds=${ids.join(",")}`, { cache: "no-store" })
      .then(r => r.json())
      .then(d => setTipCounts(d?.videos || {}))
      .catch(() => {});
    fetch(`/api/reposts?post_ids=${ids.join(",")}`, { cache: "no-store" })
      .then(r => r.json())
      .then(d => setRepostCounts(d?.counts || {}))
      .catch(() => {});
  }, [posts.map(p => p.video.id).join(",")]);

  useEffect(() => {
    const handler = (e: any) => {
      const { videoId, amount } = e.detail || {};
      if (videoId) setTipCounts((prev) => ({ ...prev, [String(videoId)]: Number(prev[String(videoId)] || 0) + Number(amount || 0) }));
    };
    window.addEventListener("tip-sent", handler as any);
    return () => window.removeEventListener("tip-sent", handler as any);
  }, []);

  useEffect(() => {
    getCachedUser().then(async (u) => {
      if (!u?.id) return;
      setCurrentUserId(u.id);
      try {
        const res = await fetch(`/api/reposts?user_id=${encodeURIComponent(u.id)}`, { cache: "no-store" });
        const data = await res.json();
        if (Array.isArray(data?.ids)) setRepostedIds(data.ids.map((id: any) => Number(id)));
      } catch {}
    });
  }, []);

  const toggleRepost = async (postId: number) => {
    if (!currentUserId) { window.location.href = "/login"; return; }
    haptic();
    const key = String(postId);
    const was = repostedIds.includes(postId);
    setRepostedIds((prev) => was ? prev.filter((id) => id !== postId) : [...prev, postId]);
    setRepostCounts((prev) => ({ ...prev, [key]: Math.max(0, Number(prev[key] || 0) + (was ? -1 : 1)) }));
    try {
      const res = await fetch("/api/reposts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId, postId }),
      });
      const data = await res.json();
      if (typeof data?.reposted === "boolean") {
        setRepostedIds((prev) => data.reposted ? (prev.includes(postId) ? prev : [...prev, postId]) : prev.filter((id) => id !== postId));
        setRepostCounts((prev) => ({ ...prev, [key]: Math.max(0, Number(prev[key] || 0) + (data.reposted === was ? (was ? -1 : 1) : 0)) }));
      }
    } catch {
      setRepostedIds((prev) => was ? [...prev, postId] : prev.filter((id) => id !== postId));
      setRepostCounts((prev) => ({ ...prev, [key]: Math.max(0, Number(prev[key] || 0) + (was ? 1 : -1)) }));
    }
  };

  const toggleSave = (id: number) => setSaved(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleBlockUser = async () => {
    if (!postMenu?.targetUserId) return;
    if (!currentUserId) { window.location.href = "/login"; return; }
    if (!confirm(`Block ${postMenu.creatorName || "this user"}? You won't see their content.`)) return;
    try {
      const res = await fetch("/api/users/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockerId: currentUserId, blockedId: postMenu.targetUserId }),
      });
      if (!res.ok) throw new Error("Failed to block user");
      setPostMenu(null);
    } catch {
      alert("Could not block user. Please try again.");
    }
  };

  const handleDeleteVideo = async () => {
    if (!postMenu?.videoId || !currentUserId) return;
    if (!confirm("Delete this video? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/user/posts?id=${postMenu.videoId}&userId=${encodeURIComponent(currentUserId)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete video");
      }
      setDeletedIds((prev) => [...prev, postMenu.videoId]);
      setPostMenu(null);
    } catch (e: any) {
      alert(e?.message || "Could not delete video.");
    }
  };

  return (
    <div className="pb-24">
      <div className="pt-[calc(env(safe-area-inset-top)+66px)] pb-1" />
      {/* Quick access — below the fixed top bar */}
      <div className="pb-3 border-b border-white/[0.06]">
        <div className="mt-1.5 px-3">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
              {ALL_CATEGORIES.map((c) => {
                  const active = c.kind === "main" ? activeType === c.mainType : activeCategory === c.label;
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        haptic();
                        if (c.kind === "main") {
                          setActiveType(prev => prev === c.mainType ? null : c.mainType!);
                          setActiveCategory(null);
                        } else {
                          setActiveCategory(prev => prev === c.label ? null : c.label);
                          setActiveType(null);
                        }
                      }}
                      className="shrink-0"
                    >
                      <div className={`relative h-11 rounded-full overflow-hidden border-2 transition-all duration-200 flex items-center justify-center px-4 ${active ? "border-[#E53945] shadow-[0_8px_24px_rgba(229,57,69,0.35)] scale-[1.02]" : "border-white/10 hover:border-white/25"}`}>
                        <img src={c.image} alt={c.label} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                        <div className={`absolute inset-0 ${active ? "bg-black/35" : "bg-black/45"}`} />
                        <span className={`relative z-10 text-[12px] font-extrabold whitespace-nowrap text-white`}>{c.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

        {(activeType || activeCategory) && (
          <button onClick={() => { setActiveType(null); setActiveCategory(null); }} className="mt-3 mx-3 inline-flex items-center gap-1 text-[11px] text-white/45">
            <XIcon size={12} /> Clear filter
          </button>
        )}
      </div>

      {/* Posts */}
      <div className="space-y-5 py-3">
        {posts.map(({ video, creator, commentCount }, index) => {
          const creatorsLoading = !creator && creators.length === 0;
          const name = creator?.name || (creatorsLoading ? "" : "Trooflix Creator");
          const avatar = creator?.photoUrl;
          const shouldLoad = activeIndex === -1 ? index < 2 : Math.abs(index - activeIndex) <= 1;
          return (
            <React.Fragment key={video.id}>

            <article
              data-post-id={video.id}
              ref={(el) => { if (el) postRefs.current.set(video.id, el); else postRefs.current.delete(video.id); }}
              className="pb-3 mx-3 my-2"
            >
              <div className="overflow-hidden rounded-2xl border border-white/10 shadow-lg bg-black">
              <div className="overflow-hidden bg-black relative rounded-t-2xl">
                <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-3 bg-gradient-to-b from-black/70 via-black/20 to-transparent pointer-events-none">
                  <Link href={creator?.slug ? `/profile/${creator.slug}` : "#"} className="pointer-events-auto flex items-center gap-2.5 min-w-0">
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full shadow-lg bg-white/10">
                      {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : creatorsLoading ? <span className="block h-full w-full animate-pulse bg-white/10" /> : <span className="h-full w-full flex items-center justify-center bg-white/15 text-white/80"><User size={20} /></span>}
                    </span>
                    <span className="min-w-0 flex flex-col gap-1">
                      {creatorsLoading ? (
                        <span className="h-3.5 w-24 rounded bg-white/15 animate-pulse" />
                      ) : (
                        <span className="truncate text-sm font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{name}</span>
                      )}
                      <span className="truncate text-[11px] font-medium text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{video.category || "Trooflix"}</span>
                    </span>
                  </Link>
                  <button onClick={() => { haptic(); setPostMenu({ videoId: video.id, targetUserId: video.uploaderUserId || (creator as any)?.ownerUserId || (creator as any)?.user_id || null, creatorName: name }); }} aria-label="More options" className="pointer-events-auto p-1 text-white/90 hover:text-white transition drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    <MoreHorizontal size={22} />
                  </button>
                </div>
                <PostMedia
                  video={video}
                  isActive={activeId === video.id}
                  shouldLoad={shouldLoad}
                  onOpen={() => openShortsPlayer(video.id)}
                  onLike={() => setLikedLocal(prev => prev.includes(video.id) ? prev : [...prev, video.id])}
                  onRegister={registerMedia}
                />
              </div>
              {/* extended gray section at bottom of same card */}
              <div className="bg-[#1c1c1e] px-3 pt-2.5 pb-2.5 flex flex-col gap-2 rounded-b-2xl border-t border-white/10">
                <div className="flex items-center justify-between gap-3">
                {/* left: Boost (flame orange) · Tip (green $) · Comment (blue) — animated */}
                <div className="flex items-center gap-2">
                  <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { haptic(); toggleRepost(video.id); }} aria-label="Boost" className="flex flex-col items-center gap-0.5 min-w-[56px] text-[#F97316] active:opacity-70 transition">
                    <span className="w-9 h-9 rounded-full bg-[#F97316]/15 border border-[#F97316]/30 flex items-center justify-center">
                      <Flame size={20} strokeWidth={2} className="text-[#F97316]" />
                    </span>
                    <span className="text-[11px] font-bold text-[#F97316]">Boost</span>
                  </motion.button>

                  <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => window.dispatchEvent(new CustomEvent("open-tip-modal", { detail: { creatorId: video.creatorId || video.uploaderUserId, videoId: video.id } }))} aria-label="Tip creator" className="flex flex-col items-center gap-0.5 min-w-[56px] text-[#22C55E] active:opacity-70 transition">
                    <span className="w-9 h-9 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center">
                      <span className="text-[18px] font-black leading-none text-[#22C55E]">$</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#22C55E]">Tip</span>
                    {Number(tipCounts[String(video.id)] || 0) > 0 && <span className="text-[10px] font-semibold text-[#22C55E] tabular-nums">{Number(tipCounts[String(video.id)] || 0).toLocaleString()}</span>}
                  </motion.button>

                  <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { haptic(); setSheetVideo(video.id); }} aria-label="Comments" className="flex flex-col items-center gap-0.5 min-w-[56px] text-[#3B82F6] active:opacity-70 transition">
                    <span className="w-9 h-9 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center">
                      <MessageCircle size={20} strokeWidth={2} className="text-[#3B82F6]" />
                    </span>
                    <span className="text-[11px] font-bold text-[#3B82F6]">Comment</span>
                    {commentCount > 0 && <span className="text-[10px] font-semibold text-[#3B82F6] tabular-nums">{commentCount.toLocaleString()}</span>}
                  </motion.button>
                </div>

                {/* right: 2 circles — Follow (avatar + plus) + Share (paper airplane) */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Follow circle: avatar + plus toggle (existing FollowButton) */}
                  <motion.div whileTap={{ scale: 0.92 }} className="relative w-10 h-10 shrink-0">
                    <span className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-[#1c1c1e] flex items-center justify-center">
                      {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : <User size={16} className="text-white/70" />}
                    </span>
                    <span className="absolute -bottom-1 -right-1">
                      <FollowButton creatorId={Number(video.creatorId || 0)} size={14} />
                    </span>
                  </motion.div>

                  <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { if (navigator.share) navigator.share({ title: video.title, url: window.location.href }).catch(() => {}); }} aria-label="Share" className="w-10 h-10 rounded-full bg-[#1c1c1e] border border-white/10 flex items-center justify-center text-white active:opacity-70 transition">
                    <Send size={18} strokeWidth={1.8} />
                  </motion.button>
                </div>
              </div>
              <div>
                  <ViewCount videoId={video.id} />
                  <p className="mt-1 text-[15px] leading-[1.35] text-white">
                    <span className="font-semibold">{name}</span> {video.description || video.title}
                  </p>
                </div>
              </div>
              </div>
            </article>
            </React.Fragment>
          );
        })}
      </div>

      {posts.length === 0 && (
        <p className="py-20 text-center text-sm text-white/40">No posts yet.</p>
      )}

      <CommentSheet videoId={sheetVideo} open={sheetVideo !== null} onClose={() => setSheetVideo(null)} />
      {postMenu && (
        <div className="fixed inset-0 z-[600] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center pb-[calc(env(safe-area-inset-bottom)+76px)] sm:pb-0" onClick={() => setPostMenu(null)}>
          <div className="w-full sm:max-w-sm bg-white/[0.08] backdrop-blur-2xl border border-white/15 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-white/10">
              <p className="text-sm font-semibold text-white">Post options</p>
              <p className="text-xs text-white/45 truncate">{postMenu.creatorName}</p>
            </div>
            {currentUserId && postMenu.targetUserId === currentUserId && (
              <button
                onClick={handleDeleteVideo}
                className="w-full flex items-center gap-3 text-left px-5 py-3.5 text-sm font-medium text-red-400 hover:bg-white/[0.06] transition border-b border-white/10"
              >
                <Trash2 size={16} />
                Delete video
              </button>
            )}
            <button
              onClick={() => { setReportVideoId(postMenu.videoId); setPostMenu(null); }}
              className="w-full text-left px-5 py-3.5 text-sm font-medium text-white hover:bg-white/[0.06] transition border-b border-white/10"
            >
              Report
            </button>
            <button
              onClick={handleBlockUser}
              disabled={!postMenu.targetUserId || postMenu.targetUserId === currentUserId}
              className="w-full text-left px-5 py-3.5 text-sm font-medium text-[#FF5A5F] hover:bg-white/[0.06] transition disabled:opacity-40 border-b border-white/10"
            >
              Block user
            </button>
            <button onClick={() => setPostMenu(null)} className="w-full text-center px-5 py-3.5 text-sm font-semibold text-white/75 hover:bg-white/[0.06] transition">Cancel</button>
          </div>
        </div>
      )}
      <ReportModal open={reportVideoId !== null} onClose={() => setReportVideoId(null)} contentType="post" contentId={reportVideoId ?? 0} />
      <QuickAccessTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
