"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { EmblaCarouselType } from "embla-carousel";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { BottomTabBar, type SwipeTab } from "@/components/BottomTabBar";

export type { SwipeTab };

type SwipeTabsProps = {
  tabs: readonly SwipeTab[];
  /** One slide per tab, always mounted. */
  renderSlide: (tab: SwipeTab, index: number) => ReactNode;
  initialIndex?: number;
  onIndexChange?: (index: number, tab: SwipeTab) => void;
  /** Live fractional index from emblaApi.scrollProgress() * (tabCount - 1). */
  onProgress?: (fractionalIndex: number) => void;
  className?: string;
  viewportClassName?: string;
  slideClassName?: string;
  /** Hide rendered tab bar if you render <BottomTabBar> yourself. */
  showTabBar?: boolean;
};

const StableSlide = memo(function StableSlide({ children }: { children: ReactNode }) {
  return <>{children}</>;
});

export function SwipeTabs({
  tabs,
  renderSlide,
  initialIndex = 0,
  onIndexChange,
  onProgress,
  className = "",
  viewportClassName = "",
  slideClassName = "",
  showTabBar = true,
}: SwipeTabsProps) {
  const tabCount = tabs.length;
  const safeInitialIndex = Math.max(0, Math.min(tabCount - 1, initialIndex));
  const reducedMotion = !!useReducedMotion();

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "start",
    containScroll: "trimSnaps",
    dragFree: false,
    duration: reducedMotion ? 0 : 25,
    startIndex: safeInitialIndex,
    // Keep Embla default pointer handling; only reject targets marked data-embla-no-drag
    // or tabs with watchDrag: false. Never disable drag globally.
    watchDrag: (api, event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-embla-no-drag], [data-watch-drag='false']")) return false;
      const slideEl = target?.closest<HTMLElement>("[data-swipe-tab-index]");
      const slideIndex = slideEl ? Number(slideEl.dataset.swipeTabIndex) : api.selectedScrollSnap();
      const tab = tabs[Number.isFinite(slideIndex) ? slideIndex : api.selectedScrollSnap()];
      return tab?.watchDrag !== false;
    },
  });

  const [activeIndex, setActiveIndex] = useState(safeInitialIndex);
  const [bottomHidden, setBottomHidden] = useState(false);
  const lastScrollY = useRef(0);
  const progress = useMotionValue(0);
  const progressRef = useRef(0);

  // Smooth indicator without re-rendering the tab bar on every scroll frame.
  const progressSpring = useSpring(
    progress,
    reducedMotion
      ? { stiffness: 1000, damping: 100, mass: 0.1, duration: 0 }
      : { stiffness: 520, damping: 48, mass: 0.75 }
  );

  const emitProgress = useCallback((fractionalIndex: number) => {
    progressRef.current = fractionalIndex;
    progress.set(fractionalIndex);
    onProgress?.(fractionalIndex);
  }, [onProgress, progress]);

  const syncProgress = useCallback((api: EmblaCarouselType) => {
    const count = tabs.length;
    if (count <= 1) { emitProgress(0); return; }
    // Embla scrollProgress: 0 at first snap, 1 at last snap.
    const fractionalIndex = api.scrollProgress() * (count - 1);
    emitProgress(Number.isFinite(fractionalIndex) ? fractionalIndex : 0);
  }, [emitProgress, tabs.length]);

  const syncSelected = useCallback((api: EmblaCarouselType) => {
    const index = api.selectedScrollSnap();
    setActiveIndex(index);
    setBottomHidden(false);
    lastScrollY.current = 0;
    onIndexChange?.(index, tabs[index]);
    syncProgress(api);
  }, [onIndexChange, syncProgress, tabs]);

  useEffect(() => {
    if (!emblaApi) return;

    syncSelected(emblaApi);
    syncProgress(emblaApi);

    emblaApi.on("select", syncSelected);
    emblaApi.on("scroll", syncProgress);
    emblaApi.on("reInit", syncSelected);
    emblaApi.on("reInit", syncProgress);

    return () => {
      emblaApi.off("select", syncSelected);
      emblaApi.off("scroll", syncProgress);
      emblaApi.off("reInit", syncSelected);
      emblaApi.off("reInit", syncProgress);
    };
  }, [emblaApi, syncProgress, syncSelected]);

  useEffect(() => {
    emblaApi?.reInit();
  }, [emblaApi, tabCount]);

  // Original home behavior: hide bottom tab on scroll down, reveal on scroll up.
  useEffect(() => {
    if (!emblaApi) return;
    const slides = emblaApi.slideNodes();
    lastScrollY.current = 0;

    const onScroll = (event: Event) => {
      if (activeIndex !== 0) return; // only home auto-hides
      const el = event.currentTarget as HTMLElement;
      const y = el.scrollTop;
      const delta = y - lastScrollY.current;
      if (Math.abs(delta) > 8) {
        if (delta > 0 && y > 80) setBottomHidden(true);
        else if (delta < 0) setBottomHidden(false);
        lastScrollY.current = y;
      } else {
        lastScrollY.current = y;
      }
    };

    slides.forEach((slide) => slide.addEventListener("scroll", onScroll, { passive: true }));
    return () => slides.forEach((slide) => slide.removeEventListener("scroll", onScroll));
  }, [emblaApi, activeIndex]);

  const scrollTo = useCallback((index: number) => {
    // Consistent animated tapping (Instagram-style); jump instantly when reduced motion is requested.
    emblaApi?.scrollTo(index, reducedMotion);
  }, [emblaApi, reducedMotion]);

  const slides = useMemo(() => tabs.map((tab, index) => (
    <div
      key={tab.id}
      className={`swipe-tabs__slide ${slideClassName}`}
      data-swipe-tab-index={index}
      data-embla-no-drag={tab.watchDrag === false ? "true" : undefined}
      data-watch-drag={tab.watchDrag === false ? "false" : undefined}
    >
      <StableSlide>{renderSlide(tab, index)}</StableSlide>
    </div>
  )), [renderSlide, slideClassName, tabs]);

  return (
    <div className={`swipe-tabs ${className}`}>
      <style>{`
        .swipe-tabs { height: 100%; min-height: 0; display: flex; flex-direction: column; }
        .swipe-tabs__viewport {
          overflow: hidden;
          flex: 1 1 auto;
          min-height: 0;
          width: 100%;
          touch-action: pan-y;
          overscroll-behavior-x: none;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        .swipe-tabs__container {
          display: flex;
          height: 100%;
          min-height: 0;
          touch-action: pan-y;
          will-change: transform;
          backface-visibility: hidden;
        }
        .swipe-tabs__slide {
          flex: 0 0 100%;
          min-width: 0;
          width: 100%;
          height: 100%;
          overflow-y: auto;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        .swipe-tabs__slide[data-embla-no-drag="true"] { touch-action: auto; }
      `}</style>

      <div className={`swipe-tabs__viewport ${viewportClassName}`} ref={emblaRef}>
        <div className="swipe-tabs__container">{slides}</div>
      </div>

      {showTabBar && (
        <BottomTabBar
          tabs={tabs}
          activeIndex={activeIndex}
          hidden={bottomHidden}
          progressMotion={progressSpring}
          progressRef={progressRef}
          onSelect={scrollTo}
        />
      )}
    </div>
  );
}

export default SwipeTabs;
