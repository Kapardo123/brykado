import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Bezpieczeństwo",
  description:
    "Bezpieczne kupowanie samochodu: weryfikacja pojazdu, dokumentów i sprzedawcy, ochrona konta oraz zgłaszanie oszustw.",
  alternates: { canonical: "/bezpieczenstwo" },
};

export default function SecurityPage() {
  return (
    <>
      <section className="page-hero page-hero-dark">
        <div className="container page-hero-inner">
          <div>
            <span className="section-index"><ShieldCheck size={13} /> Bezpieczeństwo</span>
            <h1>Zaufanie buduje się na sprawdzonych faktach.</h1>
            <p>
              BRYKADO chroni konta i prywatność, ale nie zastąpi Twojej oceny pojazdu.
              Poniżej znajdziesz zasady, które naprawdę zmniejszają ryzyko.
            </p>
          </div>
          <div className="security-hero-badge"><LockKeyhole size={44} /><span>Twoje konto, Twoje dane</span></div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-head"><div className="section-head-copy"><span className="section-index">Przed zakupem</span><h2>Sprawdź trzy rzeczy</h2><p>Najważniejsze kroki przy każdym ogłoszeniu, niezależnie od tego, kto je wystawia.</p></div></div>
          <div className="security-grid">
            <div className="security-card"><span><UserCheck size={22} /></span><h3>Tożsamość sprzedającego</h3><p>Poproś o dane zgodne z dowodem rejestracyjnym. Sprawdź profil firmy, ale pamiętaj: weryfikacja profilu nie jest gwarancją transakcji.</p></div>
            <div className="security-card"><span><Eye size={22} /></span><h3>Pojazd i dokumenty</h3><p>Obejrzyj auto osobiście. Porównaj VIN z dokumentami, sprawdź stan prawny, przebieg i historię. Rozważ niezależnego mechanika.</p></div>
            <div className="security-card"><span><Wallet size={22} /></span><h3>Płatności</h3><p>Nie wpłacaj zaliczki przed oględzinami i podpisaniem umowy. Nie przekazuj gotówki bez pokwitowania i dokumentów.</p></div>
          </div>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container feature-split">
          <div>
            <span className="section-index">Jak chronimy platformę</span>
            <h2>Bezpieczeństwo kont i danych</h2>
            <ul className="check-list">
              <li><Check size={15} /> Hasła przechowywane w formie skrótów scrypt z indywidualną solą</li>
              <li><Check size={15} /> Sesje w bezpiecznych ciasteczkach HttpOnly i SameSite</li>
              <li><Check size={15} /> Ograniczanie liczby żądań i ochrona formularzy</li>
              <li><Check size={15} /> Kto może widzieć prywatną wiadomość — wyłącznie uczestnicy</li>
              <li><Check size={15} /> Kontrola właściciela przy edycji ogłoszeń i plików</li>
              <li><Check size={15} /> Walidacja plików i automatyczna optymalizacja zdjęć</li>
              <li><Check size={15} /> Zgłoszenia moderacji i dziennik działań administracji</li>
            </ul>
          </div>
          <div className="feature-info-panel">
            <div className="feature-info-panel-icon"><AlertTriangle size={24} /></div>
            <h3>Czego nie robimy</h3>
            <p>Nie przyznajemy niezależnej inspekcji, jeśli jej nie wykonano. Nie oznaczamy auta jako bezwypadkowego na podstawie zdjęć. Nie pokazujemy fikcyjnych opinii ani fałszywych odznak.</p>
            <p>Konto firmy może zostać zweryfikowane, ale to nie jest certyfikacja jej ofert ani gwarancja transakcji.</p>
            <Link href="/pomoc" className="link-arrow link-arrow-mint">Zasady i pomoc <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-head"><div className="section-head-copy"><span className="section-index">Konto</span><h2>Chroń swoją sesję</h2></div></div>
          <div className="security-grid security-grid-4">
            <div className="security-card"><span><KeyRound size={21} /></span><h3>Unikalne hasło</h3><p>Nie używaj tego samego hasła w ogłoszeniach, banku i e-mailu. Zmieniaj je po podejrzanym logowaniu.</p></div>
            <div className="security-card"><span><MessageCircle size={21} /></span><h3>Nie udostępniaj kodów</h3><p>Obsługa BRYKADO nigdy nie prosi o hasło ani kod logowania. Nie przekazuj ich w wiadomości.</p></div>
            <div className="security-card"><span><FileCheck2 size={21} /></span><h3>Sprawdzaj adres</h3><p>Korzystaj z adresu brykado.pl. Zachowaj ostrożność przy linkach z nieznanych źródeł i fałszywych stronach płatności.</p></div>
            <div className="security-card"><span><ShieldCheck size={21} /></span><h3>Zgłaszaj</h3><p>Podejrzane ogłoszenie zgłosisz z jego strony. W sprawach pilnych napisz na kontakt@brykado.pl.</p></div>
          </div>
        </div>
      </section>
      <section className="section-tight">
        <div className="container">
          <div className="security-alert">
            <AlertTriangle size={26} />
            <div><h2>Nigdy nie wysyłaj zaliczki bez sprawdzenia auta.</h2><p>Oszuści często proszą o rezerwację, „cło” lub opłatę transportową. BRYKADO nie pobiera zaliczek za sprzedaż samochodu.</p></div>
            <Link href="/samochody" className="btn btn-primary">Szukaj bezpiecznie <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
