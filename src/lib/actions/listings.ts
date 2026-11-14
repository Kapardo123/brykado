"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get, nowIso, run } from "@/lib/db/helpers";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { schemaForStatus, type ListingInput } from "@/lib/validation/listing";
import {
  changeListingStatus,
  cloneListing,
  createListing,
  deleteListing,
  updateListing,
} from "@/lib/services/listings";
import { deleteStoredUploadIfUnreferenced } from "@/lib/uploads";
import type { ActionState } from "@/lib/action-types";

/**
 * Zapis wersji roboczej aktywnego ogłoszenia nie może go zdegradować do draftu.
 * „Zapisz zmiany" ma zachować status, a ukrywanie oferty jest osobną akcją w panelu.
 */
function resolveRequestedStatus(
  db: ReturnType<typeof getDb>,
  userId: number,
  listingId: number | undefined,
  payload: unknown,
): { status: "draft" | "active"; error?: string } {
  const raw =
    typeof payload === "object" && payload !== null
      ? (payload as { status?: unknown }).status
      : undefined;
  const requested = raw === "draft" ? "draft" : "active";
  if (!listingId) return { status: requested };
  const existing = get<{ seller_id: number; status: string }>(
    db,
    "SELECT seller_id, status FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!existing || existing.seller_id !== userId) {
    return { status: requested, error: "Nie masz uprawnień do edycji tego ogłoszenia." };
  }
  if (requested === "draft" && existing.status === "active") return { status: "active" };
  return { status: requested };
}

function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export async function saveListingAction(payload: {
  listingId?: number;
  data: unknown;
}): Promise<ActionState> {
  const user = await requireUser("/wystaw");
  const db = getDb();
  let listingId = payload.listingId;
  const resolved = resolveRequestedStatus(db, user.id, listingId, payload.data);
  if (resolved.error) return { error: resolved.error };

  const requested = (payload.data as { status?: unknown } | null)?.status === "active" ? "active" : "draft";
  const parsed = schemaForStatus(requested).safeParse(payload.data);
  if (!parsed.success) {
    return {
      error: "Popraw błędy w formularzu.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }
  const data = parsed.data as ListingInput;
  data.status = resolved.status;

  if (!listingId) {
    const rate = consumeRateLimit("listing-create", String(user.id), 30, 24 * 60 * 60);
    if (!rate.allowed) {
      return { error: "Dzienny limit tworzenia ogłoszeń został osiągnięty. Spróbuj jutro." };
    }
  }

  let savedFiles: string[] = [];
  if (listingId) {
    const result = updateListing(db, user.id, listingId, data);
    if (!result.ok) return { error: result.error };
    savedFiles = result.data.filesToDelete;
  } else {
    const result = createListing(db, user.id, data);
    if (!result.ok) return { error: result.error };
    listingId = result.data.listingId;
  }

  for (const key of savedFiles) {
    await deleteStoredUploadIfUnreferenced(key);
  }

  revalidatePath("/");
  revalidatePath("/samochody");
  revalidatePath("/panel");
  revalidatePath("/panel/ogloszenia");
  revalidatePath(`/panel/ogloszenia/${listingId}/edytuj`);
  revalidatePath("/panel/proof");

  if (data.status === "draft") {
    redirect(`/panel/ogloszenia/${listingId}/edytuj?zapisano=1`);
  }
  redirect("/panel/ogloszenia?zapisano=1");
}

export async function changeListingStatusAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/ogloszenia");
  const listingId = Number(formData.get("listingId"));
  const status = String(formData.get("status") || "");
  if (!Number.isInteger(listingId) || !["active", "hidden", "sold", "draft"].includes(status)) {
    redirect("/panel/ogloszenia?blad=parametry");
  }
  const result = changeListingStatus(
    getDb(),
    user.id,
    listingId,
    status as "active" | "hidden" | "sold" | "draft",
  );
  revalidatePath("/panel/ogloszenia");
  revalidatePath("/samochody");
  revalidatePath("/");
  if (!result.ok) redirect(`/panel/ogloszenia?blad=${encodeURIComponent(result.error)}`);
  redirect(`/panel/ogloszenia?zmieniono=${status}`);
}

export async function deleteListingAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/ogloszenia");
  const listingId = Number(formData.get("listingId"));
  if (!Number.isInteger(listingId)) redirect("/panel/ogloszenia?blad=parametry");
  const result = deleteListing(getDb(), user.id, listingId);
  if (!result.ok) redirect(`/panel/ogloszenia?blad=${encodeURIComponent(result.error)}`);
  for (const key of result.data.filesToDelete) {
    await deleteStoredUploadIfUnreferenced(key);
  }
  revalidatePath("/panel/ogloszenia");
  revalidatePath("/samochody");
  revalidatePath("/");
  redirect("/panel/ogloszenia?usunieto=1");
}

