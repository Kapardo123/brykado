import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { HeroSearch } from "@/components/hero-search";
import { HeroBrandStrip } from "@/components/hero-brand-strip";
import { ListingCard } from "@/components/listing-card";
import { ListingRowCard } from "@/components/listing-row-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import {
  getFeaturedListings,
  getHeroCatalog,
  getLatestListings,
} from "@/lib/queries/listings";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "BRYKADO — nowy sposób na kupowanie i sprzedawanie samochodów",
  description:
    "Kupuj, sprzedawaj, negocjuj i zamieniaj samochody na BRYKADO. Wystaw auto za 0 zł, bez prowizji. Poznaj Brykado Deal, Proof i Swap.",
  alternates: { canonical: "/" },
};

const faqItems = [
  {
    question: "Czy wystawienie samochodu jest naprawdę darmowe?",
    answer:
      "Tak. Dodanie, publikacja i edycja ogłoszenia są bezpłatne. Nie pobieramy prowizji od sprzedaży ani nie wymagamy abonamentu. W przyszłości mogą pojawić się dobrowolne wyróżnienia, ale podstawowe ogłoszenie zawsze pozostanie darmowe.",
  },
  {
    question: "Czym jest Brykado Deal?",
    answer:
      "To system negocjacji ceny wewnątrz platformy. Kupujący składa propozycję, a sprzedający może ją zaakceptować, odrzucić lub odpowiedzieć kontrofertą. Cała historia negocjacji jest zapisana dla obu stron.",
  },
  {
    question: "Czy Brykado Proof to badanie techniczne?",
    answer:
      "Nie. Proof to uporządkowana dokumentacja dodana przez sprzedającego: zdjęcia, filmy i zgłoszone wady. Nie zastępuje inspekcji ani nie stanowi certyfikacji stanu technicznego. Oznaczenia wiarygodności pokazujemy wyłącznie po odpowiednim procesie.",
  },
  {
    question: "Jak działa zamiana samochodów?",
    answer:
      "Włączasz opcję zamiany i określasz preferencje. Brykado porównuje je z innymi autami, podpowiada potencjalne dopasowania, a strony mogą proponować dopłaty i prowadzić rozmowy w jednym miejscu. Akceptacja nie przenosi własności pojazdu.",
  },
  {
    question: "Czy mogę przeglądać ogłoszenia bez konta?",
    answer:
      "Tak. Katalog i szczegóły ogłoszeń są publiczne. Konto jest potrzebne do kontaktu, zapisywania ulubionych, negocjacji, zamiany i dodawania ogłoszeń.",
  },
  {
    question: "Jak Brykado chroni użytkowników?",
    answer:
      "Stosujemy walidację danych, limity żądań, kontrolę uprawnień i prywatne rozmowy dostępne tylko dla uczestników. Publikujemy też zasady bezpieczeństwa i umożliwiamy zgłaszanie podejrzanych ogłoszeń. Zachowaj ostrożność przy wpłatach zaliczek.",
  },
];

