"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Film, Images, Loader2, Sparkles, UploadCloud, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser, upsertCachedVideo, removeCachedVideo } from "@/lib/cache";
import { r2MultipartUpload } from "@/lib/r2Upload";
import { createClient } from "@/utils/supabase/client";
import { SUB_CATEGORIES } from "@/lib/videoTypes";

const DRAFT_KEY = "trooflix:upload-draft";

type Format = "video" | "short";

function captureFrame(file: File, time: number): Promise<{ blob: Blob | null; duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      let blob: Blob | null = null;
      try {
        const c = document.createElement("canvas");
        c.width = v.videoWidth || 720;
        c.height = v.videoHeight || 1280;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(v, 0, 0, c.width, c.height);
          // Convert data URL to Blob
          const dataUrl = c.toDataURL("image/jpeg", 0.85);
          const arr = dataUrl.split(",");
          const byteStr = atob(arr[1]);
          const bytes = new Uint8Array(byteStr.length);
          for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);
          blob = new Blob([bytes], { type: "image/jpeg" });
        }
      } catch {}
      const result = { blob, duration: Number.isFinite(v.duration) ? v.duration : 0, width: v.videoWidth || 0, height: v.videoHeight || 0 };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    v.addEventListener("seeked", finish, { once: true });
    v.addEventListener("loadeddata", () => {
      try { v.currentTime = Math.min(Math.max(time, 0.05), Math.max(0.05, (v.duration || 3) - 0.1)); } catch { finish(); }
    }, { once: true });
    v.addEventListener("error", () => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve({ blob: null, duration: 0, width: 0, height: 0 });
    }, { once: true });
    // Always settle — never leave the composer stuck on a spinner.
    setTimeout(finish, 2500);
  });
}

