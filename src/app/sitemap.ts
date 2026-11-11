import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { all } from "@/lib/db/helpers";
import { SITE, VEHICLE_CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { path: "", priority: 1, frequency: "daily" as const },
    { path: "/samochody", priority: 0.95, frequency: "hourly" as const },
    ...VEHICLE_CATEGORIES.map((category) => ({
      path: `/samochody?kategoria=${category.value}`,
      priority: 0.9,
      frequency: "daily" as const,
    })),
    { path: "/zamiana", priority: 0.85, frequency: "daily" as const },
    { path: "/deal", priority: 0.7, frequency: "weekly" as const },
    { path: "/proof", priority: 0.7, frequency: "weekly" as const },
    { path: "/swap", priority: 0.7, frequency: "weekly" as const },
    { path: "/jak-to-dziala", priority: 0.6, frequency: "monthly" as const },
    { path: "/dla-dealerow", priority: 0.6, frequency: "monthly" as const },
    { path: "/pomoc", priority: 0.5, frequency: "monthly" as const },
    { path: "/bezpieczenstwo", priority: 0.5, frequency: "monthly" as const },
  ];
  const listings = all<{ slug: string; updated_at: string }>(
    getDb(),
    "SELECT slug, updated_at FROM vehicle_listings WHERE status = 'active' ORDER BY updated_at DESC LIMIT 5000",
  );

  return [
    ...staticRoutes.map((route) => ({
      url: `${SITE.url}${route.path}`,
      lastModified: new Date(),
      changeFrequency: route.frequency,
      priority: route.priority,
    })),
    ...listings.map((listing) => ({
      url: `${SITE.url}/samochody/${listing.slug}`,
      lastModified: new Date(listing.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
