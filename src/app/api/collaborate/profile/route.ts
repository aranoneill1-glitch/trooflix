import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { cleanTags } from "@/lib/collaborateTags";
import { readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function myProfileRow(userId: string) {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("user_id, display_name, username, avatar_url")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

// GET /api/collaborate/profile - my Collaborate profile
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const state = await readCollaborateState();
  const profile = state.profiles.find((p) => p.user_id === auth.user.id) || null;
  return NextResponse.json({ profile });
}

// POST /api/collaborate/profile - create or update
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  try {
    const body = await req.json();
    const tags = cleanTags(body.tags);
    const photoUrl = String(body.photoUrl || "").trim().slice(0, 500);
    const bio = String(body.bio || "").trim().slice(0, 200);

    if (tags.length !== 3) return NextResponse.json({ error: "Choose exactly three categories." }, { status: 400 });
    if (!photoUrl) return NextResponse.json({ error: "Add a profile photograph." }, { status: 400 });
    if (!bio) return NextResponse.json({ error: "Write a short bio." }, { status: 400 });

    const troo = await myProfileRow(auth.user.id);
    const displayName =
      String(body.displayName || "").trim().slice(0, 40) ||
      troo?.display_name ||
      troo?.username ||
      "Creator";

    const state = await readCollaborateState();
    const now = new Date().toISOString();
    let profile = state.profiles.find((p) => p.user_id === auth.user.id);
    if (!profile) {
      profile = {
        user_id: auth.user.id,
        display_name: displayName,
        photo_url: photoUrl,
        bio,
        tags,
        active: true,
        created_at: now,
        updated_at: now,
      };
      state.profiles.push(profile);
    } else {
      profile.display_name = displayName;
      profile.photo_url = photoUrl;
      profile.bio = bio;
      profile.tags = tags;
      profile.updated_at = now;
      // Editing an existing profile re-activates it.
      profile.active = true;
    }
    await writeCollaborateState(state);
    return NextResponse.json({ ok: true, profile });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// PATCH /api/collaborate/profile - { active: boolean }
export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  try {
    const body = await req.json();
    const state = await readCollaborateState();
    const profile = state.profiles.find((p) => p.user_id === auth.user.id);
    if (!profile) return NextResponse.json({ error: "No Collaborate profile yet." }, { status: 404 });
    profile.active = Boolean(body.active);
    profile.updated_at = new Date().toISOString();
    await writeCollaborateState(state);
    return NextResponse.json({ ok: true, profile });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// DELETE /api/collaborate/profile - remove profile + my pending swipes
export async function DELETE() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const state = await readCollaborateState();
  state.profiles = state.profiles.filter((p) => p.user_id !== auth.user.id);
  state.interactions = state.interactions.filter((i) => i.from !== auth.user.id && i.to !== auth.user.id);
  await writeCollaborateState(state);
  return NextResponse.json({ ok: true });
}
