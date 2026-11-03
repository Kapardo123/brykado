"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";

export function ImageUploader({
  purpose,
  currentUrl,
  name,
  shape = "avatar",
}: {
  purpose: "avatar" | "business";
  currentUrl?: string | null;
  name: string;
  shape?: "avatar" | "square";
}) {
  const [preview, setPreview] = useState(currentUrl || "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const initial = name.slice(0, 1).toUpperCase();

  async function upload(file: File) {
    setError("");
    if (file.size > 12 * 1024 * 1024) {
      setError("Zdjęcie może mieć maksymalnie 12 MB.");
      return;
    }
    setUploading(true);
    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", purpose);
      const response = await fetch("/api/uploads", { method: "POST", body: formData });
      const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!response.ok || !json.url) {
        setError(json.error || "Nie udało się dodać zdjęcia.");
        setPreview(currentUrl || "");
        return;
      }
      setPreview(json.url);
      router.refresh();
    } catch {
      setError("Nie udało się dodać zdjęcia.");
      setPreview(currentUrl || "");
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`image-uploader image-uploader-${shape}`}>
      <button type="button" className="image-uploader-preview" onClick={() => inputRef.current?.click()} disabled={uploading} aria-label="Zmień zdjęcie">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" />
        ) : (
          <span>{initial}</span>
        )}
        <span className="image-uploader-overlay">
          {uploading ? <Loader2 size={17} className="spin" /> : <Camera size={17} />}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload(file);
        }}
      />
      <button type="button" className="image-uploader-link" onClick={() => inputRef.current?.click()} disabled={uploading}>
        {uploading ? "Dodawanie…" : purpose === "avatar" ? "Zmień zdjęcie profilowe" : "Zmień logo firmy"}
      </button>
      {error ? <span className="image-uploader-error">{error}</span> : null}
    </div>
  );
}
