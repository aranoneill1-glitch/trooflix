import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { readCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// GET /api/collaborate/connections - my matches + blocked creators
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const state = await readCollaborateState();
    const myMatches = state.matches
      .filter((m) => m.users.includes(me))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const otherIds = myMatches.map((m) => m.users.find((u) => u !== me)!).filter(Boolean);

    const { data: profiles } = otherIds.length
      ? await supabaseAdmin
          .from("profiles")
          .select("user_id, username, display_name, avatar_url, verification_tick")
          .in("user_id", otherIds)
      : { data: [] as any[] };
    const map = new Map((profiles || []).map((p: any) => [String(p.user_id), p]));

    const collabPhotos = new Map(state.profiles.map((p) => [p.user_id, p.photo_url]));

    const connections = [];
    for (const match of myMatches) {
      const otherId = match.users.find((u) => u !== me)!;
      const p: any = map.get(String(otherId));
      let lastMessage: { body: string; created_at: string; fromMe: boolean } | null = null;
      try {
        const { data: dm } = await supabaseAdmin
          .from("direct_messages")
          .select("body, created_at, sender_id")
          .or(`and(sender_id.eq.${me},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${me})`)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (dm) lastMessage = { body: dm.body, created_at: dm.created_at, fromMe: dm.sender_id === me };
      } catch {}

      connections.push({
        matchId: match.id,
        matchedAt: match.created_at,
        user: {
          user_id: otherId,
          display_name: p?.display_name || p?.username || "Creator",
          username: p?.username || null,
          photo_url: collabPhotos.get(otherId) || p?.avatar_url || "",
          verification_tick: p?.verification_tick || null,
        },
        lastMessage,
      });
    }

    // Creators I've blocked.
    const { data: blocks } = await supabaseAdmin
      .from("blocked_users")
      .select("blocked_id, created_at")
      .eq("blocker_id", me)
      .order("created_at", { ascending: false });
    const blockedIds = (blocks || []).map((b: any) => b.blocked_id);
    let blocked: any[] = [];
    if (blockedIds.length) {
      const { data: blockedProfiles } = await supabaseAdmin
        .from("profiles")
        .select("user_id, username, display_name, avatar_url")
        .in("user_id", blockedIds);
      const bmap = new Map((blockedProfiles || []).map((p: any) => [String(p.user_id), p]));
      blocked = blockedIds.map((id: string) => {
        const p: any = bmap.get(String(id));
        return {
          user_id: id,
          display_name: p?.display_name || p?.username || "Creator",
          username: p?.username || null,
          avatar_url: p?.avatar_url || null,
        };
      });
    }

    return NextResponse.json({ connections, blocked });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
