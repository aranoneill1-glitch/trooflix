"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, MapPin, Plus } from "lucide-react";
import { getCachedUser } from "@/lib/cache";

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
  owner: { display_name: string; username: string; avatar_url: string } | null;
  applicationCount: number;
  myApplication: { status: string } | null;
};

function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function compLabel(o: Opportunity) {
  if (o.compensation === "paid") return o.amount_tc ? `${o.amount_tc.toLocaleString()} TC` : "Paid";
  if (o.compensation === "revshare") return "Revenue share";
  if (o.compensation === "unpaid") return "Unpaid";
  return "Open to discuss";
}

export default function OpportunitiesFeedPage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filter, setFilter] = useState<"all" | "applied" | "mine">("all");

  useEffect(() => {
    getCachedUser()
      .then(async (u) => {
        setMe(u);
        setReady(true);
        if (!u) return;
        const r = await fetch("/api/opportunities", { cache: "no-store" });
        const d = await r.json().catch(() => null);
        setOpportunities(Array.isArray(d?.opportunities) ? d.opportunities : []);
      })
      .catch(() => setReady(true));
  }, []);

  const list = useMemo(() => {
    if (filter === "applied") return opportunities.filter((o) => o.myApplication);
    if (filter === "mine") return opportunities.filter((o) => o.owner_id === me?.id);
    return opportunities.filter((o) => o.status === "open");
  }, [opportunities, filter, me?.id]);

  if (!ready) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050506]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-28 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050506]">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3">
          <button onClick={() => router.push("/")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[12px] font-black uppercase tracking-[0.22em] text-white/80">Opportunities</h1>
          <Link href="/opportunities/new" aria-label="Post an opportunity" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90">
            <Plus size={17} />
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl px-4 pt-5">
        {!me ? (
          <div className="rounded-[26px] border border-white/10 bg-white/[0.03] p-8 text-center">
            <Briefcase size={26} className="mx-auto mb-3 text-white/20" />
            <p className="mb-4 text-sm text-white/50">Sign in to browse and post opportunities.</p>
            <Link href="/login" className="rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">Sign in</Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1">
              {([
                { id: "all" as const, label: "Open" },
                { id: "applied" as const, label: "Applied" },
                { id: "mine" as const, label: "My posts" },
              ]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilter(t.id)}
                  className={`flex-1 rounded-full py-2 text-[12px] font-bold transition ${filter === t.id ? "bg-white text-black" : "text-white/45 hover:text-white"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {list.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-14 text-center">
                <Briefcase size={24} className="mx-auto mb-2 text-white/20" />
                <p className="text-[13px] font-semibold text-white/50">
                  {filter === "applied" ? "You haven't applied to anything yet." : filter === "mine" ? "You haven't posted an opportunity yet." : "No opportunities yet."}
                </p>
                <Link href="/opportunities/new" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-white/[0.14]">
                  <Plus size={13} /> Post an opportunity
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {list.map((o) => (
                  <Link
                    key={o.id}
                    href={`/opportunities/${o.id}`}
                    className="block rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 transition hover:border-white/[0.15] hover:bg-white/[0.05]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
                        {o.owner?.avatar_url ? (
                          <img src={o.owner.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white/50">{(o.owner?.display_name || "T")[0]}</span>
                        )}
                      </span>
                      <p className="truncate text-[12px] font-semibold text-white/65">{o.owner?.display_name || "Trooflix Creator"}</p>
                      <span className="text-white/15">·</span>
                      <p className="shrink-0 text-[10.5px] text-white/30">{timeAgo(o.created_at)}</p>
                      {o.status === "closed" && (
                        <span className="ml-auto rounded-full bg-white/[0.06] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/35">Closed</span>
                      )}
                      {o.myApplication && (
                        <span className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          o.myApplication.status === "accepted" ? "bg-emerald-500/10 text-emerald-400" : o.myApplication.status === "declined" ? "bg-white/[0.06] text-white/30" : "bg-[#E53945]/10 text-[#ff8a91]"
                        }`}>
                          {o.myApplication.status}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-[15px] font-black leading-snug text-white">{o.title}</h3>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-white/45">{o.description}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {o.roles.slice(0, 3).map((r) => (
                        <span key={r} className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10px] font-semibold text-white/60">{r}</span>
                      ))}
                      <span className="rounded-full bg-[#E53945]/15 px-2.5 py-1 text-[10px] font-bold text-[#ff8a91]">{compLabel(o)}</span>
                      <span className="ml-auto flex items-center gap-1 text-[10px] font-medium text-white/30">
                        <MapPin size={10} /> {o.location === "remote" ? "Remote" : o.location === "hybrid" ? "Hybrid" : "In person"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
