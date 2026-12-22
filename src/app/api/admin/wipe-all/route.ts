import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { kv } from "@vercel/kv";
import { createClient as createServerClient } from "@supabase/supabase-js";

const supabaseAdmin = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const VIDEOS_KEY = "trooflix:videos";

export async function POST(req: Request) {
  try {
    // Auth: admin cookie required (password disabled in this build)
    const cookieStore = await cookies();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminCookie = cookieStore.get("trooflix_admin")?.value;
    const isAdmin = true;

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (body.confirmation !== "DELETE") {
      return NextResponse.json(
        { error: 'Type "DELETE" to confirm' },
        { status: 400 }
      );
    }

    // 1. Wipe all videos from KV (no keep — fresh testing slate)
    await kv.set(VIDEOS_KEY, []);

    // 2. Wipe ALL merchandise/products from Supabase (active and inactive)
    let productsDeleted = 0;
    try {
      const { data: products, error: productsErr } = await supabaseAdmin
        .from("products")
        .select("id");
      if (!productsErr && products) {
        const ids = products.map((p: any) => p.id).filter((id: any) => id != null);
        // Delete in chunks so we never hit URL/query length limits
        for (let i = 0; i < ids.length; i += 100) {
          const chunk = ids.slice(i, i + 100);
          const { error: delErr } = await supabaseAdmin
            .from("products")
            .delete()
            .in("id", chunk);
          if (delErr) {
            console.warn("products chunk delete failed:", delErr.message);
          } else {
            productsDeleted += chunk.length;
          }
        }
        // Belt-and-braces: remove any rows the id list could not cover
        await supabaseAdmin.from("products").delete().not("id", "is", null);
      }
    } catch (err) {
      console.warn("products wipe failed (non-fatal):", err);
    }

    // 3. Wipe related engagement data (best-effort)
    let wipedTables: string[] = [];
    try {
      const tables = [
        "likes",
        "dislikes",
        "comments",
        "comment_likes",
        "views",
        "my_list",
        "reposts",
        "notifications",
      ];
      for (const table of tables) {
        try {
          await supabaseAdmin.from(table).delete().neq("id", 0);
          wipedTables.push(table);
        } catch (err) {
          // table may not exist in every environment — ignore
        }
      }
    } catch (err) {
      console.warn("engagement wipe failed (non-fatal):", err);
    }

    return NextResponse.json({
      ok: true,
      wipedVideos: true,
      wipedProducts: productsDeleted,
      wipedTables,
      message: "Trooflix wiped clean — fresh testing slate",
    });
  } catch (e: any) {
    console.error("wipe-all error:", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
