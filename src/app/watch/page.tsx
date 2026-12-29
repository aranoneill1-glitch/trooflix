"use client";

import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX, Maximize, Minimize, Loader2, MessageCircle } from "lucide-react";
import { getCachedVideos, getCachedCreators } from "@/lib/cache";
import CommentSheet from "@/components/CommentSheet";

type VideoItem = {
  id: number;
  title?: string;
  description?: string;
  category?: string;
  videoUrl?: string;
  bitchuteUrl?: string;
  posterUrl?: string;
  backdropUrl?: string;
  creatorId?: number | null;
  uploaderUserId?: string | null;
  duration?: string;
  views?: number;
};

type CreatorItem = {
  id: number;
  name?: string;
  display_name?: string;
  slug?: string;
  photoUrl?: string;
  avatar_url?: string;
};

function fmt(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function WatchPlayerInner() {
  const router = useRouter();
  const params = useSearchParams();
  const videoId = params.get("v") || params.get("id") || params.get("reel");

  const [video, setVideo] = useState<VideoItem | null>(null);
  const [creatorName, setCreatorName] = useState("");
  const [creatorAvatar, setCreatorAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubValue, setScrubValue] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);

  useEffect(() => {
    if (!videoId) { setNotFound(true); setLoading(false); return; }
    Promise.all([getCachedVideos().catch(() => []), getCachedCreators().catch(() => [])])
      .then(([videos, creators]) => {
        const found = (Array.isArray(videos) ? videos : []).find((v: any) => String(v.id) === String(videoId)) as VideoItem | undefined;
        if (!found) { setNotFound(true); setLoading(false); return; }
        setVideo(found);
        const c = (Array.isArray(creators) ? creators : []).find((cr: any) =>
          String(cr.id) === String(found.creatorId)
          || (found.uploaderUserId && (String(cr.user_id || "") === String(found.uploaderUserId) || String(cr.ownerUserId || "") === String(found.uploaderUserId)))
        ) as CreatorItem | undefined;
        setCreatorName(c?.name || c?.display_name || "Trooflix Creator");
        setCreatorAvatar(c?.photoUrl || c?.avatar_url || "");
        setLoading(false);
      })
      .catch(() => { setNotFound(true); setLoading(false); });
  }, [videoId]);

  useEffect(() => {
    if (!videoId) return;
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: Number(videoId) }),
    }).catch(() => {});
  }, [videoId]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !scrubbing) setControlsVisible(false);
    }, 3500);
  }, [scrubbing]);

  const stopPlayback = useCallback(() => {
    const v = videoRef.current;
    if (v) {
      try { v.pause(); v.muted = true; v.removeAttribute("src"); v.load(); } catch {}
    }
    document.querySelectorAll<HTMLVideoElement>("video[data-short-player]").forEach((el) => {
      try { el.pause(); el.muted = true; } catch {}
    });
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    showControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      // Hard-stop audio/video when leaving the full-screen player.
      stopPlayback();
    };
  }, [showControls, stopPlayback]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
    showControls();
  }, [showControls]);

  const skip = useCallback((seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + seconds));
    showControls();
  }, [showControls]);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    showControls();
  }, [showControls]);

  const toggleFullscreen = useCallback(() => {
    const el = shellRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
    showControls();
  }, [showControls]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.key === " " || e.key === "k") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); skip(10); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); skip(-10); }
      else if (e.key === "m") { e.preventDefault(); toggleMute(); }
      else if (e.key === "f") { e.preventDefault(); toggleFullscreen(); }
      else if (e.key === "Escape") { stopPlayback(); router.back(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, skip, toggleMute, toggleFullscreen, stopPlayback, router]);

  const src = video?.videoUrl || video?.bitchuteUrl || "";
  const displayTime = scrubbing ? scrubValue : currentTime;
  const progressPct = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0;

  const handleScrubPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const t = pct * (duration || 0);
    setScrubValue(t);
    if (videoRef.current) videoRef.current.currentTime = t;
    setCurrentTime(t);
    showControls();
  };

  return (
    <div
      ref={shellRef}
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center select-none"
      onMouseMove={showControls}
      onTouchStart={showControls}
    >
      {/* Dim veil when controls are visible (Apple-style) */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-black/25 transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Top bar — title centered, Done on the left like Apple's full-screen player */}
      <div
        className={`absolute inset-x-0 top-0 z-20 flex items-center px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-8 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <button
          type="button"
          onClick={() => { stopPlayback(); router.back(); }}
          className="text-[16px] font-semibold text-[#0A84FF] active:opacity-60"
        >
          Done
        </button>
        <div className="pointer-events-none absolute inset-x-24 flex flex-col items-center">
          <p className="max-w-full truncate text-[13px] font-semibold text-white/90">{video?.title || ""}</p>
          <p className="max-w-full truncate text-[11px] text-white/55">{creatorName}</p>
        </div>
      </div>

      {buffering && !notFound && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <Loader2 size={44} className="animate-spin text-white/70" />
        </div>
      )}

      {/* Video */}
      {!notFound && src ? (
        <video
          ref={videoRef}
          src={src}
          poster={video?.posterUrl || video?.backdropUrl}
          playsInline
          autoPlay
          loop={false}
          className="h-full w-full object-contain bg-black cursor-pointer"
          style={{ WebkitTapHighlightColor: "transparent" }}
          onClick={showControls}
          onDoubleClick={toggleFullscreen}
          onPlay={() => { setPlaying(true); showControls(); }}
          onPause={() => { setPlaying(false); setControlsVisible(true); }}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onCanPlay={() => setBuffering(false)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (!scrubbing) setCurrentTime(v.currentTime);
            if (v.buffered.length > 0) {
              try { setBuffered(v.buffered.end(v.buffered.length - 1)); } catch {}
            }
          }}
        />
      ) : (
        <div className="text-center text-white/60 text-sm">
          {loading ? "Loading video…" : "Video not found."}
        </div>
      )}

      {/* Bottom Apple-style controls */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-14 bg-gradient-to-t from-black/85 via-black/40 to-transparent transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Time row */}
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium tabular-nums text-white/80">
          <span>{fmt(displayTime)}</span>
          <span>-{fmt(Math.max(0, duration - displayTime))}</span>
        </div>

        {/* Slim progress bar with buffered track + thumb */}
        <div
          className="group relative flex h-6 cursor-pointer items-center touch-none"
          onPointerDown={(e) => { setScrubbing(true); e.currentTarget.setPointerCapture(e.pointerId); handleScrubPointer(e); }}
          onPointerMove={(e) => { if (scrubbing) handleScrubPointer(e); }}
          onPointerUp={() => setScrubbing(false)}
          onPointerCancel={() => setScrubbing(false)}
          aria-label="Video progress"
        >
          <div className="relative h-[3px] w-full rounded-full bg-white/25 transition-all group-active:h-[5px]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${bufferedPct}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${progressPct}%` }} />
            <div
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_5px_rgba(0,0,0,0.5)] transition-transform group-active:scale-125"
              style={{ left: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Control row: rewind 10, play/pause, forward 10, volume, fullscreen */}
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => skip(-10)}
              aria-label="Rewind 10 seconds"
              className="relative flex h-11 w-11 items-center justify-center text-white active:opacity-60 transition"
            >
              <RotateCcw size={30} strokeWidth={1.6} />
              <span className="absolute mt-[2px] text-[10px] font-bold">10</span>
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className="flex h-14 w-14 items-center justify-center text-white active:opacity-60 transition"
            >
              {playing ? <Pause size={38} fill="currentColor" strokeWidth={1.2} /> : <Play size={38} fill="currentColor" strokeWidth={1.2} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => skip(10)}
              aria-label="Forward 10 seconds"
              className="relative flex h-11 w-11 items-center justify-center text-white active:opacity-60 transition"
            >
              <RotateCw size={30} strokeWidth={1.6} />
              <span className="absolute mt-[2px] text-[10px] font-bold">10</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="flex h-11 w-11 items-center justify-center text-white active:opacity-60 transition"
            >
              {muted ? <VolumeX size={24} strokeWidth={1.7} /> : <Volume2 size={24} strokeWidth={1.7} />}
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen(true)}
              aria-label="Comments"
              className="flex h-11 w-11 items-center justify-center text-white active:opacity-60 transition"
            >
              <MessageCircle size={24} strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </div>

      <CommentSheet
        videoId={commentsOpen ? Number(videoId) : null}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        caption={video ? { name: creatorName, avatar: creatorAvatar || null, text: video.description || video.title || "" } : undefined}
      />
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <WatchPlayerInner />
    </Suspense>
  );
}
