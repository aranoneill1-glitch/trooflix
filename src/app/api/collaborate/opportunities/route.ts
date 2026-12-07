import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { profileSummary, readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const COMPENSATION = ["paid", "revshare", "unpaid", "negotiable"];
const LOCATIONS = ["remote", "in-person", "hybrid"];

// GET /api/collaborate/opportunities - open listings (+ my own)
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const state = await readCollaborateState();

    // Auto-close expired listings.
    const now = Date.now();
    let changed = false;
    for (const o of state.opportunities) {
      if (o.status === "open" && new Date(o.expires_at).getTime() < now) {
        o.status = "closed";
        changed = true;
      }
    }
    if (changed) await writeCollaborateState(state);

    const myAppliedIds = new Set(
      state.applications.filter((a) => a.applicant_id === me).map((a) => a.opportunity_id)
    );

    const visible = state.opportunities
      .filter((o) => o.status === "open" || o.owner_id === me || myAppliedIds.has(o.id))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const ownerIds = [...new Set(visible.map((o) => o.owner_id))];
    const { data: profiles } = ownerIds.length
      ? await supabaseAdmin
          .from("profiles")
          .select("user_id, display_name, username, avatar_url, verification_tick")
          .in("user_id", ownerIds)
      : { data: [] as any[] };
    const map = new Map((profiles || []).map((p: any) => [String(p.user_id), p]));

    const opportunities = visible.map((o) => ({
      ...o,
      owner: profileSummary(map.get(String(o.owner_id))),
      applicationCount: state.applications.filter((a) => a.opportunity_id === o.id).length,
      myApplication:
        state.applications.find((a) => a.opportunity_id === o.id && a.applicant_id === me) || null,
    }));

    return NextResponse.json({ opportunities });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// POST /api/collaborate/opportunities - create a listing
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim().slice(0, 90);
    const description = String(body.description || "").trim().slice(0, 800);
    const roles: string[] = Array.isArray(body.roles)
      ? (Array.from(new Set(body.roles.map((r: any) => String(r).trim()).filter(Boolean))) as string[]).slice(0, 5)
      : [];
    const category = String(body.category || "").trim().slice(0, 40);
    const compensation = COMPENSATION.includes(body.compensation) ? body.compensation : "negotiable";
    const amountTc =
      compensation === "paid"
        ? Math.max(1, Math.min(1_000_000, Math.round(Number(body.amountTc) || 0)))
        : null;
    const location = LOCATIONS.includes(body.location) ? body.location : "remote";
    const expiryDays = [7, 30, 90].includes(Number(body.expiryDays)) ? Number(body.expiryDays) : 30;

    if (title.length < 3) return NextResponse.json({ error: "Give your opportunity a title." }, { status: 400 });
    if (description.length < 10) return NextResponse.json({ error: "Describe what you're looking for." }, { status: 400 });

    const state = await readCollaborateState();
    const profile = state.profiles.find((p) => p.user_id === me);
    if (!profile) return NextResponse.json({ error: "Create your Collaborate profile first." }, { status: 403 });

    const now = new Date();
    const opportunity = {
      id: (globalThis.crypto as any)?.randomUUID?.() || `op_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      owner_id: me,
      title,
      description,
      roles,
      category,
      compensation: compensation as any,
      amount_tc: amountTc,
      location: location as any,
      status: "open" as const,
      created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + expiryDays * 86400000).toISOString(),
    };
    state.opportunities.unshift(opportunity);
    await writeCollaborateState(state);

    return NextResponse.json({ ok: true, opportunity });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