export async function cloneListingAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/ogloszenia");
  const listingId = Number(formData.get("listingId"));
  if (!Number.isInteger(listingId)) redirect("/panel/ogloszenia?blad=parametry");
  const result = cloneListing(getDb(), user.id, listingId);
  if (!result.ok) redirect(`/panel/ogloszenia?blad=${encodeURIComponent(result.error)}`);
  revalidatePath("/panel/ogloszenia");
  redirect(`/panel/ogloszenia/${result.data.listingId}/edytuj?skopiowano=1`);
}

export async function toggleFavoriteAction(
  listingId: number,
): Promise<{ ok: boolean; favorite?: boolean; error?: string; requiresAuth?: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true, error: "Zaloguj się, aby zapisać ogłoszenie." };
  if (!Number.isInteger(listingId)) return { ok: false, error: "Nieprawidłowe ogłoszenie." };
  const db = getDb();
  const listing = get<{ seller_id: number; status: string }>(
    db,
    "SELECT seller_id, status FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!listing || !["active", "sold"].includes(listing.status)) {
    return { ok: false, error: "To ogłoszenie nie jest dostępne." };
  }
  if (listing.seller_id === user.id) {
    return { ok: false, error: "Nie możesz zapisać własnego ogłoszenia." };
  }
  const exists = get(db, "SELECT 1 AS found FROM favorites WHERE user_id = ? AND listing_id = ?", [
    user.id,
    listingId,
  ]);
  if (exists) {
    run(db, "DELETE FROM favorites WHERE user_id = ? AND listing_id = ?", [user.id, listingId]);
  } else {
    run(db, "INSERT OR IGNORE INTO favorites (user_id, listing_id) VALUES (?, ?)", [
      user.id,
      listingId,
    ]);
    run(
      db,
      "INSERT INTO analytics_events (event_type, user_id, listing_id) VALUES ('favorite_added', ?, ?)",
      [user.id, listingId],
    );
  }
  revalidatePath("/panel/ulubione");
  return { ok: true, favorite: !exists };
}

export async function startConversationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Zaloguj się, aby napisać do sprzedającego.", redirectTo: "/logowanie" };
  }
  const listingId = Number(formData.get("listingId"));
  const message = String(formData.get("message") || "").trim();
  if (!Number.isInteger(listingId)) return { error: "Nieprawidłowe ogłoszenie." };
  if (message.length < 2) return { error: "Napisz krótką wiadomość." };
  if (message.length > 4000) return { error: "Wiadomość jest zbyt długa." };
  const rate = consumeRateLimit("message", String(user.id), 30, 60 * 60);
  if (!rate.allowed) return { error: "Wysłano zbyt wiele wiadomości. Spróbuj później." };

  const { ensureConversationForListing, sendMessage } = await import("@/lib/services/messages");
  const db = getDb();
  const conversation = ensureConversationForListing(db, listingId, user.id);
  if (!conversation.ok) return { error: conversation.error };
  const sent = sendMessage(db, conversation.data.conversationId, user.id, message);
  if (!sent.ok) return { error: sent.error };
  revalidatePath("/panel/wiadomosci");
  redirect(`/panel/wiadomosci/${conversation.data.conversationId}`);
}

const savedSearchSchema = z.object({
  name: z.string().trim().min(2, "Nazwa musi mieć co najmniej 2 znaki.").max(80),
  filters: z.record(z.string(), z.unknown()),
  notify: z.boolean().default(true),
});

