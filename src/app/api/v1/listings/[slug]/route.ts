import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getListingBySlug } from "@/lib/queries/listings";
import { getProofOverview } from "@/lib/queries/proof";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { publicListing } from "@/lib/api-public";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const ipKey = createHash("sha256").update(`api:${ip}`).digest("hex");
  if (!consumeRateLimit("public-api", ipKey, 120, 60).allowed) {
    return NextResponse.json({ error: "Przekroczono limit zapytań do API." }, { status: 429 });
  }

  const { slug } = await context.params;
  const details = getListingBySlug(slug, null);
  if (!details || !["active", "sold"].includes(details.listing.status)) {
    return NextResponse.json({ error: "Nie znaleziono ogłoszenia." }, { status: 404 });
  }
  const proof = getProofOverview(details.listing.id, { includePrivate: false });

  return NextResponse.json(
    {
      data: {
        ...publicListing(details.listing),
        description: details.listing.description,
        equipment: details.features,
        seller: {
          type: details.listing.seller_type,
          displayName: details.business?.name || details.seller.display_name,
          city: details.business?.city || details.seller.city,
          description: details.business?.description || details.seller.bio,
          verifiedBusiness: details.business?.verification_status === "verified",
        },
        media: details.media.map((item) => ({
          url: item.url,
          kind: item.kind,
          alt: item.caption,
        })),
        proof: proof
          ? {
              source: "seller",
              completeness: proof.completeness,
              formatVerified: proof.checklist.format_verified === 1,
              updatedAt: proof.checklist.updated_at,
              damageCount: proof.damageMarkers.length,
              mediaCount: proof.media.length,
              documentsCount: proof.documents.length,
            }
          : null,
      },
    },
    {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=90",
      },
    },
  );
}
