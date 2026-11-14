export type UserRole = "private" | "professional" | "admin";
export type UserStatus = "active" | "suspended";
export type ListingStatus = "draft" | "active" | "sold" | "hidden" | "removed";

export interface User {
  id: number;
  email: string;
  display_name: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  city: string | null;
  bio: string | null;
  is_demo: number;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: number;
  owner_id: number;
  name: string;
  slug: string;
  nip: string | null;
  logo_url: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  region: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  opening_hours: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  listing_count?: number;
}

export interface VehicleModel {
  id: number;
  brand_id: number;
  name: string;
  slug: string;
}

export interface Listing {
  id: number;
  public_id: string;
  slug: string;
  seller_id: number;
  business_id: number | null;
  brand_id: number | null;
  model_id: number | null;
  vehicle_category: string;
  brand: string;
  model: string;
  generation: string | null;
  version: string | null;
  year: number;
  mileage: number;
  fuel: string;
  transmission: string;
  engine_cc: number | null;
  power_hp: number | null;
  body_type: string | null;
  drive: string | null;
  doors: number | null;
  seats: number | null;
  standing_places: number | null;
  gross_weight_kg: number | null;
  payload_kg: number | null;
  axles: number | null;
  euro_standard: string | null;
  cabin_type: string | null;
  operating_hours: number | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  color: string | null;
  country_origin: string | null;
  first_registration: string | null;
  vin: string | null;
  condition: string | null;
  accident_free_declared: number | null;
  service_history: string | null;
  registered_in_pl: number | null;
  seller_type: string;
  vat_invoice: string | null;
  financing_available: number;
  location_city: string;
  location_region: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number;
  currency: string;
  deal_enabled: number;
  deal_min_price: number | null;
  swap_available: number;
  description: string;
  equipment_json: string;
  status: ListingStatus;
  moderation_status: string;
  is_featured: number;
  is_demo: number;
  views: number;
  fingerprint: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  sold_at: string | null;
  seller_name?: string;
  seller_phone?: string | null;
  seller_is_demo?: number;
  seller_avatar?: string | null;
  business_name?: string | null;
  business_verified?: string | null;
  primary_image?: string | null;
  image_count?: number;
  proof_completeness?: number | null;
  proof_format_verified?: number | null;
  proof_media_count?: number;
  business_status?: string | null;
  favorite_count?: number;
  is_favorite?: number;
}

export interface ListingMedia {
  id: number;
  listing_id: number | null;
  owner_id: number;
  purpose: string;
  storage_key: string | null;
  url: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  kind: "image" | "video" | "document";
  caption: string | null;
  category: string | null;
  position: number;
  visibility: string;
  moderation_status: string;
  created_at: string;
}

export interface ListingDetails {
  listing: Listing;
  media: ListingMedia[];
  seller: User;
  business: Business | null;
  features: string[];
  proof: ProofOverview | null;
  isFavorite: boolean;
  isOwner: boolean;
}

export interface ListingFilters {
  kategoria?: string;
  marka?: string;
  model?: string;
  generacja?: string;
  wersja?: string;
  cena_od?: number;
  cena_do?: number;
  rok_od?: number;
  rok_do?: number;
  przebieg_od?: number;
  przebieg_do?: number;
  lokalizacja?: string;
  promien?: number;
  nadwozie?: string;
  paliwo?: string;
  skrzynia?: string;
  moc_od?: number;
  moc_do?: number;
  naped?: string;
  pojemnosc_od?: number;
  pojemnosc_do?: number;
  dmc_do?: number;
  ladownosc_od?: number;
  osie_od?: number;
  euro?: string;
  kabina?: string;
  motogodziny_do?: number;
  drzwi?: number;
  miejsca?: number;
  kolor?: string;
  kraj?: string;
  rejestracja_od?: string;
  stan?: string;
  bezwypadkowy?: boolean;
  serwis?: string;
  zarejestrowany?: boolean;
  sprzedawca?: string;
  vat?: string;
  finansowanie?: boolean;
  wyposazenie?: string[];
  deal?: boolean;
  proof?: boolean;
  swap?: boolean;
  q?: string;
  sort?: string;
  page?: number;
}

export interface ListingSearchResult {
  items: Listing[];
  total: number;
  page: number;
  pages: number;
  pageSize: number;
}

export interface ProofOverview {
  checklist: ProofChecklist;
  media: ProofMediaItem[];
  documents: ProofDocumentItem[];
  damageMarkers: DamageMarker[];
  completeness: number;
  stages: Record<string, { required: number; provided: number; complete: boolean }>;
}

export interface ProofChecklist {
  id: number;
  listing_id: number;
  status: string;
  completeness: number;
  source: string;
  format_verified: number;
  verified_at: string | null;
  verified_by: number | null;
  moderation_status: string;
  created_at: string;
  updated_at: string;
}

