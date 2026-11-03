import type { DatabaseSync } from "node:sqlite";
import { run } from "@/lib/db/helpers";

export interface NotificationInput {
  userId: number;
  type: string;
  title: string;
  body: string;
  link?: string | null;
}

export function createNotification(db: DatabaseSync, input: NotificationInput): void {
  const prefs = db
    .prepare("SELECT notify_messages, notify_deals, notify_swaps, notify_saved_searches FROM user_profiles WHERE user_id = ?")
    .get(input.userId) as
    | {
        notify_messages: number;
        notify_deals: number;
        notify_swaps: number;
        notify_saved_searches: number;
      }
    | undefined;

  if (prefs) {
    if (input.type.startsWith("message") && prefs.notify_messages === 0) return;
    if (input.type.startsWith("deal") && prefs.notify_deals === 0) return;
    if (input.type.startsWith("swap") && prefs.notify_swaps === 0) return;
    if (input.type.startsWith("saved_search") && prefs.notify_saved_searches === 0) return;
  }

  run(
    db,
    "INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, ?, ?, ?, ?)",
    [input.userId, input.type, input.title, input.body, input.link || null],
  );
}

export function notifyParticipants(
  db: DatabaseSync,
  userIds: number[],
  input: Omit<NotificationInput, "userId">,
): void {
  for (const userId of new Set(userIds)) {
    createNotification(db, { ...input, userId });
  }
}
