import { createHash } from "node:crypto";
import { headers } from "next/headers";

function pepper(): string {
  return process.env.APP_SECRET || "brykado-local-request-pepper";
}

export function hashRequestValue(value: string): string {
  return createHash("sha256").update(`${pepper()}:${value}`).digest("hex");
}

export async function getRequestFingerprint(): Promise<{ ipHash: string; userAgentHash: string }> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "local";
  const userAgent = requestHeaders.get("user-agent") || "unknown";
  return {
    ipHash: hashRequestValue(ip),
    userAgentHash: hashRequestValue(userAgent),
  };
}

export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "local";
}

export async function assertSameOrigin(request: Request): Promise<boolean> {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const requestUrl = new URL(request.url);
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin
    : null;
  return origin === requestUrl.origin || origin === configuredOrigin;
}

export function isSafeRedirectPath(path: string | null | undefined): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\"));
}
