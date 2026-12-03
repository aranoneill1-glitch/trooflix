import { NextResponse } from "next/server";

// Server-side Unsplash search. UNSPLASH_ACCESS_KEY stays on the server.
// GET /api/unsplash/search?q=nature&page=1&per_page=30&orientation=landscape
export async function GET(req: Request) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return NextResponse.json({ error: "Unsplash not configured" }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ results: [], total: 0, total_pages: 0 });

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const perPage = Math.min(30, Math.max(1, parseInt(searchParams.get("per_page") || "30", 10) || 30));
  const orientation = searchParams.get("orientation") || "landscape";

  const url =
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}` +
    `&page=${page}&per_page=${perPage}&orientation=${encodeURIComponent(orientation)}` +
    `&content_filter=high&client_id=${key}`;

  try {
    const res = await fetch(url, { headers: { "Accept-Version": "v1" }, cache: "no-store" });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json({ error: `Unsplash ${res.status}`, detail: text.slice(0, 200) }, { status: 502 });
    }
    const data = await res.json();
    const results = (data.results || []).map((p: any) => {
      const raw = p.urls?.raw || p.urls?.regular || p.urls?.full || "";
      const image = raw ? (raw.includes("?") ? raw.split("?")[0] + "?q=80&w=1600&auto=format&fit=crop" : raw + "?q=80&w=1600&auto=format&fit=crop") : "";
      return {
        id: p.id,
        label: (p.alt_description || p.description || "Unsplash photo").slice(0, 80),
        image,
        credit: p.user?.name || "",
        creditUrl: p.user?.links?.html || "",
      };
    }).filter((r: any) => r.image);
    return NextResponse.json({ results, total: data.total ?? results.length, total_pages: data.total_pages ?? 1 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "search failed" }, { status: 500 });
  }
}
