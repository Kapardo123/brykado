import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  HandCoins,
  HeartHandshake,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import { HeroSearch } from "@/components/hero-search";
import { ListingCard } from "@/components/listing-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import {
  getBrandFacets,
  getBodyTypeFacets,
  getCatalogFacets,
  getDealListings,
  getFeaturedListings,
  getLatestListings,
  getPlatformStats,
  getProofListings,
  getSwapListings,
} from "@/lib/queries/listings";
import { BODY_LABEL, SITE } from "@/lib/constants";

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
  const [latest, featured, proof, deal, swap, brands, bodyTypes, facets, stats] = await Promise.all([
    Promise.resolve(getLatestListings(8, viewerId)),
    Promise.resolve(getFeaturedListings(3, viewerId)),
    Promise.resolve(getProofListings(4, viewerId)),
    Promise.resolve(getDealListings(4, viewerId)),
    Promise.resolve(getSwapListings(4, viewerId)),
    Promise.resolve(getBrandFacets()),
    Promise.resolve(getBodyTypeFacets()),
    Promise.resolve(getCatalogFacets()),
    Promise.resolve(getPlatformStats()),
  ]);

  const safeStats = stats || { active: 0, with_proof: 0, with_deal: 0, with_swap: 0, sold: 0 };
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
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="hero-eyebrow-dot" /> Marketplace samochodowy nowej generacji
            </span>
            <h1>
              Nowy sposób na <span>kupowanie</span> i sprzedawanie samochodów.
            </h1>
            <p className="hero-sub">
              Tysiące możliwości. Negocjuj ceny, sprawdzaj samochody i proponuj zamiany.
              Wystawienie auta? Zawsze za 0 zł.
            </p>
            <div className="hero-actions">
              <Link href="/samochody" className="btn btn-primary btn-lg">
                <Search size={18} /> Znajdź samochód
              </Link>
              <Link href="/panel/ogloszenia/dodaj" className="btn btn-light btn-lg">
                Wystaw auto za 0 zł <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-zero-line">
              <span>0 zł za ogłoszenie</span>
              <i />
              <span>Bez prowizji</span>
              <i />
              <span>Bez obowiązkowego abonamentu</span>
            </div>
          </div>
          <div className="hero-side-note">
            <span className="hero-side-index">01</span>
            <p>Kupujesz? Negocjuj. Sprzedajesz? Pokaż prawdziwy stan auta. Szukasz zmiany? Zaproponuj zamianę.</p>
            <div className="hero-side-signature">brykado.</div>
          </div>
          <HeroSearch brands={facets.brands} models={facets.models} />
        </div>
      </section>

      <section className="home-stats-strip">
        <div className="container home-stats-inner">
          <div>
            <strong>{safeStats.active}</strong>
            <span>aktywnych ogłoszeń</span>
          </div>
          <div>
            <strong>{safeStats.with_deal}</strong>
            <span>aut do negocjacji</span>
          </div>
          <div>
            <strong>{safeStats.with_proof}</strong>
            <span>z dokumentacją Proof</span>
          </div>
          <div>
            <strong>{safeStats.with_swap}</strong>
            <span>dostępnych na zamianę</span>
          </div>
          <div className="home-stats-free">
            <Wallet size={17} />
            <strong>0 zł</strong>
            <span>zawsze za wystawienie</span>
          </div>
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
                  <HandCoins size={24} />
                </span>
                <span className="feature-marketing-kicker">Negocjacje bez chaosu</span>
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
              <div className="feature-art deal-art" aria-hidden="true">
                <span className="feature-demo-label">Przykładowa rozmowa</span>
                <div className="art-line">
                  <span>Twoja propozycja</span>
                  <span>Aktywna</span>
                </div>
                <strong>112 500 zł</strong>
                <div className="art-line muted-line">
                  <span>Cena ofertowa</span>
                  <span>119 900 zł</span>
                </div>
                <div className="art-counter">
                  <HandCoins size={14} /> Kontroferta: 116 000 zł
                </div>
              </div>
            </article>

            <article className="feature-marketing feature-proof">
              <div className="feature-marketing-head">
                <span className="feature-marketing-icon">
                  <Camera size={24} />
                </span>
                <span className="feature-marketing-kicker">Więcej niż zdjęcia</span>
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
              <div className="feature-art proof-art" aria-hidden="true">
                <span className="feature-demo-label">Przykładowy profil</span>
                <div className="proof-ring">
                  <span>68%</span>
                  <small>materiałów</small>
                </div>
                <div className="proof-art-list">
                  <span><Check size={12} /> Nadwozie</span>
                  <span><Check size={12} /> Wnętrze</span>
                  <span><Check size={12} /> Filmy</span>
                  <span className="proof-art-muted"><Camera size={12} /> Wady i rysy</span>
                </div>
              </div>
            </article>

            <article className="feature-marketing feature-swap">
              <div className="feature-marketing-head">
                <span className="feature-marketing-icon">
                  <ArrowLeftRight size={24} />
                </span>
                <span className="feature-marketing-kicker">Wymiana bez sprzedaży</span>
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
              <div className="feature-art swap-art" aria-hidden="true">
                <span className="feature-demo-label">Przykładowe dopasowanie</span>
                <div className="swap-car">
                  <span className="swap-car-label">Twoje auto</span>
                  <strong>BMW X3</strong>
                  <small>70 000 zł</small>
                </div>
                <div className="swap-connector">
                  <ArrowLeftRight size={17} />
                  <span>+ 15 000 zł</span>
                </div>
                <div className="swap-car">
                  <span className="swap-car-label">Propozycja</span>
                  <strong>VW Tiguan</strong>
                  <small>85 000 zł</small>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Bez zbędnych opłat</span>
              <h2>Dodawanie ogłoszeń jest zawsze darmowe</h2>
              <p>
                Nie musisz wybierać pakietu, płacić za publikację ani oddawać prowizji.
                Rozwijaj swoją sprzedaż na własnych zasadach.
              </p>
            </div>
          </div>
          <div className="free-pillars">
            <div>
              <CircleDollarSign size={22} />
              <strong>0 zł za publikację</strong>
              <span>Każde ogłoszenie, bez wyjątków.</span>
            </div>
            <div>
              <Wallet size={22} />
              <strong>Bez prowizji od sprzedaży</strong>
              <span>Ustalenia zostają między stronami.</span>
            </div>
            <div>
              <ShieldCheck size={22} />
              <strong>Bez obowiązkowego abonamentu</strong>
              <span>Konto i podstawowe funkcje są darmowe.</span>
            </div>
            <div>
              <MessageSquare size={22} />
              <strong>Deal i Swap bez opłat</strong>
              <span>Negocjuj i proponuj zamiany bez limitów pakietowych.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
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
            <div className="car-grid">
              {latest.map((listing, index) => (
                <ListingCard key={listing.id} listing={listing} priority={index < 4} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CarIcon />}
              title="Jeszcze nie ma tu ogłoszeń"
              description="Bądź pierwszą osobą, która wystawi samochód na BRYKADO. Dodanie ogłoszenia jest bezpłatne."
              action={{ href: "/panel/ogloszenia/dodaj", label: "Wystaw auto za 0 zł" }}
              secondaryAction={{ href: "/jak-to-dziala", label: "Jak to działa" }}
            />
          )}
        </div>
      </section>

      {featured.length ? (
        <section className="section featured-band">
          <div className="container">
            <div className="section-head">
              <div className="section-head-copy">
                <span className="section-index">
                  <Sparkles size={13} /> Wybrane oferty
                </span>
                <h2>Wyróżnione ogłoszenia</h2>
                <p>Oferty, którym sprzedający poświęcili szczególną uwagę.</p>
              </div>
            </div>
            <div className="car-grid car-grid-3">
              {featured.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Więcej niż ogłoszenie</span>
              <h2>Samochody z dokumentacją Brykado Proof</h2>
              <p>
                Materiały uporządkowane przez sprzedającego. Zobacz, co zostało pokazane
                i czego świadomie nie pominięto.
              </p>
            </div>
            <Link href="/samochody?proof=1" className="link-arrow">
              Wszystkie z Proof <ArrowRight size={15} />
            </Link>
          </div>
          {proof.length ? (
            <div className="car-grid">
              {proof.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FileCheck2 size={23} />}
              title="Tu pojawią się auta z dokumentacją Proof"
              description="Sprzedający mogą dobrowolnie dodać zdjęcia z kolejnych etapów, filmy oraz zgłoszone wady. Proof nigdy nie blokuje publikacji ogłoszenia."
              action={{ href: "/proof", label: "Poznaj Brykado Proof" }}
              compact
            />
          )}
        </div>
      </section>

      <section className="section">
        <div className="container split-feature">
          <div className="split-feature-copy">
            <span className="section-index">Rozmowa o cenie</span>
            <h2>Samochody dostępne do negocjacji</h2>
            <p>
              Przy tych ofertach sprzedający świadomie otworzył Brykado Deal. Możesz
              zaproponować swoją cenę, zamiast zgadywać, czy jest miejsce na rozmowę.
            </p>
            <ul className="check-list">
              <li><Check size={15} /> Propozycja i kontroferta z historią</li>
              <li><Check size={15} /> Status widoczny dla obu stron</li>
              <li><Check size={15} /> Termin ważności oferty</li>
            </ul>
            <Link href="/samochody?deal=1" className="btn btn-dark">
              Przejdź do ofert z Deal <ArrowRight size={16} />
            </Link>
          </div>
          <div className="split-feature-cards">
            {deal.slice(0, 2).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
            {!deal.length ? (
              <EmptyState
                icon={<HandCoins size={22} />}
                title="Brak ofert z aktywnymi negocjacjami"
                description="Gdy sprzedający włączy Deal, jego ogłoszenie pojawi się w tej sekcji."
                compact
              />
            ) : null}
          </div>
        </div>
      </section>

      <section className="section swap-home-section">
        <div className="container">
          <div className="swap-home-banner">
            <div className="swap-home-copy">
              <span className="section-index">Brykado Swap</span>
              <h2>Samochody dostępne na zamianę</h2>
              <p>
                Sprzedaż to nie jedyna droga. Zobacz auta, których właściciele są otwarci
                na zmianę, i sprawdź potencjalne dopasowania.
              </p>
              <div className="swap-home-actions">
                <Link href="/zamiana" className="btn btn-primary">
                  Przeglądaj zamiany <ArrowLeftRight size={16} />
                </Link>
                <Link href="/panel/swap/dopasowania" className="btn btn-light">
                  Znajdź dopasowanie
                </Link>
              </div>
            </div>
            <div className="swap-home-cards">
              {swap.slice(0, 3).map((listing) => (
                <Link key={listing.id} href={`/samochody/${listing.slug}`} className="swap-mini-card">
                  {listing.primary_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={listing.primary_image} alt="" loading="lazy" />
                  ) : null}
                  <div>
                    <span>{listing.brand} {listing.model}</span>
                    <strong>{new Intl.NumberFormat("pl-PL").format(listing.price)} zł</strong>
                  </div>
                  <ArrowLeftRight size={15} />
                </Link>
              ))}
              {!swap.length ? <p className="swap-home-empty">Pierwsze ogłoszenia na zamianę pojawią się tutaj.</p> : null}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Przeglądaj po swojemu</span>
              <h2>Popularne marki</h2>
            </div>
          </div>
          <div className="brand-grid">
            {brands.slice(0, 10).map((brand) => (
              <Link key={brand.brand} href={`/samochody?marka=${encodeURIComponent(brand.brand)}`} className="brand-card">
                <span className="brand-monogram">{brand.brand.slice(0, 2).toUpperCase()}</span>
                <div>
                  <strong>{brand.brand}</strong>
                  <span>{brand.count} {brand.count === 1 ? "ogłoszenie" : "ogłoszeń"}</span>
                </div>
                <ChevronRight size={16} />
              </Link>
            ))}
            {!brands.length ? <p className="muted">Marki pojawią się razem z pierwszymi ogłoszeniami.</p> : null}
          </div>

          <div className="section-head category-heading">
            <div className="section-head-copy">
              <span className="section-index">Rodzaj auta</span>
              <h2>Kategorie pojazdów</h2>
            </div>
          </div>
          <div className="category-grid">
            {bodyTypes.map((item) => (
              <Link key={item.body_type} href={`/samochody?nadwozie=${item.body_type}`} className="category-card">
                <span className="category-number">{String(item.count).padStart(2, "0")}</span>
                <strong>{BODY_LABEL[item.body_type] || item.body_type}</strong>
                <span>Zobacz oferty <ArrowRight size={13} /></span>
              </Link>
            ))}
            {!bodyTypes.length ? <p className="muted">Kategorie pojawią się po dodaniu pierwszych ogłoszeń.</p> : null}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Prosto i uczciwie</span>
              <h2>Dlaczego warto wystawić samochód na Brykado?</h2>
              <p>Bo sprzedaż auta nie powinna zaczynać się od wyboru pakietu.</p>
            </div>
          </div>
          <div className="why-grid">
            <div className="why-card">
              <span className="why-icon"><Wallet size={21} /></span>
              <h3>Naprawdę 0 zł</h3>
              <p>Publikacja, edycja i podstawowe zdjęcia są bezpłatne. Bez obowiązkowych pakietów.</p>
            </div>
            <div className="why-card">
              <span className="why-icon"><HandCoins size={21} /></span>
              <h3>Sprzedajesz na własnych warunkach</h3>
              <p>Negocjacje toczy się w panelu, a Ty decydujesz, którą propozycję przyjąć.</p>
            </div>
            <div className="why-card">
              <span className="why-icon"><Camera size={21} /></span>
              <h3>Zbuduj zaufanie</h3>
              <p>Pokaż auto z różnych stron, wskaż wady i nie zostawiaj kupującego z domysłami.</p>
            </div>
            <div className="why-card">
              <span className="why-icon"><ArrowLeftRight size={21} /></span>
              <h3>Zmień auto bez sprzedaży</h3>
              <p>Jeśli szukasz innego samochodu, sprawdź, kto może być otwarty na zamianę.</p>
            </div>
            <div className="why-card">
              <span className="why-icon"><ShieldCheck size={21} /></span>
              <h3>Kontrola i prywatność</h3>
              <p>Rozmowy widzą tylko ich uczestnicy. Zgłoszenia trafiają do moderacji.</p>
            </div>
            <div className="why-card">
              <span className="why-icon"><BadgeCheck size={21} /></span>
              <h3>Bez fałszywych odznak</h3>
              <p>Nie przyznajemy weryfikacji bez procesu. Proof jasno mówi, kto dodał materiały.</p>
            </div>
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

      <section className="section final-cta-section">
        <div className="container">
          <div className="final-cta">
            <div className="final-cta-mark" aria-hidden="true"><HeartHandshake size={50} /></div>
            <div>
              <span className="section-index">Zacznij bez opłat</span>
              <h2>Twoje auto zasługuje na dobrą rozmowę.</h2>
              <p>
                Wystaw je za darmo, pokaż prawdziwy stan i sprawdź, kto jest gotowy
                negocjować lub zamienić samochód.
              </p>
            </div>
            <div className="final-cta-actions">
              <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary btn-lg">
                Wystaw auto za 0 zł <ArrowRight size={17} />
              </Link>
              <Link href="/samochody" className="btn btn-outline btn-lg">
                Przeglądaj samochody
              </Link>
            </div>
            <div className="final-cta-checks">
              <span><Check size={14} /> Bez prowizji</span>
              <span><Check size={14} /> Bez obowiązkowego abonamentu</span>
              <span><Check size={14} /> Bez ukrytych opłat</span>
            </div>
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
