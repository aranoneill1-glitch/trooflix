"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { animate, motion, useMotionValue } from "framer-motion";
import { getCachedUser } from "@/lib/cache";

const BASE_TABS = ["/", "/search", "/dashboard", "/messages"] as const;

function currentTabIndex(pathname: string, profileHref: string): number {
  if (pathname === "/") return 0;
  if (pathname === "/search" || pathname.startsWith("/search/")) return 1;
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return 2;
  if (pathname === "/messages" || pathname.startsWith("/messages/")) return 3;
  if (pathname === profileHref || pathname === "/creator-dashboard" || pathname.startsWith("/creator-dashboard/") || pathname.startsWith("/profile/")) return 4;
  if (pathname === "/login" && profileHref === "/login") return 4;
  return 0;
}

export default function MobileTabPager({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const x = useMotionValue(0);
  const pageRef = useRef<HTMLDivElement>(null);
  const [profileHref, setProfileHref] = useState("/login");
  const [nextHref, setNextHref] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isIframe, setIsIframe] = useState(false);

  const tabs = useMemo(() => [...BASE_TABS, profileHref], [profileHref]);
  const index = currentTabIndex(pathname, profileHref);
  const isFeed = pathname === "/feed" || pathname.startsWith("/feed/");
  const active = isMobile && !isIframe && !isFeed;

  useEffect(() => {
    setIsIframe(window.self !== window.top);
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCachedUser().then((u) => {
      if (!cancelled) setProfileHref(u ? "/creator-dashboard?studioTab=profile" : "/login");
    });
    return () => { cancelled = true; };
  }, []);

  // Preload adjacent routes + all tabs so swipe doesn't trigger a cold route fetch.
  useEffect(() => {
    if (!active) return;
    for (const href of tabs) {
      const [path] = href.split("?");
      router.prefetch(path);
    }
  }, [active, router, tabs]);

  // Reset when route changes; clear preview.
  useEffect(() => {
    x.set(0);
    setNextHref(null);
  }, [pathname, profileHref, x]);

  if (!active) return <>{children}</>;

  const reset = () => { x.set(0); setNextHref(null); };

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#09090B]">
      {/* half old / half new reveal underneath */}
      {nextHref && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          style={{ opacity: 1 }}
        >
          <iframe
            key={nextHref}
            src={nextHref}
            title="Next tab preview"
            aria-hidden="true"
            tabIndex={-1}
            className="h-full w-full border-0"
            style={{ pointerEvents: "none", background: "#09090B" }}
          />
        </motion.div>
      )}

      <motion.div
        ref={pageRef}
        className="relative z-10 min-h-screen w-full will-change-transform"
        style={{ x, touchAction: "pan-y" }}
        drag="x"
        dragDirectionLock
        dragMomentum={false}
        dragElastic={0.18}
        dragConstraints={{ left: 0, right: 0 }}
        onDrag={(_, info) => {
          const offset = info.offset.x;
          const side: 1 | -1 = offset < 0 ? 1 : -1;
          const nextIndex = Math.max(0, Math.min(tabs.length - 1, index + side));
          const href = tabs[nextIndex];
          if (nextIndex !== index && href) {
            setNextHref(href);
          } else {
            setNextHref(null);
          }
        }}
        onDragEnd={(_, info) => {
          const width = pageRef.current?.clientWidth || window.innerWidth || 1;
          const offset = info.offset.x;
          const velocity = info.velocity.x;
          const side: 1 | -1 = offset < 0 ? 1 : -1;
          const nextIndex = Math.max(0, Math.min(tabs.length - 1, index + side));
          const canNavigate = nextIndex !== index && tabs[nextIndex] && (Math.abs(offset) > width * 0.22 || Math.abs(velocity) > 550);

          if (!canNavigate) {
            animate(x, 0, { type: "spring", stiffness: 420, damping: 38, mass: 0.8 }).then(reset);
            return;
          }

          const href = tabs[nextIndex];
          animate(x, side === 1 ? -width : width, { type: "spring", stiffness: 420, damping: 38, mass: 0.8 }).then(() => {
            reset();
            router.push(href);
          });
        }}
      >
        <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
          {children}
        </Suspense>
      </motion.div>
    </div>
  );
}
