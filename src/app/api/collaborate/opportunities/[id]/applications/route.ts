import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/api-auth";
import { findMatch, readCollaborateState, writeCollaborateState } from "@/lib/collaborate";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

function newId() {
  return (globalThis.crypto as any)?.randomUUID?.() || `app_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function displayName(userId: string) {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("display_name, username")
    .eq("user_id", userId)
    .maybeSingle();
  return data?.display_name || data?.username || "A creator";
}

async function notify(userId: string, actorId: string, title: string, message: string, url: string) {
  try {
    await supabaseAdmin.from("notifications").insert({ user_id: userId, actor_id: actorId, type: "system", title, message });
    const origin = process.env.NEXT_PUBLIC_URL || "https://www.trooflixtv.com";
    await fetch(`${origin}/api/push/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, title, body: message, url }),
    }).catch(() => {});
  } catch (e) {
    console.warn("Collaborate notify failed", e);
  }
}

// POST /api/collaborate/opportunities/[id]/applications - { message }
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;
  const { id } = await params;

  try {
    const body = await req.json().catch(() => ({}));
    const message = String(body.message || "").trim().slice(0, 400);

    const state = await readCollaborateState();
    const opportunity = state.opportunities.find((o) => o.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    if (opportunity.status !== "open") return NextResponse.json({ error: "This opportunity is closed." }, { status: 409 });
    if (opportunity.owner_id === me) return NextResponse.json({ error: "This is your own opportunity." }, { status: 400 });
    if (state.applications.some((a) => a.opportunity_id === id && a.applicant_id === me))
      return NextResponse.json({ error: "You already applied." }, { status: 409 });

    const application = {
      id: newId(),
      opportunity_id: id,
      applicant_id: me,
      message,
      status: "pending" as const,
      created_at: new Date().toISOString(),
    };
    state.applications.push(application);
    await writeCollaborateState(state);

    const name = await displayName(me);
    await notify(
      opportunity.owner_id,
      me,
      "New collaboration application",
      `${name} is interested in "${opportunity.title}"`,
      `/collaborate/opportunities/${id}`
    );

    return NextResponse.json({ ok: true, application });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// PATCH /api/collaborate/opportunities/[id]/applications - { applicationId, status }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;
  const { id } = await params;

  try {
    const body = await req.json();
    const applicationId = String(body.applicationId || "");
    const status = body.status === "accepted" ? "accepted" : body.status === "declined" ? "declined" : null;
    if (!applicationId || !status) return NextResponse.json({ error: "applicationId and status required" }, { status: 400 });

    const state = await readCollaborateState();
    const opportunity = state.opportunities.find((o) => o.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    if (opportunity.owner_id !== me) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const application = state.applications.find((a) => a.id === applicationId && a.opportunity_id === id);
    if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    application.status = status;

    // Accepting creates a connection so both creators can continue in Messages.
    if (status === "accepted" && !findMatch(state, me, application.applicant_id)) {
      state.matches.push({
        id: newId(),
        users: [me, application.applicant_id].sort() as [string, string],
        created_at: new Date().toISOString(),
      });
    }

    await writeCollaborateState(state);

    const name = await displayName(me);
    await notify(
      application.applicant_id,
      me,
      status === "accepted" ? "Collaboration accepted" : "Application update",
      status === "accepted"
        ? `${name} accepted you for "${opportunity.title}" - start the conversation!`
        : `${name} passed on your application for "${opportunity.title}"`,
      status === "accepted" ? `/messages/${me}` : `/collaborate/opportunities/${id}`
    );

    return NextResponse.json({ ok: true, application });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

// DELETE /api/collaborate/opportunities/[id]/applications - withdraw my pending application
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const me = auth.user.id;
  const { id } = await params;

  try {
    const state = await readCollaborateState();
    const mine = state.applications.find((a) => a.opportunity_id === id && a.applicant_id === me);
    if (!mine) return NextResponse.json({ error: "Application not found" }, { status: 404 });
    if (mine.status !== "pending") return NextResponse.json({ error: "This application is already decided." }, { status: 409 });

    state.applications = state.applications.filter((a) => a.id !== mine.id);
    await writeCollaborateState(state);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
