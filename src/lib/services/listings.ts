import { MESSAGES } from "@/lib/messages";
import type { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { POLISH_CITIES } from "@/lib/constants";
import { all, get, nowIso, run, transaction } from "@/lib/db/helpers";
import { listingMatchesFilters } from "@/lib/queries/listings";
import { createNotification } from "@/lib/services/notifications";
import { publicToken } from "@/lib/security/tokens";
import { listingSlug } from "@/lib/slug";
import type { ListingFilters, SavedSearch } from "@/lib/types";
import type { ListingInput } from "@/lib/validation/listing";

export type ListingServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };

interface MediaToAttach {
  id: number;
  owner_id: number;
  purpose: string;
  listing_id: number | null;
  storage_key: string | null;
  kind: string;
}

function fingerprint(input: ListingInput): string {
  return createHash("sha256")
    .update(
      [
        input.category,
        input.brand.toLocaleLowerCase("pl"),
        input.model.toLocaleLowerCase("pl"),
        input.year,
        Math.round(input.mileage / 1000),
        input.city.toLocaleLowerCase("pl"),
      ].join("|"),
    )
    .digest("hex");
}

function uniqueSlug(db: DatabaseSync, input: ListingInput): string {
  const base = listingSlug({
    brand: input.brand,
    model: input.model,
    version: input.version,
    year: input.year,
    city: input.city,
  });
  let slug = base || `auto-${publicToken()}`;
  let attempts = 0;
  while (get(db, "SELECT id FROM vehicle_listings WHERE slug = ?", [slug])) {
    attempts += 1;
    slug = `${base}-${publicToken().slice(0, 5)}`;
    if (attempts > 5) {
      slug = `${base}-${Date.now().toString(36)}`;
      break;
    }
  }
  return slug;
}

function mediaForAttach(
  db: DatabaseSync,
  ownerId: number,
  mediaIds: number[],
  listingId: number | null,
): ListingServiceResult<MediaToAttach[]> {
  if (!mediaIds.length) return { ok: true, data: [] };
  const unique = Array.from(new Set(mediaIds));
  const placeholders = unique.map(() => "?").join(",");
  const rows = all<MediaToAttach>(
    db,
    `SELECT id, owner_id, purpose, listing_id, storage_key, kind
     FROM vehicle_media WHERE id IN (${placeholders})`,
    unique,
  );
  if (rows.length !== unique.length) {
    return { ok: false, error: "Nie znaleziono jednego ze zdjęć. Spróbuj dodać je ponownie." };
  }
  for (const row of rows) {
    if (row.owner_id !== ownerId || row.purpose !== "listing" || row.kind !== "image") {
      return { ok: false, error: "Nie masz uprawnień do wybranego zdjęcia." };
    }
    if (row.listing_id !== null && row.listing_id !== listingId) {
      return { ok: false, error: "Zdjęcie należy do innego ogłoszenia." };
    }
  }
  return { ok: true, data: rows };
}

function saveFeatures(db: DatabaseSync, listingId: number, features: string[]): void {
  run(db, "DELETE FROM vehicle_features WHERE listing_id = ?", [listingId]);
  for (const feature of Array.from(new Set(features))) {
    run(db, "INSERT OR IGNORE INTO vehicle_features (listing_id, feature) VALUES (?, ?)", [
      listingId,
      feature,
    ]);
  }
}

function saveCommercialFields(
  db: DatabaseSync,
  listingId: number,
  input: ListingInput,
): void {
  run(
    db,
    `UPDATE vehicle_listings SET
      standing_places = ?, gross_weight_kg = ?, payload_kg = ?, axles = ?,
      euro_standard = ?, cabin_type = ?, operating_hours = ?,
      length_mm = ?, width_mm = ?, height_mm = ?
     WHERE id = ?`,
    [
      input.standingPlaces ?? null,
      input.grossWeightKg ?? null,
      input.payloadKg ?? null,
      input.axles ?? null,
      input.euroStandard ?? null,
      input.cabinType ?? null,
      input.operatingHours ?? null,
      input.lengthMm ?? null,
      input.widthMm ?? null,
      input.heightMm ?? null,
      listingId,
    ],
  );
}

