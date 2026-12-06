"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Flame, MessageCircle, Settings2, ShieldOff, Unlock, User } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import VerifiedBadge from "@/components/VerifiedBadge";

type Connection = {
  matchId: string;
  matchedAt: string;
  user: {
    user_id: string;
    display_name: string;
    username: string | null;
    photo_url: string;
    verification_tick?: string | null;
  };
  lastMessage: { body: string; created_at: string; fromMe: boolean } | null;
};

type Blocked = { user_id: string; display_name: string; username: string | null; avatar_url: string | null };

function timeAgo(iso?: string | null) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

export default function CollaborateConnectionsPage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);

  const load = async () => {
    const r = await fetch("/api/collaborate/connections", { cache: "no-store" });
    const d = await r.json().catch(() => null);
    setConnections(Array.isArray(d?.connections) ? d.connections : []);
    setBlocked(Array.isArray(d?.blocked) ? d.blocked : []);
  };

  useEffect(() => {
    getCachedUser()
      .then(async (u) => {
        setMe(u);
        if (u) await load();
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const unblock = async (targetId: string) => {
    if (!me) return;
    try {
      const r = await fetch(`/api/users/block?blockerId=${me.id}&blockedId=${targetId}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      setBlocked((prev) => prev.filter((b) => b.user_id !== targetId));
      toast.success("Creator unblocked");
    } catch {
      toast.error("Couldn't unblock");
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#08080a] pb-24 text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#08080a]/85 px-4 py-3 backdrop-blur-xl">
        <button onClick={() => router.push("/collaborate")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition hover:text-white">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-[13px] font-black uppercase tracking-[0.2em] text-white/80">My Connections</h1>
        <Link href="/collaborate/profile" aria-label="My Collaborate profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition hover:text-white">
          <Settings2 size={17} />
        </Link>
      </header>

      <div className="mx-auto w-full max-w-xl px-5 pt-6">
        {!loading && !me && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
            <p className="mb-4 text-sm text-white/50">Sign in to see your connections.</p>
            <Link href="/login" className="rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">Sign in</Link>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
          </div>
        )}

        {!loading && me && connections.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E53945]/10 ring-1 ring-[#E53945]/20">
              <Flame size={24} className="text-[#E53945]" />
            </div>
            <h2 className="text-lg font-black">No matches yet</h2>
            <p className="max-w-xs text-sm text-white/45">When another creator is interested in you too, they&apos;ll appear here.</p>
            <Link href="/collaborate" className="mt-2 rounded-full bg-white px-6 py-2.5 text-[13px] font-bold text-black">Discover creators</Link>
          </div>
        )}

        {!loading && connections.length > 0 && (
          <section>
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">Matches</h2>
            <div className="space-y-3">
              {connections.map((c) => (
                <div key={c.matchId} className="flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <Link href={c.user.username ? `/profile/${c.user.username}` : "#"} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                    {c.user.photo_url ? (
                      <img src={c.user.photo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-lg font-bold text-white/50">{(c.user.display_name || "?")[0]}</span>
                    )}
                  </Link>
                  <Link href={c.user.username ? `/profile/${c.user.username}` : "#"} className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-[14.5px] font-bold text-white">
                      {c.user.display_name}
                      {c.user.verification_tick && c.user.verification_tick !== "none" && <VerifiedBadge size={13} variant={c.user.verification_tick as any} />}
                    </p>
                    <p className="truncate text-[12px] text-white/35">
                      {c.lastMessage ? `${c.lastMessage.fromMe ? "You: " : ""}${c.lastMessage.body}` : "Matched - say hi!"}
                    </p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="mr-1 text-[10px] font-semibold text-white/25">{timeAgo(c.lastMessage?.created_at || c.matchedAt)}</span>
                    <button
                      onClick={() => router.push(`/messages/${c.user.user_id}`)}
                      aria-label={`Message ${c.user.display_name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition active:scale-95"
                    >
                      <MessageCircle size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {!loading && me && blocked.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
              <ShieldOff size={13} /> Blocked creators
            </h2>
            <div className="space-y-2">
              {blocked.map((b) => (
                <div key={b.user_id} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white/10">
                    {b.avatar_url ? (
                      <img src={b.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-white/40"><User size={16} /></span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-white/70">{b.display_name}</p>
                    {b.username && <p className="truncate text-[11px] text-white/30">@{b.username}</p>}
                  </div>
                  <button onClick={() => unblock(b.user_id)} className="flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-[11px] font-bold text-white/60 transition hover:border-white/25 hover:text-white">
                    <Unlock size={12} /> Unblock
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
