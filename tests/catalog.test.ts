import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { get, run } from "../src/lib/db/helpers";
import { createListing } from "../src/lib/services/listings";
import { normalizeCatalog } from "../src/lib/vehicle-catalog";
import {
  newTestDb,
  userByEmail,
  validListingInput,
} from "./helpers";

let db: DatabaseSync;

beforeEach(() => {
  db = newTestDb();
});

test("katalog zawiera marki i modele wszystkich kategorii", () => {
  const categories = [
    "car",
    "van",
    "motorcycle",
    "truck",
    "bus",
    "trailer",
    "agricultural",
    "construction",
  ];
  for (const category of categories) {
    const brands = get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_brands WHERE category = ?",
      [category],
    );
    const models = get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_models WHERE category = ?",
      [category],
    );
    assert.ok((brands?.count || 0) > 0, `brak marek w kategorii ${category}`);
    assert.ok((models?.count || 0) > 0, `brak modeli w kategorii ${category}`);
  }
});

test("publikuje pojazd ciężarowy z kategorią i właściwym nadwoziem", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const input = validListingInput(db, marek.id, {
    category: "truck",
    brand: "Volvo",
    model: "FH",
    fuel: "diesel",
    transmission: "automatyczna",
    bodyType: "ciagnik-siodlowy",
    drive: "tylny",
    doors: null,
    seats: null,
  });
  const result = createListing(db, marek.id, input);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const saved = get<{ vehicle_category: string; body_type: string }>(
    db,
    "SELECT vehicle_category, body_type FROM vehicle_listings WHERE id = ?",
    [result.data.listingId],
  );
  assert.equal(saved?.vehicle_category, "truck");
  assert.equal(saved?.body_type, "ciagnik-siodlowy");
});

test("publikuje przyczepę bez paliwa i skrzyni biegów", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const input = validListingInput(db, marek.id, {
    category: "trailer",
    brand: "Wielton",
    model: "Strong",
    fuel: "nie-dotyczy",
    transmission: "nie-dotyczy",
    bodyType: "laweta",
    drive: "nie-dotyczy",
    engineCc: null,
    powerHp: null,
    doors: null,
    seats: null,
    grossWeightKg: 2000,
    axles: 2,
  });
  const result = createListing(db, marek.id, input);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const saved = get<{ vehicle_category: string; fuel: string; transmission: string }>(
    db,
    "SELECT vehicle_category, fuel, transmission FROM vehicle_listings WHERE id = ?",
    [result.data.listingId],
  );
  assert.equal(saved?.vehicle_category, "trailer");
  assert.equal(saved?.fuel, "nie-dotyczy");
  assert.equal(saved?.transmission, "nie-dotyczy");
});

test("odrzuca nadwozie niedopasowane do kategorii", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  assert.throws(
    () =>
      validListingInput(db, marek.id, {
        category: "truck",
        bodyType: "suv",
      }),
    /nie pasuje/i,
  );
});