export async function createSavedSearchAction(payload: {
  name: string;
  filters: Record<string, unknown>;
  notify: boolean;
}): Promise<ActionState & { savedSearchId?: number }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Zaloguj się, aby zapisać wyszukiwanie.", redirectTo: "/logowanie" };
  const parsed = savedSearchSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Nie udało się zapisać wyszukiwania." };
  }
  const rate = consumeRateLimit("saved-search", String(user.id), 30, 24 * 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele zapisanych wyszukiwań. Spróbuj później." };
  const json = JSON.stringify(parsed.data.filters);
  if (json.length > 8000) return { error: "Kryteria wyszukiwania są zbyt rozbudowane." };
  const db = getDb();
  const existing = get<{ id: number }>(
    db,
    "SELECT id FROM saved_searches WHERE user_id = ? AND query_json = ?",
    [user.id, json],
  );
  let id: number;
  if (existing) {
    id = existing.id;
    run(db, "UPDATE saved_searches SET name = ?, notify = ? WHERE id = ?", [
      parsed.data.name,
      parsed.data.notify ? 1 : 0,
      id,
    ]);
  } else {
    const inserted = run(
      db,
      "INSERT INTO saved_searches (user_id, name, query_json, notify, created_at) VALUES (?, ?, ?, ?, ?)",
      [user.id, parsed.data.name, json, parsed.data.notify ? 1 : 0, nowIso()],
    );
    id = inserted.lastInsertRowid;
  }
  revalidatePath("/panel/zapisane-wyszukiwania");
  return { success: "Wyszukiwanie zostało zapisane.", savedSearchId: id };
}

export async function deleteSavedSearchAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/zapisane-wyszukiwania");
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) {
    run(getDb(), "DELETE FROM saved_searches WHERE id = ? AND user_id = ?", [id, user.id]);
  }
  revalidatePath("/panel/zapisane-wyszukiwania");
  redirect("/panel/zapisane-wyszukiwania?usunieto=1");
}

export async function toggleSavedSearchNotifyAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/zapisane-wyszukiwania");
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) {
    run(
      getDb(),
      "UPDATE saved_searches SET notify = CASE WHEN notify = 1 THEN 0 ELSE 1 END WHERE id = ? AND user_id = ?",
      [id, user.id],
    );
  }
  revalidatePath("/panel/zapisane-wyszukiwania");
  redirect("/panel/zapisane-wyszukiwania?zmieniono=1");
}

