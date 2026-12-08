"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Eye,
  Film,
  Heart,
  Package,
  Play,
  Plus,
  Radio,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";

function compact(n: number) {
  if (!n || n < 0) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
}

const card = "rounded-2xl border border-white/[0.06] bg-white/[0.025]";

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className={`${card} p-4 transition hover:border-white/[0.12] hover:bg-white/[0.04]`}>
      <div className="flex items-center gap-2 text-white/35">
        <Icon size={13} />
        <span className="text-[9.5px] font-bold uppercase tracking-[0.16em]">{label}</span>
      </div>
      <p className="mt-2 text-[24px] font-black leading-none tracking-tight text-white">{value}</p>
    </div>
  );
}

export default function StudioHome({
  displayName,
  username,
  avatarUrl,
  verificationTick,
  followerCount,
  subscriberCount,
  videos,
  creatorToolsUnlocked,
}: {
  displayName: string;
  username?: string;
  avatarUrl?: string;
  verificationTick?: string;
  followerCount: number;
  subscriberCount: number;
  videos: any[];
  creatorToolsUnlocked?: boolean;
}) {
  const totalViews = videos.reduce((sum, v) => sum + Number(v.views || 0), 0);
  const latest = videos.slice(0, 4);
  const firstName = (displayName || "Creator").split(" ")[0];

  const quick = [
    { label: "Upload", href: "/creator-dashboard/upload", icon: Plus },
    { label: "Go live", href: "/creator-dashboard/live", icon: Radio },
    { label: "Content", href: "/creator-dashboard/manage-content", icon: Film },
    { label: "Shop", href: "/creator-dashboard/shop", icon: ShoppingBag },
    { label: "Orders", href: "/creator-dashboard/orders", icon: Package },
    { label: "Analytics", href: "/creator-dashboard/analytics", icon: BarChart3 },
  ];

  return (
    <div className="animate-in fade-in duration-300 pb-10">
      {/* Greeting */}
      <div className="mb-6 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#E53945]">Creator Studio</p>
          <h1 className="mt-1.5 truncate text-[30px] font-black leading-none tracking-[-0.03em] lg:text-[38px]">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 text-[13px] text-white/40">Here&apos;s how things are going today.</p>
        </div>
        <Link
          href="/creator-dashboard/upload"
          className="hidden shrink-0 items-center gap-1.5 rounded-full bg-[#E53945] px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#d12e39] sm:flex"
        >
          <Plus size={14} /> Upload
        </Link>
      </div>

      {/* Hero */}
      <div className="relative mb-3 overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#1d0a0d] via-[#101013] to-[#0a0a0c] p-5 lg:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#E53945]/20 blur-[70px]" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-white/15 lg:h-20 lg:w-20">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white/10 text-xl font-black text-white/60">
                {(displayName || "T")[0]}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-[20px] font-black leading-tight text-white lg:text-[24px]">{displayName}</p>
              {verificationTick && verificationTick !== "none" && <VerifiedBadge size={16} variant={verificationTick as any} />}
            </div>
            {username && <p className="text-[12px] text-white/40">@{username}</p>}
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link
              href="/creator-dashboard/upload"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-bold text-black transition hover:bg-white/90 sm:flex-none"
            >
              <Plus size={14} /> Upload
            </Link>
            <Link
              href="/creator-dashboard/live"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-white/[0.12] sm:flex-none"
            >
              <Radio size={14} /> Go live
            </Link>
          </div>
        </div>
        {!creatorToolsUnlocked && (
          <Link href="/upgrade" className="relative mt-4 flex items-center gap-2 rounded-xl border border-[#E53945]/25 bg-[#E53945]/[0.08] px-3.5 py-2.5 text-[11.5px] font-semibold text-[#ff8a91]">
            <SparkIcon /> Unlock creator tools - Go Live, Shop and Premium
            <ArrowUpRight size={13} className="ml-auto" />
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="mb-6 mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat icon={Users} label="Followers" value={compact(followerCount)} />
        <Stat icon={Heart} label="Subscribers" value={compact(subscriberCount)} />
        <Stat icon={Film} label="Posts" value={compact(videos.length)} />
        <Stat icon={Eye} label="Total views" value={compact(totalViews)} />
      </div>

      {/* Quick actions */}
      <div className="mb-7 grid grid-cols-3 gap-2.5 lg:grid-cols-6">
        {quick.map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.href}
              href={q.href}
              className={`${card} group flex flex-col items-center gap-2 px-2 py-3.5 transition hover:border-white/[0.14] hover:bg-white/[0.05]`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition group-hover:bg-[#E53945]/15 group-hover:text-[#ff8a91]">
                <Icon size={16} />
              </span>
              <span className="text-[10.5px] font-semibold text-white/60 transition group-hover:text-white">{q.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Latest content */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-black text-white">Latest content</h2>
          <Link href="/creator-dashboard/manage-content" className="flex items-center gap-1 text-[11.5px] font-semibold text-white/35 transition hover:text-white">
            Manage all <ArrowUpRight size={12} />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className={`${card} flex flex-col items-center gap-2 px-6 py-12 text-center`}>
            <Film size={24} className="text-white/20" />
            <p className="text-[13px] font-semibold text-white/50">No content yet</p>
            <p className="max-w-xs text-[11.5px] text-white/30">Upload your first video, podcast or short and it will show up here.</p>
            <Link href="/creator-dashboard/upload" className="mt-2 rounded-full bg-white/[0.08] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-white/[0.14]">
              Upload content
            </Link>
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {latest.map((v) => (
              <Link
                key={v.id}
                href={`/feed?reel=${v.id}&muted=0&playing=1`}
                className={`${card} group flex items-center gap-3 p-2.5 transition hover:border-white/[0.12] hover:bg-white/[0.04]`}
              >
                <div className="relative aspect-video w-[92px] shrink-0 overflow-hidden rounded-xl bg-white/[0.04]">
                  {(v.posterUrl || v.backdropUrl) && (
                    <img src={v.posterUrl || v.backdropUrl} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                    <Play size={18} fill="white" className="text-white" />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-white/85">{v.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/30">
                    <Eye size={10} /> {compact(Number(v.views || 0))} views
                    {v.type && <><span>·</span><span className="capitalize">{v.type}</span></>}
                  </p>
                </div>
                <ArrowUpRight size={13} className="shrink-0 text-white/15 transition group-hover:text-white/50" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer shortcuts */}
      <div className="mt-7 flex flex-wrap gap-2">
        {[
          { label: "Studio settings", href: "/creator-dashboard/settings", icon: Settings },
          { label: "TrooBank", href: "/wallet", icon: BarChart3 },
          { label: "Collaborate", href: "/collaborate", icon: Users },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href} className="flex items-center gap-1.5 rounded-full border border-white/[0.08] px-3.5 py-2 text-[11px] font-semibold text-white/40 transition hover:border-white/20 hover:text-white">
              <Icon size={12} /> {s.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SparkIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" fill="currentColor" />
      <path d="M18.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z" fill="currentColor" opacity="0.7" />
    </svg>
  );
}