test("normalizuje duplikaty marek, modeli i usuwa wpisy og�lne", () => {
  const bmw = get<{ id: number }>(
    db,
    "SELECT id FROM vehicle_catalog_brands WHERE category = 'car' AND name = 'BMW'",
  );
  assert.ok(bmw);

  run(
    db,
    "INSERT INTO vehicle_catalog_brands (category, name, slug) VALUES ('car', 'B.m.w.', 'b-m-w-test')",
  );
  const duplicateBrand = get<{ id: number }>(
    db,
    "SELECT id FROM vehicle_catalog_brands WHERE category = 'car' AND name = 'B.m.w.'",
  );
  assert.ok(duplicateBrand);
  run(
    db,
    "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug) VALUES (?, 'car', 'Test Brand Merge', 'test-brand-merge')",
    [duplicateBrand.id],
  );

  run(
    db,
    "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug) VALUES (?, 'car', 'Test Model 1', 'test-model-1')",
    [bmw.id],
  );
  run(
    db,
    "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug) VALUES (?, 'car', 'TestModel1', 'testmodel1')",
    [bmw.id],
  );

  const jcbAgricultural = get<{ id: number }>(
    db,
    "SELECT id FROM vehicle_catalog_brands WHERE category = 'agricultural' AND name = 'JCB'",
  );
  assert.ok(jcbAgricultural);
  run(
    db,
    "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug) VALUES (?, 'agricultural', 'Telehandler', 'telehandler-test')",
    [jcbAgricultural.id],
  );

  run(
    db,
    "INSERT INTO vehicle_catalog_brands (category, name, slug) VALUES ('truck', 'JCB', 'jcb-truck-test')",
  );
  const jcbTruck = get<{ id: number }>(
    db,
    "SELECT id FROM vehicle_catalog_brands WHERE category = 'truck' AND name = 'JCB'",
  );
  assert.ok(jcbTruck);
  run(
    db,
    "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug) VALUES (?, 'truck', '3STH', '3sth-test')",
    [jcbTruck.id],
  );

  normalizeCatalog(db);

  assert.equal(
    get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_brands WHERE name = 'B.m.w.'",
    )?.count,
    0,
  );
  assert.equal(
    get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_models WHERE brand_id = ? AND name LIKE 'Test%'",
      [bmw.id],
    )?.count,
    2,
  );
  assert.equal(
    get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_models WHERE name = 'Telehandler'",
    )?.count,
    0,
  );
  assert.equal(
    get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_brands WHERE category = 'truck' AND name = 'JCB'",
    )?.count,
    0,
  );
  assert.equal(
    get<{ count: number }>(
      db,
      "SELECT COUNT(*) AS count FROM vehicle_catalog_models WHERE name = 'TestModel1'",
    )?.count,
    0,
  );
});

test("JCB jest w rolnictwie i budownictwie, a nie w ciężarowych i dostawczych", () => {
  const categories = ["agricultural", "construction", "truck", "van"];
  const result = Object.fromEntries(
    categories.map((category) => [
      category,
      get<{ count: number }>(
        db,
        "SELECT COUNT(*) AS count FROM vehicle_catalog_brands WHERE category = ? AND name = 'JCB'",
        [category],
      )?.count || 0,
    ]),
  );
  assert.equal(result.agricultural, 1);
  assert.equal(result.construction, 1);
  assert.equal(result.truck, 0);
  assert.equal(result.van, 0);

  const constructionJcb = get<{ id: number }>(
    db,
    "SELECT id FROM vehicle_catalog_brands WHERE category = 'construction' AND name = 'JCB'",
  );
  assert.ok(constructionJcb);
  const models = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM vehicle_catalog_models WHERE brand_id = ? AND name IN ('3STH', '6TFT')",
    [constructionJcb.id],
  );
  assert.equal(models?.count, 2);
});

test("każda marka ma model Inny", () => {
  const missing = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count
     FROM vehicle_catalog_brands b
     WHERE NOT EXISTS (
       SELECT 1 FROM vehicle_catalog_models m
       WHERE m.brand_id = b.id AND lower(m.name) = 'inny'
     )`,
  );
  assert.equal(missing?.count, 0);
});

test("zapisuje dane techniczne ci�arowego", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const input = validListingInput(db, marek.id, {
    category: "truck",
    brand: "Volvo",
    model: "FH",
    fuel: "diesel",
    transmission: "automatyczna",
    bodyType: "ciagnik-siodlowy",
    grossWeightKg: 40000,
    payloadKg: 25000,
    axles: 3,
    euroStandard: "Euro 6",
    cabinType: "Sypialna",
  });
  const result = createListing(db, marek.id, input);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const saved = get<{
    gross_weight_kg: number;
    payload_kg: number;
    axles: number;
    euro_standard: string;
    cabin_type: string;
  }>(
    db,
    "SELECT gross_weight_kg, payload_kg, axles, euro_standard, cabin_type FROM vehicle_listings WHERE id = ?",
    [result.data.listingId],
  );
  assert.equal(saved?.gross_weight_kg, 40000);
  assert.equal(saved?.payload_kg, 25000);
  assert.equal(saved?.axles, 3);
  assert.equal(saved?.euro_standard, "Euro 6");
  assert.equal(saved?.cabin_type, "Sypialna");
});
