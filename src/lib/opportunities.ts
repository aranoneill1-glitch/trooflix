import { kv } from "@vercel/kv";

/**
 * TROOFLIX OPPORTUNITIES store
 * ---------------------------
 * Server-only. Completely separate from Collaborate: its own KV document,
 * its own API and its own pages.
 */

export const OPPORTUNITIES_KEY = "trooflix:opportunities";

export type Opportunity = {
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

export type OpportunityApplication = {
  id: string;
  opportunity_id: string;
  applicant_id: string;
  message: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};

export type OpportunitiesState = {
  opportunities: Opportunity[];
  applications: OpportunityApplication[];
};

const EMPTY: OpportunitiesState = { opportunities: [], applications: [] };

export async function readOpportunitiesState(): Promise<OpportunitiesState> {
  try {
    const raw = await kv.get<Partial<OpportunitiesState>>(OPPORTUNITIES_KEY);
    return {
      opportunities: Array.isArray(raw?.opportunities) ? raw!.opportunities! : [],
      applications: Array.isArray(raw?.applications) ? raw!.applications! : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

export async function writeOpportunitiesState(state: OpportunitiesState): Promise<void> {
  await kv.set(OPPORTUNITIES_KEY, state);
}

export function newOpportunityId(prefix = "id") {
  return (globalThis.crypto as any)?.randomUUID?.() || `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

/** Minimal public profile shape used across the Opportunities UI. */
export function profileSummary(p: any) {
  if (!p) return null;
  return {
    display_name: p.display_name,
    username: p.username,
    avatar_url: p.avatar_url,
    verification_tick: p.verification_tick,
  };
}
