"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, MoreHorizontal, Play, Send, User, Volume2, VolumeX, X } from "lucide-react";
import LikeButton from "@/components/LikeButton";
import CommentSheet from "@/components/CommentSheet";
import { getCachedUser } from "@/lib/cache";

type Props = {
  videos: any[];
  creators: any[];
  onVideoSelect: (video: any) => void;
  onRefresh?: () => void;
};

const CATEGORIES = [
  "For You",
  "Documentaries",
  "History",
  "Politics & Geopolitics",
  "War & Conflict",
  "True Crime & Justice",
  "Conspiracy & Unsolved",
  "Society & Culture",
  "Business & Finance",
  "Science & Technology",
  "Environment & Nature",
  "Religion & Spirituality",
  "Comedy & Satire",
  "News & Current Events",
];

function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.ceil(seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function VideoPreview({ video, active, muted, paused, registerRef }: { video: any; active: boolean; muted: boolean; paused: boolean; registerRef?: (el: HTMLVideoElement | null) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const src = video.videoUrl || video.bitchuteUrl || "";
  const poster = video.posterUrl || video.backdropUrl || "";
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isVertical, setIsVertical] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted || !active;
  }, [muted, active, src]);

  useEffect(() => {
    registerRef?.(ref.current);
    return () => registerRef?.(null);
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (active && src && !paused) {
      el.muted = muted;
      el.play().catch(() => {});
    } else {
      el.pause();
      el.muted = true;
      // Freeze on the opening frame so uncentred cards show a still image.
      if (!paused && el.readyState >= 1 && el.currentTime > 0.3) {
        try { el.currentTime = 0.05; } catch {}
      }
      if (!active || paused) setRemaining(null);
    }
  }, [active, src, muted, paused]);

  const updateRemaining = (el: HTMLVideoElement) => {
    if (!Number.isFinite(el.duration) || el.duration <= 0) return;
    setRemaining(Math.max(0, el.duration - el.currentTime));
  };

  return (
    <>
      {/* Blurred backdrop for vertical 9:16 videos so the card is never bare */}
      {isVertical && poster && (
        <img src={poster} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-45" />
      )}
      {poster && !isVertical && (
        <img src={poster} alt={video.title || ""} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {isVertical && poster && !active && (
        <img src={poster} alt={video.title || ""} loading="lazy" className="absolute left-1/2 top-1/2 h-[70%] w-auto aspect-[9/16] -translate-x-1/2 -translate-y-1/2 rounded-lg object-cover shadow-[0_8px_30px_rgba(0,0,0,0.6)]" />
      )}
      {src && (
        <video
          ref={ref}
          src={src}
          muted={muted || !active}
          loop
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            if (el.videoWidth && el.videoHeight) setIsVertical(el.videoHeight > el.videoWidth);
            updateRemaining(el);
            if (!active) { try { el.currentTime = 0.05; } catch {} }
          }}
          onTimeUpdate={(e) => { if (active) updateRemaining(e.currentTarget); }}
          className={
            isVertical
              ? "absolute left-1/2 top-1/2 h-[70%] w-auto aspect-[9/16] -translate-x-1/2 -translate-y-1/2 rounded-lg object-cover shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
              : "absolute inset-0 h-full w-full object-cover"
          }
        />
      )}
      {video.__uploading && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-[#E53945]/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-lg">
          Uploading…
        </span>
      )}
      {(remaining !== null || video.duration) && (
        <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
          {active
            ? (remaining !== null ? formatCountdown(remaining) : video.duration)
            : video.duration || (remaining !== null ? formatCountdown(remaining) : "")}
        </span>
      )}
    </>
  );
}

function compactNum(n: number): string {
  if (!n || n < 0) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
}

