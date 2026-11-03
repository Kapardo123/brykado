import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { get } from "../src/lib/db/helpers";
import {
  acceptDeal,
  cancelDeal,
  counterDeal,
  createDealNegotiation,
  rejectDeal,
} from "../src/lib/services/deal";
import { listingByBrand, newTestDb, userByEmail } from "./helpers";

let db: DatabaseSync;

beforeEach(() => {
  db = newTestDb();
});

test("przebieg negocjacji: propozycja, kontroferta, akceptacja", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const created = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: buyer.id,
    amount: 103000,
    message: "Oferta po oględzinach.",
    expiresInHours: 72,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const negotiationId = created.data.id;
  const negotiation = get<{ status: string; current_offer_amount: number }>(
    db,
    "SELECT status, current_offer_amount FROM deal_negotiations WHERE id = ?",
    [negotiationId],
  );
  assert.equal(negotiation?.status, "sent");
  assert.equal(negotiation?.current_offer_amount, 103000);

  const counter = counterDeal(db, {
    negotiationId,
    userId: listing.seller_id,
    amount: 106000,
    message: "Możemy zejść do 106 000 zł.",
  });
  assert.equal(counter.ok, true);
  const pending = get<{ amount: number; status: string }>(
    db,
    "SELECT amount, status FROM deal_offers WHERE negotiation_id = ? AND status = 'pending'",
    [negotiationId],
  );
  assert.equal(pending?.amount, 106000);

  const accepted = acceptDeal(db, negotiationId, buyer.id);
  assert.equal(accepted.ok, true);
  const finalNegotiation = get<{ status: string; current_offer_amount: number; accepted_offer_id: number }>(
    db,
    "SELECT status, current_offer_amount, accepted_offer_id FROM deal_negotiations WHERE id = ?",
    [negotiationId],
  );
  assert.equal(finalNegotiation?.status, "accepted");
  assert.equal(finalNegotiation?.current_offer_amount, 106000);
  assert.ok(finalNegotiation?.accepted_offer_id);

  const offers = db
    .prepare("SELECT status FROM deal_offers WHERE negotiation_id = ? ORDER BY id")
    .all(negotiationId) as Array<{ status: string }>;
  assert.deepEqual(
    offers.map((offer) => offer.status),
    ["superseded", "accepted"],
  );
});

test("sprzedający może odrzucić propozycję, a stan jest wspólny", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const created = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: buyer.id,
    amount: 104000,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const rejected = rejectDeal(db, created.data.id, listing.seller_id);
  assert.equal(rejected.ok, true);
  const negotiation = get<{ status: string }>(
    db,
    "SELECT status FROM deal_negotiations WHERE id = ?",
    [created.data.id],
  );
  assert.equal(negotiation?.status, "rejected");
  const notification = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND type = 'deal_rejected'",
    [buyer.id],
  );
  assert.equal(notification?.count, 1);
});

test("propozycja poniżej ukrytego progu nie jest przyjmowana", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const result = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: buyer.id,
    amount: 50000,
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /zbyt niska/i);
});

test("osoba trzecia nie może odpowiadać w negocjacji", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const outsider = userByEmail(db, "salon@prestige.pl");
  const created = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: buyer.id,
    amount: 104000,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const accepted = acceptDeal(db, created.data.id, outsider.id);
  assert.equal(accepted.ok, false);
  if (!accepted.ok) assert.match(accepted.error, /uprawnie/i);
});

test("kupujący może anulować własną propozycję", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const created = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: buyer.id,
    amount: 104000,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const cancelled = cancelDeal(db, created.data.id, buyer.id);
  assert.equal(cancelled.ok, true);
  const negotiation = get<{ status: string }>(
    db,
    "SELECT status FROM deal_negotiations WHERE id = ?",
    [created.data.id],
  );
  assert.equal(negotiation?.status, "cancelled");
});

test("sprzedający nie może negocjować własnego ogłoszenia", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const result = createDealNegotiation(db, {
    listingId: listing.id,
    buyerId: listing.seller_id,
    amount: 104000,
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /własnego/i);
});
