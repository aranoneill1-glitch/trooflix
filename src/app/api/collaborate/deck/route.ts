import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { readCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// GET /api/collaborate/deck - creators to discover
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const state = await readCollaborateState();
    const myProfile = state.profiles.find((p) => p.user_id === me) || null;

    // Blocked in either direction.
    const { data: blocks } = await supabaseAdmin
      .from("blocked_users")
      .select("blocker_id, blocked_id")
      .or(`blocker_id.eq.${me},blocked_id.eq.${me}`);
    const blocked = new Set<string>();
    (blocks || []).forEach((b: any) => {
      blocked.add(String(b.blocker_id));
      blocked.add(String(b.blocked_id));
    });
    blocked.delete(me);

    // Already swiped on, or matched with.
    const seen = new Set(
      state.interactions.filter((i) => i.from === me).map((i) => i.to)
    );
    const matched = new Set(
      state.matches
        .filter((m) => m.users.includes(me))
        .flatMap((m) => m.users)
        .filter((u) => u !== me)
    );

    const candidates = state.profiles.filter(
      (p) =>
        p.active &&
        p.user_id !== me &&
        !blocked.has(p.user_id) &&
        // Test profiles repeat forever while the deck is being tested.
        (p.test || !seen.has(p.user_id)) &&
        !matched.has(p.user_id)
    );

    let deck = candidates as any[];
    if (candidates.length > 0) {
      const ids = candidates.map((c) => c.user_id);
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("user_id, username, display_name, avatar_url, verification_tick")
        .in("user_id", ids);
      const map = new Map((profiles || []).map((p: any) => [String(p.user_id), p]));
      deck = candidates.map((c) => {
        const troo = map.get(String(c.user_id));
        return {
          ...c,
          photo_url: c.photo_url || troo?.avatar_url || "",
          username: troo?.username || null,
          verification_tick: troo?.verification_tick || null,
          display_name: c.display_name || troo?.display_name || troo?.username || "Creator",
        };
      });
    }

    // Shuffle so the deck feels fresh each visit.
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const matchCount = state.matches.filter((m) => m.users.includes(me)).length;

    return NextResponse.json({ profile: myProfile, deck, matchCount });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
