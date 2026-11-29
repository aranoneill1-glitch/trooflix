import { NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { requireUser, assertSelf } from "@/lib/api-auth";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId) return NextResponse.json({ items: [] });
  const mismatch = assertSelf(auth.user, userId);
  if (mismatch) return mismatch;
  const items = (await kv.get<any[]>(`trooflix:basket:${userId}`)) || [];
  return NextResponse.json({ items: Array.isArray(items) ? items : [] });
}

export async function PUT(req: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { userId, items } = await req.json();
  if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  const mismatch = assertSelf(auth.user, userId);
  if (mismatch) return mismatch;
  const safeItems = Array.isArray(items) ? items.slice(0, 100) : [];
  await kv.set(`trooflix:basket:${userId}`, safeItems);
  return NextResponse.json({ ok: true });
}
