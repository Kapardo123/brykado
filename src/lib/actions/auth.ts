"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { addHours, get, nowIso, run, transaction } from "@/lib/db/helpers";
import { createSession, destroySession, revokeAllSessions } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/mail";
import { hashToken, randomToken } from "@/lib/security/tokens";
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from "@/lib/security/password";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, isSafeRedirectPath } from "@/lib/security/request";
import { slugify } from "@/lib/slug";
import type { ActionState } from "@/lib/action-types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: FormDataEntryValue | null): string {
  return String(value || "").trim().toLowerCase();
}

function uniqueBusinessSlug(base: string, db: ReturnType<typeof getDb>): string {
  let slug = slugify(base) || "firma";
  let attempts = 0;
  while (get(db, "SELECT id FROM businesses WHERE slug = ?", [slug])) {
    attempts += 1;
    slug = `${slugify(base) || "firma"}-${publicSuffix(attempts)}`;
  }
  return slug;
}

function publicSuffix(seed: number): string {
  return `${seed}${randomToken(2).replace(/[^a-z0-9]/gi, "").slice(0, 4)}`.toLowerCase();
}

export async function registerAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const rate = consumeRateLimit("register", ip, 5, 60 * 60);
  if (!rate.allowed) {
    return { error: "Zbyt wiele prób rejestracji. Spróbuj ponownie później." };
  }

  const email = normalizeEmail(formData.get("email"));
  const displayName = String(formData.get("displayName") || "").trim();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  const accountType = String(formData.get("accountType") || "private");
  const city = String(formData.get("city") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const businessName = String(formData.get("businessName") || "").trim();
  const nip = String(formData.get("nip") || "").replace(/[^0-9]/g, "");
  const terms = formData.get("terms");
  const marketing = formData.get("marketing");
  const next = String(formData.get("next") || "");

  const fieldErrors: Record<string, string> = {};
  if (!EMAIL_PATTERN.test(email) || email.length > 254) fieldErrors.email = "Podaj prawidłowy adres e-mail.";
  if (displayName.length < 2 || displayName.length > 80) {
    fieldErrors.displayName = "Imię lub nazwa muszą mieć od 2 do 80 znaków.";
  }
  const passwordError = validatePasswordStrength(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (password !== confirmPassword) fieldErrors.confirmPassword = "Hasła nie są identyczne.";
  if (!["private", "professional"].includes(accountType)) fieldErrors.accountType = "Wybierz typ konta.";
  if (!city) fieldErrors.city = "Podaj miejscowość.";
  if (accountType === "professional" && businessName.length < 2) {
    fieldErrors.businessName = "Podaj nazwę firmy.";
  }
  if (nip && nip.length !== 10) fieldErrors.nip = "NIP musi mieć 10 cyfr.";
  if (!terms) fieldErrors.terms = "Musisz zaakceptować regulamin i politykę prywatności.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, error: "Popraw zaznaczone pola." };

  const db = getDb();
  if (get(db, "SELECT id FROM users WHERE email = ?", [email])) {
    return { error: "Konto z tym adresem e-mail już istnieje." };
  }

  const passwordHash = await hashPassword(password);
  let userId: number;
  try {
    userId = transaction(db, () => {
      const user = run(
        db,
        `INSERT INTO users (email, password_hash, display_name, role, city, phone, email_verified_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        [
          email,
          passwordHash,
          displayName,
          accountType === "professional" ? "professional" : "private",
          city,
          phone || null,
          nowIso(),
          nowIso(),
        ],
      );
      run(db, "INSERT INTO user_profiles (user_id, marketing_consent) VALUES (?, ?)", [
        user.lastInsertRowid,
        marketing ? 1 : 0,
      ]);
      if (accountType === "professional") {
        const business = run(
          db,
          `INSERT INTO businesses
            (owner_id, name, slug, nip, city, phone, email, verification_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?)`,
          [
            user.lastInsertRowid,
            businessName,
            uniqueBusinessSlug(businessName, db),
            nip || null,
            city,
            phone || null,
            email,
            nowIso(),
            nowIso(),
          ],
        );
        run(db, "INSERT INTO business_members (business_id, user_id, role) VALUES (?, ?, 'owner')", [
          business.lastInsertRowid,
          user.lastInsertRowid,
        ]);
      }
      run(db, "INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, 'welcome', 'Witaj w BRYKADO', 'Twoje konto jest gotowe. Możesz bezpłatnie wystawić pierwszy samochód.', '/panel/ogloszenia/dodaj')", [
        user.lastInsertRowid,
      ]);
      return user.lastInsertRowid;
    });
  } catch (error) {
    console.error("[brykado-auth] Rejestracja nie powiodła się.", error);
    return { error: "Nie udało się utworzyć konta. Spróbuj ponownie." };
  }

  await createSession(userId);
  redirect(isSafeRedirectPath(next) ? next : "/panel?witaj=1");
}

export async function loginAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = normalizeEmail(formData.get("email"));
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "");
  const ip = await getClientIp();
  const rate = consumeRateLimit("login", `${ip}:${email}`, 10, 15 * 60);
  if (!rate.allowed) {
    return { error: "Zbyt wiele prób logowania. Odczekaj kilka minut i spróbuj ponownie." };
  }
  if (!EMAIL_PATTERN.test(email) || !password) {
    return { error: "Podaj adres e-mail i hasło." };
  }
  const db = getDb();
  const user = get<{
    id: number;
    password_hash: string;
    status: string;
    role: string;
  }>(db, "SELECT id, password_hash, status, role FROM users WHERE email = ?", [email]);
  const valid = user ? await verifyPassword(password, user.password_hash) : false;
  if (!user || !valid) {
    return { error: "Nieprawidłowy e-mail lub hasło." };
  }
  if (user.status !== "active") {
    return { error: "To konto jest zablokowane. Skontaktuj się z obsługą BRYKADO." };
  }
  await createSession(user.id);
  run(
    db,
    "INSERT INTO analytics_events (event_type, user_id) VALUES ('login', ?)",
    [user.id],
  );
  redirect(isSafeRedirectPath(next) ? next : user.role === "admin" ? "/panel/admin" : "/panel");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function requestPasswordResetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = normalizeEmail(formData.get("email"));
  const ip = await getClientIp();
  if (!consumeRateLimit("password-reset-ip", ip, 5, 60 * 60).allowed) {
    return { error: "Zbyt wiele prób. Spróbuj ponownie później." };
  }
  if (!consumeRateLimit("password-reset-email", email, 3, 60 * 60).allowed) {
    return { error: "Jeśli konto istnieje, wiadomość została wysłana. Spróbuj ponownie później." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { fieldErrors: { email: "Podaj prawidłowy adres e-mail." }, error: "Popraw adres e-mail." };
  }

  const db = getDb();
  const user = get<{ id: number; email: string }>(db, "SELECT id, email FROM users WHERE email = ?", [
    email,
  ]);
  let resetUrl: string | undefined;
  if (user) {
    const token = randomToken(32);
    run(db, "DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL", [user.id]);
    run(
      db,
      "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
      [user.id, hashToken(token), addHours(1)],
    );
    const requestHeaders = await headers();
    const protocol = requestHeaders.get("x-forwarded-proto") || (process.env.NODE_ENV === "production" ? "https" : "http");
    const host = requestHeaders.get("host") || "localhost:3000";
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;
    const url = `${baseUrl}/reset-hasla/${token}`;
    const mailSent = await sendPasswordResetEmail(user.email, url);
    if (!mailSent && process.env.NODE_ENV !== "production") resetUrl = url;
  }

  return {
    success: "Jeśli konto z tym adresem istnieje, wysłaliśmy link do zmiany hasła. Link jest ważny przez 60 minut.",
    resetUrl,
  };
}

export async function resetPasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  if (!token || token.length < 20) {
    return { error: "Nieprawidłowy lub wygasły link resetowania hasła." };
  }
  const passwordError = validatePasswordStrength(password);
  if (passwordError) return { fieldErrors: { password: passwordError }, error: passwordError };
  if (password !== confirmPassword) {
    return { fieldErrors: { confirmPassword: "Hasła nie są identyczne." }, error: "Hasła nie są identyczne." };
  }
  const db = getDb();
  const row = get<{ id: number; user_id: number; expires_at: string; used_at: string | null }>(
    db,
    "SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
    [hashToken(token)],
  );
  if (!row || row.used_at || row.expires_at <= nowIso()) {
    return { error: "Link wygasł lub został już wykorzystany. Poproś o nowy." };
  }
  const passwordHash = await hashPassword(password);
  transaction(db, () => {
    run(db, "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
      passwordHash,
      nowIso(),
      row.user_id,
    ]);
    run(db, "UPDATE password_reset_tokens SET used_at = ? WHERE id = ?", [nowIso(), row.id]);
    run(db, "DELETE FROM auth_sessions WHERE user_id = ?", [row.user_id]);
    run(db, "INSERT INTO notifications (user_id, type, title, body) VALUES (?, 'security', 'Hasło zostało zmienione', 'Jeśli to nie Ty, natychmiast skontaktuj się z obsługą BRYKADO.')", [
      row.user_id,
    ]);
  });
  await revokeAllSessions(row.user_id);
  redirect("/logowanie?zresetowano=1");
}
