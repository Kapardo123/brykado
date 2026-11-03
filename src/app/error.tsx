"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="friendly-error-page">
      <div className="container friendly-error-inner">
        <span className="friendly-error-icon friendly-error-danger"><AlertTriangle size={32} /></span>
        <span className="section-index">Coś poszło nie tak</span>
        <h1>Nie udało się wczytać tej strony.</h1>
        <p>
          Wystąpił nieoczekiwany błąd. Spróbuj ponownie. Jeśli problem się powtarza,
          przekaż nam numer błędu: <code>{error.digest || "brak"}</code>.
        </p>
        <div className="friendly-error-actions">
          <button type="button" className="btn btn-primary" onClick={reset}><RotateCcw size={16} /> Spróbuj ponownie</button>
          <Link href="/" className="btn btn-outline"><ArrowLeft size={16} /> Strona główna</Link>
        </div>
      </div>
    </div>
  );
}
