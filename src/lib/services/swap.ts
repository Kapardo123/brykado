import type { DatabaseSync } from "node:sqlite";
import { addHours, all, get, nowIso, run, safeJsonParse, transaction } from "@/lib/db/helpers";
import type { Listing, SwapMatch, SwapPreference } from "@/lib/types";
import { createNotification } from "@/lib/services/notifications";

export type SwapResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };

export type CashDirection = "initiator_pays" | "receiver_pays" | "none";

const ACTIVE_STATUSES = ["sent", "viewed", "countered"];

function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("pl-PL").format(value)} zł`;
}

function isBlockedEitherWay(db: DatabaseSync, a: number, b: number): boolean {
  return Boolean(
    get(
      db,
      `SELECT 1 AS found FROM blocked_users
       WHERE (user_id = ? AND blocked_user_id = ?) OR (user_id = ? AND blocked_user_id = ?)`,
      [a, b, b, a],
    ),
  );
}

function distanceKm(a: Listing, b: Listing): number | null {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) {
    return null;
  }
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

function parseList(value: string): string[] {
  return safeJsonParse<string[]>(value, []).filter((item) => typeof item === "string");
}

interface MatchPreference {
  open_to_any: number;
  brands: string[];
  models: string[];
  bodyTypes: string[];
  yearMin: number | null;
  yearMax: number | null;
  maxMileage: number | null;
  targetMin: number | null;
  targetMax: number | null;
  cashAddMax: number | null;
  cashAcceptMax: number | null;
  maxDistance: number | null;
}

function preferenceFromRow(pref?: SwapPreference | null): MatchPreference {
  if (!pref) {
    return {
      open_to_any: 1,
      brands: [],
      models: [],
      bodyTypes: [],
      yearMin: null,
      yearMax: null,
      maxMileage: null,
      targetMin: null,
      targetMax: null,
      cashAddMax: 0,
      cashAcceptMax: 0,
      maxDistance: null,
    };
  }
  return {
    open_to_any: pref.open_to_any,
    brands: parseList(pref.interested_brands),
    models: parseList(pref.interested_models),
    bodyTypes: parseList(pref.body_types),
    yearMin: pref.year_min,
    yearMax: pref.year_max,
    maxMileage: pref.max_mileage,
    targetMin: pref.target_value_min,
    targetMax: pref.target_value_max,
    cashAddMax: pref.cash_add_max,
    cashAcceptMax: pref.cash_accept_max,
    maxDistance: pref.max_distance_km,
  };
}

function preferenceMatchesCar(pref: MatchPreference, car: Listing): { ok: boolean; reasons: string[]; misses: string[] } {
  const reasons: string[] = [];
  const misses: string[] = [];
  if (!pref.open_to_any) {
    if (pref.brands.length && !pref.brands.some((brand) => brand.toLowerCase() === car.brand.toLowerCase())) {
      misses.push("marka");
    } else if (pref.brands.length) {
      reasons.push("Marka zgodna z preferencjami");
    }
    if (pref.models.length && !pref.models.some((model) => model.toLowerCase() === car.model.toLowerCase())) {
      misses.push("model");
    } else if (pref.models.length) {
      reasons.push("Model zgodny z preferencjami");
    }
    if (pref.bodyTypes.length && !pref.bodyTypes.includes(car.body_type || "")) {
      misses.push("nadwozie");
    } else if (pref.bodyTypes.length) {
      reasons.push("Preferowane nadwozie");
    }
  }
  if (pref.yearMin && car.year < pref.yearMin) misses.push("rocznik");
  if (pref.yearMax && car.year > pref.yearMax) misses.push("rocznik");
  if ((pref.yearMin || pref.yearMax) && !misses.includes("rocznik")) {
    reasons.push("Rocznik w wybranym zakresie");
  }
  if (pref.maxMileage && car.mileage > pref.maxMileage) misses.push("przebieg");
  if (pref.maxMileage && car.mileage <= pref.maxMileage) reasons.push("Przebieg w limicie");
  if (pref.targetMin && car.price < pref.targetMin) misses.push("wartość");
  if (pref.targetMax && car.price > pref.targetMax) misses.push("wartość");
  if ((pref.targetMin || pref.targetMax) && !misses.includes("wartość")) {
    reasons.push("Wartość pojazdu w budżecie");
  }
  return { ok: misses.length === 0, reasons, misses };
}

function scoreMatch(
  mine: Listing,
  minePref: MatchPreference,
  theirs: Listing,
  theirPref: MatchPreference,
): SwapMatch | null {
  if (mine.seller_id === theirs.seller_id) return null;
  if (!mine.swap_available || !theirs.swap_available) return null;
  if (theirs.status !== "active") return null;

  const mineFit = preferenceMatchesCar(minePref, theirs);
  const theirFit = preferenceMatchesCar(theirPref, mine);
  if (!mineFit.ok || !theirFit.ok) return null;

  if (!minePref.open_to_any && minePref.brands.length === 0 && minePref.models.length === 0 && minePref.bodyTypes.length === 0) {
    minePref.open_to_any = 1;
  }

  const km = distanceKm(mine, theirs);
  if (minePref.maxDistance && km !== null && km > minePref.maxDistance) return null;

  const valueDifference = theirs.price - mine.price;
  const suggestedCash = Math.abs(valueDifference);
  let cashDirection: CashDirection = "none";
  if (valueDifference > 0) cashDirection = "initiator_pays";
  if (valueDifference < 0) cashDirection = "receiver_pays";

  const canInitiatorPay = suggestedCash <= (minePref.cashAddMax || 0);
  const canReceiverAccept = suggestedCash <= (theirPref.cashAcceptMax || 0);
  const canReceiverPay = suggestedCash <= (theirPref.cashAddMax || 0);
  const canInitiatorAccept = suggestedCash <= (minePref.cashAcceptMax || 0);
  const cashFeasible =
    cashDirection === "none" ||
    (cashDirection === "initiator_pays" && canInitiatorPay && canReceiverAccept) ||
    (cashDirection === "receiver_pays" && canReceiverPay && canInitiatorAccept);

  let score = 45;
  const reasons = [...mineFit.reasons, ...theirFit.reasons];
  if (cashFeasible) {
    score += 20;
    reasons.push("Dopłata możliwa po obu stronach");
  } else if (valueDifference === 0) {
    score += 10;
    reasons.push("Zbliżona wartość pojazdów");
  } else {
    reasons.push("Dopłata do ustalenia");
  }
  if (km !== null) {
    if (km <= 100) {
      score += 15;
      reasons.push(`Blisko siebie (${km} km)`);
    } else if (km <= 300) {
      score += 8;
      reasons.push(`Ta sama część Polski (${km} km)`);
    } else {
      score += 2;
      reasons.push(`Odległość ${km} km`);
    }
  }
  if (mine.brand === theirs.brand) {
    score += 5;
    reasons.push("Ta sama marka");
  }
  if (mine.body_type === theirs.body_type) {
    score += 4;
    reasons.push("Podobne nadwozie");
  }
  score += Math.max(0, 10 - Math.round(Math.abs(valueDifference) / Math.max(mine.price, 1) * 50));

  return {
    listing: theirs,
    score: Math.min(99, Math.max(1, score)),
    reasons: Array.from(new Set(reasons)).slice(0, 5),
    suggestedCash,
    cashDirection,
  };
}

export function findSwapMatchesForListing(
  db: DatabaseSync,
  myListing: Listing,
  limit = 8,
): SwapMatch[] {
  const minePrefRow = get<SwapPreference>(db, "SELECT * FROM swap_preferences WHERE listing_id = ?", [
    myListing.id,
  ]);
  const minePref = preferenceFromRow(minePrefRow);
  const others = all<Listing & { pref_row: string | null }>(
    db,
    `SELECT l.*,
       (SELECT json_object(
         'open_to_any', sp.open_to_any,
         'interested_brands', sp.interested_brands,
         'interested_models', sp.interested_models,
         'body_types', sp.body_types,
         'year_min', sp.year_min,
         'year_max', sp.year_max,
         'max_mileage', sp.max_mileage,
         'target_value_min', sp.target_value_min,
         'target_value_max', sp.target_value_max,
         'cash_add_max', sp.cash_add_max,
         'cash_accept_max', sp.cash_accept_max,
         'max_distance_km', sp.max_distance_km
       ) FROM swap_preferences sp WHERE sp.listing_id = l.id) AS pref_row
     FROM vehicle_listings l
     WHERE l.status = 'active' AND l.swap_available = 1 AND l.seller_id <> ? AND l.id <> ?
     LIMIT 100`,
    [myListing.seller_id, myListing.id],
  );

  const matches: SwapMatch[] = [];
  for (const candidate of others) {
    const raw = safeJsonParse<Record<string, unknown> | null>(candidate.pref_row, null);
    const theirPref: MatchPreference = raw
      ? {
          open_to_any: Number(raw.open_to_any || 0),
          brands: parseList(String(raw.interested_brands || "[]")),
          models: parseList(String(raw.interested_models || "[]")),
          bodyTypes: parseList(String(raw.body_types || "[]")),
          yearMin: raw.year_min == null ? null : Number(raw.year_min),
          yearMax: raw.year_max == null ? null : Number(raw.year_max),
          maxMileage: raw.max_mileage == null ? null : Number(raw.max_mileage),
          targetMin: raw.target_value_min == null ? null : Number(raw.target_value_min),
          targetMax: raw.target_value_max == null ? null : Number(raw.target_value_max),
          cashAddMax: raw.cash_add_max == null ? null : Number(raw.cash_add_max),
          cashAcceptMax: raw.cash_accept_max == null ? null : Number(raw.cash_accept_max),
          maxDistance: raw.max_distance_km == null ? null : Number(raw.max_distance_km),
        }
      : preferenceFromRow(null);

    const match = scoreMatch(myListing, minePref, candidate, theirPref);
    if (match) matches.push(match);
  }

  return matches.sort((a, b) => b.score - a.score || a.listing.price - b.listing.price).slice(0, limit);
}

export function getSwapPreference(db: DatabaseSync, listingId: number): SwapPreference | undefined {
  return get(db, "SELECT * FROM swap_preferences WHERE listing_id = ?", [listingId]);
}

function ensureSwapConversation(
  db: DatabaseSync,
  targetListing: { id: number; seller_id: number; brand: string; model: string },
  initiatorId: number,
): number {
  const existing = get<{ id: number }>(
    db,
    "SELECT id FROM conversations WHERE listing_id = ? AND buyer_id = ? AND seller_id = ?",
    [targetListing.id, initiatorId, targetListing.seller_id],
  );
  if (existing) return existing.id;
  const result = run(
    db,
    "INSERT INTO conversations (listing_id, buyer_id, seller_id, subject) VALUES (?, ?, ?, ?)",
    [targetListing.id, initiatorId, targetListing.seller_id, `Zamiana: ${targetListing.brand} ${targetListing.model}`],
  );
  return result.lastInsertRowid;
}

function appendSwapMessage(
  db: DatabaseSync,
  conversationId: number,
  senderId: number,
  body: string,
): void {
  run(
    db,
    "INSERT INTO messages (conversation_id, sender_id, body, kind, created_at) VALUES (?, ?, ?, 'swap', ?)",
    [conversationId, senderId, body, nowIso()],
  );
  run(db, "UPDATE conversations SET updated_at = ? WHERE id = ?", [nowIso(), conversationId]);
}

export interface CreateSwapProposalInput {
  initiatorId: number;
  initiatorListingId: number;
  receiverListingId: number;
  cashAmount: number;
  cashDirection: CashDirection;
  message?: string;
}

export function createSwapProposal(
  db: DatabaseSync,
  input: CreateSwapProposalInput,
): SwapResult<{ id: number; conversationId: number }> {
  if (!Number.isInteger(input.cashAmount) || input.cashAmount < 0 || input.cashAmount > 10_000_000) {
    return { ok: false, error: "Podaj prawidłową kwotę dopłaty." };
  }
  if (!["none", "initiator_pays", "receiver_pays"].includes(input.cashDirection)) {
    return { ok: false, error: "Wybierz kierunek dopłaty." };
  }
  if (input.cashDirection === "none" && input.cashAmount !== 0) {
    return { ok: false, error: "Przy braku dopłaty kwota musi wynosić 0 zł." };
  }
  if (input.cashDirection !== "none" && input.cashAmount <= 0) {
    return { ok: false, error: "Wskaż kwotę dopłaty większą od zera." };
  }
  if (input.message && input.message.length > 1500) {
    return { ok: false, error: "Wiadomość może mieć maksymalnie 1500 znaków." };
  }

  const mine = get<Listing>(db, "SELECT * FROM vehicle_listings WHERE id = ?", [
    input.initiatorListingId,
  ]);
  const target = get<Listing>(db, "SELECT * FROM vehicle_listings WHERE id = ?", [
    input.receiverListingId,
  ]);
  if (!mine || !target) return { ok: false, error: "Nie znaleziono jednego z samochodów." };
  if (mine.seller_id !== input.initiatorId) return { ok: false, error: "Możesz zgłosić tylko własny samochód." };
  if (mine.id === target.id) return { ok: false, error: "Nie można zamienić samochodu na ten sam pojazd." };
  if (target.status !== "active" || mine.status !== "active") {
    return { ok: false, error: "Oba ogłoszenia muszą być aktywne." };
  }
  if (!mine.swap_available || !target.swap_available) {
    return { ok: false, error: "Oba samochody muszą być otwarte na zamianę." };
  }
  if (mine.seller_id === target.seller_id) {
    return { ok: false, error: "Propozycja zamiany wymaga dwóch różnych użytkowników." };
  }
  if (isBlockedEitherWay(db, mine.seller_id, target.seller_id)) {
    return { ok: false, error: "Kontakt z tym użytkownikiem jest zablokowany." };
  }

  const recent = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count FROM swap_proposals
     WHERE initiator_id = ? AND initiator_listing_id = ? AND receiver_listing_id = ?
       AND created_at > ?`,
    [input.initiatorId, mine.id, target.id, addHours(-24)],
  );
  if ((recent?.count ?? 0) > 0) {
    return { ok: false, error: "Propozycja zamiany dla tych samochodów została już wysłana." };
  }
  const duplicateActive = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count FROM swap_proposals
     WHERE initiator_listing_id = ? AND receiver_listing_id = ?
       AND status IN ('sent', 'viewed', 'countered', 'accepted')`,
    [mine.id, target.id],
  );
  if ((duplicateActive?.count ?? 0) > 0) {
    return { ok: false, error: "Trwa już rozmowa o zamianie tych samochodów." };
  }

  return transaction(db, () => {
    const conversationId = ensureSwapConversation(db, target, input.initiatorId);
    const proposal = run(
      db,
      `INSERT INTO swap_proposals
        (initiator_id, receiver_id, initiator_listing_id, receiver_listing_id, cash_amount, cash_direction,
         initial_cash_amount, initial_cash_direction, message, status, conversation_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, ?, ?)`,
      [
        input.initiatorId,
        target.seller_id,
        mine.id,
        target.id,
        input.cashAmount,
        input.cashDirection,
        input.cashAmount,
        input.cashDirection,
        input.message?.trim() || null,
        conversationId,
        nowIso(),
        nowIso(),
      ],
    );
    const directionLabel =
      input.cashDirection === "none"
        ? "bez dopłaty"
        : input.cashDirection === "initiator_pays"
          ? `z moją dopłatą ${formatPrice(input.cashAmount)}`
          : `z dopłatą drugiej strony ${formatPrice(input.cashAmount)}`;
    appendSwapMessage(
      db,
      conversationId,
      input.initiatorId,
      `Propozycja zamiany Brykado Swap: ${mine.brand} ${mine.model} za ${target.brand} ${target.model}, ${directionLabel}.${input.message ? `\n\n${input.message.trim()}` : ""}`,
    );
    createNotification(db, {
      userId: target.seller_id,
      type: "swap_proposal",
      title: "Nowa propozycja zamiany",
      body: `${mine.brand} ${mine.model} za ${target.brand} ${target.model}. Sprawdź szczegóły propozycji.`,
      link: `/panel/swap/${proposal.lastInsertRowid}`,
    });
    run(
      db,
      `INSERT INTO analytics_events (event_type, user_id, listing_id, metadata_json)
       VALUES ('swap_proposal_created', ?, ?, ?)`,
      [
        input.initiatorId,
        target.id,
        JSON.stringify({
          proposalId: proposal.lastInsertRowid,
          initiatorListingId: mine.id,
          cashAmount: input.cashAmount,
          cashDirection: input.cashDirection,
        }),
      ],
    );
    return { ok: true, data: { id: proposal.lastInsertRowid, conversationId } };
  });
}

interface SwapProposalForAction {
  id: number;
  initiator_id: number;
  receiver_id: number;
  initiator_listing_id: number;
  receiver_listing_id: number;
  cash_amount: number;
  cash_direction: string;
  message: string | null;
  status: string;
  conversation_id: number | null;
}

function loadProposal(db: DatabaseSync, proposalId: number): SwapProposalForAction | undefined {
  return get(db, "SELECT * FROM swap_proposals WHERE id = ?", [proposalId]);
}

function lastCounterSender(db: DatabaseSync, proposalId: number): number | null {
  const counter = get<{ sender_id: number }>(
    db,
    "SELECT sender_id FROM swap_counteroffers WHERE proposal_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
    [proposalId],
  );
  return counter?.sender_id ?? null;
}

export function markSwapViewed(db: DatabaseSync, proposalId: number, userId: number): void {
  const proposal = loadProposal(db, proposalId);
  if (!proposal || proposal.receiver_id !== userId) return;
  if (proposal.status === "sent") {
    run(db, "UPDATE swap_proposals SET status = 'viewed', updated_at = ? WHERE id = ? AND status = 'sent'", [
      nowIso(),
      proposalId,
    ]);
  }
}

export function acceptSwap(
  db: DatabaseSync,
  proposalId: number,
  userId: number,
): SwapResult<{ status: string }> {
  const proposal = loadProposal(db, proposalId);
  if (!proposal) return { ok: false, error: "Nie znaleziono propozycji." };
  if (![proposal.initiator_id, proposal.receiver_id].includes(userId)) {
    return { ok: false, error: "Brak uprawnień." };
  }
  if (!ACTIVE_STATUSES.includes(proposal.status)) {
    return { ok: false, error: "Ta propozycja nie jest już aktywna." };
  }
  const lastSender = lastCounterSender(db, proposalId);
  const lastActor = lastSender ?? proposal.initiator_id;
  if (lastActor === userId) {
    return { ok: false, error: "Oczekujesz na odpowiedź drugiej strony." };
  }
  return transaction(db, () => {
    run(db, "UPDATE swap_proposals SET status = 'accepted', updated_at = ? WHERE id = ?", [
      nowIso(),
      proposalId,
    ]);
    if (proposal.conversation_id) {
      appendSwapMessage(
        db,
        proposal.conversation_id,
        userId,
        "Propozycja zamiany zaakceptowana do dalszych rozmów. To nie jest przeniesienie własności — ustalcie szczegóły bezpośrednio.",
      );
    }
    createNotification(db, {
      userId: proposal.initiator_id === userId ? proposal.receiver_id : proposal.initiator_id,
      type: "swap_accepted",
      title: "Propozycja zamiany zaakceptowana",
      body: "Druga strona jest gotowa na dalsze rozmowy o zamianie.",
      link: `/panel/swap/${proposalId}`,
    });
    return { ok: true, data: { status: "accepted" } };
  });
}

export function rejectSwap(
  db: DatabaseSync,
  proposalId: number,
  userId: number,
): SwapResult<{ status: string }> {
  const proposal = loadProposal(db, proposalId);
  if (!proposal) return { ok: false, error: "Nie znaleziono propozycji." };
  if (![proposal.initiator_id, proposal.receiver_id].includes(userId)) {
    return { ok: false, error: "Brak uprawnień." };
  }
  if (!ACTIVE_STATUSES.includes(proposal.status)) {
    return { ok: false, error: "Tej propozycji nie można już odrzucić." };
  }
  return transaction(db, () => {
    run(db, "UPDATE swap_proposals SET status = 'rejected', updated_at = ? WHERE id = ?", [
      nowIso(),
      proposalId,
    ]);
    if (proposal.conversation_id) {
      appendSwapMessage(db, proposal.conversation_id, userId, "Propozycja zamiany została odrzucona.");
    }
    createNotification(db, {
      userId: proposal.initiator_id === userId ? proposal.receiver_id : proposal.initiator_id,
      type: "swap_rejected",
      title: "Propozycja zamiany odrzucona",
      body: "Druga strona odrzuciła propozycję zamiany.",
      link: `/panel/swap/${proposalId}`,
    });
    return { ok: true, data: { status: "rejected" } };
  });
}

export interface SwapCounterInput {
  proposalId: number;
  userId: number;
  cashAmount: number;
  cashDirection: CashDirection;
  message?: string;
}

export function counterSwap(
  db: DatabaseSync,
  input: SwapCounterInput,
): SwapResult<{ status: string }> {
  const proposal = loadProposal(db, input.proposalId);
  if (!proposal) return { ok: false, error: "Nie znaleziono propozycji." };
  if (![proposal.initiator_id, proposal.receiver_id].includes(input.userId)) {
    return { ok: false, error: "Brak uprawnień." };
  }
  if (!ACTIVE_STATUSES.includes(proposal.status)) {
    return { ok: false, error: "Ta propozycja nie jest już aktywna." };
  }
  if (!Number.isInteger(input.cashAmount) || input.cashAmount < 0 || input.cashAmount > 10_000_000) {
    return { ok: false, error: "Podaj prawidłową kwotę dopłaty." };
  }
  if (!["none", "initiator_pays", "receiver_pays"].includes(input.cashDirection)) {
    return { ok: false, error: "Wybierz kierunek dopłaty." };
  }
  if (input.cashDirection === "none" && input.cashAmount !== 0) {
    return { ok: false, error: "Przy braku dopłaty kwota musi wynosić 0 zł." };
  }
  if (input.cashDirection !== "none" && input.cashAmount <= 0) {
    return { ok: false, error: "Wskaż kwotę dopłaty większą od zera." };
  }
  if (input.message && input.message.length > 1500) {
    return { ok: false, error: "Wiadomość może mieć maksymalnie 1500 znaków." };
  }
  const lastSender = lastCounterSender(db, input.proposalId);
  const lastActor = lastSender ?? proposal.initiator_id;
  if (lastActor === input.userId) {
    return { ok: false, error: "Oczekujesz na odpowiedź drugiej strony." };
  }

  return transaction(db, () => {
    run(
      db,
      `INSERT INTO swap_counteroffers (proposal_id, sender_id, cash_amount, cash_direction, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.proposalId,
        input.userId,
        input.cashAmount,
        input.cashDirection,
        input.message?.trim() || null,
        nowIso(),
      ],
    );
    run(
      db,
      "UPDATE swap_proposals SET cash_amount = ?, cash_direction = ?, status = 'countered', updated_at = ? WHERE id = ?",
      [input.cashAmount, input.cashDirection, nowIso(), input.proposalId],
    );
    if (proposal.conversation_id) {
      const label =
        input.cashDirection === "none"
          ? "bez dopłaty"
          : input.cashDirection === "initiator_pays"
            ? `dopłata inicjatora ${formatPrice(input.cashAmount)}`
            : `dopłata odbiorcy ${formatPrice(input.cashAmount)}`;
      appendSwapMessage(
        db,
        proposal.conversation_id,
        input.userId,
        `Nowe warunki zamiany: ${label}.${input.message ? `\n\n${input.message.trim()}` : ""}`,
      );
    }
    createNotification(db, {
      userId: proposal.initiator_id === input.userId ? proposal.receiver_id : proposal.initiator_id,
      type: "swap_counter",
      title: "Nowa propozycja dopłaty",
      body: "Druga strona zmieniła warunki zamiany. Sprawdź szczegóły.",
      link: `/panel/swap/${input.proposalId}`,
    });
    return { ok: true, data: { status: "countered" } };
  });
}