function saveSwapPreferences(db: DatabaseSync, listingId: number, input: ListingInput): void {
  if (!input.swap.enabled) {
    run(db, "DELETE FROM swap_preferences WHERE listing_id = ?", [listingId]);
    return;
  }
  const existing = get(db, "SELECT listing_id FROM swap_preferences WHERE listing_id = ?", [listingId]);
  const values = [
    JSON.stringify(input.swap.brands.map((v) => v.trim()).filter(Boolean)),
    JSON.stringify(input.swap.models.map((v) => v.trim()).filter(Boolean)),
    JSON.stringify(input.swap.bodyTypes.filter(Boolean)),
    input.swap.yearMin ?? null,
    input.swap.yearMax ?? null,
    input.swap.maxMileage ?? null,
    input.swap.targetValueMin ?? null,
    input.swap.targetValueMax ?? null,
    input.swap.cashAddMax ?? null,
    input.swap.cashAcceptMax ?? null,
    input.swap.city || null,
    input.swap.maxDistanceKm ?? null,
    input.swap.openToAny ? 1 : 0,
  ];
  if (existing) {
    run(
      db,
      `UPDATE swap_preferences SET
        interested_brands = ?, interested_models = ?, body_types = ?, year_min = ?, year_max = ?,
        max_mileage = ?, target_value_min = ?, target_value_max = ?, cash_add_max = ?,
        cash_accept_max = ?, city = ?, max_distance_km = ?, open_to_any = ?, updated_at = ?
       WHERE listing_id = ?`,
      [...values, nowIso(), listingId],
    );
  } else {
    run(
      db,
      `INSERT INTO swap_preferences
        (interested_brands, interested_models, body_types, year_min, year_max, max_mileage,
         target_value_min, target_value_max, cash_add_max, cash_accept_max, city, max_distance_km,
         open_to_any, listing_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values, listingId],
    );
  }
}

function userBusinessId(db: DatabaseSync, userId: number): number | null {
  return (
    get<{ id: number }>(db, "SELECT id FROM businesses WHERE owner_id = ? ORDER BY id ASC LIMIT 1", [
      userId,
    ])?.id ?? null
  );
}

function brandModelIds(
  db: DatabaseSync,
  brand: string,
  model: string,
): { brandId: number | null; modelId: number | null } {
  const brandRow = get<{ id: number }>(db, "SELECT id FROM vehicle_brands WHERE name = ?", [brand]);
  const modelRow = brandRow
    ? get<{ id: number }>(
        db,
        "SELECT id FROM vehicle_models WHERE brand_id = ? AND name = ?",
        [brandRow.id, model],
      )
    : undefined;
  return { brandId: brandRow?.id ?? null, modelId: modelRow?.id ?? null };
}

function notifySavedSearches(
  db: DatabaseSync,
  listingId: number,
  sellerId: number,
  brand: string,
  model: string,
  slug: string,
): void {
  const searches = all<SavedSearch>(db, "SELECT * FROM saved_searches WHERE notify = 1");
  for (const search of searches) {
    if (search.user_id === sellerId) continue;
    try {
      const filters = JSON.parse(search.query_json) as ListingFilters;
      if (listingMatchesFilters(listingId, filters)) {
        createNotification(db, {
          userId: search.user_id,
          type: "saved_search_match",
          title: "Nowe auto pasujące do wyszukiwania",
          body: `${brand} ${model} pasuje do zapisanego wyszukiwania „${search.name}”.`,
          link: `/samochody/${slug}`,
        });
        run(db, "UPDATE saved_searches SET last_notified_at = ? WHERE id = ?", [nowIso(), search.id]);
      }
    } catch {
      // Uszkodzone kryteria wyszukiwania nie powinny blokować publikacji ogłoszenia.
    }
  }
}

export interface SavedListingResult {
  listingId: number;
  slug: string;
  status: string;
  filesToDelete: string[];
}

export function createListing(
  db: DatabaseSync,
  userId: number,
  input: ListingInput,
): ListingServiceResult<SavedListingResult> {
  const activeCount = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM vehicle_listings WHERE seller_id = ? AND status IN ('active', 'draft')",
    [userId],
  );
  if ((activeCount?.count ?? 0) >= 200) {
    return {
      ok: false,
      error: "Osiągnięto maksymalny limit 200 ogłoszeń na konto. Usuń nieaktywne ogłoszenia.",
    };
  }
  const media = mediaForAttach(db, userId, input.mediaIds, null);
  if (!media.ok) return media;
  if (input.status === "active" && media.data.length === 0) {
    return { ok: false, error: MESSAGES.photoRequired };
  }
  const print = fingerprint(input);
  if (input.status === "active") {
    const duplicate = get<{ id: number }>(
      db,
      "SELECT id FROM vehicle_listings WHERE seller_id = ? AND fingerprint = ? AND status = 'active'",
      [userId, print],
    );
    if (duplicate) {
      return {
        ok: false,
        error: "Masz już aktywne ogłoszenie tego samochodu. Zamiast duplikatu edytuj istniejące.",
        code: "duplicate",
      };
    }
  }

  const businessId = userBusinessId(db, userId);
  const user = get<{ role: string }>(db, "SELECT role FROM users WHERE id = ?", [userId]);
  const sellerType = user?.role === "professional" || businessId ? "professional" : "private";
  const coords = POLISH_CITIES[input.city];
  const ids = brandModelIds(db, input.brand, input.model);
  const publicId = `BRK-${publicToken()}`;
  const slug = uniqueSlug(db, input);
  const now = nowIso();
  const publishedAt = input.status === "active" ? now : null;

  const result = transaction(db, () => {
    const inserted = run(
      db,
      `INSERT INTO vehicle_listings
        (public_id, slug, seller_id, business_id, brand_id, model_id, vehicle_category, brand, model, generation, version,
         year, mileage, fuel, transmission, engine_cc, power_hp, body_type, drive, doors, seats, color,
         country_origin, first_registration, vin, condition, accident_free_declared, service_history,
         registered_in_pl, seller_type, vat_invoice, financing_available, location_city, location_region,
         latitude, longitude, price, deal_enabled, deal_min_price, swap_available, description,
         equipment_json, status, fingerprint, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        publicId,
        slug,
        userId,
        businessId,
        ids.brandId,
        ids.modelId,
        input.category,
        input.brand,
        input.model,
        input.generation,
        input.version,
        input.year,
        input.mileage,
        input.fuel,
        input.transmission,
        input.engineCc ?? null,
        input.powerHp ?? null,
        input.bodyType ?? null,
        input.drive ?? null,
        input.doors ?? null,
        input.seats ?? null,
        input.color ?? null,
        input.countryOrigin ?? null,
        input.firstRegistration ?? null,
        input.vin ?? null,
        input.condition ?? null,
        input.accidentFreeDeclared == null ? null : input.accidentFreeDeclared ? 1 : 0,
        input.serviceHistory ?? null,
        input.registeredInPl ? 1 : 0,
        sellerType,
        input.vatInvoice || null,
        input.financingAvailable ? 1 : 0,
        input.city,
        input.region,
        coords?.lat ?? null,
        coords?.lng ?? null,
        input.price,
        input.deal.enabled ? 1 : 0,
        input.deal.enabled ? input.deal.minPrice ?? null : null,
        input.swap.enabled ? 1 : 0,
        input.description,
        JSON.stringify(input.equipment),
        input.status,
        print,
        publishedAt,
        now,
        now,
      ],
    );
    const listingId = inserted.lastInsertRowid;
    saveCommercialFields(db, listingId, input);
    saveFeatures(db, listingId, input.equipment);
    saveSwapPreferences(db, listingId, input);
    media.data.forEach((row, index) => {
      run(
        db,
        "UPDATE vehicle_media SET listing_id = ?, position = ? WHERE id = ? AND owner_id = ?",
        [listingId, index, row.id, userId],
      );
    });
    run(
      db,
      `INSERT INTO listing_status_history (listing_id, status, changed_by, reason, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        listingId,
        input.status,
        userId,
        input.status === "active" ? "Publikacja ogłoszenia" : "Utworzenie wersji roboczej",
        now,
      ],
    );
    run(
      db,
      `INSERT INTO analytics_events (event_type, user_id, listing_id, metadata_json)
       VALUES ('listing_created', ?, ?, ?)`,
      [userId, listingId, JSON.stringify({ status: input.status, price: input.price })],
    );
    return { listingId, slug };
  });

  if (input.status === "active") {
    notifySavedSearches(db, result.listingId, userId, input.brand, input.model, result.slug);
  }
  return {
    ok: true,
    data: { ...result, status: input.status, filesToDelete: [] },
  };
}

export function updateListing(
  db: DatabaseSync,
  userId: number,
  listingId: number,
  input: ListingInput,
): ListingServiceResult<SavedListingResult> {
  const existing = get<{
    id: number;
    seller_id: number;
    status: string;
    price: number;
    slug: string;
    published_at: string | null;
    fingerprint: string | null;
  }>(
    db,
    "SELECT id, seller_id, status, price, slug, published_at, fingerprint FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!existing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  if (existing.seller_id !== userId) return { ok: false, error: "Brak uprawnień do edycji." };
  if (existing.status === "removed") return { ok: false, error: "To ogłoszenie zostało usunięte." };
  if (existing.status === "sold" && input.status === "active") {
    return { ok: false, error: "Sprzedanego ogłoszenia nie można edytować w kreatorze." };
  }

  const media = mediaForAttach(db, userId, input.mediaIds, listingId);
  if (!media.ok) return media;
  if (input.status === "active" && media.data.length === 0) {
    return { ok: false, error: MESSAGES.photoRequired };
  }
  const print = fingerprint(input);
  if (input.status === "active") {
    const duplicate = get<{ id: number }>(
      db,
      "SELECT id FROM vehicle_listings WHERE seller_id = ? AND fingerprint = ? AND status = 'active' AND id <> ?",
      [userId, print, listingId],
    );
    if (duplicate) {
      return {
        ok: false,
        error: "Inne Twoje aktywne ogłoszenie wygląda na ten sam samochód.",
        code: "duplicate",
      };
    }
  }

  const existingMedia = all<{ id: number; storage_key: string | null }>(
    db,
    "SELECT id, storage_key FROM vehicle_media WHERE listing_id = ? AND purpose = 'listing'",
    [listingId],
  );
  const keepIds = new Set(media.data.map((row) => row.id));
  const filesToDelete: string[] = [];
  const businessId = userBusinessId(db, userId);
  const user = get<{ role: string }>(db, "SELECT role FROM users WHERE id = ?", [userId]);
  const sellerType = user?.role === "professional" || businessId ? "professional" : "private";
  const coords = POLISH_CITIES[input.city];
  const ids = brandModelIds(db, input.brand, input.model);
  const now = nowIso();
  const publishedAt =
    input.status === "active" ? existing.published_at || now : existing.published_at;
  const isPriceDrop = input.price < existing.price;

  transaction(db, () => {
    for (const row of existingMedia) {
      if (!keepIds.has(row.id)) {
        run(db, "DELETE FROM vehicle_media WHERE id = ?", [row.id]);
        if (row.storage_key) filesToDelete.push(row.storage_key);
      }
    }
    run(
      db,
      `UPDATE vehicle_listings SET
        business_id = ?, brand_id = ?, model_id = ?, vehicle_category = ?, brand = ?, model = ?, generation = ?, version = ?,
        year = ?, mileage = ?, fuel = ?, transmission = ?, engine_cc = ?, power_hp = ?, body_type = ?,
        drive = ?, doors = ?, seats = ?, color = ?, country_origin = ?, first_registration = ?, vin = ?,
        condition = ?, accident_free_declared = ?, service_history = ?, registered_in_pl = ?,
        seller_type = ?, vat_invoice = ?, financing_available = ?, location_city = ?,
        location_region = ?, latitude = ?, longitude = ?, price = ?, deal_enabled = ?,
        deal_min_price = ?, swap_available = ?, description = ?, equipment_json = ?, status = ?,
        fingerprint = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        businessId,
        ids.brandId,
        ids.modelId,
        input.category,
        input.brand,
        input.model,
        input.generation,
        input.version,
        input.year,
        input.mileage,
        input.fuel,
        input.transmission,
        input.engineCc ?? null,
        input.powerHp ?? null,
        input.bodyType ?? null,
        input.drive ?? null,
        input.doors ?? null,
        input.seats ?? null,
        input.color ?? null,
        input.countryOrigin ?? null,
        input.firstRegistration ?? null,
        input.vin ?? null,
        input.condition ?? null,
        input.accidentFreeDeclared == null ? null : input.accidentFreeDeclared ? 1 : 0,
        input.serviceHistory ?? null,
        input.registeredInPl ? 1 : 0,
        sellerType,
        input.vatInvoice || null,
        input.financingAvailable ? 1 : 0,
        input.city,
        input.region,
        coords?.lat ?? null,
        coords?.lng ?? null,
        input.price,
        input.deal.enabled ? 1 : 0,
        input.deal.enabled ? input.deal.minPrice ?? null : null,
        input.swap.enabled ? 1 : 0,
        input.description,
        JSON.stringify(input.equipment),
        input.status,
        print,
        publishedAt,
        now,
        listingId,
      ],
    );
    saveCommercialFields(db, listingId, input);
    saveFeatures(db, listingId, input.equipment);
    saveSwapPreferences(db, listingId, input);
    media.data.forEach((row, index) => {
      run(
        db,
        "UPDATE vehicle_media SET listing_id = ?, position = ? WHERE id = ? AND owner_id = ? AND purpose = 'listing'",
        [listingId, index, row.id, userId],
      );
    });
    if (existing.status !== input.status) {
      run(
        db,
        "INSERT INTO listing_status_history (listing_id, status, changed_by, reason, created_at) VALUES (?, ?, ?, ?, ?)",
        [listingId, input.status, userId, "Zmiana statusu przez sprzedawcę", now],
      );
    }
    run(
      db,
      "INSERT INTO analytics_events (event_type, user_id, listing_id, metadata_json) VALUES ('listing_updated', ?, ?, ?)",
      [userId, listingId, JSON.stringify({ price: input.price, status: input.status })],
    );
  });

  if (isPriceDrop && existing.status === "active") {
    const favorites = all<{ user_id: number }>(
      db,
      "SELECT user_id FROM favorites WHERE listing_id = ? AND user_id <> ?",
      [listingId, userId],
    );
    for (const favorite of favorites) {
      createNotification(db, {
        userId: favorite.user_id,
        type: "price_drop",
        title: "Cena spadła",
        body: `${input.brand} ${input.model} jest teraz o ${new Intl.NumberFormat("pl-PL").format(existing.price - input.price)} zł tańsze.`,
        link: `/samochody/${existing.slug}`,
      });
    }
  }
  if (existing.status !== "active" && input.status === "active") {
    notifySavedSearches(db, listingId, userId, input.brand, input.model, existing.slug);
  }

  return {
    ok: true,
    data: { listingId, slug: existing.slug, status: input.status, filesToDelete },
  };
}

