"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Palette, Check, ImagePlus, Loader2, Search, Shapes } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getCachedUser, clearUserCache } from "@/lib/cache";
import { apiFetch } from "@/lib/api-fetch";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { DEFAULT_APP_THEME_COLOR, getBackdropFromColor, applyAppTheme, parseThemeBackdrop, getThemeBackdropStyle, type ThemePattern, THEME_TABS, THEME_PATTERNS_ALL, THEME_PATTERNS } from "@/lib/appTheme";

const DEFAULT_COLOR = DEFAULT_APP_THEME_COLOR;

export default function ProfileThemePage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const [userId, setUserId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLOR);
  const [selectedPattern, setSelectedPattern] = useState<ThemePattern>("none");
  const [activeTab, setActiveTab] = useState<string>(THEME_TABS[0]?.category ?? "nature");
  const [unsplashQuery, setUnsplashQuery] = useState("");
  const [unsplashResults, setUnsplashResults] = useState<{ id: string; label: string; image: string }[]>([]);
  const [unsplashLoading, setUnsplashLoading] = useState(false);
  const [unsplashSearched, setUnsplashSearched] = useState(false);
  const [customImage, setCustomImage] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef({ color: DEFAULT_COLOR, pattern: "none" as ThemePattern, customImage: "" });

  useEffect(() => {
    getCachedUser().then(async (user) => {
      if (!user) {
        router.push("/login");
        return;
      }
      setUserId(user.id);

      const { data } = await supabase
        .from("profiles")
        .select("backdrop_url")
        .eq("user_id", user.id)
        .single();

      if (data?.backdrop_url) {
        if (data.backdrop_url.startsWith("http") && !THEME_PATTERNS_ALL.some(p => p.image === data.backdrop_url)) {
          setCustomImage(data.backdrop_url);
          setSelectedColor(DEFAULT_COLOR);
          setSelectedPattern("none");
          latestRef.current = { color: DEFAULT_COLOR, pattern: "none", customImage: data.backdrop_url };
        } else {
          const parsed = parseThemeBackdrop(data.backdrop_url);
          setSelectedColor(parsed.color);
          setSelectedPattern(parsed.pattern);
          setCustomImage("");
          latestRef.current = { color: parsed.color, pattern: parsed.pattern, customImage: "" };
        }
      } else {
        setSelectedColor(DEFAULT_COLOR);
        setSelectedPattern("none");
        setCustomImage("");
        latestRef.current = { color: DEFAULT_COLOR, pattern: "none", customImage: "" };
      }

      setLoading(false);
    });
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, [router, supabase]);

  const persistTheme = async (color: string, pattern: ThemePattern, customImageUrl = "", goBack = false) => {
    if (!userId) return false;
    setSaving(true);
    setSaved(false);
    setStatus({ type: "", message: "" });

    try {
      const backdrop_url = customImageUrl || getBackdropFromColor(color, pattern);
      const { error } = await supabase
        .from("profiles")
        .update({ backdrop_url })
        .eq("user_id", userId);

      if (error) throw error;

      try { localStorage.setItem("trooflix:app-theme-color", customImageUrl ? DEFAULT_COLOR : color); } catch {}
      applyAppTheme(customImageUrl ? DEFAULT_COLOR : color);
      window.dispatchEvent(new CustomEvent("app-theme-updated", { detail: { color: customImageUrl ? DEFAULT_COLOR : color, backdrop_url } }));
      clearUserCache();
      setSaved(true);
      if (goBack) {
        router.push("/creator-dashboard");
        return true;
      }
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaved(false), 1500);
      return true;
    } catch (err: any) {
      setStatus({ type: "error", message: err.message || "Failed to save theme." });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const scheduleSave = (color: string, pattern: ThemePattern, customImageUrl = "", immediate = false) => {
    latestRef.current = { color, pattern, customImage: customImageUrl };
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    if (immediate) {
      void persistTheme(color, pattern, customImageUrl);
      return;
    }
    saveTimerRef.current = setTimeout(() => {
      const l = latestRef.current;
      void persistTheme(l.color, l.pattern, l.customImage);
    }, 350);
  };

  const onColorChange = (color: string) => {
    setSelectedColor(color);
    setCustomImage("");
    scheduleSave(color, selectedPattern, "", false);
  };

  const onPatternSelect = async (pattern: ThemePattern) => {
    setSelectedPattern(pattern);
    setCustomImage("");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistTheme(selectedColor, pattern, "", true);
  };

  const searchUnsplash = async () => {
    const q = unsplashQuery.trim();
    if (!q) return;
    setUnsplashLoading(true);
    try {
      const res = await apiFetch(`/api/unsplash/search?q=${encodeURIComponent(q)}&per_page=30`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUnsplashResults(Array.isArray(data?.results) ? data.results : []);
        setUnsplashSearched(true);
        setActiveTab("unsplash");
      } else {
        setUnsplashResults([]);
        setUnsplashSearched(true);
      }
    } catch {
      setUnsplashResults([]);
      setUnsplashSearched(true);
    } finally {
      setUnsplashLoading(false);
    }
  };

  const applyUnsplashImage = async (imageUrl: string) => {
    setCustomImage(imageUrl);
    setSelectedPattern("none");
    setSelectedColor(DEFAULT_COLOR);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistTheme(DEFAULT_COLOR, "none", imageUrl, false);
  };

  const onReset = async () => {
    setSelectedColor(DEFAULT_COLOR);
    setSelectedPattern("none");
    setCustomImage("");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistTheme(DEFAULT_COLOR, "none", "", true);
  };

  const uploadCustomImage = async (file: File) => {
    if (!userId) return;
    setUploading(true);
    setStatus({ type: "", message: "" });
    try {
      const contentType = file.type || "image/jpeg";
      const presign = await apiFetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name || `theme-${Date.now()}.jpg`,
          contentType,
          folder: "theme-backgrounds",
        }),
      });
      const presignData = await presign.json().catch(() => ({}));
      if (!presign.ok) throw new Error(presignData?.error || "Upload failed");
      const { signedUrl, publicUrl } = presignData;
      if (!signedUrl || !publicUrl) throw new Error("Upload failed");

      const put = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!put.ok) throw new Error("Upload failed");

      setCustomImage(publicUrl);
      setSelectedPattern("none");
      setSelectedColor(DEFAULT_COLOR);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      await persistTheme(DEFAULT_COLOR, "none", publicUrl, true);
    } catch (e: any) {
      console.error("Theme image upload failed:", e);
      setStatus({ type: "error", message: e?.message || "Couldn't upload image. Please try again." });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#E53945]/30 border-t-[#E53945] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-28 font-sans selection:bg-[#E53945]/30">
      <TopBar />
      <div className="max-w-2xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+5rem)] pb-4">
        <div className="mb-5">
          <h1 className="text-2xl font-black tracking-tight mb-1 flex items-center gap-2">
            <Palette size={22} className="text-white/70" /> App Theme
          </h1>
          <p className="text-sm text-white/50">
            Pick a background theme or upload your own image. It applies automatically across the site when you’re logged in.
          </p>
        </div>

        <div className="mb-8">
          {/* Two circular buttons, side by side: upload your own image + pick a theme color */}
          <div className={`flex items-center justify-center gap-5 ${uploading || saving ? "opacity-60 pointer-events-none" : ""}`}>
            <div className="relative group" title={uploading ? "Uploading..." : "Upload your own image"}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 rounded-full"
                aria-label="Upload your own image"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadCustomImage(f);
                }}
              />
              <div className="w-16 h-16 rounded-full border border-white/15 bg-white/[0.04] overflow-hidden flex items-center justify-center shrink-0 group-hover:border-white/30 transition">
                {customImage ? (
                  <img src={customImage} alt="Custom theme" className="w-full h-full object-cover" />
                ) : uploading ? (
                  <Loader2 size={22} className="text-white/60 animate-spin" />
                ) : (
                  <ImagePlus size={22} className="text-white/60 group-hover:text-white transition" />
                )}
              </div>
            </div>

            <div
              className="relative w-16 h-16 rounded-full border border-white/20 overflow-hidden shrink-0"
              style={{ background: selectedColor }}
              title={`Theme color ${selectedColor.toUpperCase()}`}
            >
              <input
                type="color"
                value={selectedColor}
                onChange={(e) => onColorChange(e.target.value)}
                aria-label="Choose theme color"
                className="absolute inset-0 w-full h-full cursor-pointer opacity-0 rounded-full"
              />
            </div>

            {/* 3rd circular button: abstracts (opens the Abstracts tab below; Abstract pill removed) */}
            <button
              type="button"
              onClick={() => setActiveTab("abstract")}
              aria-label="Abstracts"
              title="Abstracts"
              className={`w-16 h-16 rounded-full border overflow-hidden shrink-0 flex items-center justify-center transition ${activeTab === "abstract" ? "border-[#E53945] bg-white/[0.08]" : "border-white/15 bg-white/[0.04] hover:border-white/30"}`}
            >
              <Shapes size={22} className={activeTab === "abstract" ? "text-white" : "text-white/60"} />
            </button>
          </div>
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Background Themes</p>
            <div className="text-xs font-medium text-white/50 h-4 flex items-center gap-1">
              {saving && !uploading ? "Applying..." : saved ? <><Check size={13} className="text-emerald-400" /><span className="text-emerald-400">Applied</span></> : null}
            </div>
          </div>
          {/* 4 tab sections */}
          <div className="mb-3 flex gap-2 overflow-x-auto scrollbar-hide" role="tablist" aria-label="Theme categories">
            {THEME_TABS.map((tab) => {
              const selected = activeTab === tab.category;
              return (
                <button
                  key={tab.category}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.category)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${selected ? "bg-[#E53945] text-white" : "bg-white/[0.06] text-white/60 hover:text-white hover:bg-white/10"}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {/* Unsplash search -> full grid like the tabs */}
          <div className="mb-3 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">
            <Search size={16} className="text-white/45 shrink-0" />
            <input
              value={unsplashQuery}
              onChange={(e) => setUnsplashQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void searchUnsplash(); }}
              placeholder="Search Unsplash images…"
              className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
              aria-label="Search Unsplash images"
            />
            <button type="button" onClick={() => void searchUnsplash()} disabled={unsplashLoading} className="text-xs font-semibold text-white/70 hover:text-white disabled:opacity-50">
              {unsplashLoading ? "Searching…" : "Search"}
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {(activeTab === "unsplash"
              ? unsplashResults.map((p) => ({ id: `usp-${p.id}`, label: p.label, image: p.image, pattern: null as null }))
              : THEME_PATTERNS_ALL.filter((p) => p.category === activeTab).map((p) => ({ id: p.id, label: p.label, image: p.image, pattern: p.id as string | null }))
            ).map((p) => {
              const active = !customImage && p.pattern != null && selectedPattern === p.pattern;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { if (p.pattern != null) { void onPatternSelect(p.pattern); } else if (p.image) { void applyUnsplashImage(p.image); } }}
                  className={`group flex flex-col items-center gap-2`}
                >
                  <div
                    className={`w-full aspect-square rounded-2xl border overflow-hidden transition ${active ? "border-[#E53945] ring-2 ring-[#E53945]/30" : "border-white/10 hover:border-white/25"}`}
                    style={p.pattern != null
                      ? getThemeBackdropStyle(getBackdropFromColor(selectedColor, p.pattern) || (p.pattern === "none" ? `linear-gradient(to bottom, ${selectedColor}, #09090b)` : JSON.stringify({ __trooflixTheme: true, v: 1, color: selectedColor, pattern: p.pattern })))
                      : { backgroundImage: `url(${p.image})`, backgroundSize: "cover", backgroundPosition: "center" }}
                  />
                </button>
              );
            })}
            {activeTab === "unsplash" && unsplashSearched && !unsplashLoading && unsplashResults.length === 0 && (
              <p className="col-span-full text-sm text-white/50 py-8 text-center">No Unsplash images for that search.</p>
            )}
          </div>
        </div>

        {status.message && (
          <div
            className={`mt-5 rounded-xl px-4 py-3 text-sm font-medium ${
              status.type === "success"
                ? "bg-emerald-950/30 border border-emerald-600/40 text-emerald-300"
                : "bg-red-950/30 border border-red-600/40 text-red-300"
            }`}
          >
            {status.message}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </main>
  );
}
