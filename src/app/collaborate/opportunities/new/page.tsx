"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import { COLLAB_TAGS } from "@/lib/collaborateTags";
import { Eyebrow } from "@/components/collaborate/CollabUI";

const ROLES = ["Presenter", "Podcast host", "Video editor", "Researcher", "Camera operator", "Writer", "Producer", "Guest", "Voice actor", "Animator", "Designer", "Developer", "Musician", "Other"];

const COMPENSATION = [
  { id: "paid", label: "Paid", hint: "TrooCoins" },
  { id: "revshare", label: "Revenue share", hint: "Split the upside" },
  { id: "unpaid", label: "Unpaid", hint: "For the love of it" },
  { id: "negotiable", label: "Open to discuss", hint: "Let's talk" },
] as const;

const LOCATIONS = [
  { id: "remote", label: "Remote" },
  { id: "in-person", label: "In person" },
  { id: "hybrid", label: "Hybrid" },
] as const;

export default function NewOpportunityPage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [compensation, setCompensation] = useState<(typeof COMPENSATION)[number]["id"]>("negotiable");
  const [amountTc, setAmountTc] = useState("");
  const [location, setLocation] = useState<(typeof LOCATIONS)[number]["id"]>("remote");
  const [expiryDays, setExpiryDays] = useState(30);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCachedUser().then(async (u) => {
      setMe(u);
      if (!u) return;
      const r = await fetch("/api/collaborate/profile", { cache: "no-store" }).catch(() => null);
      const d = r ? await r.json().catch(() => null) : null;
      setHasProfile(Boolean(d?.profile));
    });
  }, []);

  const toggleRole = (role: string) => {
    setRoles((prev) => {
      if (prev.includes(role)) return prev.filter((r) => r !== role);
      if (prev.length >= 5) {
        toast.error("Up to five roles");
        return prev;
      }
      return [...prev, role];
    });
  };

  const submit = async () => {
    if (!title.trim()) return toast.error("Give your opportunity a title");
    if (description.trim().length < 10) return toast.error("Describe what you're looking for");
    setSaving(true);
    try {
      const r = await fetch("/api/collaborate/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          roles,
          category,
          compensation,
          amountTc: compensation === "paid" ? Number(amountTc) || 0 : 0,
          location,
          expiryDays,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Couldn't post your opportunity");
      toast.success("Opportunity posted");
      router.push(`/collaborate/opportunities/${d.opportunity.id}`);
    } catch (e: any) {
      toast.error(e?.message || "Couldn't post your opportunity");
      setSaving(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-28 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050506]">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3">
          <button onClick={() => router.push("/collaborate")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[12px] font-black uppercase tracking-[0.22em] text-white/80">Post an opportunity</h1>
          <span className="h-9 w-9" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl space-y-7 px-5 pt-7">
        <div>
          <Eyebrow>New listing</Eyebrow>
          <h2 className="mt-2 text-[25px] font-black leading-tight tracking-tight">What are you making?</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/40">
            Tell the Trooflix creator community what you&apos;re working on and who you need.
          </p>
        </div>

        {me && hasProfile === false && (
          <div className="rounded-2xl border border-[#E53945]/25 bg-[#E53945]/[0.08] p-5">
            <p className="text-[13px] font-bold">You need a Collaborate profile first.</p>
            <p className="mt-1 text-[11.5px] text-white/45">Opportunities are posted under your creator identity.</p>
            <Link href="/collaborate/profile" className="mt-3 inline-flex rounded-full bg-[#E53945] px-5 py-2.5 text-[12px] font-bold text-white">
              Create my profile
            </Link>
          </div>
        )}

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <Eyebrow className="mb-2">Title</Eyebrow>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={90}
            placeholder="e.g. Looking for a documentary presenter"
            className="w-full bg-transparent text-[15px] font-semibold text-white outline-none placeholder:font-normal placeholder:text-white/20"
          />
        </section>

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="mb-2 flex items-center justify-between">
            <Eyebrow>Description</Eyebrow>
            <span className="text-[10px] text-white/20">{description.length}/800</span>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 800))}
            rows={5}
            placeholder="Tell people about your project, what you need and what you're hoping to achieve…"
            className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-white outline-none placeholder:text-white/20"
          />
        </section>

        <section>
          <Eyebrow className="mb-2.5">Who do you need?</Eyebrow>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={`rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
                  roles.includes(role)
                    ? "border-[#E53945] bg-[#E53945] text-white"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </section>

        <section>
          <Eyebrow className="mb-2.5">Category</Eyebrow>
          <div className="flex flex-wrap gap-2">
            {COLLAB_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setCategory((prev) => (prev === tag ? "" : tag))}
                className={`rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
                  category === tag
                    ? "border-white/70 bg-white text-black"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </section>

        <section>
          <Eyebrow className="mb-2.5">Compensation</Eyebrow>
          <div className="grid grid-cols-2 gap-2">
            {COMPENSATION.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCompensation(c.id)}
                className={`rounded-2xl border px-4 py-3 text-left transition ${
                  compensation === c.id ? "border-[#E53945]/60 bg-[#E53945]/10" : "border-white/10 bg-white/[0.03] hover:border-white/20"
                }`}
              >
                <span className="block text-[13px] font-bold text-white">{c.label}</span>
                <span className="block text-[10.5px] text-white/35">{c.hint}</span>
              </button>
            ))}
          </div>
          {compensation === "paid" && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <span className="text-[12px] font-bold text-[#E53945]">TC</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={amountTc}
                onChange={(e) => setAmountTc(e.target.value)}
                placeholder="Amount in TrooCoins, e.g. 750"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-white/20"
              />
            </div>
          )}
        </section>

        <section>
          <Eyebrow className="mb-2.5">Working arrangement</Eyebrow>
          <div className="grid grid-cols-3 gap-2">
            {LOCATIONS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLocation(l.id)}
                className={`flex items-center justify-center gap-1.5 rounded-full border py-2.5 text-[12px] font-semibold transition ${
                  location === l.id ? "border-white/60 bg-white text-black" : "border-white/10 bg-white/[0.03] text-white/50 hover:text-white"
                }`}
              >
                <MapPin size={12} /> {l.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <Eyebrow className="mb-2.5">Listing length</Eyebrow>
          <div className="grid grid-cols-3 gap-2">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setExpiryDays(d)}
                className={`rounded-full border py-2.5 text-[12px] font-semibold transition ${
                  expiryDays === d ? "border-white/60 bg-white text-black" : "border-white/10 bg-white/[0.03] text-white/50 hover:text-white"
                }`}
              >
                {d} days
              </button>
            ))}
          </div>
        </section>

        <button
          onClick={submit}
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4d57] to-[#d61f2b] py-4 text-[14px] font-black text-white shadow-[0_20px_50px_-18px_rgba(229,57,69,0.9)] transition hover:brightness-110 disabled:opacity-60"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {saving ? "Posting…" : "Publish opportunity"}
        </button>
      </div>
    </main>
  );
}
