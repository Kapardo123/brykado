import Link from "next/link";
import { ArrowLeft, CarFront, Compass, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="friendly-error-page">
      <div className="container friendly-error-inner">
        <span className="friendly-error-icon"><Compass size={34} /></span>
        <span className="section-index">Błąd 404</span>
        <h1>Tej drogi nie ma na mapie.</h1>
        <p>
          Ogłoszenie mogło zostać usunięte, sprzedane lub przeniesione. Sprawdź katalog
          albo wróć na stronę główną.
        </p>
        <div className="friendly-error-actions">
          <Link href="/samochody" className="btn btn-primary"><Search size={16} /> Przeglądaj samochody</Link>
          <Link href="/" className="btn btn-outline"><ArrowLeft size={16} /> Strona główna</Link>
        </div>
        <div className="friendly-error-links">
          <Link href="/zamiana"><CarFront size={14} /> Auta na zamianę</Link>
          <Link href="/pomoc"><Compass size={14} /> Centrum pomocy</Link>
        </div>
      </div>
    </div>
  );
}
