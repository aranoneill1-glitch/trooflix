"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QUICK_TILES, type QuickTileKey } from "@/components/QuickAccessTiles";

export const QUICK_TOUR_SEEN_KEY = "trooflix:quickTourSeen";
export const QUICK_TOUR_REPLAY_EVENT = "trooflix:replay-quick-tour";

const STEP_COPY: Record<QuickTileKey, { title: string; body: string }> = {
  categories: { title: "Categories", body: "Browse everything by genre from the Search page." },
  market: { title: "Market", body: "Shop premium merch and books from your favorite creators." },
  troocoins: { title: "TrooCoins", body: "Earn and spend TrooCoins. Tip creators and unlock perks." },
  trooflix: { title: "Trooflix", body: "New here? Learn how Trooflix works in 30 seconds." },
};

function haptic() { try { (navigator as any).vibrate?.(10); } catch {} }

type Rect = { top: number; left: number; width: number; height: number };

export default function QuickAccessTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const rectRef = useRef<Rect | null>(null);

  const total = QUICK_TILES.length;
  const current = QUICK_TILES[step];
  const copy = STEP_COPY[current.key];

  const measure = useCallback(() => {
    const el = document.querySelector(`[data-qa-tile="${current.key}"]`);
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    const next = { top: r.top, left: r.left, width: r.width, height: r.height };
    rectRef.current = next;
    setRect(next);
  }, [current.key]);

  useEffect(() => {
    if (!open) return;
    // Wait a frame so the tile has finished its entrance animation.
    const t = setTimeout(measure, 120);
    const onUpdate = () => measure();
    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
    };
  }, [open, measure, step]);

  const finish = useCallback(() => {
    try { localStorage.setItem(QUICK_TOUR_SEEN_KEY, "1"); } catch {}
    haptic();
    onClose();
  }, [onClose]);

  const next = useCallback(() => {
    haptic();
    if (step >= total - 1) finish();
    else setStep((s) => s + 1);
  }, [step, total, finish]);

  const back = useCallback(() => { haptic(); setStep((s) => Math.max(0, s - 1)); }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish, next, back]);

  // Tooltip placement: below target unless it would overflow, then above.
  const vw = typeof window !== "undefined" ? window.innerWidth : 390;
  const vh = typeof window !== "undefined" ? window.innerHeight : 844;
  const CARD_W = Math.min(320, vw - 24);
  const pad = 10;

  const spotTop = rect ? rect.top - 6 : vh / 2;
  const spotLeft = rect ? rect.left - 6 : vw / 2;
  const spotW = rect ? rect.width + 12 : 0;
  const spotH = rect ? rect.height + 12 : 0;

  let cardTop: number;
  let cardLeft: number;
  if (rect) {
    const below = rect.top + rect.height + 14;
    const above = rect.top - 14 - 190;
    cardTop = below + 190 < vh ? below : Math.max(12, above);
    cardLeft = Math.min(Math.max(12, rect.left + rect.width / 2 - CARD_W / 2), vw - CARD_W - 12);
  } else {
    cardTop = vh / 2 - 90;
    cardLeft = (vw - CARD_W) / 2;
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[650]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Quick access tour"
        >
          {/* Click-anywhere backdrop */}
          <div className={`absolute inset-0 ${rect ? "" : "bg-black/70 backdrop-blur-sm"}`} onClick={finish} />

          {/* Spotlight cutout: giant shadow dims everything except the target */}
          {rect && (
          <AnimatePresence>
            <motion.div
              key={current.key}
              className="absolute rounded-2xl pointer-events-none"
              initial={false}
              animate={{ top: spotTop, left: spotLeft, width: spotW, height: spotH }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              style={{
                boxShadow: `0 0 0 9999px rgba(0,0,0,0.78), 0 0 24px 4px ${current.accent}55, inset 0 0 0 1.5px ${current.accent}`,
              }}
            />
          </AnimatePresence>
          )}

          {/* Tooltip card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={current.key}
              className="absolute rounded-3xl bg-white/[0.07] backdrop-blur-2xl border border-white/15 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.10)]"
              style={{ top: cardTop, left: cardLeft, width: CARD_W }}
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: current.accent }}
                  aria-hidden="true"
                />
                <p className="text-[15px] font-extrabold text-white tracking-tight">{copy.title}</p>
                <span className="ml-auto text-[11px] font-semibold text-white/45 tabular-nums">{step + 1}/{total}</span>
              </div>
              <p className="text-[13px] leading-snug text-white/70">{copy.body}</p>

              {/* Progress dots */}
              <div className="mt-3 flex items-center gap-1.5">
                {QUICK_TILES.map((t, i) => (
                  <span
                    key={t.key}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: i === step ? 18 : 6,
                      backgroundColor: i === step ? current.accent : "rgba(255,255,255,0.22)",
                    }}
                  />
                ))}
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2">
                <button onClick={finish} className="text-[12.5px] font-semibold text-white/45 hover:text-white/70 transition px-1 py-1.5">
                  Skip
                </button>
                <div className="flex items-center gap-2">
                  {step > 0 && (
                    <button onClick={back} className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-white/70 bg-white/[0.06] border border-white/10 hover:bg-white/[0.10] transition">
                      Back
                    </button>
                  )}
                  <button
                    onClick={next}
                    className="rounded-full px-4 py-1.5 text-[12.5px] font-bold text-white shadow-lg transition active:scale-95"
                    style={{ backgroundColor: current.accent }}
                  >
                    {step >= total - 1 ? "Done" : "Next"}
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Top hint */}
          <div className="absolute top-[calc(env(safe-area-inset-top)+12px)] left-1/2 -translate-x-1/2 pointer-events-none">
            <span className="rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70">
              Quick access
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
