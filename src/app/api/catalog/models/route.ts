import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const brandId = Number(new URL(request.url).searchParams.get("brandId"));
  if (!Number.isInteger(brandId) || brandId <= 0) {
    return NextResponse.json({ items: [] }, { status: 400 });
  }
  const items = getDb()
    .prepare(
      `SELECT id, brand_id, name, body_type
       FROM vehicle_catalog_models
       WHERE brand_id = ?
       ORDER BY CASE WHEN lower(name) = 'inny' THEN 1 ELSE 0 END, name COLLATE NOCASE ASC`,
    )
    .all(brandId);
  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
