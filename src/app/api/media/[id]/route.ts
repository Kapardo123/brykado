import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get } from "@/lib/db/helpers";
import { uploadPath } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface MediaRow {
  id: number;
  listing_id: number | null;
  owner_id: number;
  purpose: string;
  storage_key: string | null;
  url: string;
  mime: string;
  kind: string;
  visibility: string;
  listing_status: string | null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const mediaId = Number(id);
  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    return new NextResponse("Nie znaleziono pliku.", { status: 404 });
  }
  const media = get<MediaRow>(
    getDb(),
    `SELECT m.id, m.listing_id, m.owner_id, m.purpose, m.storage_key, m.url, m.mime, m.kind,
       m.visibility, l.status AS listing_status
     FROM vehicle_media m
     LEFT JOIN vehicle_listings l ON l.id = m.listing_id
     WHERE m.id = ?`,
    [mediaId],
  );
  if (!media) return new NextResponse("Nie znaleziono pliku.", { status: 404 });
  if (!media.storage_key) {
    if (media.url.startsWith("/")) {
      return NextResponse.redirect(new URL(media.url, request.url), 302);
    }
    return new NextResponse("Plik niedostępny.", { status: 404 });
  }

  const viewer = await getCurrentUser();
  const isOwner = viewer?.id === media.owner_id;
  const isAdmin = viewer?.role === "admin";
  const publicListing = media.listing_status === "active" || media.listing_status === "sold";
  let allowed = false;

  if (isOwner || isAdmin) {
    allowed = true;
  } else if (media.purpose === "avatar" || media.purpose === "business") {
    allowed = true;
  } else if (media.listing_id == null) {
    allowed = false;
  } else if (publicListing) {
    if (media.purpose === "listing") allowed = true;
    if (media.purpose === "proof" && media.visibility === "public") allowed = true;
  }

  if (!allowed) {
    return new NextResponse("Brak dostępu do pliku.", { status: 403 });
  }

  let filePath: string;
  try {
    filePath = uploadPath(media.storage_key);
  } catch {
    return new NextResponse("Nieprawidłowa ścieżka pliku.", { status: 404 });
  }

  let file: Buffer;
  try {
    file = await fs.readFile(filePath);
  } catch {
    return new NextResponse("Plik nie istnieje.", { status: 404 });
  }

  const total = file.byteLength;
  const range = request.headers.get("range");
  const isPrivate = !publicListing && (media.visibility === "private" || media.listing_id == null);
  const headers = new Headers({
    "Content-Type": media.mime,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `inline; filename="brykado-${media.id}.${media.kind === "image" ? "webp" : media.kind === "video" ? "mp4" : "pdf"}"`,
    "Cache-Control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
  });
  if (media.kind === "document") {
    headers.set("Content-Security-Policy", "sandbox");
  }

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start <= end && start < total) {
        const chunk = file.subarray(start, end + 1);
        headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
        headers.set("Content-Length", String(chunk.byteLength));
        return new NextResponse(new Uint8Array(chunk), { status: 206, headers });
      }
      headers.set("Content-Range", `bytes */${total}`);
      return new NextResponse(null, { status: 416, headers });
    }
  }

  headers.set("Content-Length", String(total));
  return new NextResponse(new Uint8Array(file), { status: 200, headers });
}
