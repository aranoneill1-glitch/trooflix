import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api-auth";
import { findMatch, readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

// POST /api/collaborate/undo - { targetUserId } reverses my last swipe on that creator.
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const body = await req.json();
    const targetUserId = String(body.targetUserId || "");
    if (!targetUserId) return NextResponse.json({ error: "targetUserId required" }, { status: 400 });

    const state = await readCollaborateState();

    // A match is a real connection - never silently undo it.
    const match = findMatch(state, me, targetUserId);
    if (match) return NextResponse.json({ undone: false, matched: true });

    const before = state.interactions.length;
    state.interactions = state.interactions.filter((i) => !(i.from === me && i.to === targetUserId));
    const undone = state.interactions.length < before;
    if (undone) await writeCollaborateState(state);

    return NextResponse.json({ undone });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
