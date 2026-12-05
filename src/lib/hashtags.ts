/** Hashtag extraction: `#word` → `word` (lowercase). e.g. `#GTA` → `gta`. */
export function extractHashtags(text?: string | null): string[] {
  if (!text) return [];
  const out: string[] = [];
  const re = /(^|\s)#([\p{L}\p{N}_]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push(m[2].toLowerCase());
  return Array.from(new Set(out));
}

/** Hashtags found anywhere in a video (description + title + tags). */
export function videoHashtags(v: any): string[] {
  return Array.from(new Set([
    ...extractHashtags(v?.description),
    ...extractHashtags(v?.title),
    ...(Array.isArray(v?.tags) ? v.tags.flatMap((t: any) => extractHashtags(String(t))) : []),
  ]));
}
