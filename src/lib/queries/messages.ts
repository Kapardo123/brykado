import { getDb } from "@/lib/db";
import { all, get } from "@/lib/db/helpers";
import { markConversationRead } from "@/lib/services/messages";
import type { Conversation, Listing, Message, User } from "@/lib/types";

export function getConversationsForUser(userId: number): Conversation[] {
  return all<Conversation>(
    getDb(),
    `SELECT c.*,
       l.brand AS listing_brand,
       l.model AS listing_model,
       l.slug AS listing_slug,
       l.price AS listing_price,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS listing_image,
       CASE WHEN c.buyer_id = ? THEN seller.display_name ELSE buyer.display_name END AS other_user_name,
       CASE WHEN c.buyer_id = ? THEN c.seller_id ELSE c.buyer_id END AS other_user_id,
       (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message,
       (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message_at,
       (SELECT sender_id FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_sender_id,
       (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread_count
     FROM conversations c
     JOIN vehicle_listings l ON l.id = c.listing_id
     JOIN users buyer ON buyer.id = c.buyer_id
     JOIN users seller ON seller.id = c.seller_id
     WHERE c.buyer_id = ? OR c.seller_id = ?
     ORDER BY c.updated_at DESC`,
    [userId, userId, userId, userId, userId],
  );
}

export interface ConversationDetails {
  conversation: Conversation;
  listing: Listing;
  messages: Message[];
  buyer: User;
  seller: User;
  otherUser: User;
  isBlocked: boolean;
}

export function getConversationDetails(
  conversationId: number,
  userId: number,
  options: { markRead?: boolean } = {},
): ConversationDetails | null {
  const db = getDb();
  const conversation = get<Conversation>(
    db,
    `SELECT c.*,
       CASE WHEN c.buyer_id = ? THEN c.seller_id ELSE c.buyer_id END AS other_user_id
     FROM conversations c
     WHERE c.id = ? AND (c.buyer_id = ? OR c.seller_id = ?)`,
    [userId, conversationId, userId, userId],
  );
  if (!conversation) return null;
  if (options.markRead) markConversationRead(db, conversationId, userId);
  const listing = get<Listing>(
    db,
    `SELECT l.*,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
     FROM vehicle_listings l WHERE l.id = ?`,
    [conversation.listing_id],
  );
  const buyer = get<User>(db, "SELECT * FROM users WHERE id = ?", [conversation.buyer_id]);
  const seller = get<User>(db, "SELECT * FROM users WHERE id = ?", [conversation.seller_id]);
  if (!listing || !buyer || !seller) return null;
  const messages = all<Message>(
    db,
    `SELECT m.*, u.display_name AS sender_name
     FROM messages m JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = ?
     ORDER BY m.created_at ASC, m.id ASC`,
    [conversationId],
  );
  const otherUser = buyer.id === userId ? seller : buyer;
  const isBlocked = Boolean(
    get(
      db,
      "SELECT 1 AS found FROM blocked_users WHERE user_id = ? AND blocked_user_id = ?",
      [userId, otherUser.id],
    ),
  );
  return { conversation, listing, messages, buyer, seller, otherUser, isBlocked };
}

export function countUnreadMessages(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      `SELECT COUNT(*) AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE (c.buyer_id = ? OR c.seller_id = ?) AND m.sender_id <> ? AND m.read_at IS NULL`,
      [userId, userId, userId],
    )?.count ?? 0
  );
}

export function countConversations(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      "SELECT COUNT(*) AS count FROM conversations WHERE buyer_id = ? OR seller_id = ?",
      [userId, userId],
    )?.count ?? 0
  );
}

/** Negocjacja Deal i propozycja Swap powiązane z rozmową (jeśli istnieją). */
export function getConversationLinks(conversationId: number): { dealId: number | null; swapId: number | null } {
  const db = getDb();
  const deal = get<{ id: number }>(
    db,
    "SELECT id FROM deal_negotiations WHERE conversation_id = ? ORDER BY updated_at DESC LIMIT 1",
    [conversationId],
  );
  const swap = get<{ id: number }>(
    db,
    "SELECT id FROM swap_proposals WHERE conversation_id = ? ORDER BY updated_at DESC LIMIT 1",
    [conversationId],
  );
  return { dealId: deal?.id ?? null, swapId: swap?.id ?? null };
}
