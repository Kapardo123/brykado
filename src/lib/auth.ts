import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { addDays, get, nowIso, run } from "@/lib/db/helpers";
import { getRequestFingerprint } from "@/lib/security/request";
import { hashToken, newId, randomToken } from "@/lib/security/tokens";
import type { Business, User } from "@/lib/types";
import { SESSION_COOKIE } from "@/lib/auth-cookie";

export { SESSION_COOKIE };
const SESSION_DAYS = 30;

export async function createSession(userId: number): Promise<void> {
  const db = getDb();
  const rawToken = randomToken(32);
  const sessionId = newId();
  const fingerprint = await getRequestFingerprint();
  const expiresAt = addDays(SESSION_DAYS);

  run(
    db,
    `INSERT INTO auth_sessions (id, user_id, token_hash, user_agent_hash, ip_hash, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [sessionId, userId, hashToken(rawToken), fingerprint.userAgentHash, fingerprint.ipHash, expiresAt],
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    run(getDb(), "DELETE FROM auth_sessions WHERE token_hash = ?", [hashToken(rawToken)]);
  }
  store.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(userId: number): Promise<void> {
  run(getDb(), "DELETE FROM auth_sessions WHERE user_id = ?", [userId]);
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const db = getDb();
  const user = get<User>(
    db,
    `SELECT u.*
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > ?
       AND u.status = 'active'
     LIMIT 1`,
    [hashToken(rawToken), nowIso()],
  );

  return user ?? null;
});

export async function requireUser(returnPath = "/panel"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/logowanie?dalszy=${encodeURIComponent(returnPath)}`);
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/logowanie?dalszy=/panel/admin");
  if (user.role !== "admin") redirect("/panel?blad=uprawnienia");
  return user;
}

export async function getUserBusiness(userId: number): Promise<Business | null> {
  return (
    get<Business>(
      getDb(),
      `SELECT b.*
       FROM businesses b
       WHERE b.owner_id = ?
       ORDER BY b.id ASC
       LIMIT 1`,
      [userId],
    ) ?? null
  );
}
