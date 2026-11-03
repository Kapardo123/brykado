import { getDb } from "@/lib/db";
import { all, get, type SqlParam } from "@/lib/db/helpers";
import type { Business, Listing, ModerationAction, Report, User } from "@/lib/types";

export function getAdminStats() {
  const db = getDb();
  const users = get<{
    total: number;
    active: number;
    suspended: number;
    professionals: number;
    new_7d: number;
  }>(
    db,
    `SELECT COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active,
       COALESCE(SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END), 0) AS suspended,
       COALESCE(SUM(CASE WHEN role = 'professional' THEN 1 ELSE 0 END), 0) AS professionals,
       COALESCE(SUM(CASE WHEN created_at > datetime('now', '-7 days') THEN 1 ELSE 0 END), 0) AS new_7d
     FROM users`,
  );
  const listings = get<{
    total: number;
    active: number;
    hidden: number;
    sold: number;
    drafts: number;
    featured: number;
  }>(
    db,
    `SELECT COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active,
       COALESCE(SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END), 0) AS hidden,
       COALESCE(SUM(CASE WHEN status = 'sold' THEN 1 ELSE 0 END), 0) AS sold,
       COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) AS drafts,
       COALESCE(SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END), 0) AS featured
     FROM vehicle_listings`,
  );
  const reports = get<{ open: number; total: number }>(
    db,
    "SELECT COALESCE(SUM(CASE WHEN status IN ('open', 'in_review') THEN 1 ELSE 0 END), 0) AS open, COUNT(*) AS total FROM reports",
  );
  const businesses = get<{ total: number; pending: number; verified: number }>(
    db,
    `SELECT COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN verification_status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
       COALESCE(SUM(CASE WHEN verification_status = 'verified' THEN 1 ELSE 0 END), 0) AS verified
     FROM businesses`,
  );
  const proof = get<{ total: number; queued: number }>(
    db,
    "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN moderation_status = 'queued' THEN 1 ELSE 0 END), 0) AS queued FROM proof_checklists",
  );
  return {
    users: users || { total: 0, active: 0, suspended: 0, professionals: 0, new_7d: 0 },
    listings: listings || { total: 0, active: 0, hidden: 0, sold: 0, drafts: 0, featured: 0 },
    reports: reports || { open: 0, total: 0 },
    businesses: businesses || { total: 0, pending: 0, verified: 0 },
    proof: proof || { total: 0, queued: 0 },
  };
}