export function changeListingStatus(
  db: DatabaseSync,
  userId: number,
  listingId: number,
  status: "active" | "hidden" | "sold" | "draft",
): ListingServiceResult<{ status: string }> {
  const listing = get<{ seller_id: number; status: string; description: string; published_at: string | null }>(
    db,
    "SELECT seller_id, status, description, published_at FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!listing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  if (listing.seller_id !== userId) return { ok: false, error: "Brak uprawnień." };
  if (["removed"].includes(listing.status)) return { ok: false, error: "Ogłoszenie zostało usunięte." };
  if (status === "active") {
    const images = get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_media WHERE listing_id = ? AND purpose = 'listing'",
      [listingId],
    );
    if (!images?.count) return { ok: false, error: "Dodaj zdjęcie, aby aktywować ogłoszenie." };
    if (listing.description.length < 30) {
      return { ok: false, error: "Uzupełnij opis ogłoszenia przed aktywacją." };
    }
  }
  const now = nowIso();
  run(
    db,
    `UPDATE vehicle_listings SET status = ?, sold_at = ?, published_at = ?, updated_at = ? WHERE id = ?`,
    [
      status,
      status === "sold" ? now : null,
      status === "active" ? listing.published_at || now : listing.published_at,
      now,
      listingId,
    ],
  );
  run(
    db,
    "INSERT INTO listing_status_history (listing_id, status, changed_by, reason, created_at) VALUES (?, ?, ?, 'Zmiana przez sprzedawcę', ?)",
    [listingId, status, userId, now],
  );
  return { ok: true, data: { status } };
}

