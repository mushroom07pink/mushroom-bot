import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "mb_team_session";

function expectedToken(password: string): string {
  // Simple deterministic token derived from env password (Edge-runtime safe, no Node crypto needed)
  let hash = 2166136261;
  const input = `mushroom-bot-v1:${password}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `mb_${(hash >>> 0).toString(36)}_${password.length}`;
}

export function middleware(request: NextRequest) {
  const accessPassword = process.env.MUSHROOM_ACCESS_PASSWORD?.trim();
  // Local dev convenience: if MUSHROOM_ACCESS_PASSWORD is not set, allow open local access
  if (!accessPassword) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/shopify/oauth/callback") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const cookieVal = request.cookies.get(COOKIE_NAME)?.value || "";
  if (cookieVal === expectedToken(accessPassword)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized. Please sign in at /login." }, { status: 401 });
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
