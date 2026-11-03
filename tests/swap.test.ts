import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { get } from "../src/lib/db/helpers";
import {
  acceptSwap,
  completeSwap,
  counterSwap,
  createSwapProposal,
  findSwapMatchesForListing,
  rejectSwap,
} from "../src/lib/services/swap";
import { listingByBrand, newTestDb, userByEmail } from "./helpers";

let db: DatabaseSync;

beforeEach(() => {
  db = newTestDb();
});

test("system wykrywa dwustronne dopasowanie preferencji", () => {
  const tesla = listingByBrand(db, "Tesla", "Model 3");
  const matches = findSwapMatchesForListing(db, tesla, 10);
  const bmw = matches.find((match) => match.listing.brand === "BMW" && match.listing.model === "Seria 4");
  assert.ok(bmw, "BMW Seria 4 powinno być dopasowaniem dla Tesli");
  assert.ok(bmw!.score > 50);
  assert.ok(bmw!.reasons.length > 0);
  assert.equal(bmw!.listing.seller_id !== tesla.seller_id, true);
});

test("propozycja zamiany wymaga dwóch różnych, aktywnych aut na zamianę", () => {
  const tesla = listingByBrand(db, "Tesla", "Model 3");
  const bmw = listingByBrand(db, "BMW", "Seria 4");
  const amg = listingByBrand(db, "Mercedes-Benz", "AMG GT");
  const marek = userByEmail(db, "marek@demo.brykado.pl");

  const targetWithoutSwap = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: tesla.id,
    receiverListingId: amg.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(targetWithoutSwap.ok, false);

  const someoneElsesCar = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: listingByBrand(db, "Chevrolet", "Camaro").id,
    receiverListingId: bmw.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(someoneElsesCar.ok, false);
  if (!someoneElsesCar.ok) assert.match(someoneElsesCar.error, /własny/i);

  const valid = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: tesla.id,
    receiverListingId: bmw.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(valid.ok, true);
  const duplicate = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: tesla.id,
    receiverListingId: bmw.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.match(duplicate.error, /została już wysłana|trwa już/i);
});

test("strony negocjują dopłatę, akceptują rozmowy i kończą proces", () => {
  const tesla = listingByBrand(db, "Tesla", "Model 3");
  const bmw = listingByBrand(db, "BMW", "Seria 4");
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const ola = userByEmail(db, "ola@demo.brykado.pl");

  const created = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: tesla.id,
    receiverListingId: bmw.id,
    cashAmount: 10000,
    cashDirection: "receiver_pays",
    message: "Proponuję Teslę z dopłatą 10 000 zł.",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const proposalId = created.data.id;
  let proposal = get<{ status: string; cash_amount: number; initial_cash_amount: number }>(
    db,
    "SELECT status, cash_amount, initial_cash_amount FROM swap_proposals WHERE id = ?",
    [proposalId],
  );
  assert.equal(proposal?.status, "sent");
  assert.equal(proposal?.initial_cash_amount, 10000);

  const counter = counterSwap(db, {
    proposalId,
    userId: ola.id,
    cashAmount: 6000,
    cashDirection: "receiver_pays",
    message: "Dopłata 6 000 zł i możemy się spotkać.",
  });
  assert.equal(counter.ok, true);
  proposal = get<{ status: string; cash_amount: number; initial_cash_amount: number }>(
    db,
    "SELECT status, cash_amount, initial_cash_amount FROM swap_proposals WHERE id = ?",
    [proposalId],
  );
  assert.equal(proposal?.status, "countered");
  assert.equal(proposal?.cash_amount, 6000);
  assert.equal(proposal?.initial_cash_amount, 10000);
  const counteroffers = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM swap_counteroffers WHERE proposal_id = ?",
    [proposalId],
  );
  assert.equal(counteroffers?.count, 1);

  const accepted = acceptSwap(db, proposalId, marek.id);
  assert.equal(accepted.ok, true);
  const completed = completeSwap(db, proposalId, ola.id);
  assert.equal(completed.ok, true);
  const finalProposal = get<{ status: string }>(db, "SELECT status FROM swap_proposals WHERE id = ?", [
    proposalId,
  ]);
  assert.equal(finalProposal?.status, "completed");
});

test("osoba trzecia nie może decydować o propozycji zamiany", () => {
  const tesla = listingByBrand(db, "Tesla", "Model 3");
  const bmw = listingByBrand(db, "BMW", "Seria 4");
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const outsider = userByEmail(db, "salon@prestige.pl");
  const created = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: tesla.id,
    receiverListingId: bmw.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const rejected = rejectSwap(db, created.data.id, outsider.id);
  assert.equal(rejected.ok, false);
  if (!rejected.ok) assert.match(rejected.error, /uprawnie/i);
});

test("nie można zaakceptować własnej propozycji bez odpowiedzi drugiej strony", () => {
  const listing = listingByBrand(db, "Tesla", "Model 3");
  const bmw = listingByBrand(db, "BMW", "Seria 4");
  const marek = userByEmail(db, "marek@demo.brykado.pl");
  const created = createSwapProposal(db, {
    initiatorId: marek.id,
    initiatorListingId: listing.id,
    receiverListingId: bmw.id,
    cashAmount: 0,
    cashDirection: "none",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const accepted = acceptSwap(db, created.data.id, marek.id);
  assert.equal(accepted.ok, false);
  if (!accepted.ok) assert.match(accepted.error, /oczekujesz/i);
});
