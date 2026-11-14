import { getDb } from "@/lib/db";
import { all, get, nowIso, run } from "@/lib/db/helpers";
import { calculateProofProgress } from "@/lib/proof-utils";
import type {
  DamageMarker,
  Listing,
  ProofChecklist,
  ProofDocumentItem,
  ProofMediaItem,
  ProofOverview,
} from "@/lib/types";

export function getProofChecklistByListing(listingId: number): ProofChecklist | undefined {
  return get<ProofChecklist>(getDb(), "SELECT * FROM proof_checklists WHERE listing_id = ?", [
    listingId,
  ]);
}

export function ensureProofChecklist(listingId: number): ProofChecklist {
  const db = getDb();
  const existing = get<ProofChecklist>(db, "SELECT * FROM proof_checklists WHERE listing_id = ?", [
    listingId,
  ]);
  if (existing) return existing;
  const result = run(db, "INSERT INTO proof_checklists (listing_id) VALUES (?)", [listingId]);
  return get<ProofChecklist>(db, "SELECT * FROM proof_checklists WHERE id = ?", [
    result.lastInsertRowid,
  ]) as ProofChecklist;
}

export function getProofMedia(checklistId: number): ProofMediaItem[] {
  return all<ProofMediaItem>(
    getDb(),
    `SELECT vm.*, pm.category AS proof_category, pm.title AS proof_title
     FROM proof_media pm
     JOIN vehicle_media vm ON vm.id = pm.media_id
     WHERE pm.checklist_id = ?
     ORDER BY pm.sort_order ASC, pm.id ASC`,
    [checklistId],
  );
}

export function getProofDocuments(
  checklistId: number,
  includePrivate = false,
): ProofDocumentItem[] {
  const visibility = includePrivate ? "" : "AND pd.visibility = 'public'";
  return all<ProofDocumentItem>(
    getDb(),
    `SELECT pd.*, vm.url, vm.mime, vm.kind
     FROM proof_documents pd
     JOIN vehicle_media vm ON vm.id = pd.media_id
     WHERE pd.checklist_id = ? ${visibility}
     ORDER BY pd.created_at DESC`,
    [checklistId],
  );
}

export function getDamageMarkers(checklistId: number): DamageMarker[] {
  return all<DamageMarker>(
    getDb(),
    "SELECT * FROM proof_damage_markers WHERE checklist_id = ? ORDER BY created_at ASC",
    [checklistId],
  );
}

export function refreshProofCompleteness(checklistId: number): number {
  const db = getDb();
  const categories = all<{ category: string }>(
    db,
    "SELECT DISTINCT category FROM proof_media WHERE checklist_id = ?",
    [checklistId],
  );
  const progress = calculateProofProgress(categories.map((row) => row.category));
  run(
    db,
    "UPDATE proof_checklists SET completeness = ?, status = ?, updated_at = ? WHERE id = ?",
    [
      progress.completeness,
      progress.completeness >= 100 ? "complete" : "in_progress",
      nowIso(),
      checklistId,
    ],
  );
  return progress.completeness;
}

export function getProofOverview(
  listingId: number,
  options: { includePrivate?: boolean } = {},
): ProofOverview | null {
  const checklist = getProofChecklistByListing(listingId);
  if (!checklist) return null;
  const media = getProofMedia(checklist.id);
  const documents = getProofDocuments(checklist.id, options.includePrivate);
  const damageMarkers = getDamageMarkers(checklist.id);
  const progress = calculateProofProgress(media.map((item) => item.proof_category));

  if (checklist.completeness !== progress.completeness) {
    run(
      getDb(),
      "UPDATE proof_checklists SET completeness = ?, status = ?, updated_at = ? WHERE id = ?",
      [
        progress.completeness,
        progress.completeness >= 100 ? "complete" : "in_progress",
        nowIso(),
        checklist.id,
      ],
    );
    checklist.completeness = progress.completeness;
    checklist.status = progress.completeness >= 100 ? "complete" : "in_progress";
  }

  return {
    checklist: { ...checklist },
    media: media.map((item) => ({ ...item })),
    documents: documents.map((item) => ({ ...item })),
    damageMarkers: damageMarkers.map((item) => ({ ...item })),
    completeness: progress.completeness,
    stages: progress.stages,
  };
}

export function getProofForOwner(
  listingId: number,
  userId: number,
): { listing: Listing; proof: ProofOverview | null } | null {
  const db = getDb();
  const listing = get<Listing>(
    db,
    "SELECT * FROM vehicle_listings WHERE id = ? AND seller_id = ?",
    [listingId, userId],
  );
  if (!listing) return null;
  const checklist = ensureProofChecklist(listingId);
  const proof = getProofOverview(listingId, { includePrivate: true });
  void checklist;
  return { listing, proof };
}

export function listProofsForAdmin(): Array<ProofChecklist & {
  brand: string;
  model: string;
  year: number;
  slug: string;
  seller_name: string;
  media_count: number;
  listing_status: string;
}> {
  return all<ProofChecklist & {
    brand: string;
    model: string;
    year: number;
    slug: string;
    seller_name: string;
    media_count: number;
    listing_status: string;
  }>(
    getDb(),
    `SELECT pc.*, l.brand, l.model, l.year, l.slug, u.display_name AS seller_name,
       (SELECT COUNT(*) FROM proof_media pm WHERE pm.checklist_id = pc.id) AS media_count
     FROM proof_checklists pc
     JOIN vehicle_listings l ON l.id = pc.listing_id
     JOIN users u ON u.id = l.seller_id
     ORDER BY pc.updated_at DESC`,
  );
}

export function countProofsAwaitingUser(userId: number): number {
  return (
    get<{ count: number }>(
      getDb(),
      `SELECT COUNT(*) AS count
       FROM proof_checklists pc
       JOIN vehicle_listings l ON l.id = pc.listing_id
       WHERE l.seller_id = ?
         AND l.status IN ('active', 'draft')
         AND pc.completeness > 0
         AND pc.completeness < 100
         AND (
           EXISTS (SELECT 1 FROM proof_media pm WHERE pm.checklist_id = pc.id)
           OR EXISTS (SELECT 1 FROM proof_documents pd WHERE pd.checklist_id = pc.id)
         )`,
      [userId],
    )?.count ?? 0
  );
}
