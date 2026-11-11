import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDealListings, getPlatformStats } from "@/lib/queries/listings";
import { ListingCard } from "@/components/listing-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DealIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Brykado Deal — negocjacje ceny samochodu",
  description:
    "Nie pytaj tylko o cenę. Zaproponuj swoją przez Brykado Deal. Propozycje, kontroferty, statusy i historia negocjacji dla obu stron.",
  alternates: { canonical: "/deal" },
};

export default async function DealFeaturePage() {
  const viewer = await getCurrentUser();
  const listings = getDealListings(3, viewer?.id ?? null);
  const stats = getPlatformStats();

  return (
    <>
      <section className="feature-page-hero deal-feature-hero">
        <div className="container feature-page-hero-inner">
          <div className="feature-page-hero-copy">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brykado-deal-logo.webp"
              alt="Brykado Deal"
              width={900}
              height={310}
              className="feature-brand-logo"
            />
            <h1>Nie pytaj tylko o cenę. <span>Zaproponuj swoją.</span></h1>
            <p>
              Deal zamienia luźne pytania „czy coś opuścisz?” w uporządkowaną rozmowę.
              Składaj propozycje, otrzymuj kontroferty i wróć do historii ustaleń.
            </p>
            <div className="hero-actions">
              <Link href="/samochody?deal=1" className="btn btn-primary btn-lg">Zobacz auta do negocjacji <ArrowRight size={16} /></Link>
              <Link href="/panel/deal" className="btn btn-light btn-lg">Centrum Deal</Link>
            </div>
            <div className="feature-page-proof-line">
              <span><Check size={13} /> Bez opłat</span>
              <span><Check size={13} /> Historia po obu stronach</span>
              <span><Check size={13} /> Termin ważności oferty</span>
            </div>
          </div>
          <div className="deal-feature-visual" aria-label="Przykładowy widok negocjacji">
            <div className="deal-visual-head">
              <span>Negocjacja · BMW Seria 3</span>
              <Badge tone="warning">Kontroferta</Badge>
            </div>
            <div className="deal-visual-price">
              <span>Cena ofertowa</span>
              <strong>84 900 zł</strong>
            </div>
            <div className="deal-visual-offer">
              <span className="deal-visual-offer-label">Twoja propozycja</span>
              <strong>79 500 zł</strong>
              <span className="deal-visual-diff">− 5 400 zł względem ceny</span>
            </div>
            <div className="deal-visual-sep" />
            <div className="deal-visual-counter">
              <span><DealIcon size={14} /> Sprzedający odpowiedział</span>
              <strong>82 000 zł</strong>
            </div>
            <div className="deal-visual-footer">
              <span><Clock3 size={12} /> Ważna do piątku</span>
              <span><MessageCircle size={12} /> 3 wiadomości</span>
            </div>
            <span className="deal-visual-demo">Przykładowy scenariusz</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Trzy jasne kroki</span>
              <h2>Jak działa Brykado Deal?</h2>
              <p>Od pierwszego zainteresowania do osiągnięcia porozumienia — bez chaosu w prywatnych wiadomościach.</p>
            </div>
            <Badge tone="deal">{stats?.with_deal || 0} ofert z aktywnym Deal</Badge>
          </div>
          <div className="process-grid">
            <div className="process-card">
              <span className="process-number">01</span>
              <span className="process-icon"><DealIcon size={22} /></span>
              <h3>Składasz propozycję</h3>
              <p>Otwierasz ogłoszenie i wpisujesz kwotę. Widzisz różnicę względem ceny ofertowej oraz opcjonalnie dodajesz wiadomość i termin ważności.</p>
            </div>
            <div className="process-card">
              <span className="process-number">02</span>
              <span className="process-icon"><MessageCircle size={22} /></span>
              <h3>Sprzedający odpowiada</h3>
              <p>Może zaakceptować, odrzucić lub zaproponować kontrofertę. Wszystkie kwoty i wiadomości trafiają do wspólnej osi negocjacji.</p>
            </div>
            <div className="process-card">
              <span className="process-number">03</span>
              <span className="process-icon"><Sparkles size={22} /></span>
              <h3>Ustalacie warunki</h3>
              <p>Akceptacja oznacza porozumienie cenowe i możliwość dalszego kontaktu. Oględziny oraz finalizacja pozostają poza platformą.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container feature-split">
          <div>
            <span className="section-index">Przejrzystość</span>
            <h2>Każda strona widzi to samo.</h2>
            <p className="feature-lead">
              Bez zgadywania, czy oferta nadal obowiązuje i kto zaproponował ostatnią kwotę.
              Deal prowadzi historię zmian i statusów.
            </p>
            <div className="status-list">
              {[
                ["Wysłana", "Propozycja została przekazana sprzedającemu."],
                ["Oczekuje na odpowiedź", "Sprzedający zapoznał się z warunkami."],
                ["Kontroferta", "Druga strona zaproponowała nową kwotę."],
                ["Zaakceptowana", "Osiągnięto porozumienie cenowe."],
                ["Odrzucona / anulowana", "Rozmowa nie jest kontynuowana."],
                ["Wygasła", "Minął termin ważności bez odpowiedzi."],
              ].map(([status, description]) => (
                <div key={status}>
                  <span className="status-dot"><Check size={11} /></span>
                  <div><strong>{status}</strong><span>{description}</span></div>
                </div>
              ))}
            </div>
          </div>
          <div className="feature-info-panel">
            <div className="feature-info-panel-icon"><ShieldCheck size={25} /></div>
            <h3>Granice porozumienia</h3>
            <p>
              Zaakceptowanie propozycji przez Deal <strong>nie jest umową sprzedaży
              ani przeniesieniem własności</strong>. Sprzedający nadal ustala szczegóły
              oględzin, dokumenty i sposób finalizacji.
            </p>
            <p>
              Nigdy nie wysyłaj zaliczki przed sprawdzeniem pojazdu i dokumentów.
              BRYKADO nie pobiera prowizji od transakcji.
            </p>
            <Link href="/bezpieczenstwo" className="link-arrow link-arrow-mint">Zasady bezpieczeństwa <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Wypróbuj</span>
              <h2>Samochody dostępne do negocjacji</h2>
              <p>Ci sprzedający świadomie włączyli Brykado Deal. Możesz złożyć konkretną propozycję.</p>
            </div>
            <Link href="/samochody?deal=1" className="link-arrow">Wszystkie oferty <ArrowRight size={14} /></Link>
          </div>
          {listings.length ? (
            <div className="car-grid car-grid-3">
              {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          ) : (
            <EmptyState
              icon={<DealIcon size={24} />}
              title="Brak aktywnych ofert Deal"
              description="Gdy sprzedający włączą negocjacje, pojawią się w tej sekcji."
              action={{ href: "/samochody", label: "Przejdź do katalogu" }}
              compact
            />
          )}
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="feature-faq-grid">
            <div><h2>Brykado Deal — FAQ</h2><p>Najkrócej, jak można.</p></div>
            <div>
              <details className="faq-item"><summary>Czy Deal jest darmowe?<span className="faq-icon">+</span></summary><p>Tak. Korzystanie z Deal jest bezpłatne, a podstawowe ogłoszenie zawsze kosztuje 0 zł.</p></details>
              <details className="faq-item"><summary>Czy mogę wycofać propozycję?<span className="faq-icon">+</span></summary><p>Tak, dopóki propozycja nie zostanie zaakceptowana, możesz anulować negocjację. Historia pozostaje widoczna.</p></details>
              <details className="faq-item"><summary>Czy sprzedający widzi moją minimalną kwotę?<span className="faq-icon">+</span></summary><p>To sprzedający może opcjonalnie ustawić niewidoczny próg przyjmowanych propozycji. Ta kwota nie jest publikowana.</p></details>
              <details className="faq-item"><summary>Czy jest limit propozycji?<span className="faq-icon">+</span></summary><p>Stosujemy limity antyspamowe i ograniczamy liczbę równoległych negocjacji dla jednego auta. Uczciwe użycie nie powinno powodować problemów.</p></details>
            </div>
          </div>
        </div>
      </section>

      <section className="section final-cta-section">
        <div className="container">
          <div className="final-cta">
            <div className="final-cta-mark"><DealIcon size={45} /></div>
            <div><span className="section-index">Rozpocznij rozmowę o cenie</span><h2>Znajdź auto i złóż swoją propozycję.</h2><p>Bez prowizji. Bez ukrytych opłat. Z całą historią ustaleń.</p></div>
            <div className="final-cta-actions"><Link href="/samochody?deal=1" className="btn btn-primary btn-lg">Przejdź do ofert <ArrowRight size={16} /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
