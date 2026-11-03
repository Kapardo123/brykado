import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "../src/lib/db";
import { get, run } from "../src/lib/db/helpers";
import { listingInputSchema } from "../src/lib/validation/listing";
import type { Listing, User } from "../src/lib/types";

export function newTestDb(): DatabaseSync {
  return openDatabase({ filename: ":memory:", seed: true });
}

export function userByEmail(db: DatabaseSync, email: string): User {
  const user = get<User>(db, "SELECT * FROM users WHERE email = ?", [email]);
  if (!user) throw new Error(`Brak użytkownika testowego ${email}`);
  return user;
}

export function listingByBrand(db: DatabaseSync, brand: string, model?: string): Listing {
  const listing = model
    ? get<Listing>(db, "SELECT * FROM vehicle_listings WHERE brand = ? AND model = ? LIMIT 1", [
        brand,
        model,
      ])
    : get<Listing>(db, "SELECT * FROM vehicle_listings WHERE brand = ? LIMIT 1", [brand]);
  if (!listing) throw new Error(`Brak ogłoszenia testowego ${brand} ${model || ""}`);
  return listing;
}

export function addPendingImage(db: DatabaseSync, ownerId: number): number {
  const result = run(
    db,
    `INSERT INTO vehicle_media (owner_id, purpose, url, mime, size_bytes, kind)
     VALUES (?, 'listing', '/images/tesla.jpg', 'image/jpeg', 100, 'image')`,
    [ownerId],
  );
  return result.lastInsertRowid;
}

export function validListingInput(
  db: DatabaseSync,
  ownerId: number,
  overrides: Record<string, unknown> = {},
) {
  const imageId = addPendingImage(db, ownerId);
  return listingInputSchema.parse({
    brand: "BMW",
    model: "X5",
    generation: "G05",
    version: "xDrive30d",
    year: 2021,
    mileage: 61000,
    fuel: "diesel",
    transmission: "automatyczna",
    engineCc: 2993,
    powerHp: 286,
    bodyType: "suv",
    drive: "awd",
    doors: 5,
    seats: 5,
    color: "Czarny",
    countryOrigin: "Niemcy",
    firstRegistration: "2021-04",
    condition: "bardzo-dobry",
    accidentFreeDeclared: true,
    serviceHistory: "full",
    registeredInPl: true,
    vatInvoice: "VAT 23%",
    financingAvailable: true,
    city: "Kraków",
    region: "małopolskie",
    price: 229000,
    description:
      "Testowe ogłoszenie z prawdziwymi danymi technicznymi wystarczającymi do automatycznego sprawdzenia publikacji.",
    equipment: ["Klimatyzacja automatyczna", "Napęd 4x4"],
    deal: { enabled: true, minPrice: 215000 },
    swap: {
      enabled: true,
      openToAny: false,
      brands: ["Audi"],
      models: [],
      bodyTypes: ["suv"],
      yearMin: 2018,
      yearMax: 2024,
      maxMileage: 130000,
      targetValueMin: 150000,
      targetValueMax: 300000,
      cashAddMax: 30000,
      cashAcceptMax: 30000,
      city: "Kraków",
      maxDistanceKm: 500,
    },
    mediaIds: [imageId],
    status: "active",
    ...overrides,
  });
}