export default function UploadComposerSheet() {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("video");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [coverBlob, setCoverBlob] = useState<Blob | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [duration, setDuration] = useState(0);
  const [orientation, setOrientation] = useState<"landscape" | "portrait" | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [mainType, setMainType] = useState("other");
  const [coverTime, setCoverTime] = useState(0.5);
  const [previewMuted, setPreviewMuted] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [savingCover, setSavingCover] = useState(false);
  const [error, setError] = useState("");

  const previewRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Open from + button (or direct links)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.format === "short") setFormat("short");
      setOpen(true);
      window.dispatchEvent(new Event("trooflix:pause-home-previews"));
    };
    const onClose = () => closeSheet();
    window.addEventListener("open-upload-composer", onOpen as EventListener);
    window.addEventListener("close-upload-composer", onClose);
    return () => {
      window.removeEventListener("open-upload-composer", onOpen as EventListener);
      window.removeEventListener("close-upload-composer", onClose);
    };
  }, []);

  // Direct links to /creator-dashboard/upload redirect to /?compose=1
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("compose") === "1") {
      setOpen(true);
      window.dispatchEvent(new Event("trooflix:pause-home-previews"));
    }
  }, []);

  // Restore draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d?.format) setFormat(d.format);
      if (typeof d?.title === "string") setTitle(d.title);
      if (typeof d?.description === "string") setDescription(d.description);
      if (typeof d?.category === "string") setCategory(d.category);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ format, title, description, category }));
    } catch {}
  }, [format, title, description, category]);

  const closeSheet = () => {
    setOpen(false);
    setError("");
    if (previewRef.current) previewRef.current.pause();
    window.dispatchEvent(new Event("trooflix:resume-home-previews"));
  };

  const onPick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("video/")) { setError("Please choose a video file."); return; }
    setError("");
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (coverUrl) URL.revokeObjectURL(coverUrl);
    const url = URL.createObjectURL(f);
    setFile(f);
    setPreviewUrl(url);
    setTitle((prev) => prev || f.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80));
    setCoverTime(0.5);
    setSavingCover(true);
    const meta = await captureFrame(f, 0.5);
    setSavingCover(false);
    setDuration(meta.duration);
    setCoverBlob(meta.blob);
    if (meta.blob) setCoverUrl(URL.createObjectURL(meta.blob));
    if (meta.width && meta.height) {
      const isPortrait = meta.height > meta.width;
      setOrientation(isPortrait ? "portrait" : "landscape");
      // Soft suggestion only — never override the creator's choice.
      if (!title) setFormat(isPortrait ? "short" : "video");
    }
  };

  const onScrubCover = async (time: number) => {
    if (!file) return;
    setCoverTime(time);
    setSavingCover(true);
    const meta = await captureFrame(file, time);
    setCoverBlob(meta.blob);
    if (meta.blob) setCoverUrl(URL.createObjectURL(meta.blob));
    setSavingCover(false);
  };

  const publish = async () => {
    if (!file) { setError("Choose a video first."); return; }
    if (!description.trim()) { setError("Add a caption so people know what this is."); return; }
    setError("");
    const capturedFile = file;
    const capturedCover = coverBlob;
    const capturedTitle = title.trim() || description.trim().split("\n")[0].slice(0, 80) || "Untitled";
    const capturedDesc = description.trim();
    const capturedFormat = format;
    const capturedCategory = customCategory.trim() || category || "General";
    const capturedType = capturedFormat === "short" ? "short" : mainType;
    const capturedDuration = duration > 0 ? Math.floor(duration / 60) + ":" + String(Math.floor(duration % 60)).padStart(2, "0") : "";
    const localPoster = coverUrl || previewUrl;

    // Close immediately — upload happens in the background.
    closeSheet();
    const optimisticId = Date.now();
    const draftVideo: any = {
      id: optimisticId,
      title: capturedTitle,
      description: capturedDesc,
      category: capturedCategory,
      type: capturedType,
      videoUrl: previewUrl,
      posterUrl: localPoster,
      backdropUrl: localPoster,
      creatorId: null,
      uploaderUserId: null,
      views: 0,
      createdAt: new Date().toISOString(),
      duration: capturedDuration,
      feed_visible: true,
      __uploading: true,
    };
    upsertCachedVideo(draftVideo);
    toast("Publishing your " + (capturedFormat === "short" ? "short" : "video") + "…");

    // Reset form for next time
    setFile(null);
    setPreviewUrl("");
    setCoverUrl("");
    setCoverBlob(null);
    setTitle("");
    setDescription("");
    setCategory("");
    setCustomCategory("");
    setProgress(0);

    try {
      setUploading(true);
      const user = await getCachedUser();
      if (!user) throw new Error("Not logged in");
      const supabase = createClient();
      const { data: profile } = await supabase.from("profiles").select("creator_id").eq("user_id", user.id).maybeSingle();

      const mediaRes = await r2MultipartUpload(capturedFile, { folder: "videos", onProgress: (p) => setProgress(Math.round(p / 2)) });
      let posterUrl = "";
      if (capturedCover) {
        const tf = new File([capturedCover], "poster.jpg", { type: "image/jpeg" });
        const tRes = await r2MultipartUpload(tf, { folder: "thumbnails", onProgress: (p) => setProgress(50 + Math.round(p / 2)) });
        posterUrl = tRes.publicUrl;
      }
      setProgress(100);

      const res = await fetch("/api/save-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: capturedTitle,
          description: capturedDesc,
          type: capturedType,
          category: capturedCategory,
          creatorId: profile?.creator_id || null,
          uploaderUserId: user.id,
          videoUrl: mediaRes.publicUrl,
          posterUrl: posterUrl || mediaRes.publicUrl,
          backdropUrl: posterUrl || mediaRes.publicUrl,
          visibility: "public",
          feed_visible: true,
          duration: capturedDuration,
        }),
      });
      const saved = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(saved?.error || "Upload failed");

      // Replace optimistic card with the real saved video
      upsertCachedVideo({ ...saved, __uploading: false });
      toast.success(capturedFormat === "short" ? "Short published to Reels" : "Video published to Home");
    } catch (e: any) {
      removeCachedVideo(optimisticId);
      toast.error(e?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const canPublish = Boolean(file && description.trim());

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSheet}
            className="fixed inset-0 z-[400] bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="fixed inset-x-0 bottom-0 z-[401] max-h-[94dvh] overflow-y-auto rounded-t-[32px] border-t border-white/15 bg-[#0c0c0f] text-white pb-[calc(env(safe-area-inset-bottom)+24px)] shadow-[0_-20px_70px_rgba(0,0,0,0.8)] lg:bottom-auto lg:top-1/2 lg:left-1/2 lg:right-auto lg:w-full lg:max-w-lg lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[32px] lg:border"
          >
            {/* Handle + header */}
            <div className="sticky top-0 z-20 bg-[#0c0c0f]/95 backdrop-blur-xl px-5 pt-3 pb-3 border-b border-white/[0.06]">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 lg:hidden" />
              <div className="flex items-center justify-between">
                <button onClick={closeSheet} className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition" aria-label="Close">
                  <X size={20} />
                </button>
                <h2 className="text-[17px] font-black tracking-tight">Create</h2>
                <button
                  onClick={publish}
                  disabled={!canPublish}
                  className={`rounded-full px-4 py-2 text-[13px] font-black transition ${canPublish ? "bg-[#E53945] text-white active:scale-95" : "bg-white/10 text-white/35 cursor-not-allowed"}`}
                >
                  Post
                </button>
              </div>
            </div>

            <div className="px-5 pt-5 space-y-5">
              {/* Format selector */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/40 mb-2.5">Where should it appear?</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {([
                    { id: "video" as const, label: "Video", where: "Home page", ratio: "16:9", Icon: Film },
                    { id: "short" as const, label: "Short / Reel", where: "Reels page", ratio: "9:16", Icon: Sparkles },
                  ]).map(({ id, label, where, ratio, Icon }) => {
                    const recommended = orientation && ((orientation === "portrait" && id === "short") || (orientation === "landscape" && id === "video"));
                    const selected = format === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFormat(id)}
                        className={`relative rounded-2xl border p-3.5 text-left transition ${selected ? "bg-[#E53945]/15 border-[#E53945]" : "bg-white/[0.04] border-white/10 hover:border-white/25"}`}
                      >
                        {recommended && <span className="absolute right-2 top-2 rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-white/80">BEST</span>}
                        <Icon size={20} className={selected ? "text-[#ff8a91]" : "text-white/60"} />
                        <p className="mt-2 text-[14px] font-black text-white">{label}</p>
                        <p className="text-[11px] text-white/55">{where}</p>
                        <span className="mt-1.5 inline-block rounded-full border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9px] font-bold text-white/60">{ratio}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Media picker / preview */}
              {!file ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="w-full min-h-[230px] rounded-2xl border border-dashed border-white/20 bg-white/[0.03] hover:border-[#E53945] transition flex flex-col items-center justify-center gap-3"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E53945]/15">
                    <UploadCloud size={28} className="text-[#E53945]" />
                  </div>
                  <span className="text-[15px] font-bold text-white">Choose a video</span>
                  <span className="text-[12px] text-white/45">{format === "short" ? "9:16 vertical clips work best" : "16:9 horizontal videos work best"}</span>
                </button>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
                  <video
                    ref={previewRef}
                    src={previewUrl}
                    muted={previewMuted}
                    loop
                    playsInline
                    autoPlay
                    onLoadedMetadata={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
                    className={`w-full ${format === "short" ? "aspect-[9/16] max-h-[420px] object-contain" : "aspect-video object-cover"}`}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewMuted((m) => !m)}
                    aria-label={previewMuted ? "Unmute preview" : "Mute preview"}
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
                  >
                    {previewMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm"
                  >
                    Change
                  </button>

                  {/* Cover frame picker */}
                  <div className="border-t border-white/10 bg-[#141418] px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {coverUrl ? (
                        <img src={coverUrl} alt="Cover" className="h-11 w-16 shrink-0 rounded-lg object-cover border border-white/10" />
                      ) : (
                        <div className="h-11 w-16 shrink-0 rounded-lg bg-white/10 flex items-center justify-center">
                          {savingCover ? <Loader2 size={16} className="animate-spin text-white/60" /> : <Images size={16} className="text-white/40" />}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-white/75">Cover frame</p>
                        <input
                          type="range"
                          min={0.05}
                          max={Math.max(0.1, duration - 0.1)}
                          step={0.1}
                          value={Math.min(coverTime, Math.max(0.1, duration - 0.1))}
                          onChange={(e) => onScrubCover(Number(e.target.value))}
                          className="mt-1 w-full accent-[#E53945]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ""; }} />

              {/* Title + caption */}
              <div className="space-y-3">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                  placeholder="Title"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[15px] font-bold text-white placeholder:text-white/30 outline-none focus:border-[#E53945]"
                />
                <div className="relative">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Write a caption..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-[#E53945] resize-none"
                  />
                  <span className="absolute bottom-2 right-3 text-[10px] text-white/30">{description.length}</span>
                </div>
              </div>

              {/* Category chips */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/40 mb-2">Category</p>
                <div className="flex flex-wrap gap-2">
                  {SUB_CATEGORIES.slice(0, 12).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => { setCategory(c); setCustomCategory(""); }}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${category === c ? "bg-[#E53945] text-white" : "bg-white/[0.06] text-white/65 hover:bg-white/[0.12]"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <input
                  value={customCategory}
                  onChange={(e) => { setCustomCategory(e.target.value); if (e.target.value) setCategory(""); }}
                  placeholder="Or type your own..."
                  className="mt-2.5 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-[#E53945]"
                />
              </div>

              {error && <p className="text-[13px] text-red-400">{error}</p>}

              <button
                type="button"
                onClick={publish}
                disabled={!canPublish}
                className={`w-full rounded-2xl py-4 text-[15px] font-black flex items-center justify-center gap-2 transition ${canPublish ? "bg-[#E53945] text-white active:scale-[0.98]" : "bg-white/10 text-white/35 cursor-not-allowed"}`}
              >
                <Check size={18} />
                Post {format === "short" ? "Short to Reels" : "Video to Home"}
              </button>
              <p className="pb-1 text-center text-[11px] text-white/35">
                {format === "short" ? "Your short will appear on the Reels page" : "Your video will appear on the Home page"}
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
