import { MESSAGES } from "@/lib/messages";
import type { DatabaseSync } from "node:sqlite";
import { addHours, get, nowIso, run, transaction } from "@/lib/db/helpers";
import { publicToken } from "@/lib/security/tokens";
import { createNotification } from "@/lib/services/notifications";

export type DealResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };

function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("pl-PL").format(value)} zł`;
}

function isParticipant(negotiation: { buyer_id: number; seller_id: number }, userId: number): boolean {
  return negotiation.buyer_id === userId || negotiation.seller_id === userId;
}

function otherParty(negotiation: { buyer_id: number; seller_id: number }, userId: number): number {
  return negotiation.buyer_id === userId ? negotiation.seller_id : negotiation.buyer_id;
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

export function expireDealNegotiations(db: DatabaseSync): void {
  const now = nowIso();
  run(
    db,
    `UPDATE deal_offers SET status = 'expired'
     WHERE status = 'pending' AND expires_at IS NOT NULL AND expires_at <= ?
       AND negotiation_id IN (
         SELECT id FROM deal_negotiations WHERE status IN ('sent', 'viewed', 'countered') AND expires_at <= ?
       )`,
    [now, now],
  );
  run(
    db,
    `UPDATE deal_negotiations
     SET status = 'expired', updated_at = ?, closed_at = ?
     WHERE status IN ('sent', 'viewed', 'countered') AND expires_at <= ?`,
    [now, now, now],
  );
}

function ensureConversation(
  db: DatabaseSync,
  listing: { id: number; seller_id: number },
  buyerId: number,
  subject: string,
): number {
  const existing = get<{ id: number }>(
    db,
    "SELECT id FROM conversations WHERE listing_id = ? AND buyer_id = ? AND seller_id = ?",
    [listing.id, buyerId, listing.seller_id],
  );
  if (existing) return existing.id;
  const result = run(
    db,
    "INSERT INTO conversations (listing_id, buyer_id, seller_id, subject) VALUES (?, ?, ?, ?)",
    [listing.id, buyerId, listing.seller_id, subject],
  );
  return result.lastInsertRowid;
}

function appendSystemMessage(
  db: DatabaseSync,
  conversationId: number,
  senderId: number,
  body: string,
  kind = "deal",
): void {
  run(
    db,
    `INSERT INTO messages (conversation_id, sender_id, body, kind, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [conversationId, senderId, body, kind, nowIso()],
  );
  run(db, "UPDATE conversations SET updated_at = ? WHERE id = ?", [nowIso(), conversationId]);
}

export interface CreateDealInput {
  listingId: number;
  buyerId: number;
  amount: number;
  message?: string;
  expiresInHours?: number;
}

