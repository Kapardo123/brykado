import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-cookie";

function autoLoginEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.BRYKADO_AUTO_LOGIN !== "0";
}

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  const returnPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (autoLoginEnabled()) {
    const devLoginUrl = new URL("/api/dev/session", request.url);
    devLoginUrl.searchParams.set("dalszy", returnPath);
    return NextResponse.redirect(devLoginUrl);
  }
  if (request.nextUrl.pathname.startsWith("/panel")) {
    const loginUrl = new URL("/logowanie", request.url);
    loginUrl.searchParams.set("dalszy", returnPath);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|brand|images|logowanie|rejestracja|.*\\..*).*)"],
};
