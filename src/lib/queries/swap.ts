import { getDb } from "@/lib/db";
import { all, get } from "@/lib/db/helpers";
import { findSwapMatchesForListing, markSwapViewed, getSwapPreference } from "@/lib/services/swap";
import type { Listing, SwapCounteroffer, SwapMatch, SwapPreference, SwapProposal } from "@/lib/types";

const SWAP_SELECT = `
  SELECT p.*,
    initiator.display_name AS initiator_name,
    receiver.display_name AS receiver_name,
    il.brand AS initiator_brand,
    il.model AS initiator_model,
    il.version AS initiator_version,
    il.year AS initiator_year,
    il.price AS initiator_price,
    il.slug AS initiator_slug,
    (SELECT url FROM vehicle_media m WHERE m.listing_id = il.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS initiator_image,
    rl.brand AS receiver_brand,
    rl.model AS receiver_model,
    rl.version AS receiver_version,
    rl.year AS receiver_year,
    rl.price AS receiver_price,
    rl.slug AS receiver_slug,
    (SELECT url FROM vehicle_media m WHERE m.listing_id = rl.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS receiver_image,
    COALESCE(
      (SELECT c.sender_id FROM swap_counteroffers c WHERE c.proposal_id = p.id ORDER BY c.created_at DESC, c.id DESC LIMIT 1),
      p.initiator_id
    ) AS last_actor_id
  FROM swap_proposals p
  JOIN users initiator ON initiator.id = p.initiator_id
  JOIN users receiver ON receiver.id = p.receiver_id
  JOIN vehicle_listings il ON il.id = p.initiator_listing_id
  JOIN vehicle_listings rl ON rl.id = p.receiver_listing_id
`;

export function getSwapProposalsForUser(userId: number): SwapProposal[] {
  return all<SwapProposal>(
    getDb(),
    `${SWAP_SELECT}
     WHERE p.initiator_id = ? OR p.receiver_id = ?
     ORDER BY CASE p.status
       WHEN 'countered' THEN 0 WHEN 'sent' THEN 1 WHEN 'viewed' THEN 2
       WHEN 'accepted' THEN 3 ELSE 4 END,
       p.updated_at DESC`,
    [userId, userId],
  );
}

export interface SwapDetails {
  proposal: SwapProposal;
  initiatorListing: Listing;
  receiverListing: Listing;
  counteroffers: SwapCounteroffer[];
  initiatorPref: SwapPreference | null;
  receiverPref: SwapPreference | null;
}

export function getSwapDetails(
  proposalId: number,
  userId: number,
  options: { markViewed?: boolean } = {},
): SwapDetails | null {
  const db = getDb();
  if (options.markViewed) markSwapViewed(db, proposalId, userId);
  const proposal = get<SwapProposal>(
    db,
    `${SWAP_SELECT} WHERE p.id = ? AND (p.initiator_id = ? OR p.receiver_id = ?)`,
    [proposalId, userId, userId],
  );
  if (!proposal) return null;
  const initiatorListing = get<Listing>(
    db,
    `SELECT l.*, (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image,
       (SELECT phone FROM users u WHERE u.id = l.seller_id) AS seller_phone
     FROM vehicle_listings l WHERE l.id = ?`,
    [proposal.initiator_listing_id],
  );
  const receiverListing = get<Listing>(
    db,
    `SELECT l.*, (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image,
       (SELECT phone FROM users u WHERE u.id = l.seller_id) AS seller_phone
     FROM vehicle_listings l WHERE l.id = ?`,
    [proposal.receiver_listing_id],
  );
  if (!initiatorListing || !receiverListing) return null;
  const counteroffers = all<SwapCounteroffer>(
    db,
    `SELECT c.*, u.display_name AS sender_name
     FROM swap_counteroffers c
     JOIN users u ON u.id = c.sender_id
     WHERE c.proposal_id = ?
     ORDER BY c.created_at ASC, c.id ASC`,
    [proposalId],
  );
  return {
    proposal,
    initiatorListing,
    receiverListing,
    counteroffers,
    initiatorPref: getSwapPreference(db, initiatorListing.id) || null,
    receiverPref: getSwapPreference(db, receiverListing.id) || null,
  };
}

export function getMySwapListings(userId: number): Listing[] {
  return all<Listing>(
    getDb(),
    `SELECT l.*,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
     FROM vehicle_listings l
     WHERE l.seller_id = ? AND l.status = 'active' AND l.swap_available = 1
     ORDER BY l.updated_at DESC`,
    [userId],
  );
}

export function getSwapMatchesForUser(userId: number): Array<{
  myListing: Listing;
  matches: SwapMatch[];
}> {
  const db = getDb();
  const myListings = getMySwapListings(userId);
  return myListings.map((listing) => ({
    myListing: listing,
    matches: findSwapMatchesForListing(db, listing, 4),
  }));
}

export function getSwapMatchesForListing(
  listingId: number,
  userId: number,
  limit = 12,
): { myListing: Listing; matches: SwapMatch[] } | null {
  const db = getDb();
  const listing = get<Listing>(
    db,
    `SELECT l.*,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
     FROM vehicle_listings l
     WHERE l.id = ? AND l.seller_id = ?`,
    [listingId, userId],
  );
  if (!listing) return null;
  return { myListing: listing, matches: findSwapMatchesForListing(db, listing, limit) };
}

export function countIncomingSwaps(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      `SELECT COUNT(*) AS count FROM swap_proposals
       WHERE receiver_id = ? AND status IN ('sent', 'viewed', 'countered')`,
      [userId],
    )?.count ?? 0
  );
}

export function countSwapsAwaitingUser(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      `SELECT COUNT(*) AS count FROM swap_proposals p
       WHERE p.receiver_id = ? AND p.status IN ('sent', 'viewed', 'countered')
         AND COALESCE(
           (SELECT c.sender_id FROM swap_counteroffers c WHERE c.proposal_id = p.id ORDER BY c.created_at DESC, c.id DESC LIMIT 1),
           p.initiator_id
         ) <> ?`,
      [userId, userId],
    )?.count ?? 0
  );
}

export function countActiveSwaps(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      `SELECT COUNT(*) AS count FROM swap_proposals
       WHERE (initiator_id = ? OR receiver_id = ?) AND status IN ('sent', 'viewed', 'countered', 'accepted')`,
      [userId, userId],
    )?.count ?? 0
  );
}

export function getSwapProposalsForListingTarget(
  listingId: number,
  userId: number,
): SwapProposal[] {
  return all<SwapProposal>(
    getDb(),
    `${SWAP_SELECT}
     WHERE (p.initiator_listing_id = ? OR p.receiver_listing_id = ?)
       AND (p.initiator_id = ? OR p.receiver_id = ?)
     ORDER BY p.updated_at DESC`,
    [listingId, listingId, userId, userId],
  );
}