export function createDealNegotiation(
  db: DatabaseSync,
  input: CreateDealInput,
): DealResult<{ id: number; publicId: string; conversationId: number }> {
  expireDealNegotiations(db);
  const listing = get<{
    id: number;
    seller_id: number;
    brand: string;
    model: string;
    version: string | null;
    price: number;
    status: string;
    deal_enabled: number;
    deal_min_price: number | null;
  }>(
    db,
    `SELECT id, seller_id, brand, model, version, price, status, deal_enabled, deal_min_price
     FROM vehicle_listings WHERE id = ?`,
    [input.listingId],
  );
  if (!listing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  if (listing.status !== "active") return { ok: false, error: "To ogłoszenie nie jest już aktywne." };
  if (!listing.deal_enabled) {
    return { ok: false, error: "Sprzedawca nie prowadzi negocjacji przez Brykado Deal." };
  }
  if (listing.seller_id === input.buyerId) {
    return { ok: false, error: "Nie możesz negocjować ceny własnego ogłoszenia." };
  }
  if (isBlockedEitherWay(db, listing.seller_id, input.buyerId)) {
    return { ok: false, error: MESSAGES.contactBlocked };
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > 10_000_000) {
    return { ok: false, error: "Podaj prawidłową kwotę propozycji." };
  }
  if (listing.deal_min_price && input.amount < listing.deal_min_price) {
    return {
      ok: false,
      error: "Ta kwota jest zbyt niska, aby sprzedawca mógł ją rozpatrzyć.",
      code: "below_minimum",
    };
  }
  if (input.amount > listing.price * 2) {
    return { ok: false, error: "Propozycja nie może być ponad dwukrotnie wyższa od ceny ofertowej." };
  }
  if (input.message && input.message.length > 1000) {
    return { ok: false, error: "Wiadomość może mieć maksymalnie 1000 znaków." };
  }

  const active = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count FROM deal_negotiations
     WHERE listing_id = ? AND buyer_id = ? AND status IN ('sent', 'viewed', 'countered')`,
    [listing.id, input.buyerId],
  );
  if ((active?.count ?? 0) >= 2) {
    return {
      ok: false,
      error: "Masz już aktywne negocjacje dla tego samochodu. Odpowiedz na obecną propozycję.",
    };
  }

  const duplicate = get<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count FROM deal_offers o
     JOIN deal_negotiations n ON n.id = o.negotiation_id
     WHERE n.listing_id = ? AND n.buyer_id = ? AND o.sender_id = ? AND o.amount = ?
       AND o.created_at > ?`,
    [listing.id, input.buyerId, input.buyerId, input.amount, addHours(-24)],
  );
  if ((duplicate?.count ?? 0) > 0) {
    return { ok: false, error: "Taka propozycja została już wysłana w ciągu ostatnich 24 godzin." };
  }

  const expiresInHours = Math.min(168, Math.max(6, Math.round(input.expiresInHours || 72)));
  const expiresAt = addHours(expiresInHours);

  return transaction(db, () => {
    const conversationId = ensureConversation(
      db,
      listing,
      input.buyerId,
      `Negocjacje: ${listing.brand} ${listing.model}`,
    );
    const publicId = `DEAL-${publicToken()}`;
    const negotiation = run(
      db,
      `INSERT INTO deal_negotiations
        (public_id, listing_id, buyer_id, seller_id, conversation_id, status, current_offer_amount,
         initial_offer, last_actor_id, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?, ?, ?, ?)`,
      [
        publicId,
        listing.id,
        input.buyerId,
        listing.seller_id,
        conversationId,
        input.amount,
        input.amount,
        input.buyerId,
        expiresAt,
        nowIso(),
        nowIso(),
      ],
    );
    run(
      db,
      `INSERT INTO deal_offers (negotiation_id, sender_id, amount, message, kind, status, expires_at, created_at)
       VALUES (?, ?, ?, ?, 'offer', 'pending', ?, ?)`,
      [
        negotiation.lastInsertRowid,
        input.buyerId,
        input.amount,
        input.message?.trim() || null,
        expiresAt,
        nowIso(),
      ],
    );
    appendSystemMessage(
      db,
      conversationId,
      input.buyerId,
      `Propozycja cenowa Brykado Deal: ${formatPrice(input.amount)}${input.message ? `\n\n${input.message.trim()}` : ""}`,
    );
    createNotification(db, {
      userId: listing.seller_id,
      type: "deal_offer",
      title: "Nowa propozycja cenowa",
      body: `${formatPrice(input.amount)} za ${listing.brand} ${listing.model}. Sprawdź szczegóły negocjacji.`,
      link: `/panel/deal/${negotiation.lastInsertRowid}`,
    });
    run(
      db,
      `INSERT INTO analytics_events (event_type, user_id, listing_id, metadata_json)
       VALUES ('deal_offer_created', ?, ?, ?)`,
      [input.buyerId, listing.id, JSON.stringify({ negotiationId: negotiation.lastInsertRowid, amount: input.amount })],
    );
    return {
      ok: true,
      data: {
        id: negotiation.lastInsertRowid,
        publicId,
        conversationId,
      },
    };
  });
}

