import { createClient } from "@vercel/kv";

export const VIDEOS_KEY = "trooflix:videos";

function getKvUrl() {
  return process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
}

function getKvToken() {
  return process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
}

/**
 * Unwraps whatever shape is stored under `trooflix:videos`.
 *
 * Depending on which code path wrote last, the raw KV value can be:
 *  - a plain JSON array string:            `[{...}]`
 *  - wrapped once:                         `{"value":"[{...}]"}`
 *  - wrapped several times (legacy data):  `{"result":"{\"value\":\"...\"}"}`
 *  - already parsed by a client library:   `[{...}]`
 *
 * This walks through all of those and always returns an array.
 */
export function unwrapVideoList(input: unknown): any[] {
  let current: any = input;

  for (let depth = 0; depth < 10; depth++) {
    if (current == null) return [];

    if (typeof current === "string") {
      const trimmed = current.trim();
      if (!trimmed) return [];
      try {
        current = JSON.parse(trimmed);
      } catch {
        return [];
      }
      continue;
    }

    if (Array.isArray(current)) return current;

    if (typeof current === "object") {
      const obj = current as Record<string, unknown>;
      if ("result" in obj) {
        current = obj.result;
        continue;
      }
      if ("value" in obj) {
        current = obj.value;
        continue;
      }
      if ("videos" in obj) {
        current = obj.videos;
        continue;
      }
      if ("data" in obj) {
        current = obj.data;
        continue;
      }
    }

    return [];
  }

  return Array.isArray(current) ? current : [];
}

/** Reads the full video list from KV, handling all legacy wrappers. */
export async function readVideos(): Promise<any[]> {
  const url = getKvUrl();
  const token = getKvToken();
  if (!url || !token) {
    throw new Error("KV is not configured (missing KV_REST_API_URL / KV_REST_API_TOKEN)");
  }

  const res = await fetch(`${url}/get/${VIDEOS_KEY}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`KV read failed (${res.status}): ${text.slice(0, 200)}`);
  }

  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return unwrapVideoList(text);
  }
  return unwrapVideoList(data);
}

/** Writes a clean, single-encoded JSON array to KV (fixes double-wrapping). */
export async function writeVideos(videos: any[]): Promise<void> {
  const url = getKvUrl();
  const token = getKvToken();
  if (!url || !token) {
    throw new Error("KV is not configured (missing KV_REST_API_URL / KV_REST_API_TOKEN)");
  }

  const client = createClient({ url, token });
  await client.set(VIDEOS_KEY, videos);
}
