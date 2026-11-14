import { getDb } from "@/lib/db";
import { all, get, nowIso, run, safeJsonParse, type SqlParam } from "@/lib/db/helpers";
import { PAGE_SIZE, POLISH_CITIES } from "@/lib/constants";
import type {
  Business,
  Listing,
  ListingDetails,
  ListingFilters,
  ListingMedia,
  ListingSearchResult,
  User,
} from "@/lib/types";

export const LISTING_SELECT = `
  SELECT
    l.*,
    u.display_name AS seller_name,
    u.phone AS seller_phone,
    u.is_demo AS seller_is_demo,
    b.name AS business_name,
    b.verification_status AS business_status,
    pc.id AS proof_id,
    pc.completeness AS proof_completeness,
    pc.format_verified AS proof_format_verified,
    (SELECT COUNT(*) FROM proof_media pm WHERE pm.checklist_id = pc.id) AS proof_media_count,
    (SELECT url FROM vehicle_media m
       WHERE m.listing_id = l.id AND m.purpose = 'listing'
       ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image,
    (SELECT COUNT(*) FROM vehicle_media m
       WHERE m.listing_id = l.id AND m.purpose = 'listing') AS image_count,
    EXISTS(SELECT 1 FROM favorites f WHERE f.listing_id = l.id AND f.user_id = ?) AS is_favorite
  FROM vehicle_listings l
  JOIN users u ON u.id = l.seller_id
  LEFT JOIN businesses b ON b.id = l.business_id
  LEFT JOIN proof_checklists pc ON pc.listing_id = l.id
`;