function timeAgo(dateString?: string): string {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function YouTubeHomeFeed({ videos, creators, onVideoSelect, onRefresh }: Props) {
  const [category, setCategory] = useState("For You");
  const [commentVideoId, setCommentVideoId] = useState<number | null>(null);
  const [commentCounts, setCommentCounts] = useState<Record<number, number>>({});
  const [viewCounts, setViewCounts] = useState<Record<number, number>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [menuVideoId, setMenuVideoId] = useState<number | null>(null);
  const [activePreviewId, setActivePreviewId] = useState<number | null>(null);
  const [unmutedVideoId, setUnmutedVideoId] = useState<number | null>(null);
  const [pausedByOverlay, setPausedByOverlay] = useState(false);
  const pathname = usePathname();
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  // Stop home previews whenever an overlay/modal opens, the tab is hidden, or we leave Home.
  useEffect(() => {
    const pause = () => setPausedByOverlay(true);
    const resume = () => {
      if (document.visibilityState === "visible") setPausedByOverlay(false);
    };
    const onVisibility = () => {
      if (document.hidden) pause(); else resume();
    };
    const onOpenCreate = () => pause();
    const onCloseCreate = () => resume();
    const onAnyModal = () => pause();

    window.addEventListener("trooflix:pause-home-previews", pause);
    window.addEventListener("trooflix:resume-home-previews", resume);
    window.addEventListener("open-create-menu", onOpenCreate as EventListener);
    window.addEventListener("close-create-menu", onCloseCreate as EventListener);
    window.addEventListener("open-tip-modal", onAnyModal as EventListener);
    window.addEventListener("player-open", onAnyModal as EventListener);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("trooflix:pause-home-previews", pause);
      window.removeEventListener("trooflix:resume-home-previews", resume);
      window.removeEventListener("open-create-menu", onOpenCreate as EventListener);
      window.removeEventListener("close-create-menu", onCloseCreate as EventListener);
      window.removeEventListener("open-tip-modal", onAnyModal as EventListener);
      window.removeEventListener("player-open", onAnyModal as EventListener);
      document.removeEventListener("visibilitychange", onVisibility);
      // Hard-stop every video element on unmount (route change).
      videoRefs.current.forEach((v) => { try { v.pause(); v.muted = true; } catch {} });
      videoRefs.current.clear();
    };
  }, []);

  useEffect(() => {
    if (pathname !== "/") {
      setPausedByOverlay(true);
      videoRefs.current.forEach((v) => { try { v.pause(); v.muted = true; } catch {} });
    }
  }, [pathname]);

  useEffect(() => {
    getCachedUser().then((u: any) => setCurrentUserId(u?.id || null)).catch(() => {});
    fetch("/api/comment-counts", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCommentCounts(d?.counts || {}))
      .catch(() => {});
  }, []);

  // All videos appear on Home — vertical and horizontal use the same card & player.
  const longVideos = videos.filter((v: any) => {
    const t = String(v.type || "").toLowerCase();
    return v.feed_visible !== false && t !== "image" && t !== "Merchandise";
  });

  const filtered = category === "For You"
    ? longVideos
    : longVideos.filter((v: any) => String(v.category || "").toLowerCase() === category.toLowerCase());

  const sorted = [...filtered].sort((a: any, b: any) => {
    const at = a.createdAt ? new Date(a.createdAt).getTime() : a.id;
    const bt = b.createdAt ? new Date(b.createdAt).getTime() : b.id;
    return bt - at;
  });

  // Autoplay the video card closest to the vertical centre of the screen, muted.
  useEffect(() => {
    let raf = 0;
    const pickCentered = () => {
      raf = 0;
      const center = window.innerHeight / 2;
      let bestId: number | null = null;
      let bestDist = Infinity;
      cardRefs.current.forEach((el, id) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const dist = Math.abs(r.top + r.height / 2 - center);
        if (dist < bestDist) { bestDist = dist; bestId = id; }
      });
      setActivePreviewId(bestId);
      // New centred card always starts muted again.
      setUnmutedVideoId((prev) => (prev !== null && prev !== bestId ? null : prev));
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(pickCentered); };
    pickCentered();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [sorted.length, category]);

  const resolveCreator = (v: any) =>
    creators.find((c: any) => String(c.id) === String(v.creatorId))
    || creators.find((c: any) => v.uploaderUserId && (String(c.user_id || "") === String(v.uploaderUserId) || String(c.ownerUserId || "") === String(v.uploaderUserId)))
    || null;

  return (
    <div className="min-h-screen bg-black pb-24 text-white">
      <div className="pt-[calc(env(safe-area-inset-top)+66px)]" />

      {/* Category chips */}
      <div className="border-b border-white/[0.06]">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 pb-3">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                  active ? "bg-white text-black" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.12] hover:text-white"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Video list */}
      <div className="flex flex-col divide-y divide-white/[0.06]">
        {sorted.map((video) => {
          const creator = resolveCreator(video);
          const name = creator?.name || creator?.display_name || "Trooflix Creator";
          const avatar = creator?.photoUrl || creator?.avatar_url || "";
          const slug = creator?.slug || creator?.username || "";
          const thumb = video.posterUrl || video.backdropUrl || "";
          const views = Number(viewCounts[video.id] ?? video.views ?? 0);
          const comments = Number(commentCounts[video.id] ?? (commentCounts as any)[String(video.id)] ?? 0);

          return (
            <article
              key={video.id}
              className="pb-3"
              data-video-id={video.id}
              ref={(el) => { if (el) cardRefs.current.set(video.id, el); else cardRefs.current.delete(video.id); }}
            >
              {/* 16:9 thumbnail with first-second video preview */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => onVideoSelect(video)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onVideoSelect(video); } }}
                className="relative block w-full aspect-video overflow-hidden bg-[#121216] cursor-pointer"
                aria-label={`Play ${video.title}`}
              >
                <VideoPreview
                  video={video}
                  active={activePreviewId === video.id}
                  muted={unmutedVideoId !== video.id}
                  paused={pausedByOverlay || commentVideoId !== null || menuVideoId === video.id}
                  registerRef={(el) => { if (el) videoRefs.current.set(video.id, el); else videoRefs.current.delete(video.id); }}
                />
                {!thumb && !(video.videoUrl || video.bitchuteUrl) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#121216]">
                    <Play size={36} className="text-white/30" />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-black/10" />
                {activePreviewId === video.id && (video.videoUrl || video.bitchuteUrl) && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={unmutedVideoId === video.id ? "Mute preview" : "Unmute preview"}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setUnmutedVideoId((prev) => (prev === video.id ? null : video.id));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        e.preventDefault();
                        setUnmutedVideoId((prev) => (prev === video.id ? null : video.id));
                      }
                    }}
                    className="absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm ring-1 ring-white/20 transition active:scale-90"
                  >
                    {unmutedVideoId === video.id ? <Volume2 size={18} /> : <VolumeX size={18} />}
                  </span>
                )}
              </div>

              {/* Meta + actions */}
              <div className="px-3 pt-2.5">
                <div className="flex items-start gap-2.5">
                  <Link href={slug ? `/profile/${slug}` : "#"} className="mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white/10">
                    {avatar ? (
                      <img src={avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-white/70"><User size={15} /></span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => onVideoSelect(video)} className="block w-full text-left">
                      <h2 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-white">{video.title || "Untitled"}</h2>
                    </button>
                    <p className="mt-1 truncate text-[12px] text-white/55">
                      {name} · {compactNum(views)} views · {timeAgo(video.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuVideoId(menuVideoId === video.id ? null : video.id)}
                    aria-label="More options"
                    className="p-1 text-white/60 hover:text-white"
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-5 pl-10">
                  <LikeButton videoId={video.id} size={20} showCount={true} />
                  <button
                    type="button"
                    onClick={() => setCommentVideoId(video.id)}
                    className="flex items-center gap-1.5 text-white/80 active:opacity-60"
                    aria-label="Comments"
                  >
                    <MessageCircle size={20} strokeWidth={1.8} />
                    {comments > 0 && <span className="text-[12px] font-semibold tabular-nums">{compactNum(comments)}</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("open-tip-modal", { detail: { creatorId: video.creatorId || video.uploaderUserId, videoId: video.id } }))}
                    aria-label="Tip creator"
                    className="flex items-center gap-1 text-white/80 active:opacity-60"
                  >
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.9" /><circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.2" opacity="0.75" /><path d="M10.1 5.4L9.2 3.3M13.9 5.4L14.8 3.3M10.1 18.6L9.2 20.7M13.9 18.6L14.8 3.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" /><text x="12" y="15.2" textAnchor="middle" fontSize="7.6" fontWeight="800" fill="currentColor">TC</text></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/watch?v=${video.id}`;
                      if (navigator.share) navigator.share({ title: video.title, url }).catch(() => {});
                      else navigator.clipboard.writeText(url).catch(() => {});
                    }}
                    aria-label="Share"
                    className="text-white/80 active:opacity-60"
                  >
                    <Send size={19} strokeWidth={1.8} />
                  </button>
                </div>

                {menuVideoId === video.id && (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] p-2.5 text-[12px]">
                    <button type="button" onClick={() => { onVideoSelect(video); setMenuVideoId(null); }} className="flex items-center gap-1.5 text-white/85">
                      <Play size={14} /> Watch
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/watch?v=${video.id}`;
                        navigator.clipboard.writeText(url).catch(() => {});
                        setMenuVideoId(null);
                      }}
                      className="flex items-center gap-1.5 text-white/85"
                    >
                      <Send size={14} /> Copy link
                    </button>
                    <button type="button" onClick={() => setMenuVideoId(null)} className="ml-auto text-white/50">
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {sorted.length === 0 && (
        <div className="py-20 text-center text-sm text-white/50">No long videos in this category yet.</div>
      )}

      <CommentSheet videoId={commentVideoId} open={commentVideoId !== null} onClose={() => setCommentVideoId(null)} />
    </div>
  );
}
