"use client";

import { useEffect, useRef, useState, type ComponentType, type MutableRefObject } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";

export type SwipeTab = {
  id: string;
  label: string;
  icon?: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  /** Disable Embla drag only for this slide when it has its own horizontal gesture. */
  watchDrag?: boolean;
};

type BottomTabBarProps = {
  tabs: readonly SwipeTab[];
  activeIndex: number;
  hidden?: boolean;
  /** Live fractional index 0..tabCount-1; updates without React re-renders. */
  progressMotion: MotionValue<number>;
  /** Optional ref mirror for external direct-DOM reads. */
  progressRef?: MutableRefObject<number>;
  onSelect: (index: number) => void;
  className?: string;
};

export function BottomTabBar({
  tabs,
  activeIndex,
  hidden = false,
  progressMotion,
  progressRef,
  onSelect,
  className = "",
}: BottomTabBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const tabCount = Math.max(1, tabs.length);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const sync = () => setTrackWidth(el.clientWidth);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener("resize", sync);
    return () => { ro.disconnect(); window.removeEventListener("resize", sync); };
  }, []);

  const cellWidth = trackWidth / tabCount;
  const indicatorWidth = Math.max(1, cellWidth - 8);

  const indicatorX = useTransform(progressMotion, (fractionalIndex) => {
    const clamped = Math.max(0, Math.min(tabCount - 1, fractionalIndex || 0));
    return clamped * cellWidth + 4;
  });

  // Keep ref in sync; scroll updates come from SwipeTabs.
  useEffect(() => {
    if (!progressRef) return;
    const unsubscribe = progressMotion.on("change", (v) => { progressRef.current = v; });
    return () => unsubscribe();
  }, [progressMotion, progressRef]);

  return (
    <nav
      className={`bottom-tab-bar ${className}`}
      role="tablist"
      aria-label="Bottom tabs"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${tabCount}, minmax(0, 1fr))`,
        position: "relative",
        flex: "0 0 auto",
        width: "100%",
        background: "rgba(9,9,11,0.92)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderTop: "1px solid rgba(255,255,255,0.12)",
        paddingBottom: "env(safe-area-inset-bottom)",
        overscrollBehaviorX: "none",
        touchAction: "manipulation",
        transform: hidden ? "translateY(100%)" : "translateY(0)",
        transition: "transform 300ms ease-out",
        willChange: "transform",
      }}
    >
      <div ref={trackRef} style={{ position: "absolute", inset: "0", pointerEvents: "none" }} />
      <motion.span
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          height: 2,
          width: indicatorWidth,
          borderRadius: 999,
          background: "#E53945",
          boxShadow: "0 0 12px rgba(229,57,69,0.55)",
          x: indicatorX,
          willChange: "transform",
        }}
      />

      {tabs.map((tab, index) => {
        const Icon = tab.icon;
        const selected = activeIndex === index;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-label={tab.label}
            onClick={() => onSelect(index)}
            style={{
              appearance: "none",
              border: 0,
              background: "transparent",
              color: selected ? "#fff" : "rgba(255,255,255,0.55)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              minHeight: 52,
              padding: "8px 4px",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              touchAction: "manipulation",
            }}
          >
            {Icon ? <Icon size={22} strokeWidth={selected ? 2.2 : 1.8} /> : null}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default BottomTabBar;
