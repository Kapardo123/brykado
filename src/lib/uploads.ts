import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
} from "@/lib/constants";

export const UPLOAD_ROOT =
  process.env.BRYKADO_UPLOAD_ROOT ||
  (process.env.VERCEL
    ? path.join("/tmp", "brykado-uploads")
    : path.join(process.cwd(), "data", "uploads"));

export interface StoredUpload {
  storageKey: string;
  mime: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  kind: "image" | "video" | "document";
}

function magicKind(buffer: Buffer): "image" | "video" | "document" | null {
  if (buffer.length > 12) {
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image";
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return "image";
    }
    if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
      return "image";
    }
    if (buffer.subarray(4, 12).toString("ascii").includes("ftypavif")) return "image";
    if (buffer.subarray(4, 8).toString("ascii") === "ftyp") return "video";
    if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return "video";
    if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return "document";
  }
  return null;
}

export async function storeUpload(
  file: File,
  options: {
    ownerId: number;
    allowed: Array<"image" | "video" | "document">;
  },
): Promise<StoredUpload> {
  if (!options.allowed.length) throw new Error("Ten typ pliku nie jest tutaj dozwolony.");
  if (file.size <= 0) throw new Error("Plik jest pusty.");
  if (file.size > MAX_VIDEO_BYTES) throw new Error("Plik jest zbyt duży.");

  const input = Buffer.from(await file.arrayBuffer());
  const detected = magicKind(input);
  if (!detected || !options.allowed.includes(detected)) {
    throw new Error("Nieobsługiwany format pliku.");
  }

  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
  const storageKey = `${randomUUID()}`;

  if (detected === "image") {
    if (file.size > MAX_IMAGE_BYTES) throw new Error("Zdjęcie może mieć maksymalnie 12 MB.");
    let processed: Buffer;
    try {
      processed = await sharp(input, { failOn: "error", limitInputPixels: 60_000_000 })
        .rotate()
        .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toBuffer();
    } catch {
      throw new Error("Nie udało się przetworzyć zdjęcia. Wybierz plik JPG, PNG, WebP lub AVIF.");
    }
    const metadata = await sharp(processed).metadata();
    const filename = `${storageKey}.webp`;
    await fs.writeFile(path.join(UPLOAD_ROOT, filename), processed);
    return {
      storageKey: filename,
      mime: "image/webp",
      sizeBytes: processed.byteLength,
      width: metadata.width || null,
      height: metadata.height || null,
      kind: "image",
    };
  }

  if (detected === "video") {
    if (file.size > MAX_VIDEO_BYTES) throw new Error("Film może mieć maksymalnie 60 MB.");
    const mp4 = input.subarray(4, 8).toString("ascii") === "ftyp";
    const webm = input[0] === 0x1a && input[1] === 0x45 && input[2] === 0xdf && input[3] === 0xa3;
    const mime = mp4 ? "video/mp4" : webm ? "video/webm" : "";
    if (!mime) throw new Error("Dozwolone są filmy MP4 i WebM.");
    const filename = `${storageKey}.${mp4 ? "mp4" : "webm"}`;
    await fs.writeFile(path.join(UPLOAD_ROOT, filename), input);
    return {
      storageKey: filename,
      mime,
      sizeBytes: input.byteLength,
      width: null,
      height: null,
      kind: "video",
    };
  }

  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("Dokument może mieć maksymalnie 12 MB.");
  const filename = `${storageKey}.pdf`;
  await fs.writeFile(path.join(UPLOAD_ROOT, filename), input);
  return {
    storageKey: filename,
    mime: "application/pdf",
    sizeBytes: input.byteLength,
    width: null,
    height: null,
    kind: "document",
  };
}

export async function deleteStoredUpload(storageKey: string | null): Promise<void> {
  if (!storageKey || !/^[a-f0-9-]+\.(webp|mp4|webm|pdf)$/i.test(storageKey)) return;
  try {
    await fs.unlink(path.join(UPLOAD_ROOT, storageKey));
  } catch {
    // Missing files are already effectively deleted.
  }
}

export async function deleteStoredUploadIfUnreferenced(storageKey: string): Promise<void> {
  const { getDb } = await import("@/lib/db");
  const { get } = await import("@/lib/db/helpers");
  const reference = get<{ count: number }>(
    getDb(),
    "SELECT COUNT(*) AS count FROM vehicle_media WHERE storage_key = ?",
    [storageKey],
  );
  if (!reference?.count) await deleteStoredUpload(storageKey);
}

const ORPHAN_TTL_HOURS = 72;
let lastPurgeAt = 0;

/** Usuwa zdjęcia ogłoszeń, które nie zostały przypisane do żadnego ogłoszenia (np. porzucony szkic). */
export async function purgeOrphanedListingUploads(): Promise<void> {
  if (Date.now() - lastPurgeAt < 60 * 60 * 1000) return;
  lastPurgeAt = Date.now();
  const { getDb } = await import("@/lib/db");
  const { all, run } = await import("@/lib/db/helpers");
  const cutoff = new Date(Date.now() - ORPHAN_TTL_HOURS * 60 * 60 * 1000).toISOString();
  const orphans = all<{ id: number; storage_key: string }>(
    getDb(),
    `SELECT id, storage_key FROM vehicle_media
     WHERE purpose = 'listing' AND listing_id IS NULL AND storage_key IS NOT NULL AND created_at < ?
     LIMIT 200`,
    [cutoff],
  );
  for (const orphan of orphans) {
    await deleteStoredUpload(orphan.storage_key);
    run(getDb(), "DELETE FROM vehicle_media WHERE id = ?", [orphan.id]);
  }
}

export function uploadPath(storageKey: string): string {
  if (!/^[a-f0-9-]+\.(webp|mp4|webm|pdf)$/i.test(storageKey)) {
    throw new Error("Nieprawidłowy identyfikator pliku.");
  }
  return path.join(UPLOAD_ROOT, storageKey);
}
