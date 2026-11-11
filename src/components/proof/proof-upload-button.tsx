"use client";

import { ACCEPTED_IMAGE_MIME } from "@/lib/constants";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, Loader2, UploadCloud } from "lucide-react";

export function ProofUploadButton({
  listingId,
  category,
  label,
  kind,
  required,
}: {
  listingId: number;
  category: string;
  label: string;
  kind: "image" | "video" | "document";
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [title, setTitle] = useState("");
  const [publicDocument, setPublicDocument] = useState(false);
  const router = useRouter();

  const accept =
    kind === "image"
      ? ACCEPTED_IMAGE_MIME
      : kind === "video"
        ? "video/mp4,video/webm"
        : "application/pdf";

  async function upload(file: File) {
    setError("");
    setSuccess(false);
    const max = kind === "video" ? 60 * 1024 * 1024 : 12 * 1024 * 1024;
    if (file.size > max) {
      setError(kind === "video" ? "Film może mieć maksymalnie 60 MB." : "Plik może mieć maksymalnie 12 MB.");
      return;
    }
    setUploading(true);
    try {
      const data = new FormData();
      data.append("file", file);
      data.append("purpose", "proof");
      data.append("listingId", String(listingId));
      data.append("category", category);
      if (kind === "document") {
        data.append("title", title.trim() || "Dokument serwisowy");
        data.append("visibility", publicDocument ? "public" : "private");
      }
      const response = await fetch("/api/uploads", { method: "POST", body: data });
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(json.error || "Nie udało się dodać pliku.");
        return;
      }
      setSuccess(true);
      setTitle("");
      router.refresh();
      window.setTimeout(() => setSuccess(false), 2500);
    } catch {
      setError("Nie udało się dodać pliku. Spróbuj ponownie.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`proof-upload${kind === "document" ? " proof-upload-doc" : ""}`}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload(file);
        }}
      />
      {kind === "document" ? (
        <div className="proof-doc-fields">
          <input
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nazwa dokumentu, np. faktura serwisowa 2024"
            maxLength={160}
            aria-label="Nazwa dokumentu"
          />
          <label className="checkbox-label">
            <input type="checkbox" checked={publicDocument} onChange={(event) => setPublicDocument(event.target.checked)} />
            <span>Udostępnij publicznie (usuń dane osobowe)</span>
          </label>
        </div>
      ) : null}
      <button
        type="button"
        className="proof-upload-button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? <Loader2 size={14} className="spin" /> : success ? <Check size={14} /> : kind === "document" ? <FileText size={14} /> : <UploadCloud size={14} />}
        {uploading ? "Dodawanie…" : success ? "Dodano" : `Dodaj ${kind === "video" ? "film" : kind === "document" ? "dokument" : "zdjęcie"}`}
      </button>
      <span className="proof-upload-hint">
        {required ? "Materiał wymagany do pełnej dokumentacji" : "Materiał opcjonalny"} ·{" "}
        {kind === "video" ? "MP4/WebM, maks. 60 MB" : kind === "document" ? "PDF, maks. 12 MB" : "JPG/PNG/WebP/AVIF, maks. 12 MB"}
      </span>
      {error ? <span className="proof-upload-error">{error}</span> : null}
      <span className="sr-only">{label}</span>
    </div>
  );
}
