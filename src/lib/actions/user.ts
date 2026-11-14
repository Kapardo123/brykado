"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get, nowIso, run, transaction } from "@/lib/db/helpers";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from "@/lib/security/password";
import { slugify } from "@/lib/slug";
import { updateNotificationPreferences } from "@/lib/queries/user";
import type { ActionState } from "@/lib/action-types";

export async function updateProfileAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/ustawienia");
  const displayName = String(formData.get("displayName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  if (displayName.length < 2 || displayName.length > 80) {
    return { fieldErrors: { displayName: "Nazwa musi mieć od 2 do 80 znaków." } };
  }
  if (bio.length > 1200) return { fieldErrors: { bio: "Opis może mieć maksymalnie 1200 znaków." } };
  if (phone.length > 30 || city.length > 80) {
    return { error: "Dane kontaktowe są zbyt długie." };
  }
  const db = getDb();
  transaction(db, () => {
    run(db, "UPDATE users SET display_name = ?, phone = ?, city = ?, updated_at = ? WHERE id = ?", [
      displayName,
      phone || null,
      city || null,
      nowIso(),
      user.id,
    ]);
    run(
      db,
      `INSERT INTO user_profiles (user_id, bio, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET bio = excluded.bio, updated_at = excluded.updated_at`,
      [user.id, bio || null, nowIso()],
    );
  });
  revalidatePath("/panel/ustawienia");
  revalidatePath("/panel");
  return { success: "Dane profilu zostały zapisane." };
}

export async function changePasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/ustawienia");
  const current = String(formData.get("currentPassword") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirmPassword") || "");
  const rate = consumeRateLimit("password-change", String(user.id), 8, 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele prób zmiany hasła. Spróbuj później." };
  const strength = validatePasswordStrength(password);
  if (strength) return { fieldErrors: { password: strength }, error: strength };
  if (password !== confirm) {
    return { fieldErrors: { confirmPassword: "Hasła nie są identyczne." }, error: "Hasła nie są identyczne." };
  }
  const db = getDb();
  const row = get<{ password_hash: string }>(db, "SELECT password_hash FROM users WHERE id = ?", [
    user.id,
  ]);
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { fieldErrors: { currentPassword: "Obecne hasło jest nieprawidłowe." }, error: "Obecne hasło jest nieprawidłowe." };
  }
  const passwordHash = await hashPassword(password);
  transaction(db, () => {
    run(db, "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
      passwordHash,
      nowIso(),
      user.id,
    ]);
    run(db, "DELETE FROM auth_sessions WHERE user_id = ?", [user.id]);
    run(
      db,
      "INSERT INTO notifications (user_id, type, title, body) VALUES (?, 'security', 'Hasło zostało zmienione', 'Jeśli to nie Ty, natychmiast skontaktuj się z obsługą BRYKADO.')",
      [user.id],
    );
  });
  await createSession(user.id);
  redirect("/panel/ustawienia?zmieniono-haslo=1");
}

export async function updateNotificationsAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/ustawienia");
  updateNotificationPreferences(user.id, {
    notifyMessages: Boolean(formData.get("notifyMessages")),
    notifyDeals: Boolean(formData.get("notifyDeals")),
    notifySwaps: Boolean(formData.get("notifySwaps")),
    notifySavedSearches: Boolean(formData.get("notifySavedSearches")),
    marketingConsent: Boolean(formData.get("marketingConsent")),
  });
  revalidatePath("/panel/ustawienia");
  return { success: "Ustawienia powiadomień zostały zapisane." };
}

