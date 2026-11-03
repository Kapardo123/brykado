import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { get } from "../src/lib/db/helpers";
import {
  createListing,
  updateListing,
} from "../src/lib/services/listings";
import {
  addPendingImage,
  listingByBrand,
  newTestDb,
  userByEmail,
  validListingInput,
} from "./helpers";

let db: DatabaseSync;

beforeEach(() => {
  db = newTestDb();
});

test("publikuje darmowe ogłoszenie i zapisuje zdjęcie", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const input = validListingInput(db, marek.id, { price: 219000 });
  const result = createListing(db, marek.id, input);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const saved = get<{
    status: string;
    price: number;
    seller_type: string;
    deal_enabled: number;
    swap_available: number;
  }>(db, "SELECT status, price, seller_type, deal_enabled, swap_available FROM vehicle_listings WHERE id = ?", [
    result.data.listingId,
  ]);
  assert.equal(saved?.status, "active");
  assert.equal(saved?.price, 219000);
  assert.equal(saved?.seller_type, "private");
  assert.equal(saved?.deal_enabled, 1);
  assert.equal(saved?.swap_available, 1);
  const media = get<{ listing_id: number }>(
    db,
    "SELECT listing_id FROM vehicle_media WHERE listing_id = ?",
    [result.data.listingId],
  );
  assert.equal(media?.listing_id, result.data.listingId);
  const history = get<{ status: string }>(
    db,
    "SELECT status FROM listing_status_history WHERE listing_id = ? ORDER BY id DESC LIMIT 1",
    [result.data.listingId],
  );
  assert.equal(history?.status, "active");
});

test("publikacja bez zdjęcia jest odrzucana już na etapie walidacji", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  assert.throws(
    () => validListingInput(db, marek.id, { mediaIds: [] }),
    /zdjęcie/i,
  );
});

test("ten sam sprzedawca nie może dodać identycznego auta dwa razy", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const first = createListing(db, marek.id, validListingInput(db, marek.id));
  assert.equal(first.ok, true);
  const second = createListing(db, marek.id, validListingInput(db, marek.id));
  assert.equal(second.ok, false);
  if (!second.ok) assert.match(second.error, /duplikat|istniejące/i);
});

test("inny użytkownik nie może edytować cudzego ogłoszenia", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const ola = userByEmail(db, "ola@demo.brykado.pl");
  const created = createListing(db, marek.id, validListingInput(db, marek.id));
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const result = updateListing(
    db,
    ola.id,
    created.data.listingId,
    validListingInput(db, ola.id),
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /uprawnie|nie znaleziono/i);
});

test("właściciel może zapisać wersję roboczą bez zdjęcia", () => {
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const image = addPendingImage(db, marek.id);
  const result = createListing(
    db,
    marek.id,
    validListingInput(db, marek.id, {
      status: "draft",
      mediaIds: image ? [] : [],
      description: "",
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const saved = get<{ status: string }>(db, "SELECT status FROM vehicle_listings WHERE id = ?", [
    result.data.listingId,
  ]);
  assert.equal(saved?.status, "draft");
});

test("dane ogłoszenia stabilnie zapisują się w bazie", () => {
  const lista = listingByBrand(db, "BMW", "M5");
  assert.equal(lista.status, "active");
  assert.equal(lista.deal_enabled, 1);
  const sold = updateListing(db, lista.seller_id, lista.id, {
    ...validListingInput(db, lista.seller_id),
    brand: lista.brand,
    model: lista.model,
    year: lista.year,
    mileage: lista.mileage,
    price: lista.price,
    status: "active",
  });
  assert.equal(sold.ok, true);
  const after = get<{ price: number; status: string }>(
    db,
    "SELECT price, status FROM vehicle_listings WHERE id = ?",
    [lista.id],
  );
  assert.equal(after?.price, lista.price);
  assert.equal(after?.status, "active");
});
