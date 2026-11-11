import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get, nowIso, run } from "@/lib/db/helpers";
import { PROOF_CATEGORIES, type ProofCategory } from "@/lib/constants";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security/request";
import { deleteStoredUpload, purgeOrphanedListingUploads, storeUpload } from "@/lib/uploads";
import { ensureProofChecklist, refreshProofCompleteness } from "@/lib/queries/proof";
import type { Business } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  if (!(await assertSameOrigin(request))) {
    return jsonError("Nieprawidłowe źródło żądania.", 403);
  }
  const user = await getCurrentUser();
  if (!user) return jsonError("Zaloguj się, aby dodać pliki.", 401);

  const ip = await getClientIp();
  const limit = consumeRateLimit("upload", `${user.id}:${ip}`, 80, 60 * 60);
  if (!limit.allowed) {
    return jsonError("Zbyt wiele przesłanych plików. Spróbuj ponownie później.", 429);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 65 * 1024 * 1024) return jsonError("Plik jest zbyt duży.", 413);

  void purgeOrphanedListingUploads().catch((error) => {
    console.error("[brykado-upload] Czyszczenie osieroconych plików nie powiodło się.", error);
  });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Nie udało się odczytać formularza.");
  }
  const file = form.get("file");
  const purpose = String(form.get("purpose") || "");
  if (!(file instanceof File)) return jsonError("Nie wybrano pliku.");
  if (!["listing", "proof", "avatar", "business"].includes(purpose)) {
    return jsonError("Nieprawidłowy cel przesłania pliku.");
  }

  const db = getDb();
  let listingId: number | null = null;
  let category: ProofCategory | null = null;
  let allowedKinds: Array<"image" | "video" | "document">;
  let visibility = "public";
  let title: string | null = null;
  let checklistId: number | null = null;

  if (purpose === "proof" || purpose === "listing") {
    const rawListingId = form.get("listingId");
    if (rawListingId !== null && String(rawListingId).trim() !== "") {
      listingId = Number(rawListingId);
      if (!Number.isInteger(listingId) || listingId <= 0) {
        return jsonError("Nieprawidłowy identyfikator ogłoszenia.");
      }
      const listing = get<{ seller_id: number }>(
        db,
        "SELECT seller_id FROM vehicle_listings WHERE id = ?",
        [listingId],
      );
      if (!listing || listing.seller_id !== user.id) {
        return jsonError("Możesz dodawać pliki tylko do własnego ogłoszenia.", 403);
      }
    }
    if (purpose === "proof" && !listingId) {
      return jsonError("Brak identyfikatora ogłoszenia dla dokumentacji Proof.");
    }
  }

  if (purpose === "listing") {
    allowedKinds = ["image"];
  } else if (purpose === "proof") {
    const categoryValue = String(form.get("category") || "");
    if (!(categoryValue in PROOF_CATEGORIES)) {
      return jsonError("Nieprawidłowy etap dokumentacji Proof.");
    }
    category = categoryValue as ProofCategory;
    const definition = PROOF_CATEGORIES[category];
    allowedKinds = [definition.kind];
    visibility = definition.kind === "document" ? "private" : String(form.get("visibility") || "public");
    if (!["public", "private"].includes(visibility)) visibility = "public";
    title = String(form.get("title") || "").trim().slice(0, 160) || null;
  } else {
    allowedKinds = ["image"];
  }

  let stored: Awaited<ReturnType<typeof storeUpload>>;
  try {
    stored = await storeUpload(file, { ownerId: user.id, allowed: allowedKinds });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Nie udało się dodać pliku.");
  }

  try {
    if (purpose === "avatar") {
      const media = run(
        db,
        `INSERT INTO vehicle_media (owner_id, purpose, storage_key, url, mime, size_bytes, width, height, kind, visibility, created_at)
         VALUES (?, 'avatar', ?, '/placeholder', ?, ?, ?, ?, 'image', 'public', ?)`,
        [
          user.id,
          stored.storageKey,
          stored.mime,
          stored.sizeBytes,
          stored.width,
          stored.height,
          nowIso(),
        ],
      );
      const url = `/api/media/${media.lastInsertRowid}`;
      run(db, "UPDATE vehicle_media SET url = ? WHERE id = ?", [url, media.lastInsertRowid]);
      run(
        db,
        `INSERT INTO user_profiles (user_id, avatar_url, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET avatar_url = excluded.avatar_url, updated_at = excluded.updated_at`,
        [user.id, url, nowIso()],
      );
      return NextResponse.json({ id: media.lastInsertRowid, url, kind: stored.kind });
    }

    if (purpose === "business") {
      const business = get<Business>(db, "SELECT * FROM businesses WHERE owner_id = ?", [user.id]);
      if (!business) {
        await deleteStoredUpload(stored.storageKey);
        return jsonError("Najpierw utwórz profil firmy.", 400);
      }
      const media = run(
        db,
        `INSERT INTO vehicle_media (owner_id, purpose, storage_key, url, mime, size_bytes, width, height, kind, visibility, created_at)
         VALUES (?, 'business', ?, '/placeholder', ?, ?, ?, ?, 'image', 'public', ?)`,
        [
          user.id,
          stored.storageKey,
          stored.mime,
          stored.sizeBytes,
          stored.width,
          stored.height,
          nowIso(),
        ],
      );
      const url = `/api/media/${media.lastInsertRowid}`;
      run(db, "UPDATE vehicle_media SET url = ? WHERE id = ?", [url, media.lastInsertRowid]);
      run(db, "UPDATE businesses SET logo_url = ?, updated_at = ? WHERE id = ?", [
        url,
        nowIso(),
        business.id,
      ]);
      return NextResponse.json({ id: media.lastInsertRowid, url, kind: stored.kind });
    }

    if (purpose === "proof" && listingId && category) {
      const checklist = ensureProofChecklist(listingId);
      checklistId = checklist.id;
      const media = run(
        db,
        `INSERT INTO vehicle_media
          (listing_id, owner_id, purpose, storage_key, url, mime, size_bytes, width, height, kind, category, visibility, created_at)
         VALUES (?, ?, 'proof', ?, '/placeholder', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          listingId,
          user.id,
          stored.storageKey,
          stored.mime,
          stored.sizeBytes,
          stored.width,
          stored.height,
          stored.kind,
          category,
          visibility,
          nowIso(),
        ],
      );
      const url = `/api/media/${media.lastInsertRowid}`;
      run(db, "UPDATE vehicle_media SET url = ? WHERE id = ?", [url, media.lastInsertRowid]);
      if (stored.kind === "document") {
        run(
          db,
          `INSERT INTO proof_documents (checklist_id, media_id, category, title, visibility, contains_personal_data, created_at)
           VALUES (?, ?, 'service_docs', ?, ?, 1, ?)`,
          [checklist.id, media.lastInsertRowid, title || "Dokument serwisowy", visibility, nowIso()],
        );
      } else {
        run(
          db,
          `INSERT INTO proof_media (checklist_id, media_id, category, title, visibility, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [checklist.id, media.lastInsertRowid, category, title || PROOF_CATEGORIES[category].label, visibility, nowIso()],
        );
      }
      refreshProofCompleteness(checklist.id);
      run(
        db,
        "INSERT INTO analytics_events (event_type, user_id, listing_id, metadata_json) VALUES ('proof_media_added', ?, ?, ?)",
        [user.id, listingId, JSON.stringify({ category, kind: stored.kind })],
      );
      return NextResponse.json({ id: media.lastInsertRowid, url, kind: stored.kind, category });
    }

    const media = run(
      db,
      `INSERT INTO vehicle_media
        (listing_id, owner_id, purpose, storage_key, url, mime, size_bytes, width, height, kind, visibility, created_at)
       VALUES (?, ?, 'listing', ?, '/placeholder', ?, ?, ?, ?, 'image', 'public', ?)`,
      [
        listingId,
        user.id,
        stored.storageKey,
        stored.mime,
        stored.sizeBytes,
        stored.width,
        stored.height,
        nowIso(),
      ],
    );
    const url = `/api/media/${media.lastInsertRowid}`;
    run(db, "UPDATE vehicle_media SET url = ? WHERE id = ?", [url, media.lastInsertRowid]);
    return NextResponse.json({ id: media.lastInsertRowid, url, kind: stored.kind });
  } catch (error) {
    await deleteStoredUpload(stored.storageKey);
    if (checklistId) refreshProofCompleteness(checklistId);
    console.error("[brykado-upload] Zapis pliku nie powiódł się.", error);
    return jsonError("Nie udało się zapisać pliku.", 500);
  }
}