export function markDealViewed(db: DatabaseSync, negotiationId: number, userId: number): void {
  expireDealNegotiations(db);
  const negotiation = get<{
    seller_id: number;
    buyer_id: number;
    status: string;
  }>(db, "SELECT seller_id, buyer_id, status FROM deal_negotiations WHERE id = ?", [negotiationId]);
  if (!negotiation) return;
  if (negotiation.seller_id === userId && negotiation.status === "sent") {
    run(
      db,
      "UPDATE deal_negotiations SET status = 'viewed', updated_at = ? WHERE id = ? AND status = 'sent'",
      [nowIso(), negotiationId],
    );
  }
}

interface NegotiationForAction {
  id: number;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  conversation_id: number | null;
  status: string;
  expires_at: string;
  deal_min_price: number | null;
}

function loadNegotiation(db: DatabaseSync, negotiationId: number): NegotiationForAction | undefined {
  return get<NegotiationForAction>(
    db,
    `SELECT n.id, n.listing_id, n.buyer_id, n.seller_id, n.conversation_id, n.status, n.expires_at,
       l.deal_min_price
     FROM deal_negotiations n
     JOIN vehicle_listings l ON l.id = n.listing_id
     WHERE n.id = ?`,
    [negotiationId],
  );
}

function latestPendingOffer(
  db: DatabaseSync,
  negotiationId: number,
): { id: number; sender_id: number; amount: number; message: string | null; status: string } | undefined {
  return get(
    db,
    `SELECT id, sender_id, amount, message, status FROM deal_offers
     WHERE negotiation_id = ? AND status = 'pending'
     ORDER BY created_at DESC, id DESC LIMIT 1`,
    [negotiationId],
  );
}

export function acceptDeal(
  db: DatabaseSync,
  negotiationId: number,
  userId: number,
): DealResult<{ amount: number }> {
  expireDealNegotiations(db);
  const negotiation = loadNegotiation(db, negotiationId);
  if (!negotiation) return { ok: false, error: "Nie znaleziono negocjacji." };
  if (!isParticipant(negotiation, userId)) return { ok: false, error: "Brak uprawnień." };
  if (!["sent", "viewed", "countered"].includes(negotiation.status)) {
    return { ok: false, error: "Ta negocjacja nie jest już aktywna." };
  }
  const offer = latestPendingOffer(db, negotiationId);
  if (!offer) return { ok: false, error: "Brak aktywnej propozycji do zaakceptowania." };
  if (offer.sender_id === userId) {
    return { ok: false, error: "Nie możesz zaakceptować własnej propozycji." };
  }

  return transaction(db, () => {
    run(db, "UPDATE deal_offers SET status = 'superseded' WHERE negotiation_id = ? AND status = 'pending'", [
      negotiationId,
    ]);
    run(db, "UPDATE deal_offers SET status = 'accepted' WHERE id = ?", [offer.id]);
    const now = nowIso();
    run(
      db,
      `UPDATE deal_negotiations
       SET status = 'accepted', current_offer_amount = ?, accepted_offer_id = ?, last_actor_id = ?,
           updated_at = ?, closed_at = NULL
       WHERE id = ?`,
      [offer.amount, offer.id, userId, now, negotiationId],
    );
    if (negotiation.conversation_id) {
      appendSystemMessage(
        db,
        negotiation.conversation_id,
        userId,
        `Porozumienie cenowe: ${formatPrice(offer.amount)}. To nie jest umowa sprzedaży ani przeniesienie własności. Ustalcie szczegóły oględzin i transakcji bezpośrednio.`,
      );
    }
    createNotification(db, {
      userId: otherParty(negotiation, userId),
      type: "deal_accepted",
      title: "Propozycja zaakceptowana",
      body: `Porozumienie cenowe: ${formatPrice(offer.amount)}. Skontaktuj się ze sprzedającym, aby ustalić dalsze kroki.`,
      link: `/panel/deal/${negotiationId}`,
    });
    run(
      db,
      "INSERT INTO analytics_events (event_type, user_id, metadata_json) VALUES ('deal_accepted', ?, ?)",
      [userId, JSON.stringify({ negotiationId, amount: offer.amount })],
    );
    return { ok: true, data: { amount: offer.amount } };
  });
}

