"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Briefcase, MapPin, Plus, Settings2, Sparkles, Users } from "lucide-react";
import { getCachedUser } from "@/lib/cache";
import CollabHubNav from "@/components/collaborate/CollabHubNav";
import { Eyebrow } from "@/components/collaborate/CollabUI";

type CreatorCard = {
  user_id: string;
  display_name: string;
  photo_url: string;
  tags: string[];
  username?: string | null;
};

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
  owner: { display_name: string; username: string; avatar_url: string; verification_tick?: string } | null;
  applicationCount: number;
  myApplication: any | null;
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

function profileHref(username?: string | null) {
  return username ? `/profile/${username}` : "#";
}

function SectionHead({ title, href, action = "View all" }: { title: string; href?: string; action?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-[16px] font-black tracking-tight text-white">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-[11.5px] font-semibold text-white/35 transition hover:text-white">
          {action} <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

function OpportunityCard({ o }: { o: Opportunity }) {
  return (
    <Link
      href={`/collaborate/opportunities/${o.id}`}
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
      </div>

      <h3 className="mt-2.5 text-[15px] font-black leading-snug text-white">{o.title}</h3>
      <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-white/45">{o.description}</p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {o.roles.slice(0, 3).map((r) => (
          <span key={r} className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10px] font-semibold text-white/60">{r}</span>
        ))}
        <span className="flex items-center gap-1 rounded-full bg-[#E53945]/15 px-2.5 py-1 text-[10px] font-bold text-[#ff8a91]">
          {compLabel(o)}
        </span>
        <span className="ml-auto flex items-center gap-1 text-[10px] font-medium text-white/30">
          <MapPin size={10} /> {o.location === "remote" ? "Remote" : o.location === "hybrid" ? "Hybrid" : "In person"}
        </span>
      </div>
    </Link>
  );
}

