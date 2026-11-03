import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { get } from "../src/lib/db/helpers";
import {
  blockUser,
  ensureConversationForListing,
  sendMessage,
} from "../src/lib/services/messages";
import { newTestDb, listingByBrand, userByEmail } from "./helpers";

let db: DatabaseSync;

beforeEach(() => {
  db = newTestDb();
});

test("prywatna rozmowa jest dostępna tylko dla jej uczestników", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const outsider = userByEmail(db, "salon@prestige.pl");
  const conversation = ensureConversationForListing(db, listing.id, buyer.id);
  assert.equal(conversation.ok, true);
  if (!conversation.ok) return;
  const sent = sendMessage(db, conversation.data.conversationId, buyer.id, "Czy auto jest dostępne?");
  assert.equal(sent.ok, true);
  const denied = sendMessage(
    db,
    conversation.data.conversationId,
    outsider.id,
    "Próbuję wejść do cudzej rozmowy",
  );
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.match(denied.error, /dostępu/i);
  const count = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?",
    [conversation.data.conversationId],
  );
  assert.equal(count?.count, 1);
});

test("zablokowany użytkownik nie może wysłać wiadomości", () => {
  const listing = listingByBrand(db, "Audi", "A5");
  const buyer = userByEmail(db, "ola@demo.brykado.pl");
  const conversation = ensureConversationForListing(db, listing.id, buyer.id);
  assert.equal(conversation.ok, true);
  if (!conversation.ok) return;
  blockUser(db, listing.seller_id, buyer.id);
  const sent = sendMessage(db, conversation.data.conversationId, buyer.id, "Czy mogę zapytać?");
  assert.equal(sent.ok, false);
  if (!sent.ok) assert.match(sent.error, /nie możesz/i);
});