export function rejectDeal(
  db: DatabaseSync,
  negotiationId: number,
  userId: number,
): DealResult<{ status: string }> {
  expireDealNegotiations(db);
  const negotiation = loadNegotiation(db, negotiationId);
  if (!negotiation) return { ok: false, error: "Nie znaleziono negocjacji." };
  if (!isParticipant(negotiation, userId)) return { ok: false, error: "Brak uprawnień." };
  if (!["sent", "viewed", "countered"].includes(negotiation.status)) {
    return { ok: false, error: "Ta negocjacja nie jest już aktywna." };
  }
  const offer = latestPendingOffer(db, negotiationId);
  if (!offer || offer.sender_id === userId) {
    return { ok: false, error: "Możesz odrzucić tylko propozycję drugiej strony." };
  }

  return transaction(db, () => {
    run(db, "UPDATE deal_offers SET status = 'rejected' WHERE id = ?", [offer.id]);
    const now = nowIso();
    run(
      db,
      "UPDATE deal_negotiations SET status = 'rejected', last_actor_id = ?, updated_at = ?, closed_at = ? WHERE id = ?",
      [userId, now, now, negotiationId],
    );
    if (negotiation.conversation_id) {
      appendSystemMessage(db, negotiation.conversation_id, userId, "Propozycja cenowa została odrzucona.");
    }
    createNotification(db, {
      userId: otherParty(negotiation, userId),
      type: "deal_rejected",
      title: "Propozycja odrzucona",
      body: "Druga strona odrzuciła propozycję cenową.",
      link: `/panel/deal/${negotiationId}`,
    });
    return { ok: true, data: { status: "rejected" } };
  });
}

export function cancelDeal(
  db: DatabaseSync,
  negotiationId: number,
  userId: number,
): DealResult<{ status: string }> {
  const negotiation = loadNegotiation(db, negotiationId);
  if (!negotiation) return { ok: false, error: "Nie znaleziono negocjacji." };
  if (!isParticipant(negotiation, userId)) return { ok: false, error: "Brak uprawnień." };
  if (!["sent", "viewed", "countered"].includes(negotiation.status)) {
    return { ok: false, error: "Tej negocjacji nie można już anulować." };
  }
  return transaction(db, () => {
    run(db, "UPDATE deal_offers SET status = 'withdrawn' WHERE negotiation_id = ? AND status = 'pending'", [
      negotiationId,
    ]);
    const now = nowIso();
    run(
      db,
      "UPDATE deal_negotiations SET status = 'cancelled', last_actor_id = ?, updated_at = ?, closed_at = ? WHERE id = ?",
      [userId, now, now, negotiationId],
    );
    if (negotiation.conversation_id) {
      appendSystemMessage(db, negotiation.conversation_id, userId, "Negocjacja została anulowana.");
    }
    createNotification(db, {
      userId: otherParty(negotiation, userId),
      type: "deal_cancelled",
      title: "Negocjacja anulowana",
      body: "Druga strona anulowała negocjacje cenowe.",
      link: `/panel/deal/${negotiationId}`,
    });
    return { ok: true, data: { status: "cancelled" } };
  });
}

export interface CounterDealInput {
  negotiationId: number;
  userId: number;
  amount: number;
  message?: string;
  expiresInHours?: number;
}

