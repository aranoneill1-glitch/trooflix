import { NextResponse } from "next/server";

export async function POST(_req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("trooflix_admin", "disabled", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  return res;
}
