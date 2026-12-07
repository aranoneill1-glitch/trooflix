"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";

export type OpportunityCardData = {
  id: string;
  title: string;
  description: string;
  roles: string[];
  category?: string;
  compensation: "paid" | "revshare" | "unpaid" | "negotiable";
  amount_tc?: number | null;
  location: "remote" | "in-person" | "hybrid";
  status: "open" | "closed";
  created_at: string;
  owner?: { display_name: string; username: string; avatar_url: string } | null;
  myApplication?: { status: string } | null;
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

export function compLabel(o: Pick<OpportunityCardData, "compensation" | "amount_tc">) {
  if (o.compensation === "paid") return o.amount_tc ? `${o.amount_tc.toLocaleString()} TC` : "Paid";
  if (o.compensation === "revshare") return "Revenue share";
  if (o.compensation === "unpaid") return "Unpaid";
  return "Open to discuss";
}

export function locationLabel(l: OpportunityCardData["location"]) {
  return l === "remote" ? "Remote" : l === "hybrid" ? "Hybrid" : "In person";
}

export default function OpportunityCard({ o }: { o: OpportunityCardData }) {
  return (
    <Link
      href={`/opportunities/${o.id}`}
      className="block rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 transition hover:border-white/[0.15] hover:bg-white/[0.05]"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
          {o.owner?.avatar_url ? (
            <img src={o.owner.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white/50">
              {(o.owner?.display_name || "T")[0]}
            </span>
          )}
        </span>
        <p className="truncate text-[12px] font-semibold text-white/65">{o.owner?.display_name || "Trooflix Creator"}</p>
        <span className="text-white/15">·</span>
        <p className="shrink-0 text-[10.5px] text-white/30">{timeAgo(o.created_at)}</p>
        {o.status === "closed" && (
          <span className="ml-auto rounded-full bg-white/[0.06] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/35">Closed</span>
        )}
        {o.myApplication && (
          <span
            className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
              o.myApplication.status === "accepted"
                ? "bg-emerald-500/10 text-emerald-400"
                : o.myApplication.status === "declined"
                  ? "bg-white/[0.06] text-white/30"
                  : "bg-[#E53945]/10 text-[#ff8a91]"
            }`}
          >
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
          <MapPin size={10} /> {locationLabel(o.location)}
        </span>
      </div>
    </Link>
  );
}