export async function updateBusinessAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/firma");
  const business = get<{ id: number; verification_status: string }>(
    getDb(),
    "SELECT id, verification_status FROM businesses WHERE owner_id = ?",
    [user.id],
  );
  if (!business) return { error: "Najpierw utwórz profil firmy." };
  const name = String(formData.get("name") || "").trim();
  const nip = String(formData.get("nip") || "").replace(/[^0-9]/g, "");
  const description = String(formData.get("description") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const postalCode = String(formData.get("postalCode") || "").trim();
  const region = String(formData.get("region") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const website = String(formData.get("website") || "").trim();
  const openingHours = String(formData.get("openingHours") || "").trim();
  if (name.length < 2 || name.length > 120) return { error: "Nazwa firmy musi mieć od 2 do 120 znaków." };
  if (nip && nip.length !== 10) return { error: "NIP musi mieć 10 cyfr." };
  if (description.length > 3000) return { error: "Opis firmy może mieć maksymalnie 3000 znaków." };
  if (website && !/^https?:\/\/[^\s]+$/i.test(website)) {
    return { error: "Adres strony musi zaczynać się od http:// lub https://." };
  }
  run(
    getDb(),
    `UPDATE businesses SET name = ?, nip = ?, description = ?, address = ?, city = ?,
      postal_code = ?, region = ?, phone = ?, email = ?, website = ?, opening_hours = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`,
    [
      name,
      nip || null,
      description || null,
      address || null,
      city || null,
      postalCode || null,
      region || null,
      phone || null,
      email || null,
      website || null,
      openingHours || null,
      nowIso(),
      business.id,
      user.id,
    ],
  );
  revalidatePath("/panel/firma");
  revalidatePath("/panel");
  return { success: "Profil firmy został zapisany." };
}

export async function createBusinessAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/firma");
  const db = getDb();
  const existing = get(db, "SELECT id FROM businesses WHERE owner_id = ?", [user.id]);
  if (existing) return { error: "Profil firmy już istnieje." };
  const name = String(formData.get("name") || "").trim();
  const nip = String(formData.get("nip") || "").replace(/[^0-9]/g, "");
  const city = String(formData.get("city") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  if (name.length < 2) return { error: "Podaj nazwę firmy." };
  if (nip && nip.length !== 10) return { error: "NIP musi mieć 10 cyfr." };
  let slug = slugify(name) || "firma";
  let suffix = 1;
  while (get(db, "SELECT id FROM businesses WHERE slug = ?", [slug])) {
    slug = `${slugify(name)}-${suffix++}`;
  }
  transaction(db, () => {
    const business = run(
      db,
      `INSERT INTO businesses (owner_id, name, slug, nip, city, phone, email, verification_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?)`,
      [user.id, name, slug, nip || null, city || null, phone || null, email || null, nowIso(), nowIso()],
    );
    run(db, "INSERT INTO business_members (business_id, user_id, role) VALUES (?, ?, 'owner')", [
      business.lastInsertRowid,
      user.id,
    ]);
    run(db, "UPDATE users SET role = 'professional', updated_at = ? WHERE id = ? AND role <> 'admin'", [
      nowIso(),
      user.id,
    ]);
  });
  revalidatePath("/panel/firma");
  redirect("/panel/firma?utworzono=1");
}

export async function requestBusinessVerificationAction(): Promise<void> {
  const user = await requireUser("/panel/firma");
  const db = getDb();
  const business = get<{ id: number; name: string; verification_status: string }>(
    db,
    "SELECT id, name, verification_status FROM businesses WHERE owner_id = ?",
    [user.id],
  );
  if (!business) redirect("/panel/firma?blad=brak-firmy");
  if (business.verification_status === "verified") redirect("/panel/firma?status=verified");
  run(
    db,
    "UPDATE businesses SET verification_status = 'pending', updated_at = ? WHERE id = ?",
    [nowIso(), business.id],
  );
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all() as Array<{ id: number }>;
  for (const admin of admins) {
    run(
      db,
      "INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, 'business_verification', 'Wniosek o weryfikację firmy', ?, '/panel/admin/firmy')",
      [admin.id, `${business.name} oczekuje na weryfikację profilu.`],
    );
  }
  revalidatePath("/panel/firma");
  revalidatePath("/panel/admin/firmy");
  redirect("/panel/firma?weryfikacja=wyslano");
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/powiadomienia");
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) {
    run(
      getDb(),
      "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL",
      [nowIso(), id, user.id],
    );
  }
  revalidatePath("/panel/powiadomienia");
  redirect("/panel/powiadomienia");
}

/** Otwiera powiadomienie: oznacza je jako przeczytane i przenosi pod jego link (tylko ścieżki wewnętrzne). */
export async function openNotificationAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/powiadomienia");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) redirect("/panel/powiadomienia");
  const notification = get<{ link: string | null }>(
    getDb(),
    "SELECT link FROM notifications WHERE id = ? AND user_id = ?",
    [id, user.id],
  );
  if (!notification) redirect("/panel/powiadomienia");
  run(getDb(), "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL", [
    nowIso(),
    id,
    user.id,
  ]);
  revalidatePath("/panel", "layout");
  const link = notification.link || "";
  redirect(link.startsWith("/") && !link.startsWith("//") ? link : "/panel/powiadomienia");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await requireUser("/panel/powiadomienia");
  run(getDb(), "UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [
    nowIso(),
    user.id,
  ]);
  revalidatePath("/panel/powiadomienia");
  redirect("/panel/powiadomienia?przeczytano=1");
}
