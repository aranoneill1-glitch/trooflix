"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { LayoutGrid, ShoppingBag, Coins, Sparkles } from "lucide-react";

function haptic() { try { (navigator as any).vibrate?.(10); } catch {} }

export type QuickTileKey = "categories" | "market" | "troocoins" | "trooflix";

export const QUICK_TILES: Array<{
  key: QuickTileKey;
  label: string;
  accent: string;
  image: string;
  fallbackImage: string;
  href?: string;
  icon: React.ReactNode;
}> = [
  {
    key: "categories",
    label: "Categories",
    accent: "#8B5CF6",
    image: "/quick-access/categories.svg",
    fallbackImage: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600&auto=format&fit=crop",
    icon: <LayoutGrid size={12} strokeWidth={2.4} />,
  },
  {
    key: "market",
    label: "Market",
    accent: "#F59E0B",
    image: "/quick-access/market.svg",
    fallbackImage: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=600&auto=format&fit=crop",
    href: "/merchandise",
    icon: <ShoppingBag size={12} strokeWidth={2.4} />,
  },
  {
    key: "troocoins",
    label: "TrooCoins",
    accent: "#F5C518",
    image: "/quick-access/troocoins.svg",
    fallbackImage: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?q=80&w=600&auto=format&fit=crop",
    href: "/troocoins",
    icon: <Coins size={12} strokeWidth={2.4} />,
  },
  {
    key: "trooflix",
    label: "Trooflix",
    accent: "#E53945",
    image: "/quick-access/trooflix.svg",
    fallbackImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=600&auto=format&fit=crop",
    href: "/guide?tab=about",
    icon: <Sparkles size={12} strokeWidth={2.4} />,
  },
];

export default function QuickAccessTiles({
  categoriesOpen,
  onToggleCategories,
}: {
  categoriesOpen: boolean;
  onToggleCategories: () => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2.5 px-3">
      {QUICK_TILES.map((item, index) => {
        const active = item.key === "categories" && categoriesOpen;
        const inner = (
          <motion.div
            data-qa-tile={item.key}
            className={`relative h-[84px] rounded-3xl overflow-hidden border bg-[#0b0b0f] shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.10)] transition-colors duration-200 ${active ? "border-white/35" : "border-white/10"}`}
            style={active ? { boxShadow: `0 8px 24px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.10), 0 0 0 1.5px ${item.accent}` } : undefined}
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.06 * index }}
            whileTap={{ scale: 0.96 }}
          >
            {/* Artwork with slow Ken Burns drift */}
            <img
              src={item.image}
              alt=""
              loading="lazy"
              className="qa-kenburns absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                const el = e.currentTarget;
                if (el.src !== item.fallbackImage) el.src = item.fallbackImage;
              }}
            />

            {/* Depth: base darken + bottom fade + per-tile accent tint */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(130% 100% at 50% -10%, ${item.accent}2e, transparent 62%)` }}
            />
            <div
              className="absolute inset-0 mix-blend-overlay opacity-40"
              style={{ background: `linear-gradient(160deg, ${item.accent}55, transparent 55%)` }}
            />

            {/* One-time shimmer sweep */}
            <span className="qa-shimmer pointer-events-none absolute inset-y-0 -left-1/2 w-1/2" aria-hidden="true" />

            {/* Glass edge highlight */}
            <span className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/[0.07]" aria-hidden="true" />

            {/* Icon chip */}
            <span
              className="absolute top-2 left-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white"
              style={{ color: item.accent }}
              aria-hidden="true"
            >
              {item.icon}
            </span>

            {/* Label pill */}
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center whitespace-nowrap rounded-full bg-black/50 backdrop-blur-md px-2.5 py-1 text-[10px] font-extrabold tracking-[0.04em] text-white border border-white/12 shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
              {item.label}
            </span>
          </motion.div>
        );

        const wrapperClass = "block active:scale-[0.98] transition-transform";

        return item.href ? (
          <Link key={item.key} href={item.href} className={wrapperClass} onClick={() => haptic()}>
            {inner}
          </Link>
        ) : (
          <button
            key={item.key}
            type="button"
            className={`${wrapperClass} w-full text-left`}
            onClick={() => { haptic(); onToggleCategories(); }}
            aria-expanded={categoriesOpen}
            aria-label="Categories"
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
