import { getDb } from "@/lib/db";
import { get, run } from "@/lib/db/helpers";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function consumeRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const db = getDb();
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs).toISOString();
  const composite = `${bucket}:${key}:${windowStart}`;

  run(db, "DELETE FROM rate_limit_events WHERE created_at < ?", [
    new Date(now - Math.max(windowMs * 2, 24 * 60 * 60 * 1000)).toISOString(),
  ]);
  run(db, "INSERT INTO rate_limit_events (bucket) VALUES (?)", [composite]);
  const row = get<{ count: number }>(
    db,
    "SELECT COUNT(*) AS count FROM rate_limit_events WHERE bucket = ?",
    [composite],
  );
  const count = row?.count ?? 1;
  const remaining = Math.max(0, limit - count);
  const nextWindow = new Date((Math.floor(now / windowMs) + 1) * windowMs).getTime();
  return {
    allowed: count <= limit,
    remaining,
    retryAfterSeconds: Math.max(1, Math.ceil((nextWindow - now) / 1000)),
  };
}
