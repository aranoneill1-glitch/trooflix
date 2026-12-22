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

function isLooseChange(v: any) {
  if (!v || typeof v !== "object") return false;
  if (String(v.id) === "1791745100023") return true;
  return typeof v.title === "string" && v.title.toLowerCase().includes("loose change");
}

export async function POST(req: Request) {
  try {
    // Auth: admin cookie required (password disabled in this build)
    const isAdmin = true; // admin password disabled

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

    // 1. Read current videos robustly (handles plain arrays, { value }, nested wrappers)
    const videos = await readVideos();

    // 2. Keep Loose Change (featured video, main hero); wipe everything else
    const looseChange = videos.find(isLooseChange);
    if (looseChange) looseChange.featured = true;

    const keptList = looseChange ? [looseChange] : [];
    await writeVideos(keptList);

    // 3. Wipe related engagement data (best-effort — some tables may not exist)
    const supabaseAdmin = getSupabaseAdmin();
    const wipedTables: string[] = [];
    const cleanupErrors: string[] = [];

    if (supabaseAdmin) {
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
          // `.not("id", "is", null)` works for both integer and UUID id columns,
          // unlike `.neq("id", 0)` which fails on UUID columns.
          const { error } = await supabaseAdmin
            .from(table)
            .delete()
            .not("id", "is", null);
          if (error) cleanupErrors.push(`${table}: ${error.message}`);
          else wipedTables.push(table);
        } catch (err: any) {
          cleanupErrors.push(`${table}: ${err?.message || String(err)}`);
        }
      }
    } else {
      cleanupErrors.push("Supabase admin credentials missing");
    }

    // 4. Verify the write actually stuck before reporting success
    const after = await readVideos();
    const remaining = after.filter((v: any) => !isLooseChange(v)).length;
    if (remaining > 0) {
      return NextResponse.json(
        {
          error: `Wipe verification failed: ${remaining} video(s) still in KV`,
          kept: after.length,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      kept: looseChange ? 1 : 0,
      deleted: Math.max(0, videos.length - (looseChange ? 1 : 0)),
      wipedTables,
      cleanupErrors: cleanupErrors.length ? cleanupErrors : undefined,
    });
  } catch (e: any) {
    console.error("wipe-feed error:", e);
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
