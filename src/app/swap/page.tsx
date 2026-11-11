import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Info,
  Sparkles,
  Wallet,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSwapListings } from "@/lib/queries/listings";
import { ListingCard } from "@/components/listing-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SwapIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Brykado Swap — zamiana samochodów",
  description:
    "Nie musisz sprzedawać, żeby zmienić samochód. Brykado Swap porównuje preferencje stron, wartości, dopłaty i odległość.",
  alternates: { canonical: "/swap" },
};

export default async function SwapFeaturePage() {
  const viewer = await getCurrentUser();
  const listings = getSwapListings(3, viewer?.id ?? null);

  return (
    <>
      <section className="feature-page-hero swap-feature-hero">
        <div className="container feature-page-hero-inner">
          <div className="feature-page-hero-copy">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brykado-swap-logo.webp"
              alt="Brykado Swap"
              width={900}
              height={310}
              className="feature-brand-logo"
            />
            <h1>Nie musisz sprzedawać, żeby zmienić samochód.</h1>
            <p>
              Twoje auto może być częścią zapłaty za kolejne. Brykado porównuje oba
              ogłoszenia, preferencje stron i możliwe dopłaty.
            </p>
            <div className="hero-actions">
              <Link href="/zamiana" className="btn btn-primary btn-lg">Znajdź auto na zamianę <ArrowRight size={16} /></Link>
              <Link href="/panel/swap/dopasowania" className="btn btn-light btn-lg">Sprawdź dopasowania</Link>
            </div>
            <div className="feature-page-proof-line">
              <span><Check size={13} /> Preferencje obu stron</span>
              <span><Check size={13} /> Dopłaty do ustalenia</span>
              <span><Check size={13} /> Bez opłat</span>
            </div>
          </div>
          <div className="swap-feature-visual">
            <div className="swap-feature-card">
              <div className="swap-feature-car">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/pexels-car-1.jpg" alt="" />
                <span>Twoje BMW 320d</span>
                <strong>84 900 zł</strong>
              </div>
              <div className="swap-feature-arrows"><SwapIcon size={20} /><span>+ 15 000 zł</span></div>
              <div className="swap-feature-car">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/pexels-car-2.jpg" alt="" />
                <span>Range Rover Evoque</span>
                <strong>139 000 zł</strong>
              </div>
            </div>
            <div className="swap-feature-match">
              <Sparkles size={15} />
              <div><strong>Dopasowanie 86%</strong><span>Preferencje stron i wartości są blisko</span></div>
              <ArrowRight size={14} />
            </div>
            <span className="swap-feature-demo">Przykładowy scenariusz</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Dwa auta, jedna rozmowa</span>
              <h2>Jak działa zamiana w Brykado?</h2>
              <p>Zamiana jest dobrowolna. Platforma pomaga znaleźć dopasowanie, ale nie wycenia auta za strony.</p>
            </div>
          </div>
          <div className="process-grid process-grid-4">
            <div className="process-card"><span className="process-number">01</span><span className="process-icon"><SwapIcon size={21} /></span><h3>Włącz zamianę</h3><p>W swoim ogłoszeniu zaznacz, że jesteś otwarty na zamianę, i opisz preferowany samochód.</p></div>
            <div className="process-card"><span className="process-number">02</span><span className="process-icon"><Sparkles size={21} /></span><h3>Znajdź dopasowanie</h3><p>System porównuje marki, nadwozia, roczniki, przebieg, wartości, dopłaty i odległość.</p></div>
            <div className="process-card"><span className="process-number">03</span><span className="process-icon"><Wallet size={21} /></span><h3>Zaproponuj warunki</h3><p>Wybierasz swoje auto, auto drugiej strony, kierunek dopłaty i wysyłasz wiadomość.</p></div>
            <div className="process-card"><span className="process-number">04</span><span className="process-icon"><Check size={21} /></span><h3>Ustalcie szczegóły</h3><p>Po akceptacji do rozmów umawiacie oględziny i finalizację. Platforma nie przenosi własności.</p></div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container feature-split">
          <div>
            <span className="section-index">Zrozumiały ranking</span>
            <h2>Dopasowanie to wskazówka, nie wyrok.</h2>
            <p className="feature-lead">
              Ranking bierze pod uwagę obie strony. Wyższy wynik nie oznacza gwarancji,
              że właściciel zaakceptuje propozycję.
            </p>
            <div className="match-factor-list">
              <div><span>01</span><strong>Preferencje obu stron</strong><p>Marka, model, nadwozie, rocznik i przebieg.</p></div>
              <div><span>02</span><strong>Wartości i dopłaty</strong><p>Różnica cen ofertowych oraz deklarowane limity dopłat.</p></div>
              <div><span>03</span><strong>Odległość</strong><p>Lokalizacja i maksymalny dystans wskazany przez użytkowników.</p></div>
              <div><span>04</span><strong>Podobieństwo aut</strong><p>Dodatkowy sygnał, że propozycja może być interesująca.</p></div>
            </div>
          </div>
          <div className="feature-info-panel">
            <div className="feature-info-panel-icon"><Info size={25} /></div>
            <h3>Dopłata jest propozycją</h3>
            <p>Nie ustalamy automatycznej wartości rynkowej. Sugerowana kwota wynika z cen ofertowych obu aut i może zostać zmieniona w rozmowie.</p>
            <p>Zaakceptowanie propozycji oznacza zgodę na dalsze rozmowy. Nie jest umową zamiany ani przeniesieniem własności.</p>
            <Link href="/bezpieczenstwo" className="link-arrow link-arrow-mint">Bezpieczna transakcja <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Sprawdź teraz</span>
              <h2>Samochody dostępne na zamianę</h2>
              <p>Właściciele tych ogłoszeń są otwarci na zmianę. Twoje preferencje mogą pasować do ich planów.</p>
            </div>
            <Link href="/zamiana" className="link-arrow">Przejdź do wyszukiwarki <ArrowRight size={14} /></Link>
          </div>
          {listings.length ? (
            <div className="car-grid car-grid-3">
              {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          ) : (
            <EmptyState icon={<SwapIcon size={24} />} title="Brak aut na zamianę" description="Gdy właściciele włączą Swap, ich oferty pojawią się w tej sekcji." action={{ href: "/zamiana", label: "Przeglądaj zamiany" }} compact />
          )}
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="feature-faq-grid">
            <div><h2>Swap — FAQ</h2><p>Bez niejasnych zobowiązań.</p></div>
            <div>
              <details className="faq-item"><summary>Czy muszę mieć ogłoszenie, żeby zamienić auto?<span className="faq-icon">+</span></summary><p>Tak. Twoje auto musi mieć aktywne ogłoszenie z włączoną opcją zamiany i ustalonymi preferencjami.</p></details>
              <details className="faq-item"><summary>Kto ustala dopłatę?<span className="faq-icon">+</span></summary><p>Strony. System może zaproponować różnicę cen ofertowych, ale ostateczna kwota jest przedmiotem rozmowy.</p></details>
              <details className="faq-item"><summary>Co po akceptacji propozycji?<span className="faq-icon">+</span></summary><p>Otwiera się przestrzeń do dalszego kontaktu. Umawiacie oględziny, dokumenty, dopłatę i finalizację poza platformą.</p></details>
              <details className="faq-item"><summary>Czy zamiana wielostronna jest dostępna?<span className="faq-icon">+</span></summary><p>W pierwszym wydaniu wspieramy pełne zamiany między dwiema stronami. Zamiany wielostronne są przewidziane w przyszłości.</p></details>
            </div>
          </div>
        </div>
      </section>

      <section className="section final-cta-section">
        <div className="container">
          <div className="final-cta">
            <div className="final-cta-mark"><SwapIcon size={44} /></div>
            <div><span className="section-index">Nowy samochód bez sprzedaży</span><h2>Sprawdź, kto szuka właśnie Twojego auta.</h2><p>Ustaw preferencje i zobacz potencjalne zamiany.</p></div>
            <div className="final-cta-actions"><Link href="/panel/swap/dopasowania" className="btn btn-primary btn-lg">Znajdź dopasowanie <ArrowRight size={16} /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
