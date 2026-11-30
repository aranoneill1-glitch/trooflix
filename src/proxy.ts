import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // TEMPORARILY DISABLED: admin password auth is bypassed.
  // Re-enable by restoring ADMIN_PASSWORD cookie checks before production.
  void pathname;

  // --- Supabase session refresh (new) ---
  return await updateSession(req);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - api/stripe/webhook (CRITICAL: Stripe needs the raw body and no auth redirect)
     * - public files (jpg, png, svg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/stripe/webhook|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
