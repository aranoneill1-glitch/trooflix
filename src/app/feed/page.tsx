"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCachedVideos, getCachedCreators, getCachedUser } from "@/lib/cache";

type Video = {
  id: number;
  title?: string;
  description?: string;
  category?: string;
  type?: string;
  videoUrl?: string;
  bitchuteUrl?: string;
  posterUrl?: string;
  backdropUrl?: string;
  creatorId?: number | null;
  uploaderUserId?: string | null;
};

type Creator = {
  id: number;
  name?: string;
  display_name?: string;
  slug?: string;
  photoUrl?: string;
  avatar_url?: string;
  user_id?: string;
  ownerUserId?: string;
};

export default function ReelsPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedReelId = params.get("reel");
    const requestedCreatorUserId = params.get("creator_user_id");
    const requestedCreatorId = params.get("creator_id");

    Promise.all([
      getCachedVideos().catch(() => []),
      getCachedCreators().catch(() => []),
    ]).then(([vData, cData]) => {
      const all = Array.isArray(vData) ? vData : [];
      const reels = all.filter((v: any) => {
        const t = String(v.type || "").toLowerCase();
        const isReel = t === "short" || t === "reel";
        const isRequested = requestedReelId && String(v.id) === requestedReelId;
        if (!isReel && !isRequested) return false;
        if (!requestedCreatorUserId && !requestedCreatorId) return true;
        const matchesUser = requestedCreatorUserId && String(v.uploaderUserId || "") === requestedCreatorUserId;
        const matchesCreator = requestedCreatorId && String(v.creatorId || "") === requestedCreatorId;
        return Boolean(matchesUser || matchesCreator);
      }).sort((a: any, b: any) => b.id - a.id);

      const requestedIndex = requestedReelId ? reels.findIndex((v: any) => String(v.id) === requestedReelId) : -1;
      const ordered = requestedIndex > 0
        ? [reels[requestedIndex], ...reels.slice(0, requestedIndex), ...reels.slice(requestedIndex + 1)]
        : reels;

      setVideos(ordered);
      setCreators(Array.isArray(cData) ? cData : []);

      // Any long-form video opened via ?reel=<id> belongs in the /watch player,
      // not the Reels player. Shorts/reels stay here.
      if (requestedReelId) {
        const requested = all.find((v: any) => String(v.id) === requestedReelId);
        const t = String(requested?.type || "").toLowerCase();
        if (requested && t !== "short" && t !== "reel") {
          window.location.replace(`/watch?v=${encodeURIComponent(requestedReelId)}`);
          return;
        }
      }

      if (ordered[0]) setActiveId(ordered[0].id);
      setLoaded(true);

      if (requestedIndex > 0 && containerRef.current) {
        setTimeout(() => {
          containerRef.current?.scrollTo({ top: requestedIndex * window.innerHeight, behavior: "instant" as ScrollBehavior });
        }, 60);
      }
    }).catch(() => setLoaded(true));
  }, []);

  // Play only the reel currently in the viewport.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = Number((entry.target as HTMLElement).dataset.reelId);
          const video = videoRefs.current.get(id);
          if (!video) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setActiveId(id);
            video.muted = false;
            video.play().catch(() => {
              video.muted = true;
              video.play().catch(() => {});
            });
          } else {
            video.pause();
            try { video.currentTime = 0; } catch {}
          }
        });
      },
      { root: el, threshold: [0, 0.6, 1] }
    );
    el.querySelectorAll<HTMLElement>("[data-reel-id]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [videos]);

  // Record a view when a reel becomes active.
  useEffect(() => {
    if (!activeId) return;
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: activeId }),
    }).catch(() => {});
    getCachedUser().catch(() => {});
  }, [activeId]);

  const creatorFor = (v: Video) => {
    const c = creators.find((c: any) => String(c.id) === String(v.creatorId))
      || creators.find((c: any) => v.uploaderUserId && (String(c.user_id || "") === String(v.uploaderUserId) || String(c.ownerUserId || "") === String(v.uploaderUserId)));
    const name = c?.name || c?.display_name || "Trooflix Creator";
    const photo = c?.photoUrl || c?.avatar_url || "";
    return { name, photo };
  };

  return (
    <main className="fixed inset-0 z-[50] bg-black">
      {/* Back arrow to Home */}
      <Link
        href="/"
        aria-label="Back to Home"
        className="fixed left-4 top-[calc(env(safe-area-inset-top)+12px)] z-[60] flex h-9 w-9 items-center justify-center text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] active:opacity-60"
      >
        <ArrowLeft size={24} strokeWidth={2.5} />
      </Link>

      {/* Full-screen vertical snap scroller */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide bg-black"
        style={{ WebkitOverflowScrolling: "touch", overscrollBehaviorY: "contain" }}
      >
        {videos.map((video) => {
          const { name, photo } = creatorFor(video);
          const src = video.videoUrl || video.bitchuteUrl || "";
          return (
            <section
              key={video.id}
              data-reel-id={video.id}
              className="relative h-[100dvh] w-full shrink-0 snap-start snap-always overflow-hidden bg-black"
            >
              <video
                ref={(el) => { if (el) videoRefs.current.set(video.id, el); else videoRefs.current.delete(video.id); }}
                src={src || undefined}
                poster={video.posterUrl || video.backdropUrl}
                loop
                playsInline
                muted
                preload={Math.abs((activeId ?? video.id) - video.id) <= 1 ? "auto" : "metadata"}
                className="h-full w-full object-cover"
              />

              {/* Only creator avatar, name, and description */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white/15 ring-1 ring-white/25">
                    {photo ? (
                      <img src={photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[12px] font-bold text-white/80">
                        {(name || "T")[0]}
                      </span>
                    )}
                  </div>
                  <span className="truncate text-[14px] font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">{name}</span>
                </div>
                <p className="mt-2 line-clamp-3 text-[13px] leading-snug text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  {video.description || video.title || ""}
                </p>
              </div>
            </section>
          );
        })}

        {loaded && videos.length === 0 && (
          <div className="h-[100dvh] flex flex-col items-center justify-center text-white/50 text-sm">
            No reels yet.
          </div>
        )}
      </div>
    </main>
  );
}
