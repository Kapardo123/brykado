import type { Listing } from "@/lib/types";

export function publicListing(listing: Listing) {
  return {
    id: listing.public_id,
    slug: listing.slug,
    brand: listing.brand,
    model: listing.model,
    generation: listing.generation,
    version: listing.version,
    year: listing.year,
    mileage: listing.mileage,
    fuel: listing.fuel,
    transmission: listing.transmission,
    engineCc: listing.engine_cc,
    powerHp: listing.power_hp,
    bodyType: listing.body_type,
    drive: listing.drive,
    doors: listing.doors,
    seats: listing.seats,
    color: listing.color,
    price: listing.price,
    currency: listing.currency,
    location: { city: listing.location_city, region: listing.location_region },
    deal: { enabled: listing.deal_enabled === 1 },
    swap: { available: listing.swap_available === 1 },
    proof: {
      available: Boolean(listing.proof_media_count),
      completeness: listing.proof_completeness ?? null,
    },
    image: listing.primary_image || null,
    imageCount: listing.image_count || 0,
    seller: {
      type: listing.seller_type,
      displayName: listing.business_name || listing.seller_name || null,
    },
    createdAt: listing.published_at,
    demo: listing.is_demo === 1,
  };
}
