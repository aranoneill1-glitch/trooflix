"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Flame, MessageCircle, Settings2, ShieldOff, Unlock, User } from "lucide-react";
import { toast } from "sonner";
import { getCachedUser } from "@/lib/cache";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Eyebrow } from "@/components/collaborate/CollabUI";
import CollabHubNav from "@/components/collaborate/CollabHubNav";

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

function Avatar({ src, name, size = "h-12 w-12" }: { src?: string | null; name?: string; size?: string }) {
  return (
    <span className={`relative shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10 ${size}`}>
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-sm font-bold text-white/50">{(name || "?")[0]}</span>
      )}
    </span>
  );
}

export default function CollaborateConnectionsPage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const [tab, setTab] = useState<"matches" | "messages" | "blocked">("matches");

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

  const messageConns = useMemo(() => connections.filter((c) => c.lastMessage), [connections]);
  const recent = connections.slice(0, 8);

  const list = tab === "matches" ? connections : tab === "messages" ? messageConns : [];

  return (
    <main className="min-h-[100dvh] bg-[#050506] pb-28 text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050506]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <button onClick={() => router.push("/collaborate")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[12px] font-black uppercase tracking-[0.22em] text-white/80">My Connections</h1>
          <Link href="/collaborate/profile" aria-label="My Collaborate profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/70 transition hover:bg-white/10 hover:text-white">
            <Settings2 size={17} />
          </Link>
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 pb-3">
          <CollabHubNav />
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-5 pt-7">
        {!loading && !me && (
          <div className="rounded-[26px] border border-white/10 bg-white/[0.03] p-8 text-center">
            <p className="mb-4 text-sm text-white/50">Sign in to see your connections.</p>
            <Link href="/login" className="rounded-full bg-[#E53945] px-7 py-3 text-sm font-bold text-white">Sign in</Link>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
          </div>
        )}

        {!loading && me && (
          <>
            {/* Recent matches */}
            {recent.length > 0 && (
              <section className="mb-7">
                <Eyebrow className="mb-3">Recent matches</Eyebrow>
                <div className="flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {recent.map((c) => (
                    <button
                      key={c.matchId}
                      onClick={() => router.push(`/messages/${c.user.user_id}`)}
                      className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5"
                    >
                      <span className="rounded-full bg-gradient-to-b from-[#E53945]/60 to-white/5 p-[2px] transition group-hover:from-[#E53945] group-hover:to-orange-400">
                        <Avatar src={c.user.photo_url} name={c.user.display_name} size="h-[58px] w-[58px] ring-2 ring-[#050506]" />
                      </span>
                      <span className="w-full truncate text-center text-[10.5px] font-semibold text-white/45 transition group-hover:text-white">
                        {c.user.display_name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Segmented tabs */}
            <div className="mb-5 grid grid-cols-3 gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1">
              {([
                { id: "matches" as const, label: "Matches", count: connections.length },
                { id: "messages" as const, label: "Messages", count: messageConns.length },
                { id: "blocked" as const, label: "Blocked", count: blocked.length },
              ]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[12px] font-bold transition ${
                    tab === t.id ? "bg-white text-black shadow-md" : "text-white/45 hover:text-white"
                  }`}
                >
                  {t.label}
                  {t.count > 0 && (
                    <span className={`rounded-full px-1.5 text-[10px] ${tab === t.id ? "bg-black/10 text-black/60" : "bg-white/10 text-white/40"}`}>
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Empty states */}
            {tab === "blocked" && blocked.length === 0 && (
              <div className="flex flex-col items-center gap-3 rounded-[26px] border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
                <ShieldOff size={26} className="text-white/20" />
                <p className="text-sm text-white/45">You haven&apos;t blocked anyone.</p>
              </div>
            )}

            {tab !== "blocked" && list.length === 0 && (
              <div className="flex flex-col items-center gap-3 rounded-[26px] border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E53945]/10 ring-1 ring-[#E53945]/20">
                  <Flame size={24} className="text-[#E53945]" />
                </div>
                <h2 className="text-lg font-black">{tab === "messages" ? "No conversations yet" : "No matches yet"}</h2>
                <p className="max-w-xs text-sm text-white/45">
                  {tab === "messages"
                    ? "Once you message a match, the conversation shows up here."
                    : "When another creator is interested in you too, they'll appear here."}
                </p>
                <Link href="/collaborate" className="mt-2 rounded-full bg-white px-6 py-2.5 text-[13px] font-bold text-black">Discover creators</Link>
              </div>
            )}

            {/* Lists */}
            {tab !== "blocked" && list.length > 0 && (
              <div className="space-y-2.5">
                {list.map((c) => (
                  <div key={c.matchId} className="group flex items-center gap-3.5 rounded-[22px] border border-white/[0.06] bg-white/[0.03] p-3 transition hover:border-white/[0.12] hover:bg-white/[0.05]">
                    <Link href={c.user.username ? `/profile/${c.user.username}` : "#"}>
                      <Avatar src={c.user.photo_url} name={c.user.display_name} size="h-14 w-14" />
                    </Link>
                    <Link href={c.user.username ? `/profile/${c.user.username}` : "#"} className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-[14px] font-bold text-white">
                        {c.user.display_name}
                        {c.user.verification_tick && c.user.verification_tick !== "none" && <VerifiedBadge size={13} variant={c.user.verification_tick as any} />}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-white/35">
                        {c.lastMessage ? `${c.lastMessage.fromMe ? "You: " : ""}${c.lastMessage.body}` : c.user.username ? `@${c.user.username}` : "Matched - say hi!"}
                      </p>
                    </Link>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[10px] font-semibold text-white/20 sm:block">{timeAgo(c.lastMessage?.created_at || c.matchedAt)}</span>
                      <button
                        onClick={() => router.push(`/messages/${c.user.user_id}`)}
                        aria-label={`Message ${c.user.display_name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90 active:scale-95"
                      >
                        <MessageCircle size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "blocked" && blocked.length > 0 && (
              <div className="space-y-2">
                {blocked.map((b) => (
                  <div key={b.user_id} className="flex items-center gap-3 rounded-[22px] border border-white/[0.05] bg-white/[0.02] p-3">
                    <Avatar src={b.avatar_url} name={b.display_name} size="h-11 w-11" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-white/70">{b.display_name}</p>
                      {b.username && <p className="truncate text-[11px] text-white/25">@{b.username}</p>}
                    </div>
                    <button onClick={() => unblock(b.user_id)} className="flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-[11px] font-bold text-white/55 transition hover:border-white/25 hover:text-white">
                      <Unlock size={12} /> Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