export default function CollaborateExplorePage() {
  const [me, setMe] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [creators, setCreators] = useState<CreatorCard[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);

  useEffect(() => {
    getCachedUser()
      .then(async (u) => {
        setMe(u);
        setReady(true);
        if (!u) return;
        const [deckRes, oppRes] = await Promise.all([
          fetch("/api/collaborate/deck", { cache: "no-store" }),
          fetch("/api/collaborate/opportunities", { cache: "no-store" }),
        ]);
        const deck = await deckRes.json().catch(() => null);
        const opps = await oppRes.json().catch(() => null);
        setProfile(deck?.profile || null);
        setCreators(Array.isArray(deck?.deck) ? deck.deck : []);
        setOpportunities(Array.isArray(opps?.opportunities) ? opps.opportunities : []);
      })
      .catch(() => setReady(true));
  }, []);

  const openOpportunities = useMemo(() => opportunities.filter((o) => o.status === "open"), [opportunities]);
  const myApplications = useMemo(() => opportunities.filter((o) => o.myApplication), [opportunities]);
  const featured = creators[0];
  const toWatch = creators.slice(0, 10);
  const emerging = creators.slice(10, 22);

  if (!ready) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050506]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-28 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.05] bg-[#050506]/95">
        <div className="mx-auto w-full max-w-3xl px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[22px] font-black leading-none tracking-tight">Collaborate</h1>
              <p className="mt-1 text-[11.5px] text-white/35">Discover people. Create something together.</p>
            </div>
            <Link href="/collaborate/profile" aria-label="My Collaborate profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/60 transition hover:bg-white/10 hover:text-white">
              <Settings2 size={17} />
            </Link>
          </div>
          <CollabHubNav className="mt-3" />
        </div>
      </header>

      {!me && (
        <div className="mx-auto w-full max-w-3xl px-4 pt-6">
          <div className="rounded-[26px] border border-white/10 bg-white/[0.03] p-8 text-center">
            <p className="mb-4 text-sm text-white/50">Sign in to discover creators and opportunities.</p>
            <Link href="/login" className="rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">Sign in</Link>
          </div>
        </div>
      )}

      {me && (
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 pt-5">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#0c0c0f]">
            {featured?.photo_url && (
              <img src={featured.photo_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#050506] via-[#050506]/85 to-[#050506]/30" />
            <div className="relative p-6">
              <Eyebrow>Featured creator</Eyebrow>
              <h2 className="mt-1.5 max-w-[240px] text-[24px] font-black leading-[1.02] tracking-tight">
                Meet your next collaborator.
              </h2>
              <p className="mt-2 max-w-[260px] text-[12.5px] leading-relaxed text-white/50">
                Find creators, producers and fresh talent to bring your next idea to life.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/collaborate/discover" className="rounded-full bg-white px-5 py-2.5 text-[12px] font-bold text-black transition hover:bg-white/90">
                  Explore creators
                </Link>
                <Link href="/collaborate/opportunities/new" className="rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-white/[0.12]">
                  Post an opportunity
                </Link>
              </div>
            </div>
          </section>

          {!profile && (
            <Link href="/collaborate/profile" className="flex items-center gap-3 rounded-2xl border border-[#E53945]/25 bg-[#E53945]/[0.08] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E53945]/15 text-[#ff8a91]"><Sparkles size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-white">Set up your Collaborate profile</span>
                <span className="block text-[11px] text-white/45">Appear in Discover and get matched with creators.</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-white/30" />
            </Link>
          )}

          {/* My applications */}
          {myApplications.length > 0 && (
            <section>
              <SectionHead title="Your applications" />
              <div className="space-y-2">
                {myApplications.map((o) => {
                  const status = o.myApplication?.status || "pending";
                  return (
                    <Link
                      key={o.id}
                      href={`/collaborate/opportunities/${o.id}`}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition hover:bg-white/[0.05]"
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${status === "accepted" ? "bg-emerald-400" : status === "declined" ? "bg-white/25" : "bg-[#E53945]"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-white/80">{o.title}</span>
                        <span className="block text-[10.5px] text-white/30">{o.owner?.display_name || "Trooflix Creator"}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
                        status === "accepted" ? "bg-emerald-500/10 text-emerald-400" : status === "declined" ? "bg-white/[0.06] text-white/30" : "bg-[#E53945]/10 text-[#ff8a91]"
                      }`}>
                        {status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Creators to watch */}
          {toWatch.length > 0 && (
            <section>
              <SectionHead title="Creators to watch" href="/collaborate/discover" />
              <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {toWatch.map((c) => (
                  <Link key={c.user_id} href={profileHref(c.username)} className="group w-[118px] shrink-0">
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.06]">
                      {c.photo_url ? (
                        <img src={c.photo_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-2xl font-black text-white/15">{c.display_name?.[0] || "T"}</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-2.5">
                        <p className="truncate text-[11.5px] font-bold text-white">{c.display_name}</p>
                        {c.tags?.[0] && <p className="truncate text-[9.5px] text-white/45">{c.tags[0]}</p>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Opportunities */}
          <section>
            <SectionHead title="Opportunities" href="/collaborate/opportunities/new" action="Post one" />
            {openOpportunities.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center">
                <Briefcase size={24} className="mx-auto mb-2 text-white/20" />
                <p className="text-[13px] font-semibold text-white/50">No opportunities yet.</p>
                <p className="mt-1 text-[11.5px] text-white/30">Be the first - tell creators what you&apos;re working on.</p>
                <Link href="/collaborate/opportunities/new" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-white/[0.14]">
                  <Plus size={13} /> Post an opportunity
                </Link>
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {openOpportunities.slice(0, 6).map((o) => (
                  <OpportunityCard key={o.id} o={o} />
                ))}
              </div>
            )}
          </section>

          {/* Emerging creators */}
          {emerging.length > 0 && (
            <section>
              <SectionHead title="New & emerging creators" href="/creators" />
              <div className="flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {emerging.map((c) => (
                  <Link key={c.user_id} href={profileHref(c.username)} className="group flex w-[64px] shrink-0 flex-col items-center gap-1.5">
                    <span className="h-[58px] w-[58px] overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10 transition group-hover:ring-white/30">
                      {c.photo_url ? (
                        <img src={c.photo_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-sm font-bold text-white/40">{c.display_name?.[0] || "T"}</span>
                      )}
                    </span>
                    <span className="w-full truncate text-center text-[9.5px] font-semibold text-white/45 group-hover:text-white/80">{c.display_name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Post CTA */}
          <Link
            href="/collaborate/opportunities/new"
            className="flex items-center justify-center gap-2 rounded-full border border-white/12 bg-gradient-to-r from-[#E53945]/20 to-white/[0.03] py-4 text-[13px] font-black text-white transition hover:from-[#E53945]/30"
          >
            <Plus size={15} /> Post a collaboration opportunity
          </Link>

          <p className="pb-2 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-white/15">
            <Users size={10} className="mr-1 inline" /> Trooflix Collaborate
          </p>
        </div>
      )}
    </main>
  );
}