export async function reportListingAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Zaloguj się, aby zgłosić ogłoszenie.", redirectTo: "/logowanie" };
  const listingId = Number(formData.get("listingId"));
  const reason = String(formData.get("reason") || "").trim();
  const description = String(formData.get("description") || "").trim();
  if (!Number.isInteger(listingId)) return { error: "Nieprawidłowe ogłoszenie." };
  if (!reason || reason.length > 80) return { error: "Wybierz powód zgłoszenia." };
  if (description.length < 10) return { error: "Opisz problem w co najmniej 10 znakach." };
  if (description.length > 2000) return { error: "Opis może mieć maksymalnie 2000 znaków." };
  const ip = await getClientIp();
  const rate = consumeRateLimit("report", `${user.id}:${ip}`, 8, 24 * 60 * 60);
  if (!rate.allowed) return { error: "Wysłano zbyt wiele zgłoszeń. Spróbuj później." };
  const db = getDb();
  const listing = get<{ seller_id: number }>(db, "SELECT seller_id FROM vehicle_listings WHERE id = ?", [
    listingId,
  ]);
  if (!listing) return { error: "Nie znaleziono ogłoszenia." };
  if (listing.seller_id === user.id) return { error: "Nie możesz zgłosić własnego ogłoszenia." };
  const duplicate = get(
    db,
    "SELECT id FROM reports WHERE reporter_id = ? AND listing_id = ? AND status IN ('open', 'in_review')",
    [user.id, listingId],
  );
  if (duplicate) return { success: "To ogłoszenie zostało już przez Ciebie zgłoszone. Moderator je sprawdzi." };
  run(
    db,
    `INSERT INTO reports (reporter_id, listing_id, reported_user_id, reason, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [user.id, listingId, listing.seller_id, reason, description, nowIso()],
  );
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all() as Array<{ id: number }>;
  for (const admin of admins) {
    run(
      db,
      "INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, 'report', 'Nowe zgłoszenie ogłoszenia', ?, '/panel/admin/zgloszenia')",
      [admin.id, description.slice(0, 200)],
    );
  }
  revalidatePath("/panel/admin/zgloszenia");
  return { success: "Zgłoszenie zostało przekazane do moderacji. Dziękujemy." };
}

export async function bulkListingAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/ogloszenia");
  const ids = formData
    .getAll("listingIds")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  const action = String(formData.get("action") || "");
  if (!ids.length || !["activate", "hide", "sold", "draft"].includes(action)) {
    redirect("/panel/ogloszenia?blad=Wybierz%20og%C5%82oszenia%20i%20operacj%C4%99");
  }
  const statusMap: Record<string, "active" | "hidden" | "sold" | "draft"> = {
    activate: "active",
    hide: "hidden",
    sold: "sold",
    draft: "draft",
  };
  let errors = 0;
  for (const id of ids.slice(0, 100)) {
    const owned = get<{ seller_id: number }>(
      getDb(),
      "SELECT seller_id FROM vehicle_listings WHERE id = ?",
      [id],
    );
    if (!owned || owned.seller_id !== user.id) {
      errors += 1;
      continue;
    }
    const result = changeListingStatus(getDb(), user.id, id, statusMap[action]);
    if (!result.ok) errors += 1;
  }
  revalidatePath("/panel/ogloszenia");
  revalidatePath("/samochody");
  revalidatePath("/");
  redirect(`/panel/ogloszenia?masowo=${ids.length - errors}${errors ? `&blad=${encodeURIComponent(`${errors} operacji nie udało się wykonać`)}` : ""}`);
}

export async function saveDraftOnlyAction(listingId: number): Promise<ActionState> {
  const user = await requireUser("/panel/ogloszenia");
  if (!Number.isInteger(listingId)) return { error: "Nieprawidłowe ogłoszenie." };
  const result = changeListingStatus(getDb(), user.id, listingId, "draft");
  if (!result.ok) return { error: result.error };
  revalidatePath("/panel/ogloszenia");
  return { success: "Ogłoszenie zapisano jako wersję roboczą." };
}

export interface CreatorSaveResult extends ActionState {
  listingId?: number;
  slug?: string;
  status?: string;
}

export async function saveCreatorAction(payload: {
  listingId?: number;
  data: unknown;
}): Promise<CreatorSaveResult> {
  const user = await requireUser("/wystaw");
  const db = getDb();
  let listingId = payload.listingId;
  const resolved = resolveRequestedStatus(db, user.id, listingId, payload.data);
  if (resolved.error) return { error: resolved.error };

  const requested = (payload.data as { status?: unknown } | null)?.status === "active" ? "active" : "draft";
  const parsed = schemaForStatus(requested).safeParse(payload.data);
  if (!parsed.success) {
    return {
      error: "Uzupełnij wymagane dane.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }
  const data = parsed.data as ListingInput;
  data.status = resolved.status;

  let result: Awaited<ReturnType<typeof createListing>>;
  if (!listingId) {
    const rate = consumeRateLimit("listing-create", String(user.id), 30, 24 * 60 * 60);
    if (!rate.allowed) {
      return { error: "Dzienny limit tworzenia ogłoszeń został osiągnięty. Spróbuj jutro." };
    }
    result = createListing(db, user.id, data);
  } else {
    result = updateListing(db, user.id, listingId, data);
  }

  if (!result.ok) return { error: result.error };

  for (const key of result.data.filesToDelete) {
    await deleteStoredUploadIfUnreferenced(key);
  }

  listingId = result.data.listingId;
  revalidatePath("/");
  revalidatePath("/samochody");
  revalidatePath("/panel");
  revalidatePath("/panel/ogloszenia");
  revalidatePath(`/panel/ogloszenia/${listingId}/edytuj`);
  revalidatePath("/panel/proof");

  return {
    success: data.status === "draft" ? "Wersja robocza zapisana na koncie." : "Ogłoszenie opublikowane.",
    listingId,
    slug: result.data.slug,
    status: result.data.status,
  };
}
