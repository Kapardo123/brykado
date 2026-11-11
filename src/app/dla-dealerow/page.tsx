import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CarFront,
  Check,
  ClipboardList,
  Copy,
  MessageCircle,
  Plus,
  Store,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Brykado dla komisów i dealerów",
  description:
    "Darmowe ogłoszenia dla komisów i dealerów. Zarządzaj ofertami, kopiuj ogłoszenia, prowadź Deal, Proof i Swap w jednym panelu.",
  alternates: { canonical: "/dla-dealerow" },
};

export default function DealerPage() {
  return (
    <>
      <section className="page-hero dealer-page-hero">
        <div className="container page-hero-inner">
          <div>
            <Badge tone="mint"><Building2 size={12} /> Dla komisów i dealerów</Badge>
            <h1>Wystawiasz więcej aut? Nie płać za podstawę.</h1>
            <p>
              BRYKADO daje firmom ten sam darmowy start co osobom prywatnym, a do tego
              porządkowy panel, profil firmy i narzędzia do obsługi zapytań.
            </p>
            <div className="hero-actions">
              <Link href="/rejestracja?typ=professional" className="btn btn-primary btn-lg">Załóż konto firmowe <ArrowRight size={16} /></Link>
              <Link href="/samochody" className="btn btn-outline btn-lg">Zobacz katalog</Link>
            </div>
            <div className="feature-page-proof-line" style={{ color: "var(--muted)" }}>
              <span><Check size={13} /> 0 zł za ogłoszenie</span>
              <span><Check size={13} /> Bez prowizji</span>
              <span><Check size={13} /> Bez obowiązkowego abonamentu</span>
            </div>
          </div>
          <div className="dealer-feature-panel">
            <div className="dealer-feature-top"><span><Store size={16} /> Profil firmy</span><Badge tone="mint">Aktywny</Badge></div>
            <div className="dealer-feature-company"><span className="seller-logo">AP</span><div><strong>Twoja firma</strong><span>Komis · Twoje miasto</span></div></div>
            <div className="dealer-feature-stats">
              <div><strong>0 zł</strong><span>za publikację</span></div>
              <div><strong>Brak</strong><span>obowiązkowych pakietów</span></div>
              <div><strong>Deal</strong><span>i Swap bez opłat</span></div>
            </div>
            <div className="dealer-feature-row"><CarFront size={15} /><span>Aktywne ogłoszenia</span><strong>Panel</strong></div>
            <div className="dealer-feature-row"><MessageCircle size={15} /><span>Zapytania kupujących</span><strong>Inbox</strong></div>
            <div className="dealer-feature-row"><BarChart3 size={15} /><span>Skuteczność ofert</span><strong>Dane</strong></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Codzienna praca</span>
              <h2>Narzędzia, które porządkują sprzedaż</h2>
              <p>Bez obietnic integracji, których nie ma. Poniżej funkcje dostępne w panelu już dziś.</p>
            </div>
          </div>
          <div className="dealer-tools-grid">
            <div><span><Plus size={19} /></span><h3>Dodawanie i edycja</h3><p>Kreator krok po kroku, wersje robocze oraz bezpłatna edycja po publikacji.</p></div>
            <div><span><Copy size={19} /></span><h3>Kopiowanie ogłoszeń</h3><p>Utwórz nową ofertę na bazie istniejącej, z tymi samymi zdjęciami i danymi.</p></div>
            <div><span><ClipboardList size={19} /></span><h3>Statusy ofert</h3><p>Aktywne, ukryte, sprzedane i szkice. Porządek w katalogu bez tracenia historii.</p></div>
            <div><span><MessageCircle size={19} /></span><h3>Zapytania i wiadomości</h3><p>Rozmowy powiązane z konkretnym autem, z kontrolą dostępu i zgłoszeniami.</p></div>
            <div><span><DealIcon size={19} /></span><h3>Brykado Deal</h3><p>Propozycje, kontroferty i statusy w jednym centrum negocjacji.</p></div>
            <div><span><SwapIcon size={19} /></span><h3>Brykado Swap</h3><p>Przyjmuj propozycje zamiany i zarządzaj dopłatami bez chaosu.</p></div>
            <div><span><ProofIcon size={19} /></span><h3>Proof</h3><p>Uporządkowana dokumentacja stanu z jasnym oznaczeniem źródła i daty.</p></div>
            <div><span><BarChart3 size={19} /></span><h3>Statystyki</h3><p>Wyświetlenia, kontakty i ulubione dla każdego ogłoszenia. Rzeczywiste dane.</p></div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container feature-split">
          <div>
            <span className="section-index">Konkretne zasady</span>
            <h2>Darmowe ogłoszenia bez haczyka.</h2>
            <div className="check-list dealer-checks">
              <li><Check size={15} /> 0 zł za dodanie i publikację auta</li>
              <li><Check size={15} /> 0 zł za edycję ogłoszenia</li>
              <li><Check size={15} /> 0 zł za korzystanie z Deal i Swap</li>
              <li><Check size={15} /> Brak prowizji od sprzedaży</li>
              <li><Check size={15} /> Brak obowiązkowego pakietu czy abonamentu</li>
            </div>
          </div>
          <div className="feature-info-panel">
            <div className="feature-info-panel-icon"><Wallet size={25} /></div>
            <h3>Przyszłe funkcje B2B — bez niespodzianek</h3>
            <p>W przyszłości planujemy opcjonalne usługi dla firm: import CSV/XML/API, integracje z systemami komisów, analitykę oraz dobrowolną promocję ogłoszeń.</p>
            <p>Żadna podstawowa publikacja ani sprzedaż nie będzie wymagała płatności. Nowe funkcje będą oznaczone przed wdrożeniem.</p>
            <Link href="/regulamin" className="link-arrow link-arrow-mint">Zasady platformy <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="dealer-cta-band">
            <div>
              <Badge tone="dark"><Building2 size={11} /> Konto firmowe</Badge>
              <h2>Zrób miejsce na kolejne auto.</h2>
              <p>Załóż bezpłatne konto firmowe, uzupełnij profil i wystaw pierwsze ogłoszenie.</p>
            </div>
            <div className="dealer-cta-actions">
              <Link href="/rejestracja?typ=professional" className="btn btn-primary btn-lg">Utwórz konto firmowe <ArrowRight size={16} /></Link>
              <Link href="/panel/firma" className="btn btn-light btn-lg">Panel firmy</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
