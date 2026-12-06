/** Shared constants for TROOFLIX COLLABORATE (safe for client + server). */

export const COLLAB_TAGS = [
  "Filmmaking",
  "Documentary",
  "Podcasting",
  "Editing",
  "Music",
  "Photography",
  "Writing",
  "Animation",
  "Design",
  "Marketing",
  "Research",
  "Voice Acting",
  "Acting",
  "Directing",
  "Production",
  "Comedy",
  "Gaming",
  "Technology",
  "Business",
  "Education",
  "Fitness",
  "Travel",
  "Food",
  "History",
] as const;

export type CollaborateCard = {
  user_id: string;
  display_name: string;
  photo_url: string;
  bio: string;
  tags: string[];
  username?: string | null;
  verification_tick?: string | null;
};

export function cleanTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    const tag = String(raw || "").trim().slice(0, 28);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length === 3) break;
  }
  return out;
}
