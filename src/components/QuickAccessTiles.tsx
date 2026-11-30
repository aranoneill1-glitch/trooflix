"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LayoutGrid, ShoppingBag, Coins, Sparkles } from "lucide-react";

function haptic() { try { (navigator as any).vibrate?.(10); } catch {} }

export type QuickTileKey = "categories" | "market" | "troocoins" | "trooflix";

export const QUICK_TILES: Array<{
  key: QuickTileKey;
  label: string;
  accent: string;
  icon: React.ReactNode;
  href?: string;
}> = [
  { key: "categories", label: "Categories", accent: "#8B5CF6", icon: <LayoutGrid size={17} strokeWidth={2} /> },
  { key: "market", label: "Market", accent: "#F59E0B", icon: <ShoppingBag size={17} strokeWidth={2} />, href: "/merchandise" },
  { key: "troocoins", label: "TrooCoins", accent: "#F5C518", icon: <Coins size={17} strokeWidth={2} />, href: "/troocoins" },
  { key: "trooflix", label: "Trooflix", accent: "#E53945", icon: <Sparkles size={17} strokeWidth={2} />, href: "/guide?tab=about" },
];

export default function QuickAccessTiles({
  categoriesOpen,
  onToggleCategories,
}: {
  categoriesOpen: boolean;
  onToggleCategories: () => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1 px-3">
      {QUICK_TILES.map((item, index) => {
        const active = item.key === "categories" && categoriesOpen;
        const inner = (
          <motion.div
            data-qa-tile={item.key}
            aria-label={item.label}
            className="flex flex-col items-center gap-1.5 py-2 w-full"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.05 * index }}
            whileTap={{ scale: 0.94 }}
          >
            <span
              className="transition-colors duration-200"
              style={{ color: active ? item.accent : "rgba(255,255,255,0.72)" }}
            >
              {item.icon}
            </span>
            <span className={`text-[11px] font-semibold tracking-[0.01em] text-center leading-tight ${active ? "text-white" : "text-white/65"}`}>
              {item.label}
            </span>
            {/* Sliding accent indicator */}
            <span className="h-0.5 w-5 rounded-full transition-all duration-300" style={{ backgroundColor: active ? item.accent : "transparent" }} />
          </motion.div>
        );

        const wrapperClass = "block active:opacity-70 transition-opacity";

        return item.href ? (
          <Link key={item.key} href={item.href} className={wrapperClass} onClick={() => haptic()} aria-label={item.label}>
            {inner}
          </Link>
        ) : (
          <button
            key={item.key}
            type="button"
            className={`${wrapperClass} w-full text-left`}
            onClick={() => { haptic(); onToggleCategories(); }}
            aria-expanded={categoriesOpen}
            aria-label={item.label}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
