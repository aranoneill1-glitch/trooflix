"use client";

/**
 * DesktopHome
 * -----------
 * The lg+ home experience for Trooflix. Rendered only at desktop breakpoints
 * from src/app/page.tsx; the mobile home (InstagramHomeFeed) is untouched.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import ImageCarousel from "@/components/ImageCarousel";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Clapperboard,
  ExternalLink,
  Film,
  Headphones,
  History,
  Images,
  Info,
  Link2,
  Play,
  ShoppingBag,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import LikeButton from "@/components/LikeButton";
import SaveButton from "@/components/SaveButton";

type Props = {
  videos: any[];
  creators: any[];
  featuredVideos: any[];
  continueWatching?: any[];
  onVideoSelect: (video: any) => void;
};

function findCreator(video: any, creators: any[]) {
  if (!video) return null;
  return creators.find(
    (c: any) =>
      (video.creatorId && c.id === video.creatorId) ||
      (video.uploaderUserId && c.ownerUserId === video.uploaderUserId) ||
      (video.uploaderUserId && c.user_id === video.uploaderUserId)
  );
}

function creatorHref(creator: any) {
  const slug = creator?.slug || creator?.username;
  return slug ? `/profile/${slug}` : "#";
}

function creatorName(creator: any) {
  return creator?.name || creator?.display_name || creator?.username || "";
}

function timeAgo(dateString?: string) {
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

function ShelfHead({
  title,
  icon: Icon,
  href,
}: {
  title: string;
  icon: any;
  href?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between">
      <div className="flex items-center gap-2.5">
        <Icon size={20} strokeWidth={1.6} className="text-[#ff4d57]" />
        <h2 className="text-[22px] font-black tracking-tight text-white">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group flex items-center gap-1 text-[12px] font-semibold text-white/35 transition hover:text-white"
        >
          View all
          <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function VideoCard({
  video,
  creators,
  onSelect,
  onContextMenu,
  index,
  showRank,
  progress,
}: {
  video: any;
  creators: any[];
  onSelect: (v: any) => void;
  onContextMenu?: (e: React.MouseEvent, v: any) => void;
  index?: number;
  showRank?: boolean;
  progress?: number;
}) {
  const creator = findCreator(video, creators);
  const [preview, setPreview] = useState(false);
  const hoverTimer = useRef<number | null>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const canPreview = Boolean(video.videoUrl) && !String(video.videoUrl).includes(".m3u8");
  const isImage = String(video.type || "").toLowerCase() === "image" || (Array.isArray(video.images) && video.images.length > 0);

  const startHover = () => {
    if (!canPreview) return;
    hoverTimer.current = window.setTimeout(() => setPreview(true), 800);
  };
  const endHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    setPreview(false);
  };

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    if (preview) {
      el.muted = true;
      el.play().catch(() => {});
    } else {
      try {
        el.pause();
      } catch {}
    }
  }, [preview]);

  useEffect(
    () => () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    },
    []
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => { if (!isImage) onSelect(video); }}
      onContextMenu={(e) => {
        if (!onContextMenu) return;
        e.preventDefault();
        onContextMenu(e, video);
      }}
      onMouseEnter={startHover}
      onMouseLeave={endHover}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!isImage) onSelect(video);
        }
      }}
      className="group flex w-[280px] shrink-0 cursor-pointer flex-col text-left xl:w-[320px]"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#121216] shadow-[0_24px_50px_-30px_rgba(0,0,0,0.95)] ring-1 ring-white/[0.06] transition duration-500 group-hover:ring-white/20">
        {isImage ? (
          <ImageCarousel
            images={video.images || [video.posterUrl].filter(Boolean)}
            className="absolute inset-0 h-full w-full"
            showCounter
          />
        ) : video.posterUrl || video.backdropUrl ? (
          <img
            src={video.posterUrl || video.backdropUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.06] to-black" />
        )}
        {preview && canPreview && (
          <video
            ref={previewRef}
            src={video.videoUrl}
            muted
            loop
            playsInline
            preload="none"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/10 opacity-80 transition group-hover:opacity-100" />

        {typeof progress === "number" && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
            <div className="h-full bg-[#E53945]" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}

        {showRank && typeof index === "number" && (
          <span
            className="absolute left-3 top-2 text-[42px] font-black leading-none tracking-tighter text-white/90 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]"
            style={{ WebkitTextStroke: "1px rgba(255,255,255,0.35)" }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        )}

        <span className="absolute right-3 top-3 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white/80 backdrop-blur">
          {timeAgo(video.createdAt)}
        </span>

        <span className="absolute bottom-3 left-3 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          {isImage ? <Images size={16} /> : <Play size={16} fill="currentColor" className="translate-x-[1px]" />}
        </span>
      </div>

      <div className="mt-3 flex items-start gap-2.5">
        <Link
          href={creatorHref(creator)}
          onClick={(e) => e.stopPropagation()}
          className="mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10"
        >
          {creator?.photoUrl ? (
            <img src={creator.photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white/60">
              {(creatorName(creator) || "T")[0]}
            </span>
          )}
        </Link>
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-white/90 transition group-hover:text-white">
            {video.title}
          </h3>
          <p className="mt-0.5 truncate text-[12px] text-white/40">
            {creatorName(creator) || video.category || "Trooflix"}
          </p>
        </div>
      </div>
    </div>
  );
}

function ShortCard({ video }: { video: any }) {  return (
    <Link
      href={`/feed?reel=${video.id}`}
      className="group relative block h-[240px] w-[135px] shrink-0 overflow-hidden rounded-xl bg-[#121216] ring-1 ring-white/[0.06] transition hover:ring-white/20"
    >
      {video.posterUrl || video.backdropUrl ? (
        <img
          src={video.posterUrl || video.backdropUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.06] to-black" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/0 to-black/10" />
      <div className="absolute inset-x-0 bottom-0 p-2.5">
        <p className="line-clamp-2 text-[11px] font-semibold leading-tight text-white/90">{video.title}</p>
      </div>
      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
        <Play size={11} fill="currentColor" />
      </span>
    </Link>
  );
}

function SpotlightCard({
  video,
  creators,
  onSelect,
  compact = false,
}: {
  video: any;
  creators: any[];
  onSelect: (v: any) => void;
  compact?: boolean;
}) {
  const creator = findCreator(video, creators);
  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className={`group relative w-full overflow-hidden rounded-2xl text-left ring-1 ring-white/[0.07] transition hover:ring-white/20 ${
        compact ? "min-h-[170px]" : "min-h-[320px]"
      }`}
    >
      {(video.posterUrl || video.backdropUrl) && (
        <img
          src={video.backdropUrl || video.posterUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#ff8a91]">
          {video.category || "Spotlight"}
        </p>
        <h3
          className={`mt-1 line-clamp-2 font-black leading-tight text-white ${
            compact ? "text-[17px]" : "text-2xl xl:text-3xl"
          }`}
        >
          {video.title}
        </h3>
        <p className="mt-1.5 text-[11px] font-medium text-white/45">
          {creatorName(creator) || "Trooflix"}
        </p>
      </div>
      <span className="absolute right-4 top-4 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <Play size={14} fill="currentColor" className="translate-x-[1px]" />
      </span>
    </button>
  );
}

export default function DesktopHome({
  videos,
  creators,
  featuredVideos,
  continueWatching = [],
  onVideoSelect,
}: Props) {
  const router = useRouter();
  const [heroIndex, setHeroIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number; video: any } | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  // Close the right-click menu on any outside interaction.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const openContextMenu = useCallback((e: React.MouseEvent, video: any) => {
    const W = 244;
    const H = 286;
    setMenu({
      x: Math.min(e.clientX, window.innerWidth - W - 12),
      y: Math.min(e.clientY, window.innerHeight - H - 12),
      video,
    });
  }, []);

  const heroes = useMemo(() => {
    const seen = new Set();
    const pool = [...featuredVideos, ...videos].filter((v: any) => {
      if (!v || seen.has(v.id)) return false;
      seen.add(v.id);
      return Boolean(v.backdropUrl || v.posterUrl);
    });
    return pool.slice(0, 6);
  }, [featuredVideos, videos]);

  const latestVideos = useMemo(
    () =>
      videos
        .filter((v: any) => {
          const t = v.type?.toLowerCase();
          return (
            (v.videoUrl || v.bitchuteUrl) &&
            t !== "short" &&
            t !== "reel" &&
            t !== "tweet"
          );
        })
        .sort((a: any, b: any) => {
          const at = a.createdAt ? new Date(a.createdAt).getTime() : Number(a.id) || 0;
          const bt = b.createdAt ? new Date(b.createdAt).getTime() : Number(b.id) || 0;
          return bt - at;
        })
        .slice(0, 24),
    [videos]
  );

  const shortsVideos = useMemo(
    () =>
      videos
        .filter((v: any) => ["short", "reel"].includes(v.type?.toLowerCase()))
        .slice(0, 18),
    [videos]
  );

  const podcastVideos = useMemo(
    () => videos.filter((v: any) => v.type?.toLowerCase() === "podcast").slice(0, 10),
    [videos]
  );

  const documentaryVideos = useMemo(
    () => videos.filter((v: any) => v.type?.toLowerCase() === "documentary").slice(0, 10),
    [videos]
  );

  const hero = heroes[heroIndex % Math.max(heroes.length, 1)];
  const heroCreator = findCreator(hero, creators);
  const heroPreview = hero?.videoUrl || hero?.bitchuteUrl;

  useEffect(() => {
    setMuted(true);
    const el = heroVideoRef.current;
    if (el) {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {}
    }
  }, [hero?.id]);

  useEffect(() => {
    if (!heroPreview || !hovered) {
      setPreviewing(false);
      try {
        heroVideoRef.current?.pause();
      } catch {}
      return;
    }
    const el = heroVideoRef.current;
    if (!el) return;
    el.muted = muted;
    el.play()
      .then(() => setPreviewing(true))
      .catch(() => setPreviewing(false));
    return () => {
      try {
        el.pause();
      } catch {}
      setPreviewing(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroPreview, hovered, hero?.id]);

  useEffect(() => {
    if (heroes.length < 2 || hovered) return;
    const timer = window.setInterval(() => setHeroIndex((i) => (i + 1) % heroes.length), 9000);
    return () => window.clearInterval(timer);
  }, [heroes.length, hovered]);

  const playHero = useCallback(() => {
    if (!hero) return;
    onVideoSelect(hero);
  }, [hero, onVideoSelect]);

  const toggleHeroMute = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
    if (!next) el.play().catch(() => {});
  };

  if (!hero && !latestVideos.length) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-center">
        <Sparkles size={40} className="text-white/20" />
        <p className="text-lg font-bold text-white/60">Nothing to watch yet</p>
        <p className="text-sm text-white/30">New content will appear here as creators publish.</p>
      </div>
    );
  }

  return (
    <div className="relative pb-24">
      {/* ------------------------------- HERO ------------------------------- */}
      {hero && (
        <section
          aria-label="Featured"
          className="relative h-[min(82vh,760px)] min-h-[520px] w-full overflow-hidden"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <AnimatePresence mode="popLayout">
            <motion.div
              key={hero.id}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="absolute inset-0"
            >
              <img
                src={hero.backdropUrl || hero.posterUrl}
                alt=""
                className="h-full w-full object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>

          {heroPreview && (
            <video
              ref={heroVideoRef}
              key={`preview-${hero.id}`}
              src={heroPreview}
              muted={muted}
              playsInline
              loop
              preload="none"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${previewing ? "opacity-100" : "opacity-0"}`}
            />
          )}

          {/* cinematic gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/20 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/95 via-[#070709]/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#070709] to-transparent" />

          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto w-full max-w-[1600px] px-10 pb-14 xl:px-14">
              <motion.div
                key={`copy-${hero.id}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="max-w-2xl"
              >
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="flex items-center gap-1.5 rounded-full border border-[#E53945]/40 bg-[#E53945]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff8a91] backdrop-blur">
                    <Sparkles size={11} /> Featured
                  </span>
                  {hero.category && (
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      {hero.category}
                    </span>
                  )}
                </div>

                <h1 className="text-[44px] font-black leading-[0.95] tracking-[-0.045em] text-white drop-shadow-[0_18px_40px_rgba(0,0,0,0.7)] xl:text-[64px]">
                  {hero.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-white/55">
                  {heroCreator && (
                    <Link href={creatorHref(heroCreator)} className="transition hover:text-white">
                      {creatorName(heroCreator)}
                    </Link>
                  )}
                  {hero.year && (
                    <>
                      <span className="text-white/20">·</span>
                      <span>{hero.year}</span>
                    </>
                  )}
                  {hero.rating && (
                    <>
                      <span className="text-white/20">·</span>
                      <span className="rounded border border-white/20 px-1.5 py-px text-[10px] text-white/60">
                        {hero.rating}
                      </span>
                    </>
                  )}
                  {hero.duration && (
                    <>
                      <span className="text-white/20">·</span>
                      <span>{hero.duration}</span>
                    </>
                  )}
                  {hero.type && (
                    <>
                      <span className="text-white/20">·</span>
                      <span className="capitalize">{hero.type}</span>
                    </>
                  )}
                </div>

                {hero.description && (
                  <p className="mt-4 line-clamp-2 max-w-xl text-[14px] leading-relaxed text-white/55">
                    {hero.description}
                  </p>
                )}

                <div className="mt-7 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={playHero}
                    className="flex h-12 items-center gap-2.5 rounded-full bg-white px-7 text-[14px] font-bold text-black shadow-[0_18px_40px_-18px_rgba(255,255,255,0.5)] transition hover:bg-white/90 active:scale-[0.98]"
                  >
                    <Play size={18} fill="currentColor" /> Play now
                  </button>
                  <button
                    type="button"
                    onClick={playHero}
                    className="flex h-12 items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.08] px-6 text-[14px] font-semibold text-white backdrop-blur-md transition hover:bg-white/[0.14]"
                  >
                    <Info size={18} /> More info
                  </button>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md transition hover:bg-white/[0.14]">
                    <SaveButton videoId={hero.id} size={18} />
                  </div>
                  {heroPreview && (
                    <button
                      type="button"
                      onClick={toggleHeroMute}
                      aria-label={muted ? "Unmute preview" : "Mute preview"}
                      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 backdrop-blur-md transition hover:bg-white/[0.14] hover:text-white"
                    >
                      {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          </div>

          {/* slide indicators */}
          {heroes.length > 1 && (
            <div className="absolute bottom-14 right-10 flex items-center gap-2 xl:right-14">
              {heroes.map((h: any, i: number) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHeroIndex(i)}
                  aria-label={`Show featured ${i + 1}`}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === heroIndex % heroes.length ? "w-8 bg-[#E53945]" : "w-3 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ------------------------------ SHELVES ----------------------------- */}
      <div className="relative z-10 mx-auto w-full max-w-[1600px] space-y-12 px-10 pt-4 xl:px-14">
        {/* genre chips */}
        <section className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white/25">Browse</span>
          {[
            ["Documentaries", "documentaries"],
            ["Podcasts", "podcasts"],
            ["Films", "independent-films"],
            ["History", "history"],
            ["True Crime", "true-crime-justice"],
            ["Politics", "politics-geopolitics"],
            ["Science", "science-technology"],
            ["Comedy", "comedy"],
            ["Gaming", "gaming"],
          ].map(([label, slug]) => (
            <Link
              key={slug}
              href={`/search/${slug}`}
              className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[12px] font-semibold text-white/50 transition hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
            >
              {label}
            </Link>
          ))}
        </section>

        {/* creators strip */}
        {creators.length > 0 && (
          <section>
            <ShelfHead title="Creators" icon={Sparkles} href="/creators" />
            <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {creators.slice(0, 16).map((c: any) => (
                <Link key={c.id} href={creatorHref(c)} className="group flex w-[104px] shrink-0 flex-col items-center gap-2">
                  <div className="rounded-full bg-gradient-to-b from-white/30 to-white/5 p-[2px] transition group-hover:from-[#E53945] group-hover:to-orange-400">
                    <div className="h-[86px] w-[86px] overflow-hidden rounded-full bg-[#121216] ring-2 ring-[#070709]">
                      {c.photoUrl ? (
                        <img src={c.photoUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-lg font-bold text-white/60">
                          {(creatorName(c) || "T")[0]}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="w-full truncate text-center text-[12px] font-semibold text-white/55 transition group-hover:text-white">
                    {creatorName(c)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {continueWatching.length > 0 && (
          <section>
            <ShelfHead title="Continue Watching" icon={History} />
            <div className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {continueWatching.map((v: any) => {
                const progress =
                  v.progressSeconds && v.progressDuration
                    ? (v.progressSeconds / v.progressDuration) * 100
                    : 0;
                return (
                  <VideoCard
                    key={v.id}
                    video={v}
                    creators={creators}
                    onContextMenu={openContextMenu}
                    onSelect={onVideoSelect}
                    progress={progress}
                  />
                );
              })}
            </div>
          </section>
        )}

        {latestVideos.length > 0 && (
          <section>
            <ShelfHead title="Trending now" icon={Clapperboard} href="/search" />
            <div className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {latestVideos.slice(0, 12).map((v: any, i: number) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  creators={creators}
                  onSelect={onVideoSelect}
                  onContextMenu={openContextMenu}
                  index={i}
                  showRank
                />
              ))}
            </div>
          </section>
        )}

        {latestVideos.length > 12 && (
          <section>
            <ShelfHead title="Spotlight" icon={Sparkles} />
            <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
              <SpotlightCard video={latestVideos[12]} creators={creators} onSelect={onVideoSelect} />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                {latestVideos.slice(13, 15).map((v: any) => (
                  <SpotlightCard key={v.id} video={v} creators={creators} onSelect={onVideoSelect} compact />
                ))}
              </div>
            </div>
          </section>
        )}

        {shortsVideos.length > 0 && (
          <section>
            <ShelfHead title="Shorts" icon={Clapperboard} href="/feed" />
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {shortsVideos.map((v: any) => (
                <ShortCard key={v.id} video={v} />
              ))}
            </div>
          </section>
        )}

        {podcastVideos.length > 0 && (
          <section>
            <ShelfHead title="Podcasts" icon={Headphones} href="/search" />
            <div className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {podcastVideos.map((v: any) => (
                <VideoCard key={v.id} video={v} creators={creators} onSelect={onVideoSelect} onContextMenu={openContextMenu} />
              ))}
            </div>
          </section>
        )}

        {documentaryVideos.length > 0 && (
          <section>
            <ShelfHead title="Documentaries" icon={Film} href="/search" />
            <div className="flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {documentaryVideos.map((v: any) => (
                <VideoCard key={v.id} video={v} creators={creators} onSelect={onVideoSelect} onContextMenu={openContextMenu} />
              ))}
            </div>
          </section>
        )}

        {/* store banner */}
        <section>
          <ShelfHead title="The Store" icon={ShoppingBag} href="/merchandise" />
          <Link
            href="/merchandise"
            className="group relative block aspect-[21/7] w-full overflow-hidden rounded-2xl ring-1 ring-white/10"
          >
            <img
              src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=2000&auto=format&fit=crop"
              alt="Creator merchandise and apparel"
              className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-black/10" />
            <div className="absolute inset-y-0 left-10 flex max-w-md flex-col justify-center xl:left-14">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/50">Merch · Opportunities · Drops</p>
              <h3 className="mt-2 text-3xl font-black tracking-tight text-white">
                Wear the story.
              </h3>
              <p className="mt-2 text-sm text-white/55">
                Exclusive merchandise and books straight from your favourite creators.
              </p>
              <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-black transition group-hover:gap-3">
                Explore the store <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        </section>

        {/* Footer */}
        <footer className="!mt-16 border-t border-white/[0.06] pb-4 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#ff5a64] to-[#c1121f]">
                <Play size={11} fill="white" className="text-white translate-x-[0.5px]" />
              </span>
              <span className="text-[14px] font-black tracking-[-0.04em] text-white">
                TROO<span className="text-[#ff4d57]">FLIX</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/20">
                Desktop
              </span>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-medium text-white/30">
              <Link href="/guide" className="transition hover:text-white">About</Link>
              <Link href="/guide" className="transition hover:text-white">Guide</Link>
              <Link href="/creator-dashboard" className="transition hover:text-white">Creator Studio</Link>
              <Link href="/merchandise" className="transition hover:text-white">Marketplace</Link>
              <Link href="/upgrade" className="transition hover:text-white">Plans</Link>
              <Link href="/terms" className="transition hover:text-white">Terms</Link>
            </nav>
            <p className="text-[10px] text-white/20">
              © {new Date().getFullYear()} Trooflix. All rights reserved.
            </p>
          </div>
        </footer>
      </div>

      {/* Right-click menu */}
      {menu && (
        <div
          className="fixed z-[300] w-[244px] overflow-hidden rounded-xl border border-white/10 bg-[#121216]/95 py-1.5 text-[12.5px] text-white/75 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          style={{ left: menu.x, top: menu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              onVideoSelect(menu.video);
              setMenu(null);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.06] hover:text-white"
          >
            <Play size={14} /> Play
          </button>
          <button
            onClick={() => {
              router.push(`/feed?reel=${menu.video.id}&muted=0&playing=1`);
              setMenu(null);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.06] hover:text-white"
          >
            <ExternalLink size={14} /> Open in feed
          </button>
          {findCreator(menu.video, creators) && (
            <button
              onClick={() => {
                router.push(creatorHref(findCreator(menu.video, creators)));
                setMenu(null);
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.06] hover:text-white"
            >
              <User size={14} /> Go to creator
            </button>
          )}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`${window.location.origin}/feed?reel=${menu.video.id}`);
                toast.success("Link copied");
              } catch {
                toast.error("Couldn't copy link");
              }
              setMenu(null);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.06] hover:text-white"
          >
            <Link2 size={14} /> Copy link
          </button>
          <div className="my-1 h-px bg-white/[0.07]" />
          <div className="flex items-center gap-2.5 px-3 py-1.5">
            <SaveButton videoId={menu.video.id} size={14} />
            <span>My list</span>
          </div>
          <div className="flex items-center gap-2.5 px-3 py-1.5">
            <LikeButton videoId={menu.video.id} size={14} showCount={false} />
            <span>Like</span>
          </div>
        </div>
      )}
    </div>
  );
}
