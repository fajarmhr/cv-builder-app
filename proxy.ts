import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "cv-builder-session";
const PROTECTED_PREFIXES = ["/editor", "/admin"];
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has(SESSION_COOKIE);

  // Auth and mutation endpoints are only called by the same-origin app.
  if (pathname.startsWith("/api/") && !SAFE_METHODS.has(req.method)) {
    const site = req.headers.get("sec-fetch-site");
    // Next can normalize the hostname to its bind address inside the proxy.
    const host = req.headers.get("host") ?? req.nextUrl.host;
    const isSameOrigin = site === null
      ? req.headers.get("origin") === `${req.nextUrl.protocol}//${host}`
      : site === "same-origin";

    if (!isSameOrigin) {
      return NextResponse.json({ error: "Forbidden" }, {
        status: 403,
        headers: { "Cache-Control": "no-store", Vary: "Sec-Fetch-Site, Origin" },
      });
    }
  }

  // Guard protected pages (fast cookie check; layout re-verifies authoritatively).
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  if (isProtected && !hasSession) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
