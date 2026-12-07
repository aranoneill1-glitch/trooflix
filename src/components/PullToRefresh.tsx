"use client";

/**
 * PullToRefresh
 * -------------
 * Self-contained pull-down-to-refresh gesture. Mounted only where used (the
 * home feed), so no other page or global behaviour is affected.
 */

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCw } from "lucide-react";

const THRESHOLD = 72;
const MAX = 110;

export default function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<unknown>;
  children: React.ReactNode;
}) {
  const [pull, setPull] = useState(0);
  const [settling, setSettling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const refreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const update = (v: number) => {
    pullRef.current = v;
    setPull(v);
  };

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (refreshingRef.current) return;
      if (window.scrollY > 0) return;
      if (document.body.style.overflow === "hidden") return; // a sheet/modal is open
      if (e.touches.length !== 1) return;
      startY.current = e.touches[0].clientY;
    };

    const onMove = (e: TouchEvent) => {
      if (startY.current == null || refreshingRef.current) return;
      if (window.scrollY > 0) {
        startY.current = null;
        update(0);
        return;
      }
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) {
        update(0);
        return;
      }
      if (dy > 6) {
        setSettling(false);
        update(Math.min(MAX, dy * 0.55));
        if (e.cancelable) e.preventDefault();
      }
    };

    const finish = async () => {
      if (startY.current == null) return;
      startY.current = null;
      if (pullRef.current >= THRESHOLD) {
        refreshingRef.current = true;
        setRefreshing(true);
        update(THRESHOLD);
        try {
          await onRefreshRef.current();
        } catch {}
        setRefreshing(false);
        refreshingRef.current = false;
      }
      setSettling(true);
      update(0);
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", finish);
    window.addEventListener("touchcancel", finish);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", finish);
      window.removeEventListener("touchcancel", finish);
    };
  }, []);

  const armLength = Math.min(1, pull / THRESHOLD);

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-[300] flex justify-center lg:hidden"
        style={{
          transform: `translateY(${pull}px)`,
          opacity: pull > 0 ? 1 : 0,
          transition: settling || refreshing ? "transform 0.25s ease, opacity 0.25s ease" : "none",
        }}
      >
        <div className="mt-[calc(env(safe-area-inset-top)+64px)] flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/70 text-white shadow-lg">
          {refreshing ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RotateCw
              size={15}
              style={{ transform: `rotate(${armLength * 240}deg)`, transition: "transform 0.15s linear" }}
            />
          )}
        </div>
      </div>
      <div
        style={
          pull > 0
            ? { transform: `translateY(${pull}px)`, transition: settling || refreshing ? "transform 0.25s ease" : "none" }
            : undefined
        }
      >
        {children}
      </div>
    </>
  );
}
