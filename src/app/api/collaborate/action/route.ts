import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { findMatch, hasInteracted, readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

function newId() {
  return (globalThis.crypto as any)?.randomUUID?.() || `m_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

// POST /api/collaborate/action - { targetUserId, action: "like" | "pass" }
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const body = await req.json();
    const targetUserId = String(body.targetUserId || "");
    const action = body.action === "pass" ? "pass" : body.action === "like" ? "like" : null;

    if (!targetUserId || !action) return NextResponse.json({ error: "targetUserId and action are required" }, { status: 400 });
    if (targetUserId === me) return NextResponse.json({ error: "You can't collaborate with yourself" }, { status: 400 });

    // Blocking (either direction) makes a creator invisible/unactionable.
    const { data: blockRows } = await supabaseAdmin
      .from("blocked_users")
      .select("blocker_id, blocked_id")
      .or(`blocker_id.eq.${me},blocked_id.eq.${me},blocker_id.eq.${targetUserId},blocked_id.eq.${targetUserId}`);
    const isBlocked = (blockRows || []).some(
      (b: any) =>
        (String(b.blocker_id) === me && String(b.blocked_id) === targetUserId) ||
        (String(b.blocker_id) === targetUserId && String(b.blocked_id) === me)
    );
    if (isBlocked) return NextResponse.json({ error: "This creator isn't available." }, { status: 403 });

    const state = await readCollaborateState();
    const target = state.profiles.find((p) => p.user_id === targetUserId);
    if (!target) return NextResponse.json({ error: "Creator not found." }, { status: 404 });
    if (!target.active) return NextResponse.json({ error: "This creator isn't available." }, { status: 409 });

    // Never create duplicates.
    const existingMatch = findMatch(state, me, targetUserId);
    if (existingMatch) return NextResponse.json({ ok: true, matched: true, duplicate: true, match: existingMatch });

    const existing = hasInteracted(state, me, targetUserId);
    if (existing) {
      return NextResponse.json({ ok: true, matched: false, duplicate: true, action: existing.action });
    }

    const now = new Date().toISOString();
    state.interactions.push({ from: me, to: targetUserId, action, at: now });

    let match = null;
    let matched = false;
    if (action === "like") {
      const theyLikedMe = state.interactions.some(
        (i) => i.from === targetUserId && i.to === me && i.action === "like"
      );
      if (theyLikedMe) {
        match = {
          id: newId(),
          users: [me, targetUserId].sort() as [string, string],
          created_at: now,
        };
        state.matches.push(match);
        matched = true;
      }
    }

    await writeCollaborateState(state);

    // Notify both creators on a match (in-app + push).
    if (matched && match) {
      try {
        const { data: profs } = await supabaseAdmin
          .from("profiles")
          .select("user_id, display_name, username, avatar_url")
          .in("user_id", [me, targetUserId]);
        const map = new Map((profs || []).map((p: any) => [String(p.user_id), p]));
        const meName = map.get(me)?.display_name || map.get(me)?.username || "A creator";
        const otherName = map.get(targetUserId)?.display_name || map.get(targetUserId)?.username || "A creator";

        await supabaseAdmin.from("notifications").insert([
          {
            user_id: targetUserId,
            actor_id: me,
            type: "system",
            title: "It's a match!",
            message: `You and ${meName} want to collaborate. Start the conversation!`,
          },
          {
            user_id: me,
            actor_id: targetUserId,
            type: "system",
            title: "It's a match!",
            message: `You and ${otherName} want to collaborate. Start the conversation!`,
          },
        ]);

        const origin = process.env.NEXT_PUBLIC_URL || "https://www.trooflixtv.com";
        await Promise.all(
          [
            { userId: targetUserId, title: "It's a match! 🔥", body: `You and ${meName} want to collaborate.` },
            { userId: me, title: "It's a match! 🔥", body: `You and ${otherName} want to collaborate.` },
          ].map((p) =>
            fetch(`${origin}/api/push/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...p, url: "/collaborate/connections" }),
            }).catch(() => {})
          )
        );
      } catch (e) {
        console.warn("Collaborate match notification failed", e);
      }
    }

    return NextResponse.json({ ok: true, matched, match });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