export function adminListings(query = "", status = "all"): Listing[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: SqlParam[] = [];
  if (status !== "all") {
    conditions.push("l.status = ?");
    params.push(status);
  }
  if (query) {
    conditions.push("(l.brand LIKE ? OR l.model LIKE ? OR u.display_name LIKE ? OR l.public_id LIKE ?)");
    const like = `%${query}%`;
    params.push(like, like, like, like);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return all<Listing>(
    db,
    `SELECT l.*, u.display_name AS seller_name,
       (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC LIMIT 1) AS primary_image
     FROM vehicle_listings l
     JOIN users u ON u.id = l.seller_id
     ${where}
     ORDER BY l.created_at DESC
     LIMIT 150`,
    params,
  );
}

export function adminUsers(query = ""): Array<User & { listing_count: number; business_name: string | null }> {
  const like = `%${query}%`;
  return all<User & { listing_count: number; business_name: string | null }>(
    getDb(),
    `SELECT u.*,
       (SELECT COUNT(*) FROM vehicle_listings l WHERE l.seller_id = u.id) AS listing_count,
       (SELECT name FROM businesses b WHERE b.owner_id = u.id LIMIT 1) AS business_name
     FROM users u
     WHERE (? = '' OR u.email LIKE ? OR u.display_name LIKE ?)
     ORDER BY u.created_at DESC
     LIMIT 200`,
    [query, like, like],
  );
}

export function adminReports(status = "all"): Report[] {
  const db = getDb();
  const where = status === "all" ? "" : "WHERE r.status = ?";
  const params = status === "all" ? [] : [status];
  return all<Report>(
    db,
    `SELECT r.*, reporter.display_name AS reporter_name,
       reported.display_name AS reported_user_name,
       (l.brand || ' ' || l.model) AS listing_name,
       l.slug AS listing_slug
     FROM reports r
     JOIN users reporter ON reporter.id = r.reporter_id
     LEFT JOIN users reported ON reported.id = r.reported_user_id
     LEFT JOIN vehicle_listings l ON l.id = r.listing_id
     ${where}
     ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'in_review' THEN 1 ELSE 2 END,
       r.created_at DESC
     LIMIT 150`,
    params,
  );
}

export function adminBusinesses(): Array<Business & { owner_name: string; owner_email: string; listing_count: number }> {
  return all<Business & { owner_name: string; owner_email: string; listing_count: number }>(
    getDb(),
    `SELECT b.*, u.display_name AS owner_name, u.email AS owner_email,
       (SELECT COUNT(*) FROM vehicle_listings l WHERE l.business_id = b.id) AS listing_count
     FROM businesses b
     JOIN users u ON u.id = b.owner_id
     ORDER BY CASE b.verification_status WHEN 'pending' THEN 0 WHEN 'unverified' THEN 1 ELSE 2 END,
       b.created_at DESC
     LIMIT 150`,
  );
}

export function getModerationLog(limit = 100): ModerationAction[] {
  return all<ModerationAction>(
    getDb(),
    `SELECT ma.*, u.display_name AS admin_name
     FROM moderation_actions ma
     JOIN users u ON u.id = ma.admin_id
     ORDER BY ma.created_at DESC
     LIMIT ?`,
    [limit],
  );
}

export interface DuplicateCandidate {
  a_id: number;
  a_brand: string;
  a_model: string;
  a_year: number;
  a_price: number;
  a_seller: string;
  a_slug: string;
  b_id: number;
  b_brand: string;
  b_model: string;
  b_year: number;
  b_price: number;
  b_seller: string;
  b_slug: string;
}

export function findDuplicateListings(): DuplicateCandidate[] {
  return all<DuplicateCandidate>(
    getDb(),
    `SELECT a.id AS a_id, a.brand AS a_brand, a.model AS a_model, a.year AS a_year,
       a.price AS a_price, ua.display_name AS a_seller, a.slug AS a_slug,
       b.id AS b_id, b.brand AS b_brand, b.model AS b_model, b.year AS b_year,
       b.price AS b_price, ub.display_name AS b_seller, b.slug AS b_slug
     FROM vehicle_listings a
     JOIN vehicle_listings b ON b.id > a.id
     JOIN users ua ON ua.id = a.seller_id
     JOIN users ub ON ub.id = b.seller_id
     WHERE a.status = 'active' AND b.status = 'active'
       AND lower(a.brand) = lower(b.brand)
       AND lower(a.model) = lower(b.model)
       AND abs(a.year - b.year) <= 1
       AND abs(a.mileage - b.mileage) <= 10000
       AND abs(a.price - b.price) <= a.price * 0.12
     ORDER BY a.brand, a.model, a.created_at DESC
     LIMIT 50`,
  );
}

export function getDictionaryData() {
  const db = getDb();
  return {
    brands: all<{ id: number; name: string; slug: string; model_count: number; listing_count: number }>(
      db,
      `SELECT b.id, b.name, b.slug,
        (SELECT COUNT(*) FROM vehicle_models m WHERE m.brand_id = b.id) AS model_count,
        (SELECT COUNT(*) FROM vehicle_listings l WHERE l.brand_id = b.id) AS listing_count
       FROM vehicle_brands b ORDER BY b.name ASC`,
    ),
    models: all<{ id: number; brand_id: number; name: string; slug: string }>(
      db,
      "SELECT id, brand_id, name, slug FROM vehicle_models ORDER BY name ASC",
    ),
  };
}

export function getAdminAnalytics() {
  const db = getDb();
  return {
    events: all<{ event_type: string; count: number }>(
      db,
      `SELECT event_type, COUNT(*) AS count FROM analytics_events
       WHERE created_at > datetime('now', '-30 days')
       GROUP BY event_type ORDER BY count DESC LIMIT 20`,
    ),
    cities: all<{ city: string; count: number }>(
      db,
      `SELECT location_city AS city, COUNT(*) AS count FROM vehicle_listings
       WHERE status = 'active' GROUP BY location_city ORDER BY count DESC LIMIT 10`,
    ),
    daily: all<{ day: string; count: number }>(
      db,
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count
       FROM vehicle_listings WHERE status = 'active' AND created_at > datetime('now', '-14 days')
       GROUP BY day ORDER BY day ASC`,
    ),
  };
}