export function cancelSwap(
  db: DatabaseSync,
  proposalId: number,
  userId: number,
): SwapResult<{ status: string }> {
  const proposal = loadProposal(db, proposalId);
  if (!proposal) return { ok: false, error: "Nie znaleziono propozycji." };
  if (![proposal.initiator_id, proposal.receiver_id].includes(userId)) {
    return { ok: false, error: "Brak uprawnień." };
  }
  if (proposal.status === "completed" || proposal.status === "cancelled") {
    return { ok: false, error: "Ta propozycja jest już zakończona." };
  }
  run(db, "UPDATE swap_proposals SET status = 'cancelled', updated_at = ? WHERE id = ?", [
    nowIso(),
    proposalId,
  ]);
  return { ok: true, data: { status: "cancelled" } };
}

export function completeSwap(
  db: DatabaseSync,
  proposalId: number,
  userId: number,
): SwapResult<{ status: string }> {
  const proposal = loadProposal(db, proposalId);
  if (!proposal) return { ok: false, error: "Nie znaleziono propozycji." };
  if (![proposal.initiator_id, proposal.receiver_id].includes(userId)) {
    return { ok: false, error: "Brak uprawnień." };
  }
  if (proposal.status !== "accepted") {
    return { ok: false, error: "Zakończyć można tylko zaakceptowaną propozycję." };
  }
  const now = nowIso();
  return transaction(db, () => {
    run(
      db,
      "UPDATE swap_proposals SET status = 'completed', updated_at = ?, completed_at = ? WHERE id = ?",
      [now, now, proposalId],
    );
    if (proposal.conversation_id) {
      appendSwapMessage(
        db,
        proposal.conversation_id,
        userId,
        "Proces zamiany oznaczony jako zakończony. Platforma nie przenosi własności pojazdów.",
      );
    }
    createNotification(db, {
      userId: proposal.initiator_id === userId ? proposal.receiver_id : proposal.initiator_id,
      type: "swap_completed",
      title: "Zamiana oznaczona jako zakończona",
      body: "Druga strona zakończyła proces. Sprawdź szczegóły w panelu Swap.",
      link: `/panel/swap/${proposalId}`,
    });
    return { ok: true, data: { status: "completed" } };
  });
}
