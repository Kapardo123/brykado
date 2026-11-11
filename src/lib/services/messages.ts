import { MESSAGES } from "@/lib/messages";
import type { DatabaseSync } from "node:sqlite";
import { get, nowIso, run } from "@/lib/db/helpers";
import { createNotification } from "@/lib/services/notifications";

export type MessageResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function isBlockedEitherWay(db: DatabaseSync, a: number, b: number): boolean {
  return Boolean(
    get(
      db,
      `SELECT 1 AS found FROM blocked_users
       WHERE (user_id = ? AND blocked_user_id = ?) OR (user_id = ? AND blocked_user_id = ?)`,
      [a, b, b, a],
    ),
  );
}

export function getConversationWithAccess(
  db: DatabaseSync,
  conversationId: number,
  userId: number,
): { id: number; listing_id: number; buyer_id: number; seller_id: number } | undefined {
  return get(
    db,
    `SELECT id, listing_id, buyer_id, seller_id FROM conversations
     WHERE id = ? AND (buyer_id = ? OR seller_id = ?)`,
    [conversationId, userId, userId],
  );
}

export function sendMessage(
  db: DatabaseSync,
  conversationId: number,
  senderId: number,
  body: string,
): MessageResult<{ id: number }> {
  const trimmed = body.trim();
  if (!trimmed) return { ok: false, error: "Wiadomość nie może być pusta." };
  if (trimmed.length > 4000) return { ok: false, error: "Wiadomość może mieć maksymalnie 4000 znaków." };
  const conversation = getConversationWithAccess(db, conversationId, senderId);
  if (!conversation) return { ok: false, error: "Nie masz dostępu do tej rozmowy." };
  const recipientId = conversation.buyer_id === senderId ? conversation.seller_id : conversation.buyer_id;
  if (isBlockedEitherWay(db, senderId, recipientId)) {
    return { ok: false, error: "Nie możesz wysłać wiadomości do tego użytkownika." };
  }
  const message = run(
    db,
    "INSERT INTO messages (conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)",
    [conversationId, senderId, trimmed, nowIso()],
  );
  run(db, "UPDATE conversations SET updated_at = ? WHERE id = ?", [nowIso(), conversationId]);
  const sender = get<{ display_name: string }>(db, "SELECT display_name FROM users WHERE id = ?", [
    senderId,
  ]);
  createNotification(db, {
    userId: recipientId,
    type: "message",
    title: "Nowa wiadomość w BRYKADO",
    body: `${sender?.display_name || "Użytkownik"} wysłał nową wiadomość.`,
    link: `/panel/wiadomosci/${conversationId}`,
  });
  return { ok: true, data: { id: message.lastInsertRowid } };
}

export function markConversationRead(
  db: DatabaseSync,
  conversationId: number,
  userId: number,
): void {
  const conversation = getConversationWithAccess(db, conversationId, userId);
  if (!conversation) return;
  run(
    db,
    "UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL",
    [nowIso(), conversationId, userId],
  );
}

export function ensureConversationForListing(
  db: DatabaseSync,
  listingId: number,
  buyerId: number,
): MessageResult<{ conversationId: number }> {
  const listing = get<{ id: number; seller_id: number; status: string; brand: string; model: string }>(
    db,
    "SELECT id, seller_id, status, brand, model FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!listing) return { ok: false, error: "Nie znaleziono ogłoszenia." };
  if (listing.status !== "active") return { ok: false, error: "To ogłoszenie nie jest już aktywne." };
  if (listing.seller_id === buyerId) {
    return { ok: false, error: "Nie możesz rozpocząć rozmowy z samym sobą." };
  }
  if (isBlockedEitherWay(db, listing.seller_id, buyerId)) {
    return { ok: false, error: MESSAGES.contactBlocked };
  }
  const existing = get<{ id: number }>(
    db,
    "SELECT id FROM conversations WHERE listing_id = ? AND buyer_id = ? AND seller_id = ?",
    [listingId, buyerId, listing.seller_id],
  );
  if (existing) return { ok: true, data: { conversationId: existing.id } };
  const conversation = run(
    db,
    "INSERT INTO conversations (listing_id, buyer_id, seller_id, subject) VALUES (?, ?, ?, ?)",
    [listingId, buyerId, listing.seller_id, `${listing.brand} ${listing.model}`],
  );
  return { ok: true, data: { conversationId: conversation.lastInsertRowid } };
}

export function blockUser(db: DatabaseSync, userId: number, blockedUserId: number): void {
  if (userId === blockedUserId) return;
  run(
    db,
    "INSERT OR IGNORE INTO blocked_users (user_id, blocked_user_id) VALUES (?, ?)",
    [userId, blockedUserId],
  );
}

export function unblockUser(db: DatabaseSync, userId: number, blockedUserId: number): void {
  run(db, "DELETE FROM blocked_users WHERE user_id = ? AND blocked_user_id = ?", [
    userId,
    blockedUserId,
  ]);
}

export function isUserBlocked(db: DatabaseSync, userId: number, blockedUserId: number): boolean {
  return Boolean(
    get(db, "SELECT 1 AS found FROM blocked_users WHERE user_id = ? AND blocked_user_id = ?", [
      userId,
      blockedUserId,
    ]),
  );
}
