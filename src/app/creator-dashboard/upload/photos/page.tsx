"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, UploadCloud, ChevronRight, X, Images } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import { getCachedUser } from "@/lib/cache";
import { uploadPhotoPost } from "@/lib/photoPostUpload";
import { SUB_CATEGORIES } from "@/lib/videoTypes";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_IMAGES = 10;

function PhotoUploadContent() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    getCachedUser().then((u) => {
      if (!u) router.replace("/login");
    }).catch(() => router.replace("/login"));
  }, [router]);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const onPick = (list?: FileList | null) => {
    const picked = Array.from(list || []);
    if (!picked.length) return;
    const invalid = picked.find((f) => !ALLOWED_TYPES.includes(f.type) || f.size > MAX_BYTES);
    if (invalid) {
      setError("Only JPG, PNG, WebP, or AVIF images up to 20 MB each are supported.");
      return;
    }
    setError("");
    setFiles((prev) => [...prev, ...picked].slice(0, MAX_IMAGES));
  };

  const removeAt = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const next = () => {
    if (step === 1 && files.length === 0) { setError("Please choose at least one photo."); return; }
    if (step === 2 && !description.trim()) { setError("Please write a caption or description."); return; }
    if (step === 3 && !(subCategory || customCategory.trim()) && !description.trim()) {
      setError("Please choose a category or write a description.");
      return;
    }
    setError("");
    if (step < 3) setStep(step + 1);
    else void publish();
  };

  const publish = async () => {
    if (!files.length) return;
    setLoading(true);
    setProgress(0);
    setError("");
    try {
      const firstLine = description.trim().split("\n")[0].trim();
      await uploadPhotoPost(files, {
        title: firstLine.slice(0, 80) || "Photos",
        description: description.trim().slice(0, 800),
        category: customCategory.trim() || subCategory || "Photos",
        onProgress: setProgress,
      });
      setSuccess(true);
      setTimeout(() => router.push("/"), 1800);
    } catch (e: any) {
      setError(e?.message || "Upload failed. Please try again.");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-[#09090B] text-white flex flex-col items-center justify-center px-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-[#1ed760]/20 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 size={40} className="text-[#1ed760]" />
        </motion.div>
        <h1 className="text-2xl font-bold mb-2">Photos published</h1>
        <p className="text-white/50 text-sm">Taking you home…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090B] text-white pb-32 font-sans">
      <TopBar />
      <div className="max-w-xl mx-auto px-4 pt-[calc(env(safe-area-inset-top)+5rem)]">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => step > 1 ? setStep(step - 1) : router.back()} className="p-2 text-white/70 hover:text-white"><ArrowLeft size={24} /></button>
          <div className="flex gap-1.5">
            {[1, 2, 3].map(n => <span key={n} className={`h-1.5 w-6 rounded-full ${n <= step ? "bg-[#E53945]" : "bg-white/15"}`} />)}
          </div>
          <span className="w-10 text-right text-xs text-white/40">{step}/3</span>
        </div>

        {step === 1 && (
          <div>
            <h1 className="text-2xl font-black mb-1">Upload photos</h1>
            <p className="text-sm text-white/50 mb-6">Select multiple photos to create a swipeable post.</p>
            <div
              onClick={() => document.getElementById("upload-photos-input")?.click()}
              className="w-full bg-[#1c1c1e] border border-dashed border-white/20 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-[#E53945] transition min-h-[200px]"
            >
              {files.length ? <Images size={40} className="text-[#E53945] mb-3" /> : <UploadCloud size={40} className="text-white/50 mb-3" />}
              <span className="text-sm font-bold text-white text-center">
                {files.length ? `${files.length} photo${files.length === 1 ? "" : "s"} selected · Add more` : "Tap to choose photos"}
              </span>
              <span className="text-xs text-white/40 mt-2">Up to {MAX_IMAGES} photos · JPG, PNG, WebP, AVIF</span>
            </div>
            <input
              id="upload-photos-input"
              type="file"
              accept={ALLOWED_TYPES.join(",")}
              multiple
              className="hidden"
              onChange={e => { onPick(e.target.files); e.target.value = ""; }}
            />

            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-4">
                {previews.map((src, i) => (
                  <div key={src} className="relative aspect-square rounded-xl overflow-hidden bg-[#1c1c1e] border border-white/10">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeAt(i)}
                      aria-label="Remove photo"
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X size={13} />
                    </button>
                    {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white">COVER</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="text-2xl font-black mb-1">Description</h1>
            <p className="text-sm text-white/50 mb-6">Tell people what these photos are about. The first line becomes the title.</p>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={6}
              placeholder="Write a caption..."
              className="w-full bg-[#1c1c1e] border border-white/10 rounded-2xl p-4 text-white placeholder:text-white/30 outline-none focus:border-[#E53945] resize-none"
              autoFocus
            />
            <p className="mt-2 text-xs text-white/40 text-right">{description.length}/800</p>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="text-2xl font-black mb-1">Category</h1>
            <p className="text-sm text-white/50 mb-6">Pick a topic, or type your own.</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {SUB_CATEGORIES.map(c => (
                <button
                  key={c}
                  onClick={() => { setSubCategory(c); setCustomCategory(""); }}
                  className={`px-4 py-2 rounded-full border text-sm font-semibold transition ${subCategory === c ? "bg-[#E53945] border-[#E53945] text-white" : "bg-white/5 border-white/10 text-white/60 hover:border-white/25"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-[#1c1c1e] border border-white/10 rounded-xl px-4">
              <input
                value={customCategory}
                onChange={e => { setCustomCategory(e.target.value); if (e.target.value) setSubCategory(""); }}
                placeholder="Or type your own category..."
                className="flex-1 bg-transparent py-3.5 text-white placeholder:text-white/30 outline-none"
              />
              {customCategory && <button onClick={() => setCustomCategory("")} className="text-white/40"><X size={16} /></button>}
            </div>
          </div>
        )}

        {error && <p className="mt-5 text-sm text-red-400">{error}</p>}

        {loading ? (
          <div className="mt-8 bg-[#1c1c1e] border border-white/10 rounded-xl p-4">
            <div className="flex justify-between text-sm mb-2"><span className="text-white/60">Uploading…</span><span className="font-bold">{progress}%</span></div>
            <div className="h-2 bg-black rounded-full overflow-hidden"><div className="h-full bg-[#E53945] transition-all" style={{ width: progress + "%" }} /></div>
          </div>
        ) : (
          <button onClick={next} className="mt-8 w-full bg-[#E53945] hover:bg-[#d12e39] text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition">
            {step === 3 ? "Publish photos" : "Continue"} <ChevronRight size={18} />
          </button>
        )}
      </div>
      <MobileBottomNav />
    </main>
  );
}

export default function PhotoUploadPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}><PhotoUploadContent /></Suspense>;
}
