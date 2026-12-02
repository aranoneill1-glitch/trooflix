"use client";

/**
 * TabPager — true Instagram-style draggable pager across N tabs.
 *
 * Unlike my earlier slide-on-release <ViewTransition>, this is a REAL pager:
 *   - all slides are MOUNTED (adjacent page already rendered, no loading)
 *   - finger-tracking: drag left/right, you SEE the adjacent slide move in
 *   - spring snap to nearest tab on release (velocity + distance threshold)
 *   - no wrap-around; edges rubber-band
 *
 * NO `fixed` + `transform` conflicts (a hard requirement):
 *   We move the track with `left`, NOT `transform`. CSS `transform`/
 *   `will-change`/`filter`/`contain` on an ancestor would make descendant
 *   `position: fixed` elements (MobileBottomNav, TopBar, in-page overlays)
 *   position relative to that ancestor instead of the viewport. `left` does
 *   not create a containing block. The viewport uses `overflow-x: clip`
 *   (not `hidden`/`auto`) so horizontal clipping doesn't create a scroll
 *   container. Chrome (nav/topbar) should be rendered OUTSIDE/portaled,
 *   which we do. Safe-area insets are untouched. Reduced motion snaps
 *   instantly. We never preventDefault native back; outer edges are
 *   left free (see `edgeGuard`) so iOS/Android back-gesture still works.
 *
 * Embla note: Embla always uses `transform`, which would break `fixed`
 * inside slides, so a custom `left` pager is used here. (`SwipeTabs`/
 * `BottomTabBar` remain for in-page panels where chrome isn't `fixed`.)
 */

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

export type TabPagerProps = {
  /** One already-rendered slide per tab (kept mounted). */
  slides: ReactNode[];
  /** Active tab index (controlled by URL/pathname). */
  index: number;
  /** Called when the user settles on a different tab. */
  onIndexChange: (index: number) => void;
  /** Tab count; defaults to slides length. */
  tabCount?: number;
  /** px horizontal distance to commit on slow drag. */
  distanceThreshold?: number;
  /** px/ms velocity to commit a flick. */
  velocityThreshold?: number;
  /** screen-edge px left untouched for native back-gesture. */
  edgeGuard?: number;
  /** disable dragging (e.g. on inner horizontal scrollers). */
  className?: string;
};

