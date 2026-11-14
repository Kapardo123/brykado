export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'private' CHECK (role IN ('private', 'professional', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  phone TEXT,
  city TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  email_verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  avatar_url TEXT,
  bio TEXT,
  notify_messages INTEGER NOT NULL DEFAULT 1,
  notify_deals INTEGER NOT NULL DEFAULT 1,
  notify_swaps INTEGER NOT NULL DEFAULT 1,
  notify_saved_searches INTEGER NOT NULL DEFAULT 1,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  nip TEXT,
  logo_url TEXT,
  description TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  region TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  opening_hours TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS business_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (business_id, user_id)
);

CREATE TABLE IF NOT EXISTS vehicle_brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS vehicle_models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id INTEGER NOT NULL REFERENCES vehicle_brands(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  body_type TEXT,
  UNIQUE (brand_id, slug)
);

CREATE TABLE IF NOT EXISTS vehicle_generations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  model_id INTEGER NOT NULL REFERENCES vehicle_models(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  year_from INTEGER,
  year_to INTEGER
);

CREATE TABLE IF NOT EXISTS vehicle_catalog_brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (category, slug)
);

CREATE TABLE IF NOT EXISTS vehicle_catalog_models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id INTEGER NOT NULL REFERENCES vehicle_catalog_brands(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  body_type TEXT,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (brand_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_vehicle_catalog_brands_category
  ON vehicle_catalog_brands(category, name);
CREATE INDEX IF NOT EXISTS idx_vehicle_catalog_models_brand
  ON vehicle_catalog_models(brand_id, name);
CREATE INDEX IF NOT EXISTS idx_vehicle_catalog_models_category
  ON vehicle_catalog_models(category, name);

CREATE TABLE IF NOT EXISTS vehicle_catalog_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_id INTEGER REFERENCES businesses(id) ON DELETE SET NULL,
  brand_id INTEGER REFERENCES vehicle_brands(id) ON DELETE SET NULL,
  model_id INTEGER REFERENCES vehicle_models(id) ON DELETE SET NULL,
  vehicle_category TEXT NOT NULL DEFAULT 'car',
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  generation TEXT,
  version TEXT,
  year INTEGER NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  mileage INTEGER NOT NULL CHECK (mileage >= 0),
  fuel TEXT NOT NULL,
  transmission TEXT NOT NULL,
  engine_cc INTEGER CHECK (engine_cc IS NULL OR engine_cc BETWEEN 0 AND 12000),
  power_hp INTEGER CHECK (power_hp IS NULL OR power_hp BETWEEN 0 AND 2500),
  body_type TEXT,
  drive TEXT,
  doors INTEGER,
  seats INTEGER,
  standing_places INTEGER,
  gross_weight_kg INTEGER,
  payload_kg INTEGER,
  axles INTEGER,
  euro_standard TEXT,
  cabin_type TEXT,
  operating_hours INTEGER,
  length_mm INTEGER,
  width_mm INTEGER,
  height_mm INTEGER,
  color TEXT,
  country_origin TEXT,
  first_registration TEXT,
  vin TEXT,
  condition TEXT,
  accident_free_declared INTEGER,
  service_history TEXT,
  registered_in_pl INTEGER,
  seller_type TEXT NOT NULL DEFAULT 'private',
  vat_invoice TEXT,
  financing_available INTEGER NOT NULL DEFAULT 0,
  location_city TEXT NOT NULL,
  location_region TEXT,
  latitude REAL,
  longitude REAL,
  price INTEGER NOT NULL CHECK (price >= 0),
  currency TEXT NOT NULL DEFAULT 'PLN',
  deal_enabled INTEGER NOT NULL DEFAULT 0,
  deal_min_price INTEGER,
  swap_available INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  equipment_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'sold', 'hidden', 'removed')),
  moderation_status TEXT NOT NULL DEFAULT 'ok' CHECK (moderation_status IN ('ok', 'queued', 'rejected')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  fingerprint TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  published_at TEXT,
  sold_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_listings_status_published ON vehicle_listings(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_brand_model ON vehicle_listings(brand, model);
CREATE INDEX IF NOT EXISTS idx_listings_category ON vehicle_listings(vehicle_category, status);
CREATE INDEX IF NOT EXISTS idx_listings_price ON vehicle_listings(price);
CREATE INDEX IF NOT EXISTS idx_listings_year ON vehicle_listings(year);
CREATE INDEX IF NOT EXISTS idx_listings_mileage ON vehicle_listings(mileage);
CREATE INDEX IF NOT EXISTS idx_listings_fuel ON vehicle_listings(fuel);
CREATE INDEX IF NOT EXISTS idx_listings_seller ON vehicle_listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_business ON vehicle_listings(business_id);
CREATE INDEX IF NOT EXISTS idx_listings_deal ON vehicle_listings(deal_enabled, status);
CREATE INDEX IF NOT EXISTS idx_listings_swap ON vehicle_listings(swap_available, status);
CREATE INDEX IF NOT EXISTS idx_listings_featured ON vehicle_listings(is_featured, status);
CREATE INDEX IF NOT EXISTS idx_listings_created ON vehicle_listings(created_at DESC);

CREATE TABLE IF NOT EXISTS vehicle_specifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  spec_key TEXT NOT NULL,
  spec_value TEXT NOT NULL,
  UNIQUE (listing_id, spec_key)
);

CREATE TABLE IF NOT EXISTS vehicle_features (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  UNIQUE (listing_id, feature)
);

CREATE TABLE IF NOT EXISTS vehicle_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL DEFAULT 'listing',
  storage_key TEXT,
  url TEXT NOT NULL,
  thumb_url TEXT,
  mime TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  kind TEXT NOT NULL DEFAULT 'image' CHECK (kind IN ('image', 'video', 'document')),
  caption TEXT,
  category TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  moderation_status TEXT NOT NULL DEFAULT 'ok' CHECK (moderation_status IN ('ok', 'queued', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_media_listing ON vehicle_media(listing_id, purpose, position);
CREATE INDEX IF NOT EXISTS idx_media_owner ON vehicle_media(owner_id);

CREATE VIEW IF NOT EXISTS vehicle_locations AS
  SELECT id AS listing_id, location_city AS city, location_region AS region, latitude, longitude
  FROM vehicle_listings;

CREATE TABLE IF NOT EXISTS listing_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_status_history_listing ON listing_status_history(listing_id, created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_listing ON favorites(listing_id);

CREATE TABLE IF NOT EXISTS saved_searches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query_json TEXT NOT NULL,
  notify INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_notified_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON saved_searches(user_id);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (listing_id, buyer_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_buyer ON conversations(buyer_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_seller ON conversations(seller_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'message',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  read_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(conversation_id, read_at);

CREATE TABLE IF NOT EXISTS blocked_users (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, blocked_user_id)
);

CREATE TABLE IF NOT EXISTS deal_negotiations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id TEXT NOT NULL UNIQUE,
  listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id INTEGER REFERENCES conversations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'viewed', 'countered', 'accepted', 'rejected', 'cancelled', 'expired', 'closed')),
  current_offer_amount INTEGER,
  initial_offer INTEGER NOT NULL,
  accepted_offer_id INTEGER,
  last_actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  closed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_deals_buyer ON deal_negotiations(buyer_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_deals_seller ON deal_negotiations(seller_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_deals_listing ON deal_negotiations(listing_id);
CREATE INDEX IF NOT EXISTS idx_deals_status ON deal_negotiations(status, expires_at);

CREATE TABLE IF NOT EXISTS deal_offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  negotiation_id INTEGER NOT NULL REFERENCES deal_negotiations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  message TEXT,
  kind TEXT NOT NULL DEFAULT 'offer' CHECK (kind IN ('offer', 'counter')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'superseded', 'withdrawn', 'expired')),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_offers_negotiation ON deal_offers(negotiation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_offers_status ON deal_offers(negotiation_id, status);

CREATE TABLE IF NOT EXISTS swap_preferences (
  listing_id INTEGER PRIMARY KEY REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  interested_brands TEXT NOT NULL DEFAULT '[]',
  interested_models TEXT NOT NULL DEFAULT '[]',
  body_types TEXT NOT NULL DEFAULT '[]',
  year_min INTEGER,
  year_max INTEGER,
  max_mileage INTEGER,
  target_value_min INTEGER,
  target_value_max INTEGER,
  cash_add_max INTEGER,
  cash_accept_max INTEGER,
  city TEXT,
  max_distance_km INTEGER,
  open_to_any INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS swap_proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  initiator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  initiator_listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  receiver_listing_id INTEGER NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  cash_amount INTEGER NOT NULL DEFAULT 0 CHECK (cash_amount >= 0),
  cash_direction TEXT NOT NULL DEFAULT 'none' CHECK (cash_direction IN ('initiator_pays', 'receiver_pays', 'none')),
  initial_cash_amount INTEGER NOT NULL DEFAULT 0,
  initial_cash_direction TEXT NOT NULL DEFAULT 'none' CHECK (initial_cash_direction IN ('initiator_pays', 'receiver_pays', 'none')),
  message TEXT,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'viewed', 'countered', 'accepted', 'rejected', 'cancelled', 'completed', 'expired')),
  conversation_id INTEGER REFERENCES conversations(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT,
  CHECK (initiator_listing_id <> receiver_listing_id)
);

CREATE INDEX IF NOT EXISTS idx_swaps_initiator ON swap_proposals(initiator_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_swaps_receiver ON swap_proposals(receiver_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_swaps_status ON swap_proposals(status);

CREATE TABLE IF NOT EXISTS swap_counteroffers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id INTEGER NOT NULL REFERENCES swap_proposals(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cash_amount INTEGER NOT NULL DEFAULT 0 CHECK (cash_amount >= 0),
  cash_direction TEXT NOT NULL DEFAULT 'none' CHECK (cash_direction IN ('initiator_pays', 'receiver_pays', 'none')),
  message TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_swap_counteroffers_proposal ON swap_counteroffers(proposal_id, created_at);

CREATE TABLE IF NOT EXISTS proof_checklists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL UNIQUE REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'complete', 'paused')),
  completeness INTEGER NOT NULL DEFAULT 0 CHECK (completeness BETWEEN 0 AND 100),
  source TEXT NOT NULL DEFAULT 'seller',
  format_verified INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  moderation_status TEXT NOT NULL DEFAULT 'ok' CHECK (moderation_status IN ('ok', 'queued', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS proof_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  checklist_id INTEGER NOT NULL REFERENCES proof_checklists(id) ON DELETE CASCADE,
  media_id INTEGER NOT NULL UNIQUE REFERENCES vehicle_media(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_proof_media_checklist ON proof_media(checklist_id, category);

CREATE TABLE IF NOT EXISTS proof_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  checklist_id INTEGER NOT NULL REFERENCES proof_checklists(id) ON DELETE CASCADE,
  media_id INTEGER NOT NULL UNIQUE REFERENCES vehicle_media(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'service_docs',
  title TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  contains_personal_data INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS proof_damage_markers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  checklist_id INTEGER NOT NULL REFERENCES proof_checklists(id) ON DELETE CASCADE,
  body_view TEXT NOT NULL DEFAULT 'front' CHECK (body_view IN ('front', 'rear', 'left', 'right', 'top')),
  x REAL NOT NULL CHECK (x BETWEEN 0 AND 1),
  y REAL NOT NULL CHECK (y BETWEEN 0 AND 1),
  damage_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'drobne' CHECK (severity IN ('drobne', 'srednie', 'powazne')),
  description TEXT,
  media_id INTEGER REFERENCES vehicle_media(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_proof_damage_checklist ON proof_damage_markers(checklist_id);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER REFERENCES vehicle_listings(id) ON DELETE SET NULL,
  reported_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS moderation_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_created ON moderation_actions(created_at DESC);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  listing_id INTEGER REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_listing ON analytics_events(listing_id, created_at DESC);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent_hash TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS rate_limit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_bucket ON rate_limit_events(bucket, created_at);

CREATE VIRTUAL TABLE IF NOT EXISTS listing_search USING fts5(
  brand,
  model,
  version,
  description,
  content='vehicle_listings',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS listing_search_insert AFTER INSERT ON vehicle_listings BEGIN
  INSERT INTO listing_search(rowid, brand, model, version, description)
  VALUES (new.id, new.brand, new.model, COALESCE(new.version, ''), new.description);
END;

CREATE TRIGGER IF NOT EXISTS listing_search_delete AFTER DELETE ON vehicle_listings BEGIN
  INSERT INTO listing_search(listing_search, rowid, brand, model, version, description)
  VALUES ('delete', old.id, old.brand, old.model, COALESCE(old.version, ''), old.description);
END;

CREATE TRIGGER IF NOT EXISTS listing_search_update AFTER UPDATE OF brand, model, version, description ON vehicle_listings BEGIN
  INSERT INTO listing_search(listing_search, rowid, brand, model, version, description)
  VALUES ('delete', old.id, old.brand, old.model, COALESCE(old.version, ''), old.description);
  INSERT INTO listing_search(rowid, brand, model, version, description)
  VALUES (new.id, new.brand, new.model, COALESCE(new.version, ''), new.description);
END;
`;