export function counterDeal(
  db: DatabaseSync,
  input: CounterDealInput,
): DealResult<{ offerId: number }> {
  expireDealNegotiations(db);
  const negotiation = loadNegotiation(db, input.negotiationId);
  if (!negotiation) return { ok: false, error: "Nie znaleziono negocjacji." };
  if (!isParticipant(negotiation, input.userId)) return { ok: false, error: "Brak uprawnień." };
  if (!["sent", "viewed", "countered"].includes(negotiation.status)) {
    return { ok: false, error: "Ta negocjacja nie jest już aktywna." };
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > 10_000_000) {
    return { ok: false, error: "Podaj prawidłową kwotę kontroferty." };
  }
  if (input.userId === negotiation.buyer_id && negotiation.deal_min_price && input.amount < negotiation.deal_min_price) {
    return {
      ok: false,
      error: "Ta kwota jest zbyt niska, aby sprzedawca mógł ją rozpatrzyć.",
      code: "below_minimum",
    };
  }
  if (input.message && input.message.length > 1000) {
    return { ok: false, error: "Wiadomość może mieć maksymalnie 1000 znaków." };
  }
  const latest = latestPendingOffer(db, input.negotiationId);
  if (latest && latest.sender_id === input.userId) {
    return { ok: false, error: MESSAGES.awaitingResponse };
  }

  const expiresInHours = Math.min(168, Math.max(6, Math.round(input.expiresInHours || 72)));
  const expiresAt = addHours(expiresInHours);

  return transaction(db, () => {
    run(db, "UPDATE deal_offers SET status = 'superseded' WHERE negotiation_id = ? AND status = 'pending'", [
      input.negotiationId,
    ]);
    const offer = run(
      db,
      `INSERT INTO deal_offers (negotiation_id, sender_id, amount, message, kind, status, expires_at, created_at)
       VALUES (?, ?, ?, ?, 'counter', 'pending', ?, ?)`,
      [
        input.negotiationId,
        input.userId,
        input.amount,
        input.message?.trim() || null,
        expiresAt,
        nowIso(),
      ],
    );
    run(
      db,
      `UPDATE deal_negotiations
       SET status = 'countered', current_offer_amount = ?, last_actor_id = ?, expires_at = ?, updated_at = ?
       WHERE id = ?`,
      [input.amount, input.userId, expiresAt, nowIso(), input.negotiationId],
    );
    if (negotiation.conversation_id) {
      appendSystemMessage(
        db,
        negotiation.conversation_id,
        input.userId,
        `Kontroferta Brykado Deal: ${formatPrice(input.amount)}${input.message ? `\n\n${input.message.trim()}` : ""}`,
      );
    }
    createNotification(db, {
      userId: otherParty(negotiation, input.userId),
      type: "deal_counter",
      title: "Nowa kontroferta",
      body: `Druga strona zaproponowała ${formatPrice(input.amount)}. Sprawdź warunki w panelu Deal.`,
      link: `/panel/deal/${input.negotiationId}`,
    });
    return { ok: true, data: { offerId: offer.lastInsertRowid } };
  });
}

export function closeDeal(
  db: DatabaseSync,
  negotiationId: number,
  userId: number,
): DealResult<{ status: string }> {
  const negotiation = loadNegotiation(db, negotiationId);
  if (!negotiation) return { ok: false, error: "Nie znaleziono negocjacji." };
  if (!isParticipant(negotiation, userId)) return { ok: false, error: "Brak uprawnień." };
  if (negotiation.status !== "accepted") {
    return { ok: false, error: "Zamknąć można tylko zaakceptowaną negocjację." };
  }
  const now = nowIso();
  run(
    db,
    "UPDATE deal_negotiations SET status = 'closed', updated_at = ?, closed_at = ? WHERE id = ?",
    [now, now, negotiationId],
  );
  return { ok: true, data: { status: "closed" } };
}

export function getActiveDealForBuyer(
  db: DatabaseSync,
  listingId: number,
  buyerId: number,
): { id: number; status: string } | undefined {
  return get(
    db,
    `SELECT id, status FROM deal_negotiations
     WHERE listing_id = ? AND buyer_id = ? AND status IN ('sent', 'viewed', 'countered')
     ORDER BY updated_at DESC LIMIT 1`,
    [listingId, buyerId],
  );
}

export function getDealNegotiationWithAccess(
  db: DatabaseSync,
  negotiationId: number,
  userId: number,
): NegotiationForAction | undefined {
  const negotiation = loadNegotiation(db, negotiationId);
  if (!negotiation || !isParticipant(negotiation, userId)) return undefined;
  return negotiation;
}