export default function TabPager({
  slides,
  index,
  onIndexChange,
  tabCount,
  distanceThreshold = 0.25, // fraction of width
  velocityThreshold = 0.4, // px/ms
  edgeGuard = 24,
  className = "",
}: TabPagerProps) {
  const reducedMotion = !!useReducedMotion();
  const count = Math.max(1, tabCount ?? slides.length);

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [width, setWidth] = useState(0);
  // px offset added to base -index*width during an active drag (0 at rest).
  const [dragPx, setDragPx] = useState(0);
  const draggingRef = useRef(false);

  const safeIndex = Math.max(0, Math.min(count - 1, index || 0));

  // ---- measure ----
  useLayoutEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const sync = () => setWidth(vp.clientWidth);
    const ro = new ResizeObserver(sync);
    ro.observe(vp);
    window.addEventListener("resize", sync);
    // async: ResizeObserver fires once on observe
    return () => { ro.disconnect(); window.removeEventListener("resize", sync); };
  }, []);

  // ---- apply position ----
  // base = -safeIndex*width; plus live dragPx. `left`, never `transform`.
  const baseLeft = -safeIndex * width;
  const trackLeft = baseLeft + dragPx;

  // spring snap via CSS transition at rest; disabled while dragging / reduced-motion.
  const trackStyle: CSSProperties = {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: trackLeft,
    width: `${count * 100}%`,
    display: "flex",
    willChange: "left",
    transition: draggingRef.current || reducedMotion
      ? "none"
      : `left ${reducedMotion ? 0 : 320}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
  };

  // ---- pointer drag ----
  const startRef = useRef<{ x: number; y: number; t: number; id: number; baseLeft: number; locked: "x" | "y" | null; startedEdge: boolean; lastX: number; lastY: number; lastT: number } | null>(null);

  const onPointerDown = useCallback((e: ReactPointerEvent) => {
    // ignore non-primary / multi
    if (e.button !== 0) return;
    // leave outer edges for native back-gesture (iOS edge-swipe, Android back)
    const vw = window.innerWidth;
    if (e.clientX <= edgeGuard || e.clientX >= vw - edgeGuard) { startRef.current = null; return; }
    // ignore drags starting on interactive / inner-horizontal-scroller / opt-out
    if (isIgnoredTarget(e.target)) { startRef.current = null; return; }

    startRef.current = {
      x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId,
      baseLeft, locked: null, startedEdge: false,
      lastX: e.clientX, lastY: e.clientY, lastT: performance.now(),
    };
    draggingRef.current = true;
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
  }, [baseLeft, edgeGuard]);

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    const s = startRef.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;

    // axis lock: once clearly vertical, hand back to native scroll
    if (s.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      s.locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (s.locked !== "x") return; // don't hijack vertical scroll

    // track recent sample for robust flick velocity
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();

    // rubber-band at the ends; soft drag inside
    let px = dx;
    const atFirst = safeIndex === 0 && dx > 0;
    const atLast = safeIndex === count - 1 && dx < 0;
    if (atFirst || atLast) px = dx * 0.35;

    setDragPx(px);
  }, [count, safeIndex]);

  const endDrag = useCallback((e: ReactPointerEvent) => {
    const s = startRef.current;
    startRef.current = null;
    draggingRef.current = false;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}

    if (!s || s.locked !== "x") { setDragPx(0); return; }

    const dx = e.clientX - s.x;
    const w = width || 1;
    // Recent-movement flick velocity (px/ms); ignore if the finger paused before release.
    const now = performance.now();
    const recentDx = e.clientX - s.lastX;
    const recentDt = Math.max(1, now - s.lastT);
    const idleMs = now - s.lastT;
    let velocity = idleMs > 80 ? 0 : recentDx / recentDt; // px/ms
    if (Math.abs(dx) < 8) velocity = 0; // tiny total drag can't be a flick

    let target = safeIndex;
    // velocity flick OR distance threshold, like Instagram
    if (velocity <= -velocityThreshold || dx <= -w * distanceThreshold) target = safeIndex + 1;
    else if (velocity >= velocityThreshold || dx >= w * distanceThreshold) target = safeIndex - 1;
    target = Math.max(0, Math.min(count - 1, target));

    setDragPx(0);
    if (target !== safeIndex) onIndexChange(target);
  }, [count, safeIndex, width, distanceThreshold, velocityThreshold, onIndexChange]);

  const onPointerCancel = useCallback(() => {
    startRef.current = null; draggingRef.current = false; setDragPx(0);
  }, []);

  return (
    <div
      ref={viewportRef}
      className={`tab-pager__viewport ${className}`}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 0,
        overflowX: "clip",   // clip horizontally WITHOUT creating a scroll container
        overflowY: "visible",
        overscrollBehaviorX: "contain",
        touchAction: "pan-y", // let native scroll vertically; we own horizontal
        // NOTE: no `transform` here or on any ancestor → `position: fixed` inside stays viewport-fixed
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={onPointerCancel}
    >
      <div ref={trackRef} className="tab-pager__track" style={trackStyle}>
        {slides.map((node, i) => (
          <div
            key={i}
            className="tab-pager__slide"
            style={{
              flex: `0 0 ${100 / count}%`,
              width: `${100 / count}%`,
              height: "100%",
              minWidth: 0,
              // independent vertical scroll per slide; doesn't affect `fixed` (no transform)
              overflowY: "auto",
              overscrollBehaviorY: "contain",
              WebkitOverflowScrolling: "touch",
            }}
            data-tab-pager-slide={i}
            aria-hidden={i !== safeIndex}
          >
            {node}
          </div>
        ))}
      </div>

      {/* reduced-motion style hook */}
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .tab-pager__track { transition-duration: 0s !important; }
        }
      `}</style>
    </div>
  );
}

/* ---- helpers ---- */

const IGNORE_SELECTOR = [
  "input", "textarea", "select", "option",
  "[contenteditable='true']", "[contenteditable='']",
  "[role='slider']", "[role='textbox']", "[role='tab']", "[role='tablist']",
  "video", "audio", "canvas", "iframe",
  "[data-no-tab-swipe]", "[data-embla-no-drag]", "[data-watch-drag='false']",
  "[aria-modal='true']", "[role='dialog']",
  // nested horizontal pagers / scrollers manage their own drag
  ".swipe-tabs", ".swipe-tabs__viewport", ".bottom-tab-bar",
].join(",");

function isIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest(IGNORE_SELECTOR)) return true;
  return isInsideHorizontallyScrollable(target);
}

function isInsideHorizontallyScrollable(start: Element): boolean {
  let el: Element | null = start;
  while (el) {
    if (el instanceof HTMLElement) {
      const ox = getComputedStyle(el).overflowX;
      if ((ox === "auto" || ox === "scroll" || ox === "overlay") && el.scrollWidth > el.clientWidth + 1) return true;
    }
    if (el === document.body || el === document.documentElement) break;
    el = el.parentElement;
  }
  return false;
}

