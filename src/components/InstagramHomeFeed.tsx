"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Briefcase, Clapperboard, Flag, Headphones, Lightbulb, Heart, MessageCircle, MoreHorizontal, Repeat2, Send, ShieldOff, ShoppingBag, Trash2, User, Volume2, VolumeX, X } from "lucide-react";
import QuickAccessTour, { QUICK_TOUR_REPLAY_EVENT, QUICK_TOUR_SEEN_KEY } from "@/components/QuickAccessTour";
import LikeButton from "@/components/LikeButton";
import FollowButton from "@/components/FollowButton";
import CommentSheet from "@/components/CommentSheet";
import FeedbackSheet from "@/components/FeedbackSheet";
import ReportModal from "@/components/ReportModal";
import ViewCount from "@/components/ViewCount";
import { getCachedUser } from "@/lib/cache";
import { CollabMark } from "@/components/collaborate/CollabUI";
import PullToRefresh from "@/components/PullToRefresh";
import { ALL_CATEGORIES, normalizeMainType, type MainType } from "@/lib/videoTypes";

type Props = {
  videos: any[];
  creators: any[];
  onVideoSelect: (video: any) => void;
  showWelcome?: boolean;
  onRefresh?: () => Promise<unknown>;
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



export default function InstagramHomeFeed({ videos, creators, onVideoSelect, showWelcome = false, onRefresh }: Props) {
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
  const [feedbackVideo, setFeedbackVideo] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const postRefs = useRef<Map<number, HTMLElement>>(new Map());
  const [tourOpen, setTourOpen] = useState(false);
  const [activeType, setActiveType] = useState<MainType | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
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

      {/* Category pills */}
      <div className="border-b border-white/[0.06] pb-3 pt-1">
        <div className="px-3">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
            {ALL_CATEGORIES.map((c) => {
              const active = c.kind === "main" ? activeType === c.mainType : activeCategory === c.label;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    haptic();
                    if (c.kind === "main") {
                      setActiveType((prev) => (prev === c.mainType ? null : c.mainType!));
                      setActiveCategory(null);
                    } else {
                      setActiveCategory((prev) => (prev === c.label ? null : c.label));
                      setActiveType(null);
                    }
                  }}
                  className="shrink-0"
                >
                  <div className={`relative h-11 rounded-full overflow-hidden border-2 transition-all duration-200 flex items-center justify-center px-4 ${active ? "border-[#E53945] shadow-[0_8px_24px_rgba(229,57,69,0.35)] scale-[1.02]" : "border-white/10 hover:border-white/25"}`}>
                    <img src={c.image} alt={c.label} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    <div className={`absolute inset-0 ${active ? "bg-black/35" : "bg-black/45"}`} />
                    <span className="relative z-10 text-[12px] font-extrabold whitespace-nowrap text-white">{c.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        {(activeType || activeCategory) && (
          <button onClick={() => { setActiveType(null); setActiveCategory(null); }} className="mx-3 mt-3 inline-flex items-center gap-1 text-[11px] text-white/45">
            <X size={12} /> Clear filter
          </button>
        )}
      </div>
      {/* Welcome headline */}
      <div className="px-4 pb-5 pt-5">
        <h1 className="text-[30px] font-black leading-[0.98] tracking-[-0.04em] text-white">
          Welcome to Trooflix - a platform <span className="text-[#E53945]">without limits</span>.
        </h1>
      </div>

      {/* Posts */}
      <PullToRefresh onRefresh={onRefresh || (async () => {})}>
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
              <div className="overflow-hidden rounded-2xl shadow-lg bg-black">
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
                <div className="flex items-center gap-4">
                <LikeButton videoId={video.id} size={23} showCount={true} />

                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { haptic(); setSheetVideo(video.id); }} aria-label="Comments" className="flex items-center gap-1.5 text-white active:opacity-60">
                  <MessageCircle size={23} strokeWidth={1.7} />
                  {commentCount > 0 && <span className="text-sm font-semibold tabular-nums">{commentCount.toLocaleString()}</span>}
                </motion.button>

                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { haptic(); setFeedbackVideo(video.id); }} aria-label="Feedback" className="text-white active:opacity-70 transition">
                  <Lightbulb size={23} strokeWidth={1.7} />
                </motion.button>

                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => window.dispatchEvent(new CustomEvent("open-tip-modal", { detail: { creatorId: video.creatorId || video.uploaderUserId, videoId: video.id } }))} aria-label="Tip creator" className="flex items-center gap-1.5 active:opacity-60 text-white">
                  <svg width={23} height={23} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white"><circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.9" /><circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.2" opacity="0.75" /><path d="M10.1 5.4L9.2 3.3M13.9 5.4L14.8 3.3M10.1 18.6L9.2 20.7M13.9 18.6L14.8 20.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" /><text x="12" y="15.2" textAnchor="middle" fontSize="7.6" fontWeight="800" fill="currentColor" fontFamily="system-ui, -apple-system, sans-serif">TC</text></svg>
                  {Number(tipCounts[String(video.id)] || 0) > 0 && <span className="text-sm font-semibold tabular-nums">{Number(tipCounts[String(video.id)] || 0).toLocaleString()}</span>}
                </motion.button>

                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }} onClick={() => { if (navigator.share) navigator.share({ title: video.title, url: window.location.href }).catch(() => {}); }} aria-label="Share" className="text-white active:opacity-60"><Send size={23} strokeWidth={1.7} /></motion.button>
              </div>
              <div>
                  <ViewCount videoId={video.id} />
                  <ExpandableCaption name={name} text={video.description || video.title} />
                </div>
              </div>
              </div>
            </article>
            {index === 3 && (
              <section className="mx-3 my-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-6">
                <h2 className="text-[26px] font-black leading-[1.0] tracking-[-0.04em] text-white">
                  Find people to <span className="text-[#E53945]">collaborate</span> with.
                </h2>
                <Link
                  href="/collaborate"
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-white/[0.15]"
                >
                  Start discovering <ArrowRight size={12} />
                </Link>
              </section>
            )}
            {index === 7 && (
              <section className="mx-3 my-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-6">
                <h2 className="text-[26px] font-black leading-[1.0] tracking-[-0.04em] text-white">
                  Support your creator by buying their <span className="text-[#E53945]">merchandise</span>.
                </h2>
                <Link
                  href="/merchandise"
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-white/[0.15]"
                >
                  Browse marketplace <ArrowRight size={12} />
                </Link>
              </section>
            )}
            </React.Fragment>
          );
        })}
      </div>
      </PullToRefresh>

      {posts.length === 0 && (
        <p className="py-20 text-center text-sm text-white/40">No posts yet.</p>
      )}

      <CommentSheet videoId={sheetVideo} open={sheetVideo !== null} onClose={() => setSheetVideo(null)} />
      <FeedbackSheet videoId={feedbackVideo} open={feedbackVideo !== null} onClose={() => setFeedbackVideo(null)} />
      {postMenu && (
        <div className="fixed inset-0 z-[600] bg-black/60" onClick={() => setPostMenu(null)}>
          <div
            className="fixed inset-x-0 bottom-0 z-[601] rounded-t-3xl border-t border-white/10 bg-[#101014]/95 p-6 pb-[calc(env(safe-area-inset-bottom)+24px)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20" />
            <p className="mb-4 text-center text-sm font-bold text-white/70">{postMenu.creatorName}</p>
            <div className="space-y-2">
              {currentUserId && postMenu.targetUserId === currentUserId && (
                <button
                  onClick={handleDeleteVideo}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-red-400 transition hover:bg-red-500/10"
                >
                  <Trash2 size={18} /> Delete video
                </button>
              )}
              <button
                onClick={() => { setReportVideoId(postMenu.videoId); setPostMenu(null); }}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-white/80 transition hover:bg-white/[0.06]"
              >
                <Flag size={18} className="text-orange-400" /> Report
              </button>
              <button
                onClick={handleBlockUser}
                disabled={!postMenu.targetUserId || postMenu.targetUserId === currentUserId}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
              >
                <ShieldOff size={18} /> Block user
              </button>
              <button
                onClick={() => setPostMenu(null)}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-[14px] font-semibold text-white/50 transition hover:bg-white/[0.06]"
              >
                <X size={18} /> Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      <ReportModal open={reportVideoId !== null} onClose={() => setReportVideoId(null)} contentType="post" contentId={reportVideoId ?? 0} />
      <QuickAccessTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}

/** Caption clamped to 2 lines; tap to expand, tap again to collapse. */
function ExpandableCaption({ name, text }: { name: string; text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      if (!expanded) setCanExpand(el.scrollHeight - el.clientHeight > 2);
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, expanded]);

  return (
    <p
      ref={ref}
      onClick={() => { if (canExpand || expanded) setExpanded((v) => !v); }}
      className={`mt-1 text-[15px] leading-[1.35] text-white ${expanded ? "" : "line-clamp-2"} ${canExpand || expanded ? "cursor-pointer" : ""}`}
    >
      <span className="font-semibold">{name}</span> {text}
    </p>
  );
}
