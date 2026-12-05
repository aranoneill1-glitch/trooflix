"use client";

/**
 * InboxRail
 * ---------
 * Desktop-only conversation rail shown beside a DM thread at lg+.
 * Mobile keeps using the existing full-screen inbox and thread pages.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckCheck, Search, SquarePen } from "lucide-react";
import { useRealtimeDMs } from "@/hooks/useRealtimeDMs";
import { getCachedUser } from "@/lib/cache";

type Conversation = {
  other_user_id: string;
  last_message: string;
  last_at: string;
  unread_count: number;
  last_from_me: boolean;
};

type Profile = {
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

function timeLabel(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const yest = new Date();
  yest.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yest.getFullYear() &&
    d.getMonth() === yest.getMonth() &&
    d.getDate() === yest.getDate()
  ) {
    return "Yesterday";
  }
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "2-digit", month: "2-digit" });
}

export default function InboxRail({ activeUserId }: { activeUserId?: string }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCachedUser().then((u) => {
      if (!u) {
        setLoading(false);
        return;
      }
      setUserId(u.id);
      load(u.id);
    });
  }, []);

  const load = async (uid: string) => {
    try {
      const r = await fetch(`/api/dm?user_id=${uid}`);
      const d = await r.json();
      const list: Conversation[] = Array.isArray(d.conversations) ? d.conversations : [];
      setConversations(list);
      const ids = list.map((c) => c.other_user_id).filter(Boolean);
      if (ids.length) {
        const pr = await fetch(`/api/users?ids=${ids.join(",")}`);
        const pd = await pr.json();
        const map: Record<string, Profile> = {};
        (pd.users || []).forEach((u: Profile) => {
          map[u.user_id] = u;
        });
        setProfiles(map);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useRealtimeDMs({
    userId,
    onMessage: () => {
      if (userId) load(userId);
    },
  });

  useEffect(() => {
    if (!userId) return;
    const iv = setInterval(() => {
      if (!document.hidden) load(userId);
    }, 30000);
    return () => clearInterval(iv);
  }, [userId]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const p = profiles[c.other_user_id];
      return (
        (p?.display_name || "").toLowerCase().includes(q) ||
        (p?.username || "").toLowerCase().includes(q) ||
        (c.last_message || "").toLowerCase().includes(q)
      );
    });
  }, [conversations, profiles, query]);

  return (
    <aside className="hidden h-full w-[360px] shrink-0 flex-col border-r border-white/[0.06] bg-[#08080a] lg:flex">
      <div className="flex items-center justify-between px-5 pb-3 pt-6">
        <div>
          <h1 className="text-[20px] font-black tracking-tight text-white">Messages</h1>
          <p className="mt-0.5 text-[11px] text-white/30">Direct messages & calls</p>
        </div>
        <Link
          href="/messages"
          aria-label="New message"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <SquarePen size={16} />
        </Link>
      </div>

      <div className="px-4 pb-3">
        <div className="flex h-9 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.04] px-3">
          <Search size={14} className="text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-white placeholder:text-white/30 outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {loading && <p className="px-3 py-8 text-center text-sm text-white/30">Loading…</p>}

        {!loading && visible.length === 0 && (
          <p className="px-3 py-8 text-center text-sm text-white/30">No conversations yet.</p>
        )}

        {visible.map((c) => {
          const p = profiles[c.other_user_id];
          const name = p?.display_name || p?.username || "User";
          const active = c.other_user_id === activeUserId;
          const unread = c.unread_count > 0;
          return (
            <Link
              key={c.other_user_id}
              href={`/messages/${c.other_user_id}`}
              className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-6 w-[2.5px] -translate-y-1/2 rounded-r-full bg-[#ff4d57]" />
              )}
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#E53945]">
                {p?.avatar_url ? (
                  <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-sm font-bold text-white">
                    {(name[0] || "?").toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate text-[13.5px] leading-tight ${unread ? "font-bold text-white" : "font-semibold text-white/85"}`}>
                    {name}
                  </p>
                  <span className="shrink-0 text-[10px] font-medium text-white/30">{timeLabel(c.last_at)}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[12px] text-white/35">
                  {c.last_from_me && <CheckCheck size={12} className="shrink-0 text-sky-400" />}
                  <span className={`truncate ${unread ? "text-white/70" : ""}`}>{c.last_message}</span>
                </div>
              </div>
              {unread && (
                <span className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#E53945] px-1 text-[10px] font-bold text-white">
                  {c.unread_count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
