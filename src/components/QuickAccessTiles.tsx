"use client";

import Link from "next/link";
import { motion } from "framer-motion";

function haptic() { try { (navigator as any).vibrate?.(10); } catch {} }

export type QuickTileKey = "categories" | "market" | "troocoins" | "trooflix";

export const QUICK_TILES: Array<{
  key: QuickTileKey;
  label: string;
  accent: string;
  image: string;
  fallbackImage: string;
  href?: string;
}> = [
  {
    key: "categories",
    label: "Categories",
    accent: "#8B5CF6",
    image: "/quick-access/categories.svg",
    fallbackImage: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600&auto=format&fit=crop",
  },
  {
    key: "market",
    label: "Market",
    accent: "#F59E0B",
    image: "/quick-access/market.svg",
    fallbackImage: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=600&auto=format&fit=crop",
    href: "/merchandise",
  },
  {
    key: "troocoins",
    label: "TrooCoins",
    accent: "#F5C518",
    image: "/quick-access/troocoins.svg",
    fallbackImage: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?q=80&w=600&auto=format&fit=crop",
    href: "/troocoins",
  },
  {
    key: "trooflix",
    label: "Trooflix",
    accent: "#E53945",
    image: "/quick-access/trooflix.svg",
    fallbackImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=600&auto=format&fit=crop",
    href: "/guide?tab=about",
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
    <div className="grid grid-cols-4 gap-2 px-3">
      {QUICK_TILES.map((item, index) => {
        const active = item.key === "categories" && categoriesOpen;
        const inner = (
          <motion.div
            data-qa-tile={item.key}
            className={`relative h-12 w-full rounded-full overflow-hidden border bg-[#0b0b0f] shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-colors duration-200 ${active ? "border-white/35" : "border-white/12"}`}
            style={active ? { boxShadow: `0 4px 16px rgba(0,0,0,0.35), 0 0 0 1.5px ${item.accent}` } : undefined}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.06 * index }}
            whileTap={{ scale: 0.96 }}
          >
            <img
              src={item.image}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                const el = e.currentTarget;
                if (el.src !== item.fallbackImage) el.src = item.fallbackImage;
              }}
            />
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-black/45" />
            <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/[0.07]" aria-hidden="true" />
            <span className="relative z-10 flex h-full items-center justify-center px-2 text-[10.5px] font-extrabold tracking-[0.02em] text-white text-center leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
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