export interface ProofMediaItem extends ListingMedia {
  proof_category: string;
  proof_title: string | null;
}

export interface ProofDocumentItem {
  id: number;
  checklist_id: number;
  media_id: number;
  category: string;
  title: string;
  visibility: string;
  contains_personal_data: number;
  created_at: string;
  url: string;
  mime: string;
  kind: string;
}

export interface DamageMarker {
  id: number;
  checklist_id: number;
  body_view: string;
  x: number;
  y: number;
  damage_type: string;
  severity: string;
  description: string | null;
  media_id: number | null;
  created_at: string;
}

export interface Conversation {
  id: number;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  subject: string | null;
  created_at: string;
  updated_at: string;
  listing_brand?: string;
  listing_model?: string;
  listing_slug?: string;
  listing_price?: number;
  listing_image?: string | null;
  buyer_name?: string;
  seller_name?: string;
  other_user_id?: number;
  other_user_name?: string;
  last_message?: string | null;
  last_message_at?: string | null;
  last_sender_id?: number | null;
  unread_count?: number;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  body: string;
  kind: string;
  created_at: string;
  read_at: string | null;
  sender_name?: string;
}

export interface DealNegotiation {
  id: number;
  public_id: string;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  conversation_id: number | null;
  status: string;
  current_offer_amount: number | null;
  initial_offer: number;
  accepted_offer_id: number | null;
  last_actor_id: number | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  listing_brand?: string;
  listing_model?: string;
  listing_version?: string | null;
  listing_year?: number;
  listing_price?: number;
  listing_slug?: string;
  listing_image?: string | null;
  buyer_name?: string;
  seller_name?: string;
  other_user_name?: string;
  unread_count?: number;
}

export interface DealOffer {
  id: number;
  negotiation_id: number;
  sender_id: number;
  amount: number;
  message: string | null;
  kind: string;
  status: string;
  expires_at: string | null;
  created_at: string;
  sender_name?: string;
  is_mine?: number;
}

export interface SwapPreference {
  listing_id: number;
  interested_brands: string;
  interested_models: string;
  body_types: string;
  year_min: number | null;
  year_max: number | null;
  max_mileage: number | null;
  target_value_min: number | null;
  target_value_max: number | null;
  cash_add_max: number | null;
  cash_accept_max: number | null;
  city: string | null;
  max_distance_km: number | null;
  open_to_any: number;
  created_at: string;
  updated_at: string;
}

export interface SwapProposal {
  id: number;
  initiator_id: number;
  receiver_id: number;
  initiator_listing_id: number;
  receiver_listing_id: number;
  cash_amount: number;
  cash_direction: "initiator_pays" | "receiver_pays" | "none";
  initial_cash_amount: number;
  initial_cash_direction: "initiator_pays" | "receiver_pays" | "none";
  message: string | null;
  status: string;
  conversation_id: number | null;
  last_actor_id?: number | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  initiator_name?: string;
  receiver_name?: string;
  initiator_brand?: string;
  initiator_model?: string;
  initiator_version?: string | null;
  initiator_year?: number;
  initiator_price?: number;
  initiator_slug?: string;
  initiator_image?: string | null;
  receiver_brand?: string;
  receiver_model?: string;
  receiver_version?: string | null;
  receiver_year?: number;
  receiver_price?: number;
  receiver_slug?: string;
  receiver_image?: string | null;
}

export interface SwapCounteroffer {
  id: number;
  proposal_id: number;
  sender_id: number;
  cash_amount: number;
  cash_direction: string;
  message: string | null;
  created_at: string;
  sender_name?: string;
}

export interface SwapMatch {
  listing: Listing;
  score: number;
  reasons: string[];
  suggestedCash: number;
  cashDirection: "initiator_pays" | "receiver_pays" | "none";
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface SavedSearch {
  id: number;
  user_id: number;
  name: string;
  query_json: string;
  notify: number;
  created_at: string;
  last_notified_at: string | null;
}

export interface Report {
  id: number;
  reporter_id: number;
  listing_id: number | null;
  reported_user_id: number | null;
  reason: string;
  description: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
  reporter_name?: string;
  listing_name?: string;
  listing_slug?: string | null;
  reported_user_name?: string;
}

export interface ModerationAction {
  id: number;
  admin_id: number;
  action: string;
  target_type: string;
  target_id: number;
  notes: string | null;
  created_at: string;
  admin_name?: string;
}

export interface UserStats {
  active_listings: number;
  total_views: number;
  conversations: number;
  active_deals: number;
  incoming_swaps: number;
  average_proof: number | null;
  unread_messages: number;
  unread_notifications: number;
}
