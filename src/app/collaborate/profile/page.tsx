"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Camera, Eye, Loader2, MessageCircle, Plus, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import { apiFetch } from "@/lib/api-fetch";
import { COLLAB_TAGS } from "@/lib/collaborateTags";
import { Eyebrow } from "@/components/collaborate/CollabUI";

export default function CollaborateProfilePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [existing, setExisting] = useState<any>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [customTag, setCustomTag] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    getCachedUser()
      .then(async (u) => {
        setMe(u);
        if (!u) {
          setLoading(false);
          return;
        }
        const [collabRes, profileRes] = await Promise.all([
          fetch("/api/collaborate/profile", { cache: "no-store" }),
          fetch(`/api/profile?user_id=${u.id}`, { cache: "no-store" }).catch(() => null),
        ]);
        const collab = await collabRes.json().catch(() => null);
        const troo = profileRes ? await profileRes.json().catch(() => null) : null;
        const p = collab?.profile;
        setExisting(p || null);
        setPhotoUrl(p?.photo_url || troo?.profile?.avatar_url || "");
        setDisplayName(p?.display_name || troo?.profile?.display_name || troo?.profile?.username || "");
        setBio(p?.bio || "");
        setTags(Array.isArray(p?.tags) ? p.tags : []);
        setActive(p?.active ?? true);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const presign = await apiFetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "image/jpeg",
          folder: "collaborate",
        }),
      });
      if (!presign.ok) throw new Error("Upload failed");
      const { signedUrl, publicUrl } = await presign.json();
      const put = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      if (!put.ok) throw new Error("Upload failed");
      setPhotoUrl(publicUrl);
      toast.success("Photo uploaded");
    } catch {
      toast.error("Couldn't upload that photo");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 3) {
        toast.error("Pick exactly three");
        return prev;
      }
      return [...prev, tag];
    });
  };

  const addCustomTag = () => {
    const t = customTag.trim().slice(0, 28);
    if (!t) return;
    if (tags.length >= 3) return toast.error("Pick exactly three");
    if (tags.some((x) => x.toLowerCase() === t.toLowerCase())) return toast.error("Already added");
    setTags((prev) => [...prev, t]);
    setCustomTag("");
  };

  const save = async () => {
    if (!photoUrl) return toast.error("Add a profile photograph");
    if (tags.length !== 3) return toast.error("Pick exactly three categories");
    if (!bio.trim()) return toast.error("Write a short bio");
    setSaving(true);
    try {
      const r = await fetch("/api/collaborate/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, photoUrl, bio, tags }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Save failed");
      toast.success(existing ? "Profile updated" : "You're live on Collaborate");
      router.push("/collaborate");
    } catch (e: any) {
      toast.error(e?.message || "Couldn't save your profile");
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    const next = !active;
    setActive(next);
    try {
      const r = await fetch("/api/collaborate/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
      if (!r.ok) throw new Error();
      toast.success(next ? "Profile is active" : "Profile hidden");
    } catch {
      setActive(!next);
      toast.error("Couldn't update your profile");
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete your Collaborate profile? Your matches stay in My Connections.")) return;
    try {
      const r = await fetch("/api/collaborate/profile", { method: "DELETE" });
      if (!r.ok) throw new Error();
      toast.success("Collaborate profile deleted");
      router.push("/collaborate");
    } catch {
      toast.error("Couldn't delete your profile");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050506]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
      </main>
    );
  }

  if (!me) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#050506] px-6 text-center text-white">
        <p className="text-lg font-bold">Sign in to set up your Collaborate profile.</p>
        <Link href="/login" className="rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold">Sign in</Link>
      </main>
    );
  }

  const previewCard = (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[26px] bg-[#0c0c0f] ring-1 ring-white/[0.08]">
      {photoUrl ? (
        <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-5xl font-black text-white/10">{displayName?.[0] || "T"}</div>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/90" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-[24px] font-black leading-none tracking-tight text-white">{displayName || "Your name"}</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span key={t} className="rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur">{t}</span>
          ))}
          {tags.length === 0 && <span className="text-[11px] text-white/35">Your three categories appear here</span>}
        </div>
        <p className="mt-3 line-clamp-3 text-[12px] leading-relaxed text-white/60">{bio || "Your bio appears here."}</p>
      </div>
    </div>
  );

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-24 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050506]/80 backdrop-blur-2xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
          <button onClick={() => router.push("/collaborate")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[12px] font-black uppercase tracking-[0.22em] text-white/80">Collaborate Profile</h1>
          <Link href="/collaborate/connections" aria-label="My connections" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <MessageCircle size={17} />
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12 lg:px-8">
        <div className="space-y-8">
          <div>
            <Eyebrow>Your Collaborate identity</Eyebrow>
            <h2 className="mt-2 text-[26px] font-black leading-tight tracking-tight lg:text-[32px]">Build the profile creators meet.</h2>
            <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-white/40">
              This is separate from your Trooflix profile. Show who you are and what you want to make together.
            </p>
          </div>

          {/* Photo */}
          <section>
            <Eyebrow className="mb-2.5">Photograph</Eyebrow>
            <div className="group relative overflow-hidden rounded-[26px] bg-[#0c0c0f] ring-1 ring-white/[0.08]">
              <div className="relative aspect-[4/3] w-full lg:aspect-[16/10]">
                {photoUrl ? (
                  <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/20">
                    <Camera size={30} />
                    <span className="text-xs font-semibold">Add a photograph</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="absolute bottom-3.5 right-3.5 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-bold text-black transition hover:bg-white/90 disabled:opacity-60"
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                  {uploading ? "Uploading…" : photoUrl ? "Change photo" : "Upload photo"}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadPhoto(f);
                  }}
                />
              </div>
            </div>
          </section>

          {/* Display name */}
          <section>
            <Eyebrow className="mb-2.5">Display name</Eyebrow>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              placeholder="How should creators see you?"
              className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-[15px] text-white outline-none transition placeholder:text-white/20 focus:border-[#E53945]/60 focus:bg-white/[0.06]"
            />
          </section>

          {/* Tags */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <Eyebrow>Three categories</Eyebrow>
              <span className={`text-[11px] font-bold ${tags.length === 3 ? "text-[#E53945]" : "text-white/25"}`}>{tags.length}/3</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {COLLAB_TAGS.map((tag) => {
                const selected = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
                      selected
                        ? "border-[#E53945] bg-[#E53945] text-white shadow-[0_8px_24px_-10px_rgba(229,57,69,0.9)]"
                        : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomTag(); } }}
                maxLength={28}
                placeholder="Or write your own keyword…"
                className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white outline-none placeholder:text-white/20 focus:border-[#E53945]/60"
              />
              <button type="button" onClick={addCustomTag} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/60 transition hover:bg-white/10 hover:text-white">
                <Plus size={16} />
              </button>
            </div>
          </section>

          {/* Bio */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <Eyebrow>Short bio</Eyebrow>
              <span className="text-[11px] font-semibold text-white/20">{bio.length}/200</span>
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 200))}
              rows={4}
              placeholder="Who you are and the kind of collaboration you're looking for…"
              className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-[14px] leading-relaxed text-white outline-none transition placeholder:text-white/20 focus:border-[#E53945]/60 focus:bg-white/[0.06]"
            />
          </section>

          {/* Preview (mobile) */}
          <section className="lg:hidden">
            <button type="button" onClick={() => setPreview(true)} className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-3.5 text-[13px] font-bold text-white/60 transition hover:bg-white/[0.07] hover:text-white">
              <Eye size={16} /> Preview my card
            </button>
          </section>

          {/* Actions */}
          <section className="space-y-3 pb-6">
            <button
              onClick={save}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4d57] to-[#d61f2b] py-4 text-[14px] font-black text-white shadow-[0_20px_50px_-18px_rgba(229,57,69,0.9)] transition hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : null}
              {saving ? "Saving…" : existing ? "Save changes" : "Activate my profile"}
            </button>

            {existing && (
              <div className="grid grid-cols-2 gap-3">
                <button onClick={toggleActive} className={`rounded-full border py-3.5 text-[13px] font-bold transition ${active ? "border-white/10 bg-white/[0.03] text-white/50 hover:bg-white/[0.07]" : "border-[#E53945]/40 bg-[#E53945]/10 text-[#ff8a91]"}`}>
                  {active ? "Deactivate" : "Activate"}
                </button>
                <button onClick={remove} className="flex items-center justify-center gap-2 rounded-full border border-red-500/20 bg-red-500/[0.05] py-3.5 text-[13px] font-bold text-red-400 transition hover:bg-red-500/10">
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Live preview - desktop */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <div className="mb-3 flex items-center justify-between">
              <Eyebrow>Live preview</Eyebrow>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white/25">
                <Sparkles size={11} /> as creators see you
              </span>
            </div>
            {previewCard}
            <p className="mt-4 text-center text-[11px] leading-relaxed text-white/25">
              Your card appears full-screen in the discovery deck.
            </p>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[500] flex items-center justify-center bg-black/85 p-6 backdrop-blur-md lg:hidden" onClick={() => setPreview(false)}>
            <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
              {previewCard}
              <div className="mt-4 flex items-center justify-center gap-3">
                <button onClick={() => setPreview(false)} className="mx-auto flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[12px] font-bold text-white/70">
                  <X size={13} /> Close preview
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
