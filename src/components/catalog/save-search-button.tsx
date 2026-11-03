"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, BookmarkPlus, Check, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { createSavedSearchAction } from "@/lib/actions/listings";

export function SaveSearchButton({
  filters,
  loggedIn,
}: {
  filters: Record<string, unknown>;
  loggedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function openModal() {
    if (!loggedIn) {
      router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
      return;
    }
    setMessage("");
    setError("");
    setOpen(true);
  }

  function save() {
    setError("");
    setMessage("");
    startTransition(async () => {
      const result = await createSavedSearchAction({ name, filters, notify });
      if (result.redirectTo) {
        router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
        return;
      }
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage(result.success || "Wyszukiwanie zostało zapisane.");
      setOpen(false);
    });
  }

  return (
    <>
      <button type="button" className="btn btn-outline btn-sm" onClick={openModal}>
        {message ? <Check size={15} /> : <BookmarkPlus size={15} />}
        {message ? "Zapisano" : "Zapisz wyszukiwanie"}
      </button>
      {message ? <span className="sr-only" role="status">{message}</span> : null}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Zapisz wyszukiwanie"
        description="Wróć do tych filtrów później lub włącz powiadomienia o nowych pasujących autach."
      >
        <div className="stack-md">
          <div className="field">
            <label htmlFor="saved-search-name">Nazwa wyszukiwania</label>
            <input
              id="saved-search-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="np. Rodzinny SUV do 120 tys."
              maxLength={80}
            />
          </div>
          <label className="saved-search-notify">
            <span className="saved-search-notify-icon"><Bell size={18} /></span>
            <span>
              <strong>Powiadamiaj o nowych ofertach</strong>
              <small>Otrzymasz powiadomienie, gdy pojawi się auto pasujące do filtrów.</small>
            </span>
            <input
              type="checkbox"
              checked={notify}
              onChange={(event) => setNotify(event.target.checked)}
            />
          </label>
          {error ? <div className="alert alert-error">{error}</div> : null}
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              Anuluj
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={pending || name.trim().length < 2}>
              {pending ? <Loader2 size={15} className="spin" /> : <BookmarkPlus size={15} />} Zapisz
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
