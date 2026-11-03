import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseSmartQuery, serializeFiltersToParams } from "@/lib/smart-search";
import { assertSameOrigin } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await assertSameOrigin(request))) {
    return new NextResponse("Nieprawidłowe źródło żądania.", { status: 403 });
  }
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (!query) {
    return NextResponse.redirect(new URL("/samochody", request.url), 303);
  }
  const parsed = parseSmartQuery(query);
  const params = serializeFiltersToParams(parsed.filters);
  params.set("smart", "1");
  params.set("opis", query.slice(0, 200));
  return NextResponse.redirect(new URL(`/samochody?${params.toString()}`, request.url), 303);
}
