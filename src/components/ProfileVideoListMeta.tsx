"use client";
import { useEffect, useState } from "react";
import { Heart, MessageCircle, Coins, Repeat2, Eye } from "lucide-react";

function formatCount(n: number): string {
  if (!n || n < 1000) return String(n || 0);
  if (n < 1000000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1).replace(/\.0$/, "") + "K";
  return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
}

/** Row 1: title. Row 2: likes · comments · tips · reshares · views. Keeps image; layout-only. */
function ProfileVideoListMeta({ video }: { video: any }) {
  const [counts, setCounts] = useState({ likes: 0, comments: 0, tips: 0, reshares: 0 });
  useEffect(() => {
    let cancelled = false;
    const id = video.id;
    Promise.all([
      fetch("/api/like-counts").then(r => r.json()).catch(() => null),
      fetch("/api/comment-counts").then(r => r.json()).catch(() => null),
      fetch(`/api/tips/counts?videoIds=${encodeURIComponent(String(id))}`).then(r => r.json()).catch(() => null),
      fetch(`/api/reposts?post_ids=${encodeURIComponent(String(id))}`).then(r => r.json()).catch(() => null),
    ]).then(([likes, comments, tips, reposts]) => {
      if (cancelled) return;
      setCounts({
        likes: Number(likes?.counts?.[id] ?? likes?.counts?.[String(id)] ?? 0) || 0,
        comments: Number(comments?.counts?.[id] ?? comments?.counts?.[String(id)] ?? 0) || 0,
        tips: Number(tips?.videos?.[id] ?? tips?.videos?.[String(id)] ?? 0) || 0,
        reshares: Number(reposts?.counts?.[id] ?? reposts?.counts?.[String(id)] ?? 0) || 0,
      });
    });
    return () => { cancelled = true; };
  }, [video.id]);

  const views = Number(video.views ?? video.viewCount ?? video.view_count ?? 0) || 0;
  const rawType = String(video.type || "").trim();
  const typeLabel = rawType
    ? rawType.split(/[_-]+/).map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
    : "";
  const category = String(video.category || "").trim();

  return (
    <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5">
      {/* Row 1: title */}
      <div className="text-[15px] font-extrabold text-white leading-snug line-clamp-2">{video.title}</div>
      {/* Row 2: video type + category */}
      {(typeLabel || category) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-white/55">
          {typeLabel && <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-white/75">{typeLabel}</span>}
          {category && <span className="truncate">{category}</span>}
        </div>
      )}
      {/* Row 3: counts */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-white/85">
        <span className="inline-flex items-center gap-1" title="Likes"><Heart size={14} className="text-white/70" />{formatCount(counts.likes)}</span>
        <span className="inline-flex items-center gap-1" title="Comments"><MessageCircle size={14} className="text-white/70" />{formatCount(counts.comments)}</span>
        <span className="inline-flex items-center gap-1" title="Tips"><Coins size={14} className="text-white/70" />{formatCount(counts.tips)}</span>
        <span className="inline-flex items-center gap-1" title="Reshares"><Repeat2 size={14} className="text-white/70" />{formatCount(counts.reshares)}</span>
        <span className="inline-flex items-center gap-1" title="Views"><Eye size={14} className="text-white/70" />{formatCount(views)}</span>
      </div>
    </div>
  );
}

export default ProfileVideoListMeta;
