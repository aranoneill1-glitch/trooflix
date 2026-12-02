"use client";

import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import TabPager from "@/components/TabPager";
import MobileBottomNav from "@/components/MobileBottomNav";

/**
 * app/(tabs)/layout — Instagram-style pager across the 5 bottom tabs.
 *
 * Page infrastructure is UNCHANGED: same routes/URLs, same page components,
 * same props, same Suspense, same `fixed`, same safe-area, same output.
 * Parallel-route slots keep ALL 5 mounted; only the current slot is synced.
 * We render the 5 slots inside TabPager + render ONE MobileBottomNav
 * (existing component, output unchanged) OUTSIDE the pager so it can't be
 * clipped/re-parented. `children` is unused here (slots carry the pages).
 */

const TAB_PATHS = ["/", "/search", "/dashboard", "/messages", "/creator-dashboard"] as const;
const PROFILE_HREF = "/creator-dashboard?studioTab=profile";

function indexForPath(pathname: string | null): number {
  const p = pathname || "/";
  if (p === "/") return 0;
  if (p === "/search") return 1;
  if (p === "/dashboard") return 2;
  if (p === "/messages") return 3;
  if (p === "/creator-dashboard" || p.startsWith("/profile/")) return 4;
  return 0;
}

export default function TabsLayout({
  home,
  search,
  dashboard,
  messages,
  profile,
}: {
  children: ReactNode;
  home: ReactNode;
  search: ReactNode;
  dashboard: ReactNode;
  messages: ReactNode;
  profile: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const index = indexForPath(pathname);

  const hrefs = useMemo(() => [...TAB_PATHS.slice(0, 4), "/creator-dashboard"], []);

  const onIndexChange = useCallback((next: number) => {
    const href = next === 4 ? "/creator-dashboard" : hrefs[next];
    // sync URL WITHOUT scrolling; doesn't remount slides (parallel-route slots stay mounted).
    // router.push (not replace) so native/browser BACK returns to the previous tab (back-gesture safe).
    router.push(href, { scroll: false });
  }, [hrefs, router]);

  // No loading: prefetch every tab + real profile target up front.
  useEffect(() => {
    hrefs.forEach((h) => router.prefetch(h));
    router.prefetch(PROFILE_HREF);
  }, [hrefs, router]);

  const slides = useMemo(() => [home, search, dashboard, messages, profile], [home, search, dashboard, messages, profile]);

  return (
    <div className="tab-pager-root" style={{ width: "100%", height: "100dvh", minHeight: 0 }}>
      <TabPager slides={slides} index={index} onIndexChange={onIndexChange} />
      {/* single nav, rendered once, OUTSIDE the pager (not inside any slide) */}
      <MobileBottomNav />
    </div>
  );
}
