"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Ban, Check, Clock, Loader2, MapPin, MessageCircle, Send, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Eyebrow } from "@/components/collaborate/CollabUI";

type Opportunity = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  roles: string[];
  category: string;
  compensation: "paid" | "revshare" | "unpaid" | "negotiable";
  amount_tc?: number | null;
  location: "remote" | "in-person" | "hybrid";
  status: "open" | "closed";
  created_at: string;
  expires_at: string;
  owner: { display_name: string; username: string; avatar_url: string; verification_tick?: string } | null;
};

type Application = {
  id: string;
  applicant_id: string;
  message: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  applicant: { display_name: string; username: string; avatar_url: string; verification_tick?: string } | null;
};

function compLabel(o: Opportunity) {
  if (o.compensation === "paid") return o.amount_tc ? `${o.amount_tc.toLocaleString()} TC` : "Paid";
  if (o.compensation === "revshare") return "Revenue share";
  if (o.compensation === "unpaid") return "Unpaid";
  return "Open to discuss";
}

function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function OpportunityDetail({ id }: { id: string }) {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await fetch(`/api/collaborate/opportunities/${id}`, { cache: "no-store" });
    const d = await r.json().catch(() => null);
    if (!r.ok) {
      setOpportunity(null);
      setLoading(false);
      return;
    }
    setOpportunity(d.opportunity);
    setApplications(Array.isArray(d.applications) ? d.applications : []);
    setIsOwner(Boolean(d.isOwner));
    setLoading(false);
  };

  useEffect(() => {
    getCachedUser()
      .then((u) => {
        setMe(u);
        return load();
      })
      .catch(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const myApplication = applications.find((a) => a.applicant_id === me?.id);

  const apply = async () => {
    setApplying(true);
    try {
      const r = await fetch(`/api/collaborate/opportunities/${id}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: applyMessage }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Couldn't apply");
      toast.success("Interest sent");
      setApplyOpen(false);
      setApplyMessage("");
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Couldn't apply");
    } finally {
      setApplying(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/collaborate/opportunities/${id}/applications`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      toast.success("Application withdrawn");
      await load();
    } catch {
      toast.error("Couldn't withdraw");
    } finally {
      setBusy(false);
    }
  };

  const decide = async (applicationId: string, status: "accepted" | "declined") => {
    setBusy(true);
    try {
      const r = await fetch(`/api/collaborate/opportunities/${id}/applications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status }),
      });
      if (!r.ok) throw new Error();
      toast.success(status === "accepted" ? "Accepted - you can message them now" : "Application declined");
      await load();
    } catch {
      toast.error("Couldn't update that application");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status: "open" | "closed") => {
    setBusy(true);
    try {
      const r = await fetch(`/api/collaborate/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) throw new Error();
      toast.success(status === "closed" ? "Listing closed" : "Listing reopened");
      await load();
    } catch {
      toast.error("Couldn't update the listing");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this opportunity and all its applications?")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/collaborate/opportunities/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      toast.success("Opportunity deleted");
      router.push("/collaborate");
    } catch {
      toast.error("Couldn't delete the opportunity");
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050506]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
      </main>
    );
  }

  if (!opportunity) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#050506] px-6 text-center text-white">
        <p className="text-lg font-bold">This opportunity isn&apos;t available.</p>
        <Link href="/collaborate" className="rounded-full bg-white/[0.08] px-6 py-3 text-sm font-bold">Back to Collaborate</Link>
      </main>
    );
  }

  const o = opportunity;
  const pendingCount = applications.filter((a) => a.status === "pending").length;

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-28 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050506]">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3">
          <button onClick={() => router.push("/collaborate")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[12px] font-black uppercase tracking-[0.22em] text-white/80">Opportunity</h1>
          {isOwner ? (
            <button onClick={remove} disabled={busy} aria-label="Delete" className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/[0.08] text-red-400 transition hover:bg-red-500/15">
              <Trash2 size={16} />
            </button>
          ) : (
            <span className="h-9 w-9" />
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl px-5 pt-6">
        {/* Poster */}
        <div className="flex items-center gap-3">
          <Link href={o.owner?.username ? `/profile/${o.owner.username}` : "#"} className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
            {o.owner?.avatar_url ? (
              <img src={o.owner.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-sm font-bold text-white/50">{(o.owner?.display_name || "T")[0]}</span>
            )}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-[13.5px] font-bold text-white">
              {o.owner?.display_name || "Trooflix Creator"}
              {o.owner?.verification_tick && o.owner.verification_tick !== "none" && <VerifiedBadge size={12} variant={o.owner.verification_tick as any} />}
            </p>
            <p className="text-[11px] text-white/35">{timeAgo(o.created_at)} · expires {new Date(o.expires_at).toLocaleDateString()}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${o.status === "open" ? "bg-emerald-500/10 text-emerald-400" : "bg-white/[0.06] text-white/35"}`}>
            {o.status === "open" ? "Open" : "Closed"}
          </span>
        </div>

        <h2 className="mt-5 text-[26px] font-black leading-[1.05] tracking-tight">{o.title}</h2>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {o.roles.map((r) => (
            <span key={r} className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-white/70">{r}</span>
          ))}
          {o.category && <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-white/70">{o.category}</span>}
        </div>

        <p className="mt-5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-white/60">{o.description}</p>

        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <Eyebrow>Compensation</Eyebrow>
            <p className="mt-1 text-[15px] font-black text-[#ff8a91]">{compLabel(o)}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <Eyebrow>Arrangement</Eyebrow>
            <p className="mt-1 flex items-center gap-1.5 text-[14px] font-bold text-white">
              <MapPin size={13} className="text-white/40" /> {o.location === "remote" ? "Remote" : o.location === "hybrid" ? "Hybrid" : "In person"}
            </p>
          </div>
        </div>

        {/* Applicant view */}
        {!isOwner && (
          <div className="mt-7">
            {myApplication ? (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-bold text-white/70">Your application</p>
                  <span className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider ${
                    myApplication.status === "accepted" ? "bg-emerald-500/10 text-emerald-400" : myApplication.status === "declined" ? "bg-white/[0.06] text-white/35" : "bg-[#E53945]/10 text-[#ff8a91]"
                  }`}>
                    {myApplication.status}
                  </span>
                </div>
                {myApplication.message && <p className="mt-2 text-[12px] leading-relaxed text-white/40">“{myApplication.message}”</p>}
                <div className="mt-3 flex gap-2">
                  {myApplication.status === "accepted" && (
                    <button onClick={() => router.push(`/messages/${o.owner_id}`)} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white py-2.5 text-[12px] font-bold text-black">
                      <MessageCircle size={13} /> Message
                    </button>
                  )}
                  {myApplication.status === "pending" && (
                    <button onClick={withdraw} disabled={busy} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/10 py-2.5 text-[12px] font-bold text-white/50 transition hover:text-white">
                      <X size={13} /> Withdraw
                    </button>
                  )}
                </div>
              </div>
            ) : o.status !== "open" ? (
              <p className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-center text-[12px] text-white/35">This opportunity is closed.</p>
            ) : applyOpen ? (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <Eyebrow className="mb-2">Why you? (optional)</Eyebrow>
                <textarea
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value.slice(0, 400))}
                  rows={3}
                  placeholder="A line about your work, what you bring, and a link if you have one…"
                  className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[13px] leading-relaxed text-white outline-none placeholder:text-white/20 focus:border-[#E53945]/50"
                />
                <div className="mt-3 flex gap-2">
                  <button onClick={() => setApplyOpen(false)} className="rounded-full border border-white/10 px-4 py-2.5 text-[12px] font-bold text-white/45">Cancel</button>
                  <button onClick={apply} disabled={applying} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white py-2.5 text-[12px] font-bold text-black disabled:opacity-60">
                    {applying ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Send interest
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setApplyOpen(true)} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4d57] to-[#d61f2b] py-4 text-[13px] font-black uppercase tracking-[0.12em] text-white shadow-[0_20px_50px_-18px_rgba(229,57,69,0.9)] transition hover:brightness-110">
                I&apos;m interested
              </button>
            )}
          </div>
        )}

        {/* Owner view */}
        {isOwner && (
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[14px] font-black">
                <Users size={15} className="text-[#E53945]" /> Applicants
                <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] text-white/50">{applications.length}</span>
              </h3>
              <button onClick={() => setStatus(o.status === "open" ? "closed" : "open")} disabled={busy} className="rounded-full border border-white/10 px-3 py-1.5 text-[10.5px] font-bold text-white/50 transition hover:text-white">
                {o.status === "open" ? "Close listing" : "Reopen"}
              </button>
            </div>

            {applications.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-[12px] text-white/30">
                No applications yet. Share your listing to get seen.
              </p>
            ) : (
              <div className="space-y-2.5">
                {applications.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-2.5">
                      <Link href={a.applicant?.username ? `/profile/${a.applicant.username}` : "#"} className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white/10">
                        {a.applicant?.avatar_url ? (
                          <img src={a.applicant.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white/50">{(a.applicant?.display_name || "T")[0]}</span>
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-bold text-white">{a.applicant?.display_name || "Creator"}</p>
                        <p className="text-[10px] text-white/30">{timeAgo(a.created_at)}</p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        a.status === "accepted" ? "bg-emerald-500/10 text-emerald-400" : a.status === "declined" ? "bg-white/[0.06] text-white/30" : "bg-[#E53945]/10 text-[#ff8a91]"
                      }`}>
                        {a.status}
                      </span>
                    </div>
                    {a.message && <p className="mt-2 rounded-xl bg-black/25 px-3 py-2 text-[11.5px] leading-relaxed text-white/45">“{a.message}”</p>}
                    <div className="mt-2.5 flex gap-2">
                      {a.status !== "accepted" && (
                        <button onClick={() => decide(a.id, "accepted")} disabled={busy} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-white py-2 text-[11px] font-bold text-black disabled:opacity-50">
                          <Check size={12} /> Accept
                        </button>
                      )}
                      {a.status !== "declined" && (
                        <button onClick={() => decide(a.id, "declined")} disabled={busy} className="flex flex-1 items-center justify-center gap-1 rounded-full border border-white/10 py-2 text-[11px] font-bold text-white/45 disabled:opacity-50">
                          <Ban size={12} /> Decline
                        </button>
                      )}
                      <button onClick={() => router.push(`/messages/${a.applicant_id}`)} className="flex flex-1 items-center justify-center gap-1 rounded-full border border-white/10 py-2 text-[11px] font-bold text-white/60">
                        <MessageCircle size={12} /> Message
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {pendingCount > 0 && (
              <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-white/25">
                <Clock size={11} /> {pendingCount} awaiting your decision
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
