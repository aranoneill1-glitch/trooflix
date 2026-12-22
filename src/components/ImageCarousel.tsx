"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Instagram-style swipeable image carousel with pagination dots.
 * Uses native horizontal snap scrolling so touch swipes work smoothly
 * alongside vertical page scrolling and long-press actions on parent cards.
 */
export default function ImageCarousel({
  images,
  className = "",
  showDots = true,
  showCounter = false,
  eager = false,
}: {
  images: string[];
  className?: string;
  showDots?: boolean;
  showCounter?: boolean;
  eager?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const list = (Array.isArray(images) ? images : []).filter(Boolean);
  const key = list.join("|");

  useEffect(() => {
    setIndex(0);
    if (viewportRef.current) viewportRef.current.scrollLeft = 0;
  }, [key]);

  const handleScroll = () => {
    const el = viewportRef.current;
    if (!el || !el.clientWidth || list.length === 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    setIndex(Math.min(list.length - 1, Math.max(0, next)));
  };

  const goTo = (i: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const el = viewportRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setIndex(i);
  };

  if (list.length === 0) return null;

  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      <div
        ref={viewportRef}
        onScroll={handleScroll}
        className="no-image-callout scrollbar-hide flex h-full w-full overflow-x-auto snap-x snap-mandatory overscroll-x-contain"
        style={{ touchAction: "pan-x pan-y", WebkitOverflowScrolling: "touch" }}
      >
        {list.map((src, i) => (
          <div key={`${i}-${src}`} className="relative h-full w-full min-w-full shrink-0 snap-center bg-black">
            <img
              src={src}
              alt=""
              draggable={false}
              loading={eager || i === 0 ? "eager" : "lazy"}
              className="no-image-callout h-full w-full object-cover pointer-events-none select-none"
              style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
            />
          </div>
        ))}
      </div>

      {showCounter && list.length > 1 && (
        <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
          {index + 1}/{list.length}
        </div>
      )}

      {showDots && list.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex items-center justify-center gap-1.5">
          {list.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to image ${i + 1}`}
              onClick={(e) => goTo(i, e)}
              className={`pointer-events-auto h-1.5 rounded-full transition-all duration-200 ${
                i === index ? "w-2.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.8)]" : "w-1.5 bg-white/45 shadow-[0_0_4px_rgba(0,0,0,0.7)]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