export default async function HomePage() {
  const viewer = await getCurrentUser();
  const viewerId = viewer?.id ?? null;
  const latest = getLatestListings(5, viewerId);
  const featured = getFeaturedListings(3, viewerId);
  const heroCatalog = getHeroCatalog();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BRYKADO",
    url: SITE.url,
    description: SITE.description,
    inLanguage: "pl-PL",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE.url}/samochody?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="hero">
        <div className="hero-photo" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-shell">
          <div className="hero-main">
            <h1 className="hero-title" aria-label="Kupuj, sprzedawaj i zamieniaj samochody">
              <span>Kupuj, sprzedawaj</span>
              <span>
                i <span className="hero-accent">zamieniaj</span> samochody
              </span>
            </h1>
            <svg className="hero-scribble" viewBox="0 0 310 24" fill="none" aria-hidden="true">
              <path d="M4 15.5c44-9 91-10 137-7 48 3 91 1 165-5" />
              <path d="M36 21c55-5 104-6 152-3" />
            </svg>
            <p className="hero-sub">
              Negocjacje ceny, dokumentacja stanu i zamiana auta
              — bez opłat za ogłoszenie.
            </p>
          </div>

          <div className="hero-search-deck">
            <HeroSearch categories={heroCatalog.brands} models={heroCatalog.models} />
            <HeroBrandStrip />
          </div>
        </div>
      </section>

      {featured.length ? (
        <section className="section featured-band" id="featured">
          <div className="container">
            <div className="section-head">
              <div className="section-head-copy">
                <h2>Wyróżnione ogłoszenia</h2>
                <p>Oferty, którym sprzedający poświęcili szczególną uwagę.</p>
              </div>
            </div>
            <div className="car-grid car-grid-3">
              {featured.map((listing) => (
                <ListingCard key={listing.id} listing={listing} showFeaturedBadge={false} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section home-latest" id="latest">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Na świeżo</span>
              <h2>Najnowsze samochody</h2>
              <p>Aktualne oferty od sprzedających prywatnych i profesjonalnych.</p>
            </div>
            <Link href="/samochody?sort=najnowsze" className="link-arrow">
              Zobacz wszystkie <ArrowRight size={15} />
            </Link>
          </div>
          {latest.length ? (
            <div className="catalog-car-list home-latest-list">
              {latest.map((listing, index) => (
                <ListingRowCard key={listing.id} listing={listing} priority={index < 4} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CarIcon />}
              title="Jeszcze nie ma tu ogłoszeń"
              description="Bądź pierwszą osobą, która wystawi samochód na BRYKADO. Dodanie ogłoszenia jest bezpłatne."
              action={{ href: "/wystaw", label: "Wystaw auto za 0 zł" }}
              secondaryAction={{ href: "/jak-to-dziala", label: "Jak to działa" }}
            />
          )}
          {latest.length ? (
            <div className="home-latest-more">
              <Link href="/samochody?sort=najnowsze" className="home-latest-more-button">
                Zobacz wszystkie ogłoszenia <ArrowRight size={17} />
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="section home-features">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Trzy systemy. Jedna platforma.</span>
              <h2>Poznaj nowy sposób handlu samochodami</h2>
              <p>
                Brykado nie kończy się na ogłoszeniu. Daje narzędzia, których zwykle brakuje:
                przestrzeń do rozmowy o cenie, rzetelną prezentację auta i realną możliwość zamiany.
              </p>
            </div>
            <Link href="/jak-to-dziala" className="link-arrow">
              Jak działa Brykado <ArrowRight size={15} />
            </Link>
          </div>

          <div className="feature-showcase">
            <article className="feature-marketing feature-deal">
              <div className="feature-marketing-head">
                <span className="feature-marketing-icon">
                  <img src="/brand/brykado-deal-badge.webp" alt="" width={512} height={512} className="feature-brand-badge" />
                </span>
              </div>
              <div className="feature-marketing-copy">
                <h3>BRYKADO DEAL</h3>
                <p className="feature-tagline">„Nie pytaj tylko o cenę. Zaproponuj swoją.”</p>
                <p className="feature-desc">
                  Składaj propozycje, otrzymuj kontroferty i prowadź całą historię rozmowy
                  w jednym zapisanym miejscu.
                </p>
                <Link href="/deal" className="feature-link">
                  Poznaj negocjacje <ArrowRight size={15} />
                </Link>
              </div>
            </article>

            <article className="feature-marketing feature-proof">
              <div className="feature-marketing-head">
                <span className="feature-marketing-icon">
                  <img src="/brand/brykado-proof-badge.webp" alt="" width={512} height={512} className="feature-brand-badge" />
                </span>
              </div>
              <div className="feature-marketing-copy">
                <h3>BRYKADO PROOF</h3>
                <p className="feature-tagline">„Zobacz więcej niż na zwykłych zdjęciach.”</p>
                <p className="feature-desc">
                  Uporządkowana dokumentacja stanu: ujęcia, filmy, licznik, wnętrze,
                  mocne strony i zgłoszone wady.
                </p>
                <Link href="/proof" className="feature-link">
                  Zobacz, jak działa Proof <ArrowRight size={15} />
                </Link>
              </div>
            </article>

            <article className="feature-marketing feature-swap">
              <div className="feature-marketing-head">
                <span className="feature-marketing-icon">
                  <img src="/brand/brykado-swap-badge.webp" alt="" width={512} height={512} className="feature-brand-badge" />
                </span>
              </div>
              <div className="feature-marketing-copy">
                <h3>BRYKADO SWAP</h3>
                <p className="feature-tagline">„Nie musisz sprzedawać, żeby zmienić samochód.”</p>
                <p className="feature-desc">
                  Określ, czego szukasz. System porówna preferencje, wartości i odległość,
                  a następnie pokaże potencjalne zamiany.
                </p>
                <Link href="/swap" className="feature-link">
                  Znajdź auto na zamianę <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section dealer-section">
        <div className="container">
          <div className="dealer-banner">
            <div className="dealer-banner-copy">
              <span className="section-index">Dla komisów i dealerów</span>
              <h2>Twoja oferta zasługuje na więcej niż szablon.</h2>
              <p>
                Zarządzaj samochodami, kopiuj ogłoszenia, odpowiadaj na zapytania i
                prowadź negocjacje w jednym panelu. Wystawianie aut jest darmowe
                na tych samych zasadach co dla osób prywatnych.
              </p>
              <div className="dealer-banner-actions">
                <Link href="/dla-dealerow" className="btn btn-primary">
                  Zobacz panel dla firm <Store size={16} />
                </Link>
                <Link href="/rejestracja?typ=professional" className="btn btn-light">
                  Załóż konto firmowe
                </Link>
              </div>
            </div>
            <div className="dealer-panel-preview" aria-hidden="true">
              <div className="dealer-preview-top">
                <span>Przykładowy widok panelu</span>
                <Badge tone="mint">Firma</Badge>
              </div>
              <div className="dealer-preview-stats">
                <div><strong>18</strong><span>aktywnych aut</span></div>
                <div><strong>4</strong><span>negocjacje</span></div>
                <div><strong>2</strong><span>na zamianę</span></div>
              </div>
              <div className="dealer-preview-row">
                <span className="dealer-preview-thumb" />
                <div><strong>BMW Seria 5</strong><span>2021 · 89 000 km</span></div>
                <Badge tone="deal">Deal</Badge>
              </div>
              <div className="dealer-preview-row">
                <span className="dealer-preview-thumb second" />
                <div><strong>Audi Q5</strong><span>2020 · 112 000 km</span></div>
                <Badge tone="proof">Proof</Badge>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container faq-layout">
          <div className="faq-intro">
            <span className="section-index">FAQ</span>
            <h2>Pytania, które warto zadać przed startem.</h2>
            <p>Zebraliśmy najważniejsze informacje o darmowych ogłoszeniach, negocjacjach i bezpieczeństwie.</p>
            <Link href="/pomoc" className="link-arrow">
              Centrum pomocy <ArrowRight size={15} />
            </Link>
          </div>
          <div className="faq-list">
            {faqItems.map((item) => (
              <details key={item.question} className="faq-item">
                <summary>
                  {item.question}
                  <span className="faq-icon">+</span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

    </>
  );
}

function CarIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 16.5h14M6.5 16.5v1.8M17.5 16.5v1.8M4.5 13.2l1.2-4.1A2 2 0 0 1 7.6 7.6h8.8a2 2 0 0 1 1.9 1.5l1.2 4.1v2.4a1 1 0 0 1-1 1h-12a1 1 0 0 1-1-1v-2.4Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 13h.01M16.5 13h.01M7 10.2h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
