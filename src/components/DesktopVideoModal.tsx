"use client";

/**
 * DesktopVideoModal
 * -----------------
 * A theater-style video overlay for desktop: big player, metadata, actions,
 * related titles and a live comments rail. Opened globally via the
 * `open-desktop-video` window event (see DesktopShell).
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
  ExternalLink,
  Gift,
  Link2,
  MessageSquare,
  Play,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Comments from "@/components/Comments";
import LikeButton from "@/components/LikeButton";
import SaveButton from "@/components/SaveButton";
import { getCachedCreators, getCachedVideos, getSyncCachedCreators, getSyncCachedVideos } from "@/lib/cache";

function findCreator(video: any, creators: any[]) {
  if (!video) return null;
  return creators.find(
    (c: any) =>
      (video.creatorId && c.id === video.creatorId) ||
      (video.uploaderUserId && c.ownerUserId === video.uploaderUserId) ||
      (video.uploaderUserId && c.user_id === video.uploaderUserId)
  );
}

function TheaterPlayer({ src, poster, title }: { src?: string; poster?: string; title?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    setFailed(false);
    let hls: any = null;
    let cancelled = false;

    const isHls = /\.m3u8(\?|$)/i.test(src) || src.includes("application/x-mpegURL");
    if (isHls && !el.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled || !ref.current || !Hls.isSupported()) return;
          hls = new Hls();
          hls.loadSource(src);
          hls.attachMedia(ref.current);
          hls.on(Hls.Events.ERROR, (_e: any, data: any) => {
            if (data?.fatal) setFailed(true);
          });
        })
        .catch(() => setFailed(true));
    } else {
      el.src = src;
    }

    return () => {
      cancelled = true;
      if (hls) hls.destroy();
    };
  }, [src]);

  if (!src || failed) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-black">
        {poster && <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
        <div className="relative z-10 flex flex-col items-center gap-2 text-white/60">
          <Play size={30} />
          <p className="text-sm font-semibold">{failed ? "This video couldn't load here." : "No video source."}</p>
          <Link href="/feed" className="mt-1 rounded-full bg-white px-5 py-2 text-xs font-bold text-black">
            Open the feed
          </Link>
        </div>
      </div>
    );
  }

  return (
    <video
      ref={ref}
      poster={poster}
      controls
      autoPlay
      playsInline
      title={title}
      onError={() => setFailed(true)}
      className="aspect-video w-full bg-black object-contain"
    />
  );
}

function MiniCard({ video, onSelect }: { video: any; onSelect: (v: any) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group flex w-[220px] shrink-0 flex-col text-left"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#141418] ring-1 ring-white/[0.06] transition group-hover:ring-white/20">
        {(video.posterUrl || video.backdropUrl) && (
          <img
            src={video.posterUrl || video.backdropUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]"
          />
        )}
        <span className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
          <Play size={11} fill="currentColor" />
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-[12px] font-semibold leading-snug text-white/70 transition group-hover:text-white">
        {video.title}
      </p>
    </button>
  );
}

export default function DesktopVideoModal({ video, onClose }: { video: any; onClose: () => void }) {
  const [active, setActive] = useState<any>(video);
  const [videos, setVideos] = useState<any[]>([]);
  const [creators, setCreators] = useState<any[]>([]);

  useEffect(() => setActive(video), [video]);

  useEffect(() => {
    setVideos(getSyncCachedVideos() || []);
    setCreators(getSyncCachedCreators() || []);
    getCachedVideos().then((v) => setVideos(Array.isArray(v) ? v : [])).catch(() => {});
    getCachedCreators().then((c) => setCreators(Array.isArray(c) ? c : [])).catch(() => {});
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const creator = findCreator(active, creators);
  const creatorSlug = creator?.slug || creator?.username;
  const src = active?.videoUrl || active?.bitchuteUrl;

  const related = useMemo(() => {
    if (!active) return [];
    const sameCategory = videos.filter(
      (v: any) => v.id !== active.id && v.category && v.category === active.category
    );
    const others = videos.filter(
      (v: any) => v.id !== active.id && !sameCategory.some((s: any) => s.id === v.id)
    );
    return [...sameCategory, ...others].slice(0, 12);
  }, [videos, active]);

  const share = async () => {
    const url = `${window.location.origin}/feed?reel=${active.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const tip = () => {
    const creatorId = active.creatorId || active.uploaderUserId;
    if (!creatorId) return toast.error("This creator can't receive tips yet");
    window.dispatchEvent(new CustomEvent("open-tip-modal", { detail: { creatorId, videoId: active.id } }));
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[450] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.99 }}
        transition={{ type: "spring", damping: 30, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[min(92vh,960px)] w-[min(96vw,1500px)] flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0a0a0d] text-white shadow-[0_60px_160px_-30px_rgba(0,0,0,0.95)]"
      >
        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Main column */}
          <div className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            <div className="relative bg-black">
              <TheaterPlayer key={active?.id} src={src} poster={active?.backdropUrl || active?.posterUrl} title={active?.title} />
            </div>

            <div className="px-6 pb-10 pt-5 xl:px-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h1 className="text-[26px] font-black leading-tight tracking-tight text-white">
                    {active?.title}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-white/45">
                    {creatorSlug && (
                      <Link href={`/profile/${creatorSlug}`} className="flex items-center gap-2 transition hover:text-white">
                        <span className="h-6 w-6 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                          {creator?.photoUrl ? (
                            <img src={creator.photoUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white/60">
                              {(creator?.name || "T")[0]}
                            </span>
                          )}
                        </span>
                        <span className="font-semibold text-white/80">
                          {creator?.name || creator?.username || "Trooflix"}
                        </span>
                      </Link>
                    )}
                    {active?.category && <><span className="text-white/15">·</span><span>{active.category}</span></>}
                    {active?.year && <><span className="text-white/15">·</span><span>{active.year}</span></>}
                    {active?.rating && (
                      <span className="rounded border border-white/15 px-1.5 py-px text-[10px]">{active.rating}</span>
                    )}
                    {active?.duration && <><span className="text-white/15">·</span><span>{active.duration}</span></>}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5">
                    <LikeButton videoId={active?.id} size={17} showCount />
                  </div>
                  <div className="flex h-10 items-center rounded-full border border-white/10 bg-white/[0.05] px-3.5">
                    <SaveButton videoId={active?.id} variant="icon" size={17} />
                  </div>
                  <button
                    type="button"
                    onClick={share}
                    className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-[12px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
                  >
                    <Link2 size={15} /> Share
                  </button>
                  <button
                    type="button"
                    onClick={tip}
                    className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-[12px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
                  >
                    <Gift size={15} /> Tip
                  </button>
                  <Link
                    href={`/feed?reel=${active?.id}&muted=0&playing=1`}
                    className="flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[12px] font-bold text-black transition hover:bg-white/90"
                  >
                    <ExternalLink size={14} /> Feed
                  </Link>
                </div>
              </div>

              {active?.description && (
                <p className="mt-4 max-w-3xl whitespace-pre-line text-[13.5px] leading-relaxed text-white/50">
                  {active.description}
                </p>
              )}

              {related.length > 0 && (
                <div className="mt-8">
                  <h2 className="mb-3 text-[15px] font-black tracking-tight text-white">More like this</h2>
                  <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {related.map((v: any) => (
                      <MiniCard key={v.id} video={v} onSelect={setActive} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Comments column */}
          <aside className="hidden min-h-0 flex-col border-l border-white/[0.07] bg-[#08080a] lg:flex">
            <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.07] px-5 py-4">
              <MessageSquare size={16} className="text-[#ff4d57]" />
              <h2 className="text-[13px] font-bold text-white">Comments</h2>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4">
              {active?.id && <Comments videoId={active.id} />}
            </div>
          </aside>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 backdrop-blur transition hover:bg-black/80 hover:text-white"
        >
          <X size={16} />
        </button>
      </motion.div>
    </motion.div>,
    document.body
  );
}
