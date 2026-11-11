import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  MessageCircle,
  Search,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { getPlatformStats } from "@/lib/queries/listings";
import { Badge } from "@/components/ui/badge";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Jak działa Brykado",
  description:
    "Kupuj, sprzedawaj, negocjuj i zamieniaj samochody na Brykado. Sprawdź, jak działają darmowe ogłoszenia, Deal, Proof i Swap.",
  alternates: { canonical: "/jak-to-dziala" },
};

export default function HowItWorksPage() {
  const stats = getPlatformStats();
  return (
    <>
      <section className="page-hero page-hero-light">
        <div className="container page-hero-inner">
          <div>
            <Badge tone="mint">Kupuj. Sprzedawaj. Negocjuj. Zamieniaj.</Badge>
            <h1>Samochody bez zbędnych opłat i niedomówień.</h1>
            <p>
              BRYKADO łączy darmowy katalog, konkretne narzędzia do rozmowy o cenie,
              dokumentację stanu i zamianę samochodów. Poniżej znajdziesz cały proces.
            </p>
            <div className="hero-actions">
              <Link href="/samochody" className="btn btn-primary btn-lg"><Search size={16} /> Zacznij od katalogu</Link>
              <Link href="/wystaw" className="btn btn-outline btn-lg">Wystaw auto za 0 zł</Link>
            </div>
          </div>
          <div className="how-facts">
            <div><strong>0 zł</strong><span>za ogłoszenie, zawsze</span></div>
            <div><strong>0%</strong><span>prowizji od sprzedaży</span></div>
            <div><strong>3</strong><span>autorskie systemy</span></div>
            <div><strong>{stats?.active || 0}</strong><span>aktywnych ogłoszeń</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Dla kupującego</span>
              <h2>Od przeglądania do świadomej decyzji.</h2>
            </div>
          </div>
          <div className="how-steps">
            <div><span>01</span><h3><Search size={19} /> Przeglądaj bez konta</h3><p>Filtruj marki, model, cenę, rocznik, przebieg, wyposażenie i lokalizację. Oglądaj zdjęcia oraz dane techniczne.</p></div>
            <div><span>02</span><h3><ProofIcon size={19} /> Sprawdź Proof</h3><p>Jeśli sprzedający dodał dokumentację, zobacz materiały i zgłoszone wady. Pamiętaj, że nie jest to niezależna inspekcja.</p></div>
            <div><span>03</span><h3><DealIcon size={19} /> Negocjuj lub zaproponuj zamianę</h3><p>Wyślij konkretną propozycję ceny lub sprawdź, czy właściciel auta jest otwarty na zamianę.</p></div>
            <div><span>04</span><h3><ShieldCheck size={19} /> Spotkaj się i zweryfikuj</h3><p>Oględziny, VIN, dokumenty i mechanik to podstawa. Platforma nie zawiera transakcji za strony.</p></div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Dla sprzedającego</span>
              <h2>Bezpłatnie od pierwszego do ostatniego kroku.</h2>
            </div>
          </div>
          <div className="how-steps">
            <div><span>01</span><h3><UserRound size={19} /> Utwórz konto</h3><p>Konto prywatne lub firmowe. Nie wymagamy pakietu ani opłaty startowej.</p></div>
            <div><span>02</span><h3><Wallet size={19} /> Wystaw auto za 0 zł</h3><p>Kreator prowadzi przez dane, zdjęcia, cenę i ustawienia Deal oraz Swap. Możesz zapisać wersję roboczą.</p></div>
            <div><span>03</span><h3><MessageCircle size={19} /> Prowadź rozmowy</h3><p>Wiadomości, propozycje ceny i zamiany są powiązane z ogłoszeniem w panelu.</p></div>
            <div><span>04</span><h3><Check size={19} /> Finalizuj bez prowizji</h3><p>Ustalenia, oględziny i transakcja pozostają między stronami. Nie potrącamy prowizji od sprzedaży.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Trzy systemy</span>
              <h2>Więcej niż formularz kontaktowy.</h2>
            </div>
          </div>
          <div className="how-systems">
            <Link href="/deal" className="how-system-card">
              <span className="feature-marketing-icon"><DealIcon size={23} /></span>
              <span className="feature-marketing-kicker">Negocjacje</span>
              <h3>Brykado Deal</h3>
              <p>Propozycja, kontroferta i historia zmian ceny dla obu stron. Bez chaosu w komentarzach.</p>
              <span className="link-arrow">Poznaj Deal <ArrowRight size={13} /></span>
            </Link>
            <Link href="/proof" className="how-system-card">
              <span className="feature-marketing-icon"><ProofIcon size={23} /></span>
              <span className="feature-marketing-kicker">Dokumentacja</span>
              <h3>Brykado Proof</h3>
              <p>Pięć etapów materiałów: nadwozie, wnętrze, technika, wady i filmy. Z jasnym oznaczeniem źródła.</p>
              <span className="link-arrow">Poznaj Proof <ArrowRight size={13} /></span>
            </Link>
            <Link href="/swap" className="how-system-card">
              <span className="feature-marketing-icon"><SwapIcon size={23} /></span>
              <span className="feature-marketing-kicker">Wymiana</span>
              <h3>Brykado Swap</h3>
              <p>Preferencje, potencjalne dopasowania i negocjacja dopłaty. Bez konieczności najpierw sprzedawać.</p>
              <span className="link-arrow">Poznaj Swap <ArrowRight size={13} /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="free-banner">
            <div><Wallet size={30} /><div><h2>Dodawanie ogłoszeń jest zawsze darmowe.</h2><p>Bez obowiązkowych pakietów, prowizji od sprzedaży i opłat za edycję.</p></div></div>
            <Link href="/rejestracja" className="btn btn-primary btn-lg">Załóż konto <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="feature-faq-grid">
            <div><h2>Najważniejsze pytania</h2><p>Bardziej szczegółowa pomoc jest dostępna w centrum pomocy.</p><Link href="/pomoc" className="link-arrow">Centrum pomocy <ArrowRight size={14} /></Link></div>
            <div>
              <details className="faq-item"><summary>Czy BRYKADO jest stroną transakcji?<span className="faq-icon">+</span></summary><p>Nie. Platforma udostępnia ogłoszenia, komunikację i narzędzia. Umowa sprzedaży lub zamiany jest ustalana bezpośrednio między stronami.</p></details>
              <details className="faq-item"><summary>Jakie opłaty pobieracie?<span className="faq-icon">+</span></summary><p>Podstawowe ogłoszenie, Deal, Swap i podstawowy Proof są bezpłatne. Nie ma prowizji ani obowiązkowego abonamentu. Przyszłe opcjonalne usługi będą wyraźnie oznaczone.</p></details>
              <details className="faq-item"><summary>Czy mogę wystawić auto jako firma?<span className="faq-icon">+</span></summary><p>Tak. Firmy i komisy wystawiają auta na tych samych darmowych zasadach. Profil firmy można zweryfikować w procesie moderacji.</p></details>
              <details className="faq-item"><summary>Czy zdjęcia Proof są weryfikowane?<span className="faq-icon">+</span></summary><p>Standardowo nie. Oznaczamy, że materiały dodał sprzedający. Jeśli moderator sprawdzi format, pojawia się osobne oznaczenie — nie potwierdza ono stanu technicznego.</p></details>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
