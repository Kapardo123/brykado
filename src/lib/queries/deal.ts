import { getDb } from "@/lib/db";
import { all, get } from "@/lib/db/helpers";
import { expireDealNegotiations, markDealViewed } from "@/lib/services/deal";
import type { DealNegotiation, DealOffer, Listing, User } from "@/lib/types";

const DEAL_SELECT = `
  SELECT n.*,
    l.brand AS listing_brand,
    l.model AS listing_model,
    l.version AS listing_version,
    l.year AS listing_year,
    l.price AS listing_price,
    l.slug AS listing_slug,
    (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS listing_image,
    buyer.display_name AS buyer_name,
    seller.display_name AS seller_name,
    CASE WHEN n.buyer_id = ? THEN seller.display_name ELSE buyer.display_name END AS other_user_name
  FROM deal_negotiations n
  JOIN vehicle_listings l ON l.id = n.listing_id
  JOIN users buyer ON buyer.id = n.buyer_id
  JOIN users seller ON seller.id = n.seller_id
`;

export function getDealsForUser(
  userId: number,
  direction: "all" | "incoming" | "outgoing" = "all",
): DealNegotiation[] {
  const db = getDb();
  expireDealNegotiations(db);
  const condition =
    direction === "incoming"
      ? "n.seller_id = ?"
      : direction === "outgoing"
        ? "n.buyer_id = ?"
        : "(n.buyer_id = ? OR n.seller_id = ?)";
  const params =
    direction === "all" ? [userId, userId, userId] : [userId, userId];
  return all<DealNegotiation>(
    db,
    `${DEAL_SELECT}
     WHERE ${condition}
     ORDER BY CASE n.status
       WHEN 'countered' THEN 0 WHEN 'viewed' THEN 1 WHEN 'sent' THEN 2
       WHEN 'accepted' THEN 3 ELSE 4 END,
       n.updated_at DESC`,
    params,
  );
}

export interface DealDetails {
  negotiation: DealNegotiation;
  offers: DealOffer[];
  listing: Listing;
  buyer: User;
  seller: User;
}

export function getDealDetails(
  negotiationId: number,
  userId: number,
  options: { markViewed?: boolean } = {},
): DealDetails | null {
  const db = getDb();
  expireDealNegotiations(db);
  const negotiation = get<DealNegotiation>(
    db,
    `${DEAL_SELECT} WHERE n.id = ? AND (n.buyer_id = ? OR n.seller_id = ?)`,
    [userId, negotiationId, userId, userId],
  );
  if (!negotiation) return null;
  if (options.markViewed) {
    markDealViewed(db, negotiationId, userId);
    negotiation.status = negotiation.seller_id === userId && negotiation.status === "sent" ? "viewed" : negotiation.status;
  }
  const offers = all<DealOffer>(
    db,
    `SELECT o.*, u.display_name AS sender_name,
       CASE WHEN o.sender_id = ? THEN 1 ELSE 0 END AS is_mine
     FROM deal_offers o
     JOIN users u ON u.id = o.sender_id
     WHERE o.negotiation_id = ?
     ORDER BY o.created_at ASC, o.id ASC`,
    [userId, negotiationId],
  );
  const listing = get<Listing>(
    db,
    `SELECT l.*,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
     FROM vehicle_listings l WHERE l.id = ?`,
    [negotiation.listing_id],
  );
  const buyer = get<User>(db, "SELECT * FROM users WHERE id = ?", [negotiation.buyer_id]);
  const seller = get<User>(db, "SELECT * FROM users WHERE id = ?", [negotiation.seller_id]);
  if (!listing || !buyer || !seller) return null;
  return { negotiation, offers, listing, buyer, seller };
}

export function countActiveDeals(userId: number): number {
  const db = getDb();
  expireDealNegotiations(db);
  return (
    get<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM deal_negotiations
       WHERE (buyer_id = ? OR seller_id = ?) AND status IN ('sent', 'viewed', 'countered')`,
      [userId, userId],
    )?.count ?? 0
  );
}

export function countIncomingDeals(userId: number): number {
  const db = getDb();
  expireDealNegotiations(db);
  return (
    get<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM deal_negotiations
       WHERE seller_id = ? AND status IN ('sent', 'viewed', 'countered')`,
      [userId],
    )?.count ?? 0
  );
}

export function countDealsAwaitingUser(userId: number): number {
  const db = getDb();
  expireDealNegotiations(db);
  return (
    get<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM deal_negotiations
       WHERE (buyer_id = ? OR seller_id = ?)
         AND status IN ('sent', 'viewed', 'countered')
         AND COALESCE(last_actor_id, 0) <> ?`,
      [userId, userId, userId],
    )?.count ?? 0
  );
}

export function getPendingDealOfferForListing(
  listingId: number,
  userId: number,
): { negotiation_id: number; amount: number } | undefined {
  return get(
    getDb(),
    `SELECT o.negotiation_id, o.amount
     FROM deal_offers o
     JOIN deal_negotiations n ON n.id = o.negotiation_id
     WHERE n.listing_id = ? AND n.buyer_id = ? AND o.status = 'pending'
       AND n.status IN ('sent', 'viewed', 'countered')
     ORDER BY o.created_at DESC LIMIT 1`,
    [listingId, userId],
  );
}