function numeric(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function text(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

export function parseListingFilters(source: Record<string, string | string[] | undefined>): ListingFilters {
  const single = (key: string): string | undefined => {
    const value = source[key];
    return Array.isArray(value) ? text(value[0]) : text(value);
  };
  const many = (key: string): string[] | undefined => {
    const value = source[key];
    if (!value) return undefined;
    return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
  };
  return {
    kategoria: single("kategoria"),
    marka: single("marka"),
    model: single("model"),
    generacja: single("generacja"),
    wersja: single("wersja"),
    cena_od: numeric(single("cena_od")),
    cena_do: numeric(single("cena_do")),
    rok_od: numeric(single("rok_od")),
    rok_do: numeric(single("rok_do")),
    przebieg_od: numeric(single("przebieg_od")),
    przebieg_do: numeric(single("przebieg_do")),
    lokalizacja: single("lokalizacja"),
    promien: numeric(single("promien")),
    nadwozie: single("nadwozie"),
    paliwo: single("paliwo"),
    skrzynia: single("skrzynia"),
    moc_od: numeric(single("moc_od")),
    moc_do: numeric(single("moc_do")),
    naped: single("naped"),
    pojemnosc_od: numeric(single("pojemnosc_od")),
    pojemnosc_do: numeric(single("pojemnosc_do")),
    dmc_do: numeric(single("dmc_do")),
    ladownosc_od: numeric(single("ladownosc_od")),
    osie_od: numeric(single("osie_od")),
    euro: single("euro"),
    kabina: single("kabina"),
    motogodziny_do: numeric(single("motogodziny_do")),
    drzwi: numeric(single("drzwi")),
    miejsca: numeric(single("miejsca")),
    kolor: single("kolor"),
    kraj: single("kraj"),
    rejestracja_od: single("rejestracja_od"),
    stan: single("stan"),
    bezwypadkowy: single("bezwypadkowy") === "1",
    serwis: single("serwis"),
    zarejestrowany: single("zarejestrowany") === "1",
    sprzedawca: single("sprzedawca"),
    vat: single("vat"),
    finansowanie: single("finansowanie") === "1",
    wyposazenie: many("wyposazenie"),
    deal: single("deal") === "1",
    proof: single("proof") === "1",
    swap: single("swap") === "1",
    q: single("q"),
    sort: single("sort"),
    page: numeric(single("page")),
  };
}

function buildSearchSql(filters: ListingFilters): { where: string; params: SqlParam[] } {
  const conditions: string[] = ["l.status = 'active'"];
  const params: SqlParam[] = [];

  if (filters.kategoria) {
    conditions.push("l.vehicle_category = ?");
    params.push(filters.kategoria);
  }
  if (filters.marka) {
    conditions.push("l.brand = ?");
    params.push(filters.marka);
  }
  if (filters.model) {
    conditions.push("l.model = ?");
    params.push(filters.model);
  }
  if (filters.generacja) {
    conditions.push("l.generation LIKE ?");
    params.push(`%${filters.generacja}%`);
  }
  if (filters.wersja) {
    conditions.push("l.version LIKE ?");
    params.push(`%${filters.wersja}%`);
  }
  if (filters.cena_od !== undefined) {
    conditions.push("l.price >= ?");
    params.push(filters.cena_od);
  }
  if (filters.cena_do !== undefined) {
    conditions.push("l.price <= ?");
    params.push(filters.cena_do);
  }
  if (filters.rok_od !== undefined) {
    conditions.push("l.year >= ?");
    params.push(filters.rok_od);
  }
  if (filters.rok_do !== undefined) {
    conditions.push("l.year <= ?");
    params.push(filters.rok_do);
  }
  if (filters.przebieg_od !== undefined) {
    // 0 oznacza „brak danych" (przyczepy, maszyny), a nie zerowy przebieg.
    conditions.push("l.mileage > 0 AND l.mileage >= ?");
    params.push(filters.przebieg_od);
  }
  if (filters.przebieg_do !== undefined) {
    conditions.push("l.mileage > 0 AND l.mileage <= ?");
    params.push(filters.przebieg_do);
  }
  if (filters.nadwozie) {
    conditions.push("l.body_type = ?");
    params.push(filters.nadwozie);
  }
  if (filters.paliwo) {
    conditions.push("l.fuel = ?");
    params.push(filters.paliwo);
  }
  if (filters.skrzynia) {
    conditions.push("l.transmission = ?");
    params.push(filters.skrzynia);
  }
  if (filters.moc_od !== undefined) {
    conditions.push("l.power_hp >= ?");
    params.push(filters.moc_od);
  }
  if (filters.moc_do !== undefined) {
    conditions.push("l.power_hp <= ?");
    params.push(filters.moc_do);
  }
  if (filters.naped) {
    conditions.push("l.drive = ?");
    params.push(filters.naped);
  }
  if (filters.pojemnosc_od !== undefined) {
    conditions.push("l.engine_cc >= ?");
    params.push(filters.pojemnosc_od);
  }
  if (filters.pojemnosc_do !== undefined) {
    conditions.push("l.engine_cc <= ?");
    params.push(filters.pojemnosc_do);
  }
  if (filters.dmc_do !== undefined) {
    conditions.push("l.gross_weight_kg IS NOT NULL AND l.gross_weight_kg <= ?");
    params.push(filters.dmc_do);
  }
  if (filters.ladownosc_od !== undefined) {
    conditions.push("l.payload_kg IS NOT NULL AND l.payload_kg >= ?");
    params.push(filters.ladownosc_od);
  }
  if (filters.osie_od !== undefined) {
    conditions.push("l.axles IS NOT NULL AND l.axles >= ?");
    params.push(filters.osie_od);
  }
  if (filters.euro) {
    conditions.push("l.euro_standard = ?");
    params.push(filters.euro);
  }
  if (filters.kabina) {
    conditions.push("l.cabin_type = ?");
    params.push(filters.kabina);
  }
  if (filters.motogodziny_do !== undefined) {
    conditions.push("l.operating_hours IS NOT NULL AND l.operating_hours <= ?");
    params.push(filters.motogodziny_do);
  }
  if (filters.drzwi !== undefined) {
    conditions.push("l.doors = ?");
    params.push(filters.drzwi);
  }
  if (filters.miejsca !== undefined) {
    conditions.push("l.seats = ?");
    params.push(filters.miejsca);
  }
  if (filters.kolor) {
    conditions.push("l.color = ?");
    params.push(filters.kolor);
  }
  if (filters.kraj) {
    conditions.push("l.country_origin = ?");
    params.push(filters.kraj);
  }
  if (filters.rejestracja_od) {
    conditions.push("l.first_registration >= ?");
    params.push(filters.rejestracja_od);
  }
  if (filters.stan) {
    conditions.push("l.condition = ?");
    params.push(filters.stan);
  }
  if (filters.bezwypadkowy) {
    conditions.push("l.accident_free_declared = 1");
  }
  if (filters.serwis) {
    conditions.push("l.service_history = ?");
    params.push(filters.serwis);
  }
  if (filters.zarejestrowany) {
    conditions.push("l.registered_in_pl = 1");
  }
  if (filters.sprzedawca) {
    conditions.push("l.seller_type = ?");
    params.push(filters.sprzedawca);
  }
  if (filters.finansowanie) {
    conditions.push("l.financing_available = 1");
  }
  if (filters.vat) {
    conditions.push("(l.vat_invoice IS NOT NULL AND l.vat_invoice NOT LIKE 'Brak%')");
  }
  if (filters.deal) {
    conditions.push("l.deal_enabled = 1");
  }
  if (filters.proof) {
    conditions.push(
      "EXISTS(SELECT 1 FROM proof_media pm2 JOIN proof_checklists pc2 ON pc2.id = pm2.checklist_id WHERE pc2.listing_id = l.id)",
    );
  }
  if (filters.swap) {
    conditions.push("l.swap_available = 1");
  }
  if (filters.wyposazenie?.length) {
    for (const feature of filters.wyposazenie) {
      conditions.push(
        "EXISTS(SELECT 1 FROM vehicle_features vf WHERE vf.listing_id = l.id AND vf.feature = ?)",
      );
      params.push(feature);
    }
  }
  if (filters.q) {
    const searchTerms = filters.q
      .replace(/["'()*:^]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 8)
      .map((term) => `"${term.replace(/"/g, "")}"*`);
    if (searchTerms.length) {
      conditions.push("l.id IN (SELECT rowid FROM listing_search WHERE listing_search MATCH ?)");
      params.push(searchTerms.join(" AND "));
    }
  }

  const city = filters.lokalizacja;
  if (city) {
    const coordinates = POLISH_CITIES[city];
    if (filters.promien && coordinates) {
      conditions.push(
        "l.latitude IS NOT NULL AND l.longitude IS NOT NULL AND (6371.0 * acos(max(-1.0, min(1.0, cos(radians(?)) * cos(radians(l.latitude)) * cos(radians(l.longitude) - radians(?)) + sin(radians(?)) * sin(radians(l.latitude)))))) <= ?",
      );
      params.push(coordinates.lat, coordinates.lng, coordinates.lat, filters.promien);
    } else {
      conditions.push("l.location_city = ?");
      params.push(city);
    }
  }

  return { where: conditions.join(" AND "), params };
}

function orderBy(sort: string | undefined): string {
  switch (sort) {
    case "najnowsze":
      return "l.published_at DESC, l.id DESC";
    case "cena-rosnaco":
      return "l.price ASC, l.id DESC";
    case "cena-malejaco":
      return "l.price DESC, l.id DESC";
    case "przebieg-rosnaco":
      return "CASE WHEN l.mileage > 0 THEN l.mileage ELSE 999999999 END ASC, l.id DESC";
    case "rocznik-malejaco":
      return "l.year DESC, l.id DESC";
    default:
      return "l.is_featured DESC, (pc.id IS NOT NULL AND pc.completeness > 0) DESC, l.published_at DESC";
  }
}

export function listingMatchesFilters(listingId: number, filters: ListingFilters): boolean {
  const { where, params } = buildSearchSql(filters);
  const result = get<{ found: number }>(
    getDb(),
    `SELECT 1 AS found FROM vehicle_listings l WHERE l.id = ? AND ${where} LIMIT 1`,
    [listingId, ...params],
  );
  return Boolean(result);
}

export function searchListings(
  filters: ListingFilters,
  viewerId: number | null,
  limit = PAGE_SIZE,
): ListingSearchResult {
  const db = getDb();
  const { where, params } = buildSearchSql(filters);
  const count = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count FROM vehicle_listings l WHERE ${where}`,
    params,
  );
  const total = count?.count ?? 0;
  const page = Math.max(1, Math.floor(filters.page || 1));
  const pages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, pages);
  const items = all<Listing>(
    db,
    `${LISTING_SELECT} WHERE ${where} ORDER BY ${orderBy(filters.sort)} LIMIT ? OFFSET ?`,
    [viewerId, ...params, limit, (safePage - 1) * limit],
  );
  return { items, total, page: safePage, pages, pageSize: limit };
}

export function getListingCards(
  options: {
    limit?: number;
    where?: string;
    params?: SqlParam[];
    order?: string;
    orderParams?: SqlParam[];
    viewerId?: number | null;
  } = {},
): Listing[] {
  const limit = options.limit ?? 4;
  const where = options.where || "l.status = 'active'";
  return all<Listing>(
    getDb(),
    `${LISTING_SELECT} WHERE ${where} ORDER BY ${options.order || "l.published_at DESC, l.id DESC"} LIMIT ?`,
    [
      options.viewerId ?? null,
      ...(options.params || []),
      ...(options.orderParams || []),
      limit,
    ],
  );
}

export function getLatestListings(limit = 8, viewerId: number | null = null): Listing[] {
  return getListingCards({ limit, viewerId });
}

export function getFeaturedListings(limit = 4, viewerId: number | null = null): Listing[] {
  return getListingCards({
    limit,
    viewerId,
    where: "l.status = 'active' AND l.is_featured = 1",
    order: "l.published_at DESC",
  });
}

export function getProofListings(limit = 4, viewerId: number | null = null): Listing[] {
  return getListingCards({
    limit,
    viewerId,
    where:
      "l.status = 'active' AND EXISTS(SELECT 1 FROM proof_media pm WHERE pm.checklist_id = pc.id)",
    order: "pc.updated_at DESC, l.published_at DESC",
  });
}

export function getDealListings(limit = 4, viewerId: number | null = null): Listing[] {
  return getListingCards({ limit, viewerId, where: "l.status = 'active' AND l.deal_enabled = 1" });
}

export function getSwapListings(limit = 4, viewerId: number | null = null): Listing[] {
  return getListingCards({ limit, viewerId, where: "l.status = 'active' AND l.swap_available = 1" });
}

export function getBrandFacets(): Array<{ brand: string; count: number }> {
  return all<{ brand: string; count: number }>(
    getDb(),
    "SELECT brand, COUNT(*) AS count FROM vehicle_listings WHERE status = 'active' GROUP BY brand ORDER BY count DESC, brand ASC",
  );
}

export function getBodyTypeFacets(): Array<{ body_type: string; count: number }> {
  return all<{ body_type: string; count: number }>(
    getDb(),
    "SELECT body_type, COUNT(*) AS count FROM vehicle_listings WHERE status = 'active' AND body_type IS NOT NULL GROUP BY body_type ORDER BY count DESC, body_type ASC",
  );
}

export function getCatalogFacets() {
  const db = getDb();
  const catalogBrands = all<{ id: number; category: string; name: string; slug: string }>(
    db,
    "SELECT id, category, name, slug FROM vehicle_catalog_brands ORDER BY name COLLATE NOCASE ASC",
  ).map((item) => ({ ...item }));
  const catalogModels = all<{
    id: number;
    brand_id: number;
    category: string;
    name: string;
    slug: string;
    body_type: string | null;
  }>(
    db,
    "SELECT id, brand_id, category, name, slug, body_type FROM vehicle_catalog_models ORDER BY CASE WHEN lower(name) = 'inny' THEN 1 ELSE 0 END, name COLLATE NOCASE ASC",
  ).map((item) => ({ ...item }));
  const carBrands = catalogBrands.filter((item) => item.category === "car");
  const carBrandIds = new Set(carBrands.map((item) => item.id));
  const carModels = catalogModels.filter((item) => carBrandIds.has(item.brand_id));
  return {
    brands: carBrands,
    models: carModels,
    catalogBrands,
    catalogModels,
    categoryCounts: all<{ category: string; count: number }>(
      db,
      "SELECT vehicle_category AS category, COUNT(*) AS count FROM vehicle_listings WHERE status = 'active' GROUP BY vehicle_category",
    ),
    cities: all<{ city: string; count: number }>(
      db,
      "SELECT location_city AS city, COUNT(*) AS count FROM vehicle_listings WHERE status = 'active' GROUP BY location_city ORDER BY count DESC, city ASC",
    ).map((item) => ({ ...item })),
  };
}

export function getHeroCatalog(): {
  brands: Array<{ id: number; category: string; name: string }>;
  models: Record<string, string[]>;
} {
  const db = getDb();
  const brands = all<{ id: number; category: string; name: string }>(
    db,
    "SELECT id, category, name FROM vehicle_catalog_brands ORDER BY name COLLATE NOCASE ASC",
  ).map((item) => ({ ...item }));
  const rows = all<{ brand_id: number; name: string }>(
    db,
    `SELECT brand_id, name FROM vehicle_catalog_models
     ORDER BY CASE WHEN lower(name) = 'inny' THEN 1 ELSE 0 END, name COLLATE NOCASE ASC`,
  );
  const models: Record<string, string[]> = {};
  for (const row of rows) {
    const key = String(row.brand_id);
    (models[key] ||= []).push(row.name);
  }
  return { brands, models };
}

export function getPlatformStats() {
  const db = getDb();
  return get<{ active: number; with_proof: number; with_deal: number; with_swap: number; sold: number }>(
    db,
    `SELECT
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active,
      COALESCE(SUM(CASE WHEN status = 'active' AND EXISTS(SELECT 1 FROM proof_media pm JOIN proof_checklists p ON p.id = pm.checklist_id WHERE p.listing_id = vehicle_listings.id) THEN 1 ELSE 0 END), 0) AS with_proof,
      COALESCE(SUM(CASE WHEN status = 'active' AND deal_enabled = 1 THEN 1 ELSE 0 END), 0) AS with_deal,
      COALESCE(SUM(CASE WHEN status = 'active' AND swap_available = 1 THEN 1 ELSE 0 END), 0) AS with_swap,
      COALESCE(SUM(CASE WHEN status = 'sold' THEN 1 ELSE 0 END), 0) AS sold
     FROM vehicle_listings`,
  );
}

export function getListingBySlug(
  slug: string,
  viewer: { id: number; role: string } | null,
): ListingDetails | null {
  const db = getDb();
  const listing = get<Listing>(
    db,
    `${LISTING_SELECT} WHERE l.slug = ? AND (l.status = 'active' OR l.status = 'sold' OR l.seller_id = ? OR ? = 'admin') LIMIT 1`,
    [viewer?.id ?? null, slug, viewer?.id ?? -1, viewer?.role ?? ""],
  );
  if (!listing) return null;

  const seller = get<User>(db, "SELECT * FROM users WHERE id = ?", [listing.seller_id]);
  if (!seller) return null;
  const business = listing.business_id
    ? get<Business>(db, "SELECT * FROM businesses WHERE id = ?", [listing.business_id]) || null
    : null;
  const media = all<ListingMedia>(
    db,
    "SELECT * FROM vehicle_media WHERE listing_id = ? AND purpose = 'listing' ORDER BY position ASC, id ASC",
    [listing.id],
  );
  const featureRows = all<{ feature: string }>(
    db,
    "SELECT feature FROM vehicle_features WHERE listing_id = ? ORDER BY feature ASC",
    [listing.id],
  );
  const features = featureRows.length
    ? featureRows.map((row) => row.feature)
    : safeJsonParse<string[]>(listing.equipment_json, []);
  const isFavorite = viewer
    ? Boolean(
        get(
          db,
          "SELECT 1 AS found FROM favorites WHERE user_id = ? AND listing_id = ?",
          [viewer.id, listing.id],
        ),
      )
    : false;

  return {
    listing: { ...listing },
    media: media.map((item) => ({ ...item })),
    seller: { ...seller },
    business: business ? { ...business } : null,
    features,
    proof: null,
    isFavorite,
    isOwner: Boolean(viewer && viewer.id === listing.seller_id),
  };
}

export function getListingForOwner(listingId: number, userId: number): Listing | null {
  return (
    get<Listing>(
      getDb(),
      `${LISTING_SELECT} WHERE l.id = ? AND l.seller_id = ? LIMIT 1`,
      [userId, listingId, userId],
    ) ?? null
  );
}

export function getListingMedia(listingId: number): ListingMedia[] {
  return all<ListingMedia>(
    getDb(),
    "SELECT * FROM vehicle_media WHERE listing_id = ? AND purpose = 'listing' ORDER BY position ASC, id ASC",
    [listingId],
  );
}

export function getSimilarListings(listing: Listing, viewerId: number | null, limit = 4): Listing[] {
  const priceFloor = Math.max(0, Math.round(listing.price * 0.65));
  const priceCeiling = Math.round(listing.price * 1.35);
  return getListingCards({
    limit,
    viewerId,
    where: `l.status = 'active' AND l.id <> ? AND l.vehicle_category = ? AND (
      l.model = ? OR l.body_type = ? OR l.brand = ? OR l.price BETWEEN ? AND ?
    )`,
    params: [
      listing.id,
      listing.vehicle_category || "car",
      listing.model,
      listing.body_type || "",
      listing.brand,
      priceFloor,
      priceCeiling,
    ],
    order: `CASE
        WHEN l.model = ? THEN 0
        WHEN l.body_type = ? THEN 1
        WHEN l.brand = ? THEN 2
        ELSE 3
      END,
      CASE WHEN l.location_city = ? THEN 0 ELSE 1 END,
      ABS(l.price - ?) ASC,
      l.published_at DESC`,
    orderParams: [
      listing.model,
      listing.body_type || "",
      listing.brand,
      listing.location_city,
      listing.price,
    ],
  });
}

export function getUserListings(userId: number): Listing[] {
  return all<Listing>(
    getDb(),
    `${LISTING_SELECT} WHERE l.seller_id = ? ORDER BY
       CASE l.status WHEN 'active' THEN 0 WHEN 'draft' THEN 1 WHEN 'hidden' THEN 2 WHEN 'sold' THEN 3 ELSE 4 END,
       l.updated_at DESC`,
    [userId, userId],
  );
}

export function getFavoriteListings(userId: number): Listing[] {
  return all<Listing>(
    getDb(),
    `${LISTING_SELECT} JOIN favorites fav ON fav.listing_id = l.id
     WHERE fav.user_id = ? AND l.status IN ('active', 'sold')
     ORDER BY fav.created_at DESC`,
    [userId, userId],
  );
}

export function getListingByIdRaw(id: number): Listing | null {
  return (
    get<Listing>(getDb(), "SELECT * FROM vehicle_listings WHERE id = ?", [id]) ?? null
  );
}

export function recordListingView(listingId: number, viewerId: number | null): void {
  const db = getDb();
  run(db, "UPDATE vehicle_listings SET views = views + 1 WHERE id = ?", [listingId]);
  run(
    db,
    "INSERT INTO analytics_events (event_type, user_id, listing_id, created_at) VALUES ('listing_view', ?, ?, ?)",
    [viewerId, listingId, nowIso()],
  );
}

export function setListingStatus(
  listingId: number,
  status: string,
  userId: number,
  reason?: string,
): void {
  const db = getDb();
  run(db, "UPDATE vehicle_listings SET status = ?, updated_at = ? WHERE id = ?", [
    status,
    nowIso(),
    listingId,
  ]);
  run(
    db,
    "INSERT INTO listing_status_history (listing_id, status, changed_by, reason) VALUES (?, ?, ?, ?)",
    [listingId, status, userId, reason || null],
  );
}

export function getSellerActiveListingCount(sellerId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      "SELECT COUNT(*) AS count FROM vehicle_listings WHERE seller_id = ? AND status = 'active'",
      [sellerId],
    )?.count ?? 0
  );
}
