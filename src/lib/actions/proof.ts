"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get, nowIso, run } from "@/lib/db/helpers";
import { DAMAGE_SEVERITIES, DAMAGE_TYPES } from "@/lib/constants";
import { ensureProofChecklist, refreshProofCompleteness } from "@/lib/queries/proof";
import { deleteStoredUploadIfUnreferenced } from "@/lib/uploads";

export async function addDamageMarkerAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/proof");
  const listingId = Number(formData.get("listingId"));
  const bodyView = String(formData.get("bodyView") || "");
  const x = Number(formData.get("x"));
  const y = Number(formData.get("y"));
  const damageType = String(formData.get("damageType") || "");
  const severity = String(formData.get("severity") || "drobne");
  const description = String(formData.get("description") || "").trim().slice(0, 500);
  if (!Number.isInteger(listingId)) redirect("/panel/proof?blad=parametry");
  if (!["front", "rear", "left", "right", "top"].includes(bodyView)) {
    redirect(`/panel/proof/${listingId}?blad=nadwozie`);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
    redirect(`/panel/proof/${listingId}?blad=pozycja`);
  }
  if (!DAMAGE_TYPES.some((item) => item.value === damageType)) {
    redirect(`/panel/proof/${listingId}?blad=typ-uszkodzenia`);
  }
  if (!DAMAGE_SEVERITIES.some((item) => item.value === severity)) {
    redirect(`/panel/proof/${listingId}?blad=waga-uszkodzenia`);
  }
  const db = getDb();
  const listing = get<{ seller_id: number }>(
    db,
    "SELECT seller_id FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!listing || listing.seller_id !== user.id) {
    redirect("/panel/proof?blad=brak-uprawnien");
  }
  const checklist = ensureProofChecklist(listingId);
  run(
    db,
    `INSERT INTO proof_damage_markers
      (checklist_id, body_view, x, y, damage_type, severity, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [checklist.id, bodyView, x, y, damageType, severity, description || null, nowIso()],
  );
  revalidatePath(`/panel/proof/${listingId}`);
  revalidatePath("/panel/proof");
  redirect(`/panel/proof/${listingId}?dodano=wade#wady`);
}

export async function deleteDamageMarkerAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/proof");
  const markerId = Number(formData.get("markerId"));
  const listingId = Number(formData.get("listingId"));
  if (!Number.isInteger(markerId) || !Number.isInteger(listingId)) {
    redirect("/panel/proof?blad=parametry");
  }
  const db = getDb();
  const marker = get<{ id: number }>(
    db,
    `SELECT m.id FROM proof_damage_markers m
     JOIN proof_checklists pc ON pc.id = m.checklist_id
     JOIN vehicle_listings l ON l.id = pc.listing_id
     WHERE m.id = ? AND pc.listing_id = ? AND l.seller_id = ?`,
    [markerId, listingId, user.id],
  );
  if (marker) {
    run(db, "DELETE FROM proof_damage_markers WHERE id = ?", [markerId]);
  }
  revalidatePath(`/panel/proof/${listingId}`);
  redirect(`/panel/proof/${listingId}?usunieto=wade#wady`);
}

export async function deleteProofMediaAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/proof");
  const mediaId = Number(formData.get("mediaId"));
  const listingId = Number(formData.get("listingId"));
  if (!Number.isInteger(mediaId) || !Number.isInteger(listingId)) {
    redirect("/panel/proof?blad=parametry");
  }
  const db = getDb();
  const media = get<{ id: number; storage_key: string | null; checklist_id: number }>(
    db,
    `SELECT m.id, m.storage_key, pc.id AS checklist_id
     FROM vehicle_media m
     JOIN proof_checklists pc ON pc.listing_id = m.listing_id
     JOIN vehicle_listings l ON l.id = m.listing_id
     WHERE m.id = ? AND m.listing_id = ? AND m.purpose = 'proof' AND l.seller_id = ?`,
    [mediaId, listingId, user.id],
  );
  if (media) {
    run(db, "DELETE FROM vehicle_media WHERE id = ?", [mediaId]);
    refreshProofCompleteness(media.checklist_id);
    if (media.storage_key) await deleteStoredUploadIfUnreferenced(media.storage_key);
  }
  revalidatePath(`/panel/proof/${listingId}`);
  revalidatePath("/panel/proof");
  redirect(`/panel/proof/${listingId}?usunieto=material`);
}

export async function toggleProofVisibilityAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/proof");
  const mediaId = Number(formData.get("mediaId"));
  const listingId = Number(formData.get("listingId"));
  if (!Number.isInteger(mediaId) || !Number.isInteger(listingId)) {
    redirect("/panel/proof?blad=parametry");
  }
  const db = getDb();
  const media = get<{ id: number; visibility: string }>(
    db,
    `SELECT m.id, m.visibility FROM vehicle_media m
     JOIN vehicle_listings l ON l.id = m.listing_id
     WHERE m.id = ? AND m.listing_id = ? AND m.purpose = 'proof' AND l.seller_id = ?`,
    [mediaId, listingId, user.id],
  );
  if (media) {
    const nextVisibility = media.visibility === "public" ? "private" : "public";
    run(db, "UPDATE vehicle_media SET visibility = ? WHERE id = ?", [nextVisibility, mediaId]);
    run(db, "UPDATE proof_media SET visibility = ? WHERE media_id = ?", [nextVisibility, mediaId]);
    run(db, "UPDATE proof_documents SET visibility = ? WHERE media_id = ?", [nextVisibility, mediaId]);
  }
  revalidatePath(`/panel/proof/${listingId}`);
  redirect(`/panel/proof/${listingId}?zmieniono=widocznosc`);
}
