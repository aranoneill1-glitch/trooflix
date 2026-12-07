import { kv } from "@vercel/kv";

/**
 * TROOFLIX COLLABORATE store
 * -------------------------
 * Server-only. Persists Collaborate profiles, swipes, matches and reports in
 * the same Vercel KV instance the platform already uses for its content.
 */

export const COLLABORATE_KEY = "trooflix:collaborate";

export type CollaborateProfile = {
  user_id: string;
  display_name: string;
  photo_url: string;
  bio: string;
  tags: string[];
  active: boolean;
  /** Seeded demo profile - kept in rotation while testing. */
  test?: boolean;
  created_at: string;
  updated_at: string;
};

export type CollaborateInteraction = {
  from: string;
  to: string;
  action: "like" | "pass";
  at: string;
};

export type CollaborateMatch = {
  id: string;
  users: [string, string];
  created_at: string;
};

export type CollaborateReport = {
  id: string;
  reporter: string;
  reported: string;
  reason: string;
  at: string;
};

export type CollaborateOpportunity = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  roles: string[];
  category: string;
  compensation: "paid" | "revshare" | "unpaid" | "negotiable";
  amount_tc?: number | null;
  location: "remote" | "in-person" | "hybrid";
  status: "open" | "closed";
  created_at: string;
  expires_at: string;
};

export type CollaborateApplication = {
  id: string;
  opportunity_id: string;
  applicant_id: string;
  message: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};

export type CollaborateState = {
  profiles: CollaborateProfile[];
  interactions: CollaborateInteraction[];
  matches: CollaborateMatch[];
  reports: CollaborateReport[];
  opportunities: CollaborateOpportunity[];
  applications: CollaborateApplication[];
};

const EMPTY: CollaborateState = { profiles: [], interactions: [], matches: [], reports: [], opportunities: [], applications: [] };

export async function readCollaborateState(): Promise<CollaborateState> {
  try {
    const raw = await kv.get<Partial<CollaborateState>>(COLLABORATE_KEY);
    return {
      profiles: Array.isArray(raw?.profiles) ? raw!.profiles! : [],
      interactions: Array.isArray(raw?.interactions) ? raw!.interactions! : [],
      matches: Array.isArray(raw?.matches) ? raw!.matches! : [],
      reports: Array.isArray(raw?.reports) ? raw!.reports! : [],
      opportunities: Array.isArray(raw?.opportunities) ? raw!.opportunities! : [],
      applications: Array.isArray(raw?.applications) ? raw!.applications! : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

export async function writeCollaborateState(state: CollaborateState): Promise<void> {
  await kv.set(COLLABORATE_KEY, state);
}

export function pairKey(a: string, b: string): string {
  return [String(a), String(b)].sort().join("::");
}

export function profileSummary(p: any) {
  if (!p) return null;
  return {
    display_name: p.display_name,
    username: p.username,
    avatar_url: p.avatar_url,
    verification_tick: p.verification_tick,
  };
}

export function findMatch(state: CollaborateState, a: string, b: string): CollaborateMatch | null {
  const key = pairKey(a, b);
  return state.matches.find((m) => pairKey(m.users[0], m.users[1]) === key) || null;
}

export function hasInteracted(state: CollaborateState, from: string, to: string): CollaborateInteraction | null {
  return state.interactions.find((i) => i.from === from && i.to === to) || null;
}
