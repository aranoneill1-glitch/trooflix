import { cookies } from "next/headers";
import { NextResponse } from "next/server";

/** Shared authorization check for server-only admin API routes. */
export async function requireAdmin(): Promise<Response | null> {
  // TEMPORARILY DISABLED: admin password auth is bypassed.
  // Re-enable by restoring the ADMIN_PASSWORD cookie check before production.
  return null;
}