export function deleteListing(
  db: DatabaseSync,
  userId: number,
  listingId: number,
): ListingServiceResult<{ filesToDelete: string[] }> {
  const listing = get<{ seller_id: number }>(db, "SELECT seller_id FROM vehicle_listings WHERE id = ?", [
    listingId,
  ]);
  if (!listing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  if (listing.seller_id !== userId) return { ok: false, error: "Brak uprawnień." };
  const media = all<{ storage_key: string | null }>(
    db,
    "SELECT DISTINCT storage_key FROM vehicle_media WHERE listing_id = ? AND storage_key IS NOT NULL",
    [listingId],
  );
  run(db, "DELETE FROM vehicle_listings WHERE id = ?", [listingId]);
  return {
    ok: true,
    data: { filesToDelete: media.map((row) => row.storage_key).filter(Boolean) as string[] },
  };
}

export function cloneListing(
  db: DatabaseSync,
  userId: number,
  listingId: number,
): ListingServiceResult<{ listingId: number }> {
  const listing = get<Record<string, unknown>>(
    db,
    "SELECT * FROM vehicle_listings WHERE id = ? AND seller_id = ?",
    [listingId, userId],
  );
  if (!listing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  const now = nowIso();
  const slug = `${String(listing.slug)}-kopia-${publicToken().slice(0, 5)}`;
  const publicId = `BRK-${publicToken()}`;

  const result = transaction(db, () => {
    const inserted = run(
      db,
      `INSERT INTO vehicle_listings
        (public_id, slug, seller_id, business_id, brand_id, model_id, vehicle_category, brand, model, generation, version,
         year, mileage, fuel, transmission, engine_cc, power_hp, body_type, drive, doors, seats, color,
         country_origin, first_registration, vin, condition, accident_free_declared, service_history,
         registered_in_pl, seller_type, vat_invoice, financing_available, location_city, location_region,
         latitude, longitude, price, deal_enabled, deal_min_price, swap_available, description,
         equipment_json, status, fingerprint, published_at, created_at, updated_at)
       SELECT ?, ?, ?, ?, brand_id, model_id, vehicle_category, brand, model, generation, version,
         year, mileage, fuel, transmission, engine_cc, power_hp, body_type, drive, doors, seats, color,
         country_origin, first_registration, vin, condition, accident_free_declared, service_history,
         registered_in_pl, seller_type, vat_invoice, financing_available, location_city, location_region,
         latitude, longitude, price, deal_enabled, deal_min_price, swap_available, description,
         equipment_json, 'draft', fingerprint, NULL, ?, ?
       FROM vehicle_listings WHERE id = ?`,
      [
        publicId,
        slug,
        userId,
        typeof listing.business_id === "number" ? listing.business_id : null,
        now,
        now,
        listingId,
      ],
    );
    const newId = inserted.lastInsertRowid;
    const commercial = get<{
      standing_places: number | null;
      gross_weight_kg: number | null;
      payload_kg: number | null;
      axles: number | null;
      euro_standard: string | null;
      cabin_type: string | null;
      operating_hours: number | null;
      length_mm: number | null;
      width_mm: number | null;
      height_mm: number | null;
    }>(
      db,
      `SELECT standing_places, gross_weight_kg, payload_kg, axles, euro_standard,
        cabin_type, operating_hours, length_mm, width_mm, height_mm
       FROM vehicle_listings WHERE id = ?`,
      [listingId],
    );
    if (commercial) {
      run(
        db,
        `UPDATE vehicle_listings SET
          standing_places = ?, gross_weight_kg = ?, payload_kg = ?, axles = ?,
          euro_standard = ?, cabin_type = ?, operating_hours = ?,
          length_mm = ?, width_mm = ?, height_mm = ?
         WHERE id = ?`,
        [
          commercial.standing_places,
          commercial.gross_weight_kg,
          commercial.payload_kg,
          commercial.axles,
          commercial.euro_standard,
          commercial.cabin_type,
          commercial.operating_hours,
          commercial.length_mm,
          commercial.width_mm,
          commercial.height_mm,
          newId,
        ],
      );
    }
    run(
      db,
      `INSERT INTO vehicle_features (listing_id, feature)
       SELECT ?, feature FROM vehicle_features WHERE listing_id = ?`,
      [newId, listingId],
    );
    const swap = get(db, "SELECT * FROM swap_preferences WHERE listing_id = ?", [listingId]);
    if (swap) {
      run(
        db,
        `INSERT INTO swap_preferences
          (listing_id, interested_brands, interested_models, body_types, year_min, year_max, max_mileage,
           target_value_min, target_value_max, cash_add_max, cash_accept_max, city, max_distance_km, open_to_any,
           created_at, updated_at)
         SELECT ?, interested_brands, interested_models, body_types, year_min, year_max, max_mileage,
           target_value_min, target_value_max, cash_add_max, cash_accept_max, city, max_distance_km, open_to_any,
           ?, ? FROM swap_preferences WHERE listing_id = ?`,
        [newId, now, now, listingId],
      );
    }
    run(
      db,
      `INSERT INTO vehicle_media (listing_id, owner_id, purpose, storage_key, url, mime, size_bytes, width, height, kind, position, visibility, created_at)
       SELECT ?, owner_id, 'listing', storage_key, url, mime, size_bytes, width, height, 'image', position, 'public', ?
       FROM vehicle_media WHERE listing_id = ? AND purpose = 'listing'`,
      [newId, now, listingId],
    );
    run(
      db,
      "INSERT INTO listing_status_history (listing_id, status, changed_by, reason, created_at) VALUES (?, 'draft', ?, 'Skopiowano ogłoszenie', ?)",
      [newId, userId, now],
    );
    return newId;
  });

  return { ok: true, data: { listingId: result } };
}
