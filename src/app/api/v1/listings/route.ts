import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseListingFilters, searchListings } from "@/lib/queries/listings";
import { createHash } from "node:crypto";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { publicListing } from "@/lib/api-public";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const ipKey = createHash("sha256").update(`api:${ip}`).digest("hex");
  if (!consumeRateLimit("public-api", ipKey, 120, 60).allowed) {
    return NextResponse.json({ error: "Przekroczono limit zapytań do API." }, { status: 429 });
  }

  const raw: Record<string, string | string[]> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    if (key === "limit") return;
    const current = raw[key];
    if (!current) raw[key] = value;
    else if (Array.isArray(current)) current.push(value);
    else raw[key] = [current, value];
  });
  const filters = parseListingFilters(raw);
  const requestedLimit = Number(request.nextUrl.searchParams.get("limit") || 20);
  const limit = Number.isFinite(requestedLimit) ? Math.min(50, Math.max(1, requestedLimit)) : 20;
  const result = searchListings(filters, null, limit);

  return NextResponse.json(
    {
      data: result.items.map(publicListing),
      meta: {
        total: result.total,
        page: result.page,
        pages: result.pages,
        pageSize: result.pageSize,
        generatedAt: new Date().toISOString(),
      },
    },
    {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=90",
      },
    },
  );
}
