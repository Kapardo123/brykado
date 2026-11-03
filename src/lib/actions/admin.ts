"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get, nowIso, run } from "@/lib/db/helpers";
import { createNotification } from "@/lib/services/notifications";
import { slugify } from "@/lib/slug";

function logAction(
  adminId: number,
  action: string,
  targetType: string,
  targetId: number,
  notes: string | null,
): void {
  run(
    getDb(),
    `INSERT INTO moderation_actions (admin_id, action, target_type, target_id, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [adminId, action, targetType, targetId, notes, nowIso()],
  );
}

function adminRedirect(path: string, message: string): never {
  redirect(`${path}?komunikat=${encodeURIComponent(message)}`);
}

export async function adminListingAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const listingId = Number(formData.get("listingId"));
  const action = String(formData.get("action") || "");
  const notes = String(formData.get("notes") || "").trim().slice(0, 1000) || null;
  if (!Number.isInteger(listingId)) adminRedirect("/panel/admin/ogloszenia", "Nieprawidłowe ogłoszenie.");
  const db = getDb();
  const listing = get<{ id: number; seller_id: number; slug: string; brand: string; model: string; status: string }>(
    db,
    "SELECT id, seller_id, slug, brand, model, status FROM vehicle_listings WHERE id = ?",
    [listingId],
  );
  if (!listing) adminRedirect("/panel/admin/ogloszenia", "Nie znaleziono ogłoszenia.");

  if (action === "hide") {
    run(db, "UPDATE vehicle_listings SET status = 'hidden', updated_at = ? WHERE id = ?", [
      nowIso(),
      listingId,
    ]);
    run(
      db,
      "INSERT INTO listing_status_history (listing_id, status, changed_by, reason) VALUES (?, 'hidden', ?, ?)",
      [listingId, admin.id, notes || "Ukryte przez moderację"],
    );
    logAction(admin.id, "listing_hide", "listing", listingId, notes);
    createNotification(db, {
      userId: listing.seller_id,
      type: "moderation",
      title: "Ogłoszenie ukryte przez moderację",
      body: `Ogłoszenie ${listing.brand} ${listing.model} zostało czasowo ukryte. ${notes || ""}`.trim(),
      link: "/panel/ogloszenia",
    });
    adminRedirect("/panel/admin/ogloszenia", "Ogłoszenie zostało ukryte.");
  }
  if (action === "restore") {
    run(
      db,
      "UPDATE vehicle_listings SET status = 'active', moderation_status = 'ok', updated_at = ? WHERE id = ?",
      [nowIso(), listingId],
    );
    run(
      db,
      "INSERT INTO listing_status_history (listing_id, status, changed_by, reason) VALUES (?, 'active', ?, ?)",
      [listingId, admin.id, notes || "Przywrócone przez moderację"],
    );
    logAction(admin.id, "listing_restore", "listing", listingId, notes);
    createNotification(db, {
      userId: listing.seller_id,
      type: "moderation",
      title: "Ogłoszenie przywrócone",
      body: `Ogłoszenie ${listing.brand} ${listing.model} jest ponownie widoczne.`,
      link: `/samochody/${listing.slug}`,
    });
    adminRedirect("/panel/admin/ogloszenia", "Ogłoszenie zostało przywrócone.");
  }
  if (action === "remove") {
    run(
      db,
      "UPDATE vehicle_listings SET status = 'removed', moderation_status = 'rejected', updated_at = ? WHERE id = ?",
      [nowIso(), listingId],
    );
    run(
      db,
      "INSERT INTO listing_status_history (listing_id, status, changed_by, reason) VALUES (?, 'removed', ?, ?)",
      [listingId, admin.id, notes || "Usunięte przez moderację"],
    );
    logAction(admin.id, "listing_remove", "listing", listingId, notes);
    createNotification(db, {
      userId: listing.seller_id,
      type: "moderation",
      title: "Ogłoszenie usunięte przez moderację",
      body: `Ogłoszenie ${listing.brand} ${listing.model} zostało usunięte. ${notes || ""}`.trim(),
      link: "/panel/ogloszenia",
    });
    adminRedirect("/panel/admin/ogloszenia", "Ogłoszenie zostało usunięte.");
  }
  if (action === "feature" || action === "unfeature") {
    run(db, "UPDATE vehicle_listings SET is_featured = ?, updated_at = ? WHERE id = ?", [
      action === "feature" ? 1 : 0,
      nowIso(),
      listingId,
    ]);
    logAction(admin.id, action, "listing", listingId, notes);
    adminRedirect("/panel/admin/ogloszenia", action === "feature" ? "Ogłoszenie wyróżnione." : "Wyróżnienie wyłączone.");
  }
  adminRedirect("/panel/admin/ogloszenia", "Nieznana operacja.");
}

export async function adminReportAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const reportId = Number(formData.get("reportId"));
  const action = String(formData.get("action") || "");
  const notes = String(formData.get("notes") || "").trim().slice(0, 1000) || null;
  if (!Number.isInteger(reportId)) adminRedirect("/panel/admin/zgloszenia", "Nieprawidłowe zgłoszenie.");
  const db = getDb();
  const report = get<{ id: number; status: string; listing_id: number | null }>(
    db,
    "SELECT id, status, listing_id FROM reports WHERE id = ?",
    [reportId],
  );
  if (!report) adminRedirect("/panel/admin/zgloszenia", "Nie znaleziono zgłoszenia.");
  const status = action === "dismiss" ? "dismissed" : action === "review" ? "in_review" : "resolved";
  run(
    db,
    "UPDATE reports SET status = ?, resolved_at = ? WHERE id = ?",
    [status, status === "resolved" || status === "dismissed" ? nowIso() : null, reportId],
  );
  logAction(admin.id, `report_${status}`, "report", reportId, notes);
  revalidatePath("/panel/admin/zgloszenia");
  adminRedirect("/panel/admin/zgloszenia", "Status zgłoszenia został zaktualizowany.");
}

export async function adminUserAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = Number(formData.get("userId"));
  const action = String(formData.get("action") || "");
  const notes = String(formData.get("notes") || "").trim().slice(0, 1000) || null;
  if (!Number.isInteger(userId) || userId === admin.id) {
    adminRedirect("/panel/admin/uzytkownicy", "Nie można wykonać tej operacji.");
  }
  const db = getDb();
  const user = get<{ id: number; role: string; status: string; display_name: string }>(
    db,
    "SELECT id, role, status, display_name FROM users WHERE id = ?",
    [userId],
  );
  if (!user) adminRedirect("/panel/admin/uzytkownicy", "Nie znaleziono użytkownika.");
  if (user.role === "admin") adminRedirect("/panel/admin/uzytkownicy", "Nie można zablokować administratora.");
  if (action === "suspend") {
    run(db, "UPDATE users SET status = 'suspended', updated_at = ? WHERE id = ?", [nowIso(), userId]);
    run(db, "DELETE FROM auth_sessions WHERE user_id = ?", [userId]);
    const listings = db
      .prepare("SELECT id, status FROM vehicle_listings WHERE seller_id = ? AND status = 'active'")
      .all(userId) as Array<{ id: number; status: string }>;
    for (const listing of listings) {
      run(
        db,
        "UPDATE vehicle_listings SET status = 'hidden', updated_at = ? WHERE id = ?",
        [nowIso(), listing.id],
      );
      run(
        db,
        "INSERT INTO listing_status_history (listing_id, status, changed_by, reason) VALUES (?, 'hidden', ?, 'Konto zablokowane przez moderację')",
        [listing.id, admin.id],
      );
    }
    logAction(admin.id, "user_suspend", "user", userId, notes);
    adminRedirect("/panel/admin/uzytkownicy", "Konto zostało zablokowane, a aktywne ogłoszenia ukryte.");
  }
  if (action === "restore") {
    run(db, "UPDATE users SET status = 'active', updated_at = ? WHERE id = ?", [nowIso(), userId]);
    createNotification(db, {
      userId,
      type: "moderation",
      title: "Konto zostało przywrócone",
      body: "Możesz ponownie korzystać z BRYKADO. Ukryte ogłoszenia możesz aktywować w panelu.",
      link: "/panel/ogloszenia",
    });
    logAction(admin.id, "user_restore", "user", userId, notes);
    adminRedirect("/panel/admin/uzytkownicy", "Konto zostało przywrócone.");
  }
  adminRedirect("/panel/admin/uzytkownicy", "Nieznana operacja.");
}

export async function adminBusinessAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  const action = String(formData.get("action") || "");
  const notes = String(formData.get("notes") || "").trim().slice(0, 1000) || null;
  if (!Number.isInteger(businessId)) adminRedirect("/panel/admin/firmy", "Nieprawidłowa firma.");
  const db = getDb();
  const business = get<{ id: number; owner_id: number; name: string; verification_status: string }>(
    db,
    "SELECT id, owner_id, name, verification_status FROM businesses WHERE id = ?",
    [businessId],
  );
  if (!business) adminRedirect("/panel/admin/firmy", "Nie znaleziono firmy.");
  const status = action === "verify" ? "verified" : action === "reject" ? "rejected" : action === "pending" ? "pending" : null;
  if (!status) adminRedirect("/panel/admin/firmy", "Nieznana operacja.");
  run(db, "UPDATE businesses SET verification_status = ?, updated_at = ? WHERE id = ?", [
    status,
    nowIso(),
    businessId,
  ]);
  logAction(admin.id, `business_${status}`, "business", businessId, notes);
  createNotification(db, {
    userId: business.owner_id,
    type: "business",
    title: status === "verified" ? "Profil firmy zweryfikowany" : "Aktualizacja weryfikacji firmy",
    body:
      status === "verified"
        ? `Profil ${business.name} otrzymał status zweryfikowanego.`
        : status === "rejected"
          ? `Weryfikacja profilu ${business.name} nie została zatwierdzona. ${notes || ""}`.trim()
          : `Wniosek o weryfikację ${business.name} oczekuje na sprawdzenie.`,
    link: "/panel/firma",
  });
  revalidatePath("/panel/admin/firmy");
  revalidatePath("/panel/firma");
  adminRedirect("/panel/admin/firmy", "Status weryfikacji firmy został zmieniony.");
}

export async function adminProofAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const checklistId = Number(formData.get("checklistId"));
  const action = String(formData.get("action") || "");
  const notes = String(formData.get("notes") || "").trim().slice(0, 1000) || null;
  if (!Number.isInteger(checklistId)) adminRedirect("/panel/admin/proof", "Nieprawidłowa dokumentacja.");
  const db = getDb();
  const checklist = get<{ id: number; listing_id: number; listing_seller: number; slug: string }>(
    db,
    `SELECT pc.id, pc.listing_id, l.seller_id AS listing_seller, l.slug
     FROM proof_checklists pc JOIN vehicle_listings l ON l.id = pc.listing_id
     WHERE pc.id = ?`,
    [checklistId],
  );
  if (!checklist) adminRedirect("/panel/admin/proof", "Nie znaleziono dokumentacji.");
  if (action === "verify_format") {
    run(
      db,
      "UPDATE proof_checklists SET format_verified = 1, verified_at = ?, verified_by = ?, moderation_status = 'ok', updated_at = ? WHERE id = ?",
      [nowIso(), admin.id, nowIso(), checklistId],
    );
  } else if (action === "reject") {
    run(
      db,
      "UPDATE proof_checklists SET format_verified = 0, moderation_status = 'rejected', updated_at = ? WHERE id = ?",
      [nowIso(), checklistId],
    );
  } else if (action === "clear") {
    run(
      db,
      "UPDATE proof_checklists SET format_verified = 0, verified_at = NULL, verified_by = NULL, moderation_status = 'ok', updated_at = ? WHERE id = ?",
      [nowIso(), checklistId],
    );
  } else {
    adminRedirect("/panel/admin/proof", "Nieznana operacja.");
  }
  logAction(admin.id, `proof_${action}`, "proof", checklistId, notes);
  createNotification(db, {
    userId: checklist.listing_seller,
    type: "proof",
    title: action === "verify_format" ? "Dokumentacja Proof zweryfikowana formalnie" : "Zmiana statusu dokumentacji Proof",
    body:
      action === "verify_format"
        ? "Materiały spełniają wymagania formatu. Nie jest to certyfikacja stanu technicznego pojazdu."
        : "Moderator zaktualizował status Twojej dokumentacji Proof.",
    link: "/panel/proof",
  });
  revalidatePath("/panel/admin/proof");
  adminRedirect("/panel/admin/proof", "Status dokumentacji został zmieniony.");
}

export async function addDictionaryEntryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const type = String(formData.get("type") || "");
  const name = String(formData.get("name") || "").trim();
  const brandId = Number(formData.get("brandId"));
  if (!name || name.length > 80) adminRedirect("/panel/admin/slowniki", "Podaj prawidłową nazwę.");
  const db = getDb();
  if (type === "brand") {
    const exists = get(db, "SELECT id FROM vehicle_brands WHERE name = ?", [name]);
    if (exists) adminRedirect("/panel/admin/slowniki", "Ta marka już istnieje.");
    run(db, "INSERT INTO vehicle_brands (name, slug) VALUES (?, ?)", [
      name,
      `${slugify(name) || "marka"}-${Date.now().toString(36).slice(-4)}`,
    ]);
    logAction((await requireAdmin()).id, "dictionary_brand_add", "dictionary", 0, name);
    revalidatePath("/panel/admin/slowniki");
    adminRedirect("/panel/admin/slowniki", "Marka została dodana.");
  }
  if (type === "model") {
    if (!Number.isInteger(brandId)) adminRedirect("/panel/admin/slowniki", "Wybierz markę.");
    const brand = get<{ id: number }>(db, "SELECT id FROM vehicle_brands WHERE id = ?", [brandId]);
    if (!brand) adminRedirect("/panel/admin/slowniki", "Nie znaleziono marki.");
    const exists = get(db, "SELECT id FROM vehicle_models WHERE brand_id = ? AND name = ?", [
      brandId,
      name,
    ]);
    if (exists) adminRedirect("/panel/admin/slowniki", "Ten model już istnieje.");
    run(db, "INSERT INTO vehicle_models (brand_id, name, slug) VALUES (?, ?, ?)", [
      brandId,
      name,
      `${slugify(name) || "model"}-${Date.now().toString(36).slice(-4)}`,
    ]);
    logAction((await requireAdmin()).id, "dictionary_model_add", "dictionary", brandId, name);
    revalidatePath("/panel/admin/slowniki");
    adminRedirect("/panel/admin/slowniki", "Model został dodany.");
  }
  adminRedirect("/panel/admin/slowniki", "Nieznany typ słownika.");
}
