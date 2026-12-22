import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)!;
const KV_TOKEN = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)!;
const VIDEOS_KEY = "trooflix:videos";
const CREATORS_KEY = "trooflix:creators";
const MAX_IMAGES = 10;

async function kvGet(key: string): Promise<any[]> {
  try {
    const res = await fetch(`${KV_URL}/get/${key}`, {
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    let parsed = data?.result ? JSON.parse(data.result) : [];
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.value) {
      parsed = typeof parsed.value === "string" ? JSON.parse(parsed.value) : parsed.value;
    }
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

    const body = await req.json();
    const rawImages: unknown = body.images;
    if (!Array.isArray(rawImages) || rawImages.length === 0 || rawImages.length > MAX_IMAGES) {
      return NextResponse.json({ error: `Upload between 1 and ${MAX_IMAGES} images` }, { status: 400 });
    }

    const images = rawImages.map((u) => String(u || ""));
    const publicBase = (process.env.R2_PUBLIC_URL || process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`).replace(/\/$/, "");
    const prefix = `${publicBase}/profile-features/${user.id}/`;
    if (images.some((url) => !url.startsWith(prefix))) {
      return NextResponse.json({ error: "Upload images from this profile first" }, { status: 400 });
    }

    const [videos, creators] = await Promise.all([kvGet(VIDEOS_KEY), kvGet(CREATORS_KEY)]);
    const creator = creators.find((c: any) =>
      String(c.ownerUserId) === String(user.id) || String(c.user_id) === String(user.id)
    );
    const maxId = videos.reduce((max: number, v: any) => Math.max(max, Number(v.id) || 0), 0);

    const post = {
      id: Math.max(Date.now(), maxId + 1),
      title: String(body.title || "Photos").slice(0, 120),
      description: String(body.description || "").slice(0, 800),
      category: String(body.category || "Photos").slice(0, 80),
      visibility: "public",
      feed_visible: true,
      type: "image",
      images,
      creatorId: creator?.id ?? null,
      uploaderUserId: user.id,
      videoUrl: "",
      posterUrl: images[0],
      backdropUrl: images[0],
      year: new Date().getFullYear(),
      rating: "TV-MA",
      match: 95,
      duration: "",
      createdAt: new Date().toISOString(),
      access_type: "free",
    };

    const setRes = await fetch(`${KV_URL}/set/${VIDEOS_KEY}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KV_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ value: JSON.stringify([...videos, post]) }),
    });
    if (!setRes.ok) throw new Error("Could not save post");

    return NextResponse.json({ ok: true, post });
  } catch (error: any) {
    console.error("Image post creation failed:", error);
    return NextResponse.json({ error: error?.message || "Could not create photo post" }, { status: 500 });
  }
}
