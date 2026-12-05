"use client";

/**
 * CommandPalette
 * --------------
 * Desktop-only ⌘K launcher. Searches pages, videos and creators.
 * Videos open the global desktop theater overlay instead of the mobile feed.
 */

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Clapperboard,
  Compass,
  Home,
  MessageCircle,
  Mic2,
  Play,
  Radio,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import { getCachedCreators, getCachedVideos, getSyncCachedCreators, getSyncCachedVideos } from "@/lib/cache";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const PAGES = [
  { label: "Home", href: "/", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Shorts & Feed", href: "/feed", icon: Play },
  { label: "Creators", href: "/creators", icon: Mic2 },
  { label: "Marketplace", href: "/merchandise", icon: ShoppingBag },
  { label: "Books", href: "/books", icon: BookOpen },
  { label: "My List", href: "/my-list", icon: Star },
  { label: "Dashboard", href: "/dashboard", icon: Compass },
  { label: "Messages", href: "/messages", icon: MessageCircle },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "Creator Studio", href: "/creator-dashboard", icon: Sparkles },
  { label: "Upload", href: "/creator-dashboard/upload", icon: Upload },
  { label: "Go Live", href: "/creator-dashboard/live", icon: Radio },
];

function creatorSlug(c: any) {
  return c?.slug || c?.username;
}

export default function CommandPalette({ open, onOpenChange }: Props) {
  const router = useRouter();
  const [videos, setVideos] = useState<any[]>([]);
  const [creators, setCreators] = useState<any[]>([]);

  useEffect(() => {
    if (!open) return;
    setVideos(getSyncCachedVideos() || []);
    setCreators(getSyncCachedCreators() || []);
    getCachedVideos().then((v) => setVideos(Array.isArray(v) ? v : [])).catch(() => {});
    getCachedCreators().then((c) => setCreators(Array.isArray(c) ? c : [])).catch(() => {});
  }, [open]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href as any);
  };

  const openVideo = (video: any) => {
    onOpenChange(false);
    window.dispatchEvent(new CustomEvent("open-desktop-video", { detail: { video } }));
  };

  const topVideos = videos.slice(0, 40);
  const topCreators = creators.slice(0, 30);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Global search"
      overlayClassName="fixed inset-0 z-[500] bg-black/70 backdrop-blur-sm"
      contentClassName="fixed left-1/2 top-[12vh] z-[501] w-[min(92vw,680px)] -translate-x-1/2 outline-none"
      className="overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0b0b0e]/95 text-white shadow-[0_50px_140px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
    >
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-5">
        <Search size={17} className="shrink-0 text-white/35" />
        <Command.Input
          placeholder="Search videos, creators, pages…"
          className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/30 outline-none"
        />
        <kbd className="shrink-0 rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-white/35">
          ESC
        </kbd>
      </div>

      <Command.List className="max-h-[min(60vh,480px)] overflow-y-auto overscroll-contain p-2">
        <Command.Empty className="py-10 text-center text-sm text-white/35">
          Nothing found. Try a video title, creator or page.
        </Command.Empty>

        <Command.Group
          heading="Pages"
          className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.2em] [&_[cmdk-group-heading]]:text-white/25"
        >
          {PAGES.map((page) => {
            const Icon = page.icon;
            return (
              <Command.Item
                key={page.href}
                value={`page ${page.label}`}
                onSelect={() => go(page.href)}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-white/60 aria-selected:bg-white/[0.08] aria-selected:text-white"
              >
                <Icon size={16} className="text-white/35" />
                {page.label}
              </Command.Item>
            );
          })}
        </Command.Group>

        {topCreators.length > 0 && (
          <Command.Group
            heading="Creators"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-4 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.2em] [&_[cmdk-group-heading]]:text-white/25"
          >
            {topCreators.map((c) => {
              const slug = creatorSlug(c);
              if (!slug) return null;
              return (
                <Command.Item
                  key={`creator-${c.id}`}
                  value={`creator ${c.name || ""} ${slug}`}
                  onSelect={() => go(`/profile/${slug}`)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-white/60 aria-selected:bg-white/[0.08] aria-selected:text-white"
                >
                  <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-white/10">
                    {c.photoUrl ? (
                      <img src={c.photoUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white/60">
                        {(c.name || slug)[0]}
                      </span>
                    )}
                  </span>
                  <span className="truncate">{c.name || slug}</span>
                  <span className="ml-auto shrink-0 text-[11px] text-white/25">@{slug}</span>
                </Command.Item>
              );
            })}
          </Command.Group>
        )}

        {topVideos.length > 0 && (
          <Command.Group
            heading="Videos"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-4 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.2em] [&_[cmdk-group-heading]]:text-white/25"
          >
            {topVideos.map((v) => (
              <Command.Item
                key={`video-${v.id}`}
                value={`video ${v.title || ""} ${v.category || ""}`}
                onSelect={() => openVideo(v)}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium text-white/60 aria-selected:bg-white/[0.08] aria-selected:text-white"
              >
                <span className="relative h-9 w-14 shrink-0 overflow-hidden rounded-md bg-white/10">
                  {v.posterUrl || v.backdropUrl ? (
                    <img src={v.posterUrl || v.backdropUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center">
                      <Clapperboard size={14} className="text-white/30" />
                    </span>
                  )}
                </span>
                <span className="truncate">{v.title}</span>
                {v.category && <span className="ml-auto shrink-0 text-[11px] text-white/25">{v.category}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>

      <div className="flex items-center gap-4 border-t border-white/[0.08] px-4 py-2.5 text-[10px] font-medium text-white/30">
        <span className="flex items-center gap-1.5"><kbd className="rounded border border-white/10 bg-white/[0.05] px-1 py-0.5">↑↓</kbd> Navigate</span>
        <span className="flex items-center gap-1.5"><kbd className="rounded border border-white/10 bg-white/[0.05] px-1 py-0.5">↵</kbd> Open</span>
        <span className="flex items-center gap-1.5"><kbd className="rounded border border-white/10 bg-white/[0.05] px-1 py-0.5">esc</kbd> Close</span>
        <span className="ml-auto flex items-center gap-1.5 text-white/20"><User size={11} /> Trooflix Desktop</span>
      </div>
    </Command.Dialog>
  );
}
