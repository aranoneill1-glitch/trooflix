/** Routes that render without the desktop navigation chrome. */
export function isBareChromeRoute(pathname: string | null | undefined) {
  if (!pathname) return false;
  const bare = ["/admin", "/tv", "/login", "/signup", "/forgot-password", "/reset-password"];
  return bare.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
