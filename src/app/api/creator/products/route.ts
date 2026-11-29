import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { hasCreatorToolsUnlocked } from "@/lib/creatorTools";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const creatorId = searchParams.get("creatorId");
  if (!creatorId) return NextResponse.json({ products: [] });

  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("creator_id", Number(creatorId))
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ products: data || [] });
  } catch (e) {
    return NextResponse.json({ products: [] });
  }
}

export async function POST(req: Request) {
  try {
    const { creatorId, name, description, price_cents, image_url, inventory_count, type, userId, metadata } = await req.json();
    if (!creatorId || !name || !price_cents) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!userId || !(await hasCreatorToolsUnlocked(userId))) {
      return NextResponse.json({ error: "Buy any coins to unlock Creator Tools" }, { status: 403 });
    }

    const payload: any = {
      creator_id: Number(creatorId),
      name,
      description,
      price_cents: Number(price_cents),
      image_url,
      inventory_count: Number(inventory_count) || 0,
      type: type || "merch",
      active: true,
    };
    if (metadata && typeof metadata === "object") payload.metadata = metadata;

    const { data, error } = await supabaseAdmin
      .from("products")
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, product: data });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

// CHANGED FROM PATCH TO PUT TO MATCH FRONTEND
export async function PUT(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const { name, description, price_cents, image_url, inventory_count, type, userId, metadata } = await req.json();
    
    if (!id || !name || !price_cents) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!userId || !(await hasCreatorToolsUnlocked(userId))) {
      return NextResponse.json({ error: "Buy any coins to unlock Creator Tools" }, { status: 403 });
    }

    const updatePayload: any = {
      name,
      description,
      price_cents: Number(price_cents),
      image_url,
      inventory_count: Number(inventory_count),
      type: type || "merch",
    };
    if (metadata && typeof metadata === "object") updatePayload.metadata = metadata;

    const { data, error } = await supabaseAdmin
      .from("products")
      .update(updatePayload)
      .eq("id", Number(id))
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, product: data });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

// CHANGED TO READ FROM SEARCH PARAMS
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const userId = searchParams.get("userId");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    if (!userId || !(await hasCreatorToolsUnlocked(userId))) {
      return NextResponse.json({ error: "Buy any coins to unlock Creator Tools" }, { status: 403 });
    }

    const { error } = await supabaseAdmin
      .from("products")
      .delete()
      .eq("id", Number(id));

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
