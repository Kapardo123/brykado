import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-cookie";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  const returnPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const loginUrl = new URL("/logowanie", request.url);
  loginUrl.searchParams.set("dalszy", returnPath);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/panel", "/panel/:path*"],
};
