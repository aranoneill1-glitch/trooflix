import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { profileSummary, readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function profilesById(ids: string[]) {
  if (!ids.length) return new Map<string, any>();
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("user_id, display_name, username, avatar_url, verification_tick")
    .in("user_id", ids);
  return new Map((data || []).map((p: any) => [String(p.user_id), p]));
}

// GET /api/collaborate/opportunities/[id]
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;
  const { id } = await params;

  try {
    const state = await readCollaborateState();
    const opportunity = state.opportunities.find((o) => o.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });

    const isOwner = opportunity.owner_id === me;
    const apps = state.applications.filter((a) => a.opportunity_id === id);
    const shown = isOwner ? apps : apps.filter((a) => a.applicant_id === me);

    const map = await profilesById([opportunity.owner_id, ...shown.map((a) => a.applicant_id)]);

    return NextResponse.json({
      isOwner,
      opportunity: { ...opportunity, owner: profileSummary(map.get(String(opportunity.owner_id))) },
      applications: shown.map((a) => ({
        ...a,
        applicant: profileSummary(map.get(String(a.applicant_id))),
      })),
      applicationCount: apps.length,
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// PATCH /api/collaborate/opportunities/[id] - { status: "open" | "closed" }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { id } = await params;
  try {
    const body = await req.json();
    const state = await readCollaborateState();
    const opportunity = state.opportunities.find((o) => o.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    if (opportunity.owner_id !== auth.user.id)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    opportunity.status = body.status === "closed" ? "closed" : "open";
    await writeCollaborateState(state);
    return NextResponse.json({ ok: true, opportunity });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// DELETE /api/collaborate/opportunities/[id]
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { id } = await params;
  try {
    const state = await readCollaborateState();
    const opportunity = state.opportunities.find((o) => o.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    if (opportunity.owner_id !== auth.user.id)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    state.opportunities = state.opportunities.filter((o) => o.id !== id);
    state.applications = state.applications.filter((a) => a.opportunity_id !== id);
    await writeCollaborateState(state);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
