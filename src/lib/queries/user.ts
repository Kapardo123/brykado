import { getDb } from "@/lib/db";
import { all, get, nowIso, run } from "@/lib/db/helpers";
import { countActiveDeals } from "@/lib/queries/deal";
import { countIncomingSwaps } from "@/lib/queries/swap";
import { countUnreadMessages } from "@/lib/queries/messages";
import type {
  Listing,
  Notification,
  SavedSearch,
  User,
  UserStats,
} from "@/lib/types";

export function getUserStats(userId: number): UserStats {
  const db = getDb();
  const listings = get<{ active_count: number; total_views: number }>(
    db,
    `SELECT
       COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active_count,
       COALESCE(SUM(views), 0) AS total_views
     FROM vehicle_listings WHERE seller_id = ?`,
    [userId],
  );
  const conversations = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM conversations WHERE buyer_id = ? OR seller_id = ?",
    [userId, userId],
  );
  const proof = get<{ average: number | null }>(
    db,
    `SELECT AVG(pc.completeness) AS average
     FROM proof_checklists pc
     JOIN vehicle_listings l ON l.id = pc.listing_id
     WHERE l.seller_id = ?`,
    [userId],
  );
  const notifications = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL",
    [userId],
  );
  return {
    active_listings: listings?.active_count ?? 0,
    total_views: listings?.total_views ?? 0,
    conversations: conversations?.count ?? 0,
    active_deals: countActiveDeals(userId),
    incoming_swaps: countIncomingSwaps(userId),
    average_proof: proof?.average == null ? null : Math.round(proof.average),
    unread_messages: countUnreadMessages(userId),
    unread_notifications: notifications?.count ?? 0,
  };
}

export function getNotifications(userId: number, limit = 50): Notification[] {
  return all<Notification>(
    getDb(),
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    [userId, limit],
  );
}

export function countUnreadNotifications(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL",
      [userId],
    )?.count ?? 0
  );
}

export function markNotificationRead(userId: number, notificationId: number): void {
  run(
    getDb(),
    "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL",
    [nowIso(), notificationId, userId],
  );
}

export function markAllNotificationsRead(userId: number): void {
  run(getDb(), "UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [
    nowIso(),
    userId,
  ]);
}

export function getSavedSearches(userId: number): SavedSearch[] {
  return all<SavedSearch>(
    getDb(),
    "SELECT * FROM saved_searches WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
  );
}

export function getSavedSearch(userId: number, id: number): SavedSearch | undefined {
  return get<SavedSearch>(getDb(), "SELECT * FROM saved_searches WHERE id = ? AND user_id = ?", [
    id,
    userId,
  ]);
}

export function getRecentlyViewedListings(userId: number, limit = 4): Listing[] {
  return all<Listing>(
    getDb(),
    `SELECT DISTINCT l.*,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
     FROM analytics_events e
     JOIN vehicle_listings l ON l.id = e.listing_id
     WHERE e.user_id = ? AND e.event_type = 'listing_view' AND l.status = 'active'
     ORDER BY e.created_at DESC
     LIMIT ?`,
    [userId, limit],
  );
}

export function getBlockedUsers(userId: number): User[] {
  return all<User>(
    getDb(),
    `SELECT u.* FROM blocked_users b JOIN users u ON u.id = b.blocked_user_id
     WHERE b.user_id = ? ORDER BY b.created_at DESC`,
    [userId],
  );
}

export function updateNotificationPreferences(
  userId: number,
  values: {
    notifyMessages: boolean;
    notifyDeals: boolean;
    notifySwaps: boolean;
    notifySavedSearches: boolean;
    marketingConsent: boolean;
  },
): void {
  const db = getDb();
  run(
    db,
    `INSERT INTO user_profiles
      (user_id, notify_messages, notify_deals, notify_swaps, notify_saved_searches, marketing_consent, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       notify_messages = excluded.notify_messages,
       notify_deals = excluded.notify_deals,
       notify_swaps = excluded.notify_swaps,
       notify_saved_searches = excluded.notify_saved_searches,
       marketing_consent = excluded.marketing_consent,
       updated_at = excluded.updated_at`,
    [
      userId,
      values.notifyMessages ? 1 : 0,
      values.notifyDeals ? 1 : 0,
      values.notifySwaps ? 1 : 0,
      values.notifySavedSearches ? 1 : 0,
      values.marketingConsent ? 1 : 0,
      nowIso(),
    ],
  );
}

export function getSellerPerformance(listingIds: number[]): Array<{
  listing_id: number;
  views: number;
  conversations: number;
  favorites: number;
}> {
  if (!listingIds.length) return [];
  const placeholders = listingIds.map(() => "?").join(",");
  return all(
    getDb(),
    `SELECT l.id AS listing_id, l.views,
       (SELECT COUNT(*) FROM conversations c WHERE c.listing_id = l.id) AS conversations,
       (SELECT COUNT(*) FROM favorites f WHERE f.listing_id = l.id) AS favorites
     FROM vehicle_listings l
     WHERE l.id IN (${placeholders})`,
    listingIds,
  );
}
