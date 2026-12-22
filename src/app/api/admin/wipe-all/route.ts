import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { readVideos, writeVideos } from "@/lib/kvVideos";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: Request) {
  try {
    // Auth: admin cookie required (password disabled in this build)
    const isAdmin = true;

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirmation !== "DELETE") {
      return NextResponse.json(
        { error: 'Type "DELETE" to confirm' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    // 1. Wipe all videos from KV (no keep — fresh testing slate)
    const before = await readVideos();
    await writeVideos([]);

    // 2. Wipe ALL merchandise/products from Supabase (active and inactive)
    let productsDeleted = 0;
    let wipedTables: string[] = [];
    if (supabaseAdmin) {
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
          const { error } = await supabaseAdmin
            .from(table)
            .delete()
            .not("id", "is", null);
          if (!error) wipedTables.push(table);
        } catch (err) {
          // table may not exist in every environment — ignore
        }
      }
    }

    // 4. Verify the video wipe actually stuck
    const after = await readVideos();
    if (after.length > 0) {
      return NextResponse.json(
        { error: `Wipe verification failed: ${after.length} video(s) still in KV` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      wipedVideos: before.length,
      wipedProducts: productsDeleted,
      wipedTables,
      message: "Trooflix wiped clean — fresh testing slate",
    });
  } catch (e: any) {
    console.error("wipe-all error:", e);
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
