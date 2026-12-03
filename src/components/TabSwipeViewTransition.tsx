"use client";

import { ViewTransition, type ReactNode } from "react";

/**
 * Directional slide for swiping between the 5 bottom tabs.
 *
 * React 19.3 <ViewTransition> + Next 16 route transitions. The navigation
 * carries a transition type (see `transitionTypes` on <Link> /
 * `router.push(href, { transitionTypes })`):
 *   - "nav-forward" (swipe left → next tab): old slides out left, new in from right
 *   - "nav-back"   (swipe right → prev tab): old slides out right, new in from left
 *   - anything else (taps, browser/OS back gestures, router.refresh,
 *     Suspense reveals): NO animation (`default: "none"`) — safe for
 *     iOS/Android back-gesture navigation.
 *
 * View Transitions animate via `::view-transition-*` pseudo-element
 * snapshots, NOT by adding `transform`/`will-change` to real DOM nodes,
 * so `position: fixed` (MobileBottomNav, TopBar, in-page fixed overlays)
 * and safe-area insets are not broken. Honors `prefers-reduced-motion`
 * (see globals.css). Degrades gracefully where View Transitions are
 * unsupported. Wrap the page root; put per-page, not in a layout
 * (layouts persist and would never fire enter/exit).
 */
const TAB_SWIPE_TRANSITION = {
  enter: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
  exit: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
} as const;

export default function TabSwipeViewTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={TAB_SWIPE_TRANSITION.enter}
      exit={TAB_SWIPE_TRANSITION.exit}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
