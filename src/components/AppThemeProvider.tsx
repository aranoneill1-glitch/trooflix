"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getCachedUser } from "@/lib/cache";
import { applyAppTheme, clearAppTheme, extractThemeColor, DEFAULT_APP_THEME_COLOR } from "@/lib/appTheme";

const STORAGE_KEY = "trooflix:app-theme-color";

export default function AppThemeProvider() {
  const pathname = usePathname();
  const isHomeFeed = pathname === "/";
  const resolvedColorRef = useRef<string>(DEFAULT_APP_THEME_COLOR);

  useEffect(() => {
    // Home feed should always be black for everyone - no user theme.
    if (isHomeFeed) {
      clearAppTheme();
      return;
    }

    // Fast apply from local cache when not on home feed
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        resolvedColorRef.current = cached;
        applyAppTheme(cached);
      } else if (resolvedColorRef.current) {
        applyAppTheme(resolvedColorRef.current);
      }
    } catch {}

    let cancelled = false;

    const sync = async () => {
      try {
        const user = await getCachedUser();
        if (!user) {
          try { localStorage.removeItem(STORAGE_KEY); } catch {}
          resolvedColorRef.current = DEFAULT_APP_THEME_COLOR;
          if (!cancelled && !isHomeFeedPath()) clearAppTheme();
          return;
        }
        const res = await fetch(`/api/profile?user_id=${user.id}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        const color = extractThemeColor(data?.profile?.backdrop_url || DEFAULT_APP_THEME_COLOR);
        resolvedColorRef.current = color;
        try { localStorage.setItem(STORAGE_KEY, color); } catch {}
        if (!isHomeFeedPath()) applyAppTheme(color);
      } catch {
        // keep cached theme if fetch fails
      }
    };

    const isHomeFeedPath = () => window.location.pathname === "/";

    sync();

    const onThemeUpdated = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const color = extractThemeColor(detail?.color || detail?.backdrop_url || localStorage.getItem(STORAGE_KEY) || DEFAULT_APP_THEME_COLOR);
      resolvedColorRef.current = color;
      try { localStorage.setItem(STORAGE_KEY, color); } catch {}
      if (!isHomeFeedPath()) applyAppTheme(color);
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const color = extractThemeColor(e.newValue || DEFAULT_APP_THEME_COLOR);
      resolvedColorRef.current = color;
      if (!isHomeFeedPath()) applyAppTheme(color);
    };

    window.addEventListener("trooflix:app-theme-updated", onThemeUpdated as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("trooflix:app-theme-updated", onThemeUpdated as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, [isHomeFeed]);

  return null;
}
