import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarDays,
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  Cog,
  Eye,
  Fuel,
  Gauge,
  HandCoins,
  Info,
  MapPin,
  Settings2,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ListingGallery } from "@/components/listing/listing-gallery";
import { ListingActions } from "@/components/listing/listing-actions";
import { ShareButton } from "@/components/listing/share-button";
import { FavoriteButton } from "@/components/favorite-button";
import { ProofPublic } from "@/components/listing/proof-public";
import { ListingCard } from "@/components/listing-card";
import { getCurrentUser } from "@/lib/auth";
import {
  getListingBySlug,
  getSellerActiveListingCount,
  getSimilarListings,
  recordListingView,
} from "@/lib/queries/listings";
import { getProofOverview } from "@/lib/queries/proof";
import {
  BODY_LABEL,
  CONDITION_LABEL,
  DRIVE_LABEL,
  FUEL_LABEL,
  SERVICE_LABEL,
  SITE,
  TRANSMISSION_LABEL,
  VEHICLE_FEATURES,
} from "@/lib/constants";
import { formatDate, formatMileage, formatPrice, formatRelative } from "@/lib/format";
import type { Listing } from "@/lib/types";

type PageParams = { slug: string };

function displayName(listing: Listing): string {
  return [listing.brand, listing.model, listing.version].filter(Boolean).join(" ");
}

function yesNo(value: number | null, yes = "Tak", no = "Nie"): string {
  if (value == null) return "Nie podano";
  return value === 1 ? yes : no;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const details = getListingBySlug(slug, null);
  if (!details) {
    return { title: "Nie znaleziono ogłoszenia", robots: { index: false, follow: false } };
  }
  const { listing } = details;
  const title = `${displayName(listing)} ${listing.year} — ${formatPrice(listing.price)}`;
  const description = `${listing.brand} ${listing.model} ${listing.year}, ${formatMileage(listing.mileage)}, ${FUEL_LABEL[listing.fuel] || listing.fuel}. ${listing.location_city}. ${listing.description.slice(0, 120)}`.trim();
  const image = listing.primary_image
    ? new URL(listing.primary_image, SITE.url).toString()
    : `${SITE.url}/images/og-brykado.jpg`;
  return {
    title,
    description,
    alternates: { canonical: `/samochody/${listing.slug}` },
    robots: listing.status === "active" ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/samochody/${listing.slug}`,
      images: [{ url: image, width: 1200, height: 800, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function ListingPage({ params }: { params: Promise<PageParams> }) {
  const { slug } = await params;
  const viewer = await getCurrentUser();
  const details = getListingBySlug(slug, viewer ? { id: viewer.id, role: viewer.role } : null);
  if (!details) notFound();
  const { listing, media, seller, business, features, isFavorite, isOwner } = details;
  if (listing.status !== "active" && listing.status !== "sold" && !isOwner && viewer?.role !== "admin") {
    notFound();
  }
  if (listing.status === "active" && !isOwner) {
    recordListingView(listing.id, viewer?.id ?? null);
  }
  const proof = getProofOverview(listing.id, { includePrivate: false });
  const similar = getSimilarListings(listing, viewer?.id ?? null, 3);
  const sellerListingCount = getSellerActiveListingCount(listing.seller_id);
  const sellerName = business?.name || seller.display_name;
  const sellerInitials = sellerName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const equipmentGroups = VEHICLE_FEATURES.map((group) => ({
    label: group.group,
    items: (group.items as readonly string[]).filter((item) => features.includes(item)),
  })).filter((group) => group.items.length);
  const knownEquipment = new Set<string>(equipmentGroups.flatMap((group) => group.items));
  const otherEquipment = features.filter((feature) => !knownEquipment.has(feature));
  const allImages = media.filter((item) => item.kind === "image");
  const title = displayName(listing);
  const shortTitle = `${listing.brand} ${listing.model}`;
  const subtitle = [listing.generation, listing.version].filter(Boolean).join(" · ");
  const isActive = listing.status === "active";
  const businessVerified = business?.verification_status === "verified";

  const specs = [
    { label: "Marka", value: listing.brand },
    { label: "Model", value: listing.model },
    { label: "Generacja", value: listing.generation || "—" },
    { label: "Wersja", value: listing.version || "—" },
    { label: "Rok produkcji", value: listing.year },
    { label: "Przebieg", value: formatMileage(listing.mileage) },
    { label: "Rodzaj paliwa", value: FUEL_LABEL[listing.fuel] || listing.fuel },
    { label: "Skrzynia biegów", value: TRANSMISSION_LABEL[listing.transmission] || listing.transmission },
    { label: "Pojemność silnika", value: listing.engine_cc ? `${listing.engine_cc.toLocaleString("pl-PL")} cm³` : "—" },
    { label: "Moc", value: listing.power_hp ? `${listing.power_hp} KM` : "—" },
    { label: "Nadwozie", value: listing.body_type ? BODY_LABEL[listing.body_type] || listing.body_type : "—" },
    { label: "Napęd", value: listing.drive ? DRIVE_LABEL[listing.drive] || listing.drive : "—" },
    { label: "Liczba drzwi", value: listing.doors ?? "—" },
    { label: "Liczba miejsc", value: listing.seats ?? "—" },
    { label: "Kolor", value: listing.color || "—" },
    { label: "Kraj pochodzenia", value: listing.country_origin || "—" },
    { label: "Pierwsza rejestracja", value: listing.first_registration || "—" },
    { label: "Stan pojazdu", value: listing.condition ? CONDITION_LABEL[listing.condition] || listing.condition : "—" },
    { label: "Historia serwisowa", value: listing.service_history ? SERVICE_LABEL[listing.service_history] || listing.service_history : "—" },
    { label: "Zarejestrowany w Polsce", value: yesNo(listing.registered_in_pl) },
    { label: "Faktura VAT", value: listing.vat_invoice || "Brak informacji" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: title,
    description: listing.description,
    url: `${SITE.url}/samochody/${listing.slug}`,
    brand: { "@type": "Brand", name: listing.brand },
    model: listing.model,
    vehicleModelDate: String(listing.year),
    mileageFromOdometer: { "@type": "QuantitativeValue", value: listing.mileage, unitCode: "KMT" },
    fuelType: FUEL_LABEL[listing.fuel] || listing.fuel,
    vehicleTransmission: TRANSMISSION_LABEL[listing.transmission] || listing.transmission,
    bodyType: listing.body_type ? BODY_LABEL[listing.body_type] || listing.body_type : undefined,
    color: listing.color || undefined,
    numberOfDoors: listing.doors || undefined,
    seatingCapacity: listing.seats || undefined,
    image: allImages.slice(0, 8).map((item) => new URL(item.url, SITE.url).toString()),
    offers: {
      "@type": "Offer",
      url: `${SITE.url}/samochody/${listing.slug}`,
      price: listing.price,
      priceCurrency: "PLN",
      availability:
        listing.status === "active"
          ? "https://schema.org/InStock"
          : listing.status === "sold"
            ? "https://schema.org/SoldOut"
            : "https://schema.org/Discontinued",
      seller: {
        "@type": business ? "Organization" : "Person",
        name: sellerName,
      },
    },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "Samochody", item: `${SITE.url}/samochody` },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: `${SITE.url}/samochody/${listing.slug}`,
      },
    ],
  };

  return (
    <div className="page-shell-sm listing-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="container">
        <nav className="breadcrumbs" aria-label="Okruszki">
          <Link href="/">Strona główna</Link>
          <span className="sep">/</span>
          <Link href="/samochody">Samochody</Link>
          <span className="sep">/</span>
          <Link href={`/samochody?marka=${encodeURIComponent(listing.brand)}`}>{listing.brand}</Link>
          <span className="sep">/</span>
          <span>{listing.model}</span>
        </nav>

        {!isActive ? (
          <div className={`alert ${listing.status === "sold" ? "alert-info" : "alert-warning"}`} style={{ marginBottom: 16 }}>
            <Info size={17} />
            <span>
              {listing.status === "sold"
                ? "To ogłoszenie zostało oznaczone jako sprzedane. Dane pozostają dostępne archiwalnie."
                : `To ogłoszenie ma status „${listing.status}” i nie jest widoczne publicznie. Widzisz je jako właściciel lub administrator.`}
            </span>
          </div>
        ) : null}

        <header className="listing-head">
          <div>
            <div className="cluster">
              {listing.is_featured === 1 ? <Badge tone="mint">Wyróżnione</Badge> : null}
              {listing.is_demo === 1 ? <Badge tone="warning">Oferta demonstracyjna</Badge> : null}
              {listing.deal_enabled === 1 ? <Badge tone="deal"><HandCoins size={11} /> Brykado Deal</Badge> : null}
              {listing.proof_media_count && listing.proof_media_count > 0 ? (
                <Badge tone="proof"><ShieldCheck size={11} /> Brykado Proof</Badge>
              ) : null}
              {listing.swap_available === 1 ? <Badge tone="swap"><ArrowLeftRight size={11} /> Możliwa zamiana</Badge> : null}
            </div>
            <h1>{shortTitle}</h1>
            {subtitle ? <p className="listing-head-subtitle">{subtitle}</p> : null}
            <div className="listing-head-meta">
              <span><CalendarDays size={13} /> {listing.year}</span>
              <span><Gauge size={13} /> {formatMileage(listing.mileage)}</span>
              <span><Fuel size={13} /> {FUEL_LABEL[listing.fuel] || listing.fuel}</span>
              <span><Settings2 size={13} /> {TRANSMISSION_LABEL[listing.transmission] || listing.transmission}</span>
              <span><MapPin size={13} /> {listing.location_city}</span>
              <span>Dodano {formatRelative(listing.published_at)}</span>
              {isOwner ? <span><Eye size={13} /> {listing.views.toLocaleString("pl-PL")} wyświetleń</span> : null}
            </div>
          </div>
          <div className="listing-head-actions">
            <FavoriteButton listingId={listing.id} initial={isFavorite} variant="inline" />
            <ShareButton
              title={`${title} — ${formatPrice(listing.price)} | BRYKADO`}
              url={`${SITE.url}/samochody/${listing.slug}`}
            />
            <div className="listing-price-block">
              <span className="listing-price">{formatPrice(listing.price)}</span>
              <span className="listing-price-note">{isActive ? "Cena ofertowa" : "Cena z ogłoszenia"}</span>
            </div>
          </div>
        </header>

        <div className="listing-gallery-layout">
          <ListingGallery media={media} title={title} />
          <ListingActions
            listingId={listing.id}
            title={title}
            price={listing.price}
            dealEnabled={Boolean(listing.deal_enabled) && isActive}
            swapAvailable={Boolean(listing.swap_available) && isActive}
            sellerName={sellerName}
            sellerPhone={viewer ? seller.phone || null : null}
            sellerIsBusiness={Boolean(business)}
            businessVerified={businessVerified}
            isActive={isActive}
            isOwner={isOwner}
            isLoggedIn={Boolean(viewer)}
          />
        </div>

        <div className="listing-content-layout">
          <main className="listing-content">
            <section className="detail-section" id="opis">
              <div className="detail-section-head">
                <h2>Opis sprzedającego</h2>
                {listing.financing_available === 1 ? (
                  <Badge tone="info">Możliwość finansowania</Badge>
                ) : null}
              </div>
              <p className="detail-description">{listing.description}</p>
            </section>

            <section className="detail-section" id="dane-techniczne">
              <div className="detail-section-head">
                <h2>Dane techniczne</h2>
                <span className="tiny muted">Dane podane przez sprzedającego</span>
              </div>
              <div className="spec-grid">
                {specs.map((spec) => (
                  <div className="spec-item" key={spec.label}>
                    <span>{spec.label}</span>
                    <strong>{spec.value}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="detail-section" id="wyposazenie">
              <div className="detail-section-head">
                <h2>Wyposażenie</h2>
                <span className="tiny muted">{features.length} pozycji</span>
              </div>
              {features.length ? (
                <div className="equipment-groups">
                  {equipmentGroups.map((group) => (
                    <div className="equipment-group" key={group.label}>
                      <h3>{group.label}</h3>
                      <div className="equipment-list">
                        {group.items.map((item) => (
                          <span key={item}><Check size={11} /> {item}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {otherEquipment.length ? (
                    <div className="equipment-group">
                      <h3>Pozostałe</h3>
                      <div className="equipment-list">
                        {otherEquipment.map((item) => (
                          <span key={item}><Check size={11} /> {item}</span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="muted small">Sprzedający nie uzupełnił listy wyposażenia.</p>
              )}
            </section>

            <section className="detail-section" id="historia">
              <div className="detail-section-head">
                <h2>Historia i stan pojazdu</h2>
                <span className="tiny muted">Deklaracje sprzedającego</span>
              </div>
              <div className="history-grid">
                <div className="history-card">
                  <span>Bezwypadkowość — deklaracja</span>
                  <strong>{listing.accident_free_declared == null ? "Nie podano" : listing.accident_free_declared === 1 ? "Bezwypadkowy według deklaracji" : "Pojazd po zdarzeniu / nie deklaruje bezwypadkowości"}</strong>
                </div>
                <div className="history-card">
                  <span>Historia serwisowa</span>
                  <strong>{listing.service_history ? SERVICE_LABEL[listing.service_history] || listing.service_history : "Nie podano"}</strong>
                </div>
                <div className="history-card">
                  <span>Zarejestrowany w Polsce</span>
                  <strong>{yesNo(listing.registered_in_pl)}</strong>
                </div>
                <div className="history-card">
                  <span>Kraj pochodzenia</span>
                  <strong>{listing.country_origin || "Nie podano"}</strong>
                </div>
                <div className="history-card">
                  <span>Pierwsza rejestracja</span>
                  <strong>{listing.first_registration || "Nie podano"}</strong>
                </div>
                <div className="history-card">
                  <span>Faktura VAT</span>
                  <strong>{listing.vat_invoice || "Brak informacji"}</strong>
                </div>
              </div>
              <div className="alert alert-warning" style={{ marginTop: 14 }}>
                <CircleAlert size={16} />
                <span>
                  Informacje o stanie i historii są deklaracjami sprzedającego. Przed
                  zakupem zweryfikuj pojazd osobiście lub z pomocą niezależnego mechanika.
                </span>
              </div>
            </section>

            <ProofPublic proof={proof} isOwner={isOwner} listingId={listing.id} />

            <section className="detail-section" id="bezpieczenstwo">
              <div className="detail-section-head">
                <h2>Bezpieczna transakcja</h2>
              </div>
              <div className="safety-card" style={{ maxWidth: "100%" }}>
                <h3><ShieldCheck size={16} /> Zachowaj ostrożność</h3>
                <p>
                  Oglądaj samochód w bezpiecznym miejscu, sprawdź dowód rejestracyjny,
                  numer VIN i tożsamość sprzedającego. Nie przelewaj zaliczki przed
                  oględzinami. BRYKADO udostępnia narzędzia kontaktu, ale nie zawiera
                  transakcji w imieniu stron.
                </p>
                <Link href="/bezpieczenstwo">Poznaj zasady bezpieczeństwa</Link>
              </div>
            </section>
          </main>

          <aside className="listing-side-stack">
            <div className="seller-card">
              <div className="seller-card-head">
                <span className="seller-logo">
                  {business?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={business.logo_url} alt="" />
                  ) : (
                    sellerInitials || "B"
                  )}
                </span>
                <div>
                  <strong>{sellerName}</strong>
                  <span>
                    {business
                      ? businessVerified
                        ? "Profil firmy zweryfikowany"
                        : "Profil firmy"
                      : "Osoba prywatna"}
                  </span>
                </div>
              </div>
              <p>{business?.description || seller.bio || "Sprzedawca nie dodał jeszcze opisu profilu."}</p>
              <div className="seller-meta-list">
                <span><Store size={14} /> {sellerListingCount} aktywnych ogłoszeń</span>
                <span><MapPin size={14} /> {business?.city || seller.city || listing.location_city}</span>
                <span><CalendarDays size={14} /> Na Brykado od {formatDate(seller.created_at)}</span>
                {business?.opening_hours ? <span><Cog size={14} /> {business.opening_hours}</span> : null}
              </div>
              {business?.website ? (
                <a href={business.website} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-outline btn-sm btn-block" style={{ marginTop: 13 }}>
                  Odwiedź stronę firmy
                </a>
              ) : null}
            </div>

            {listing.financing_available === 1 ? (
              <div className="safety-card" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
                <h3 style={{ color: "var(--info)" }}><Info size={15} /> Finansowanie</h3>
                <p style={{ color: "var(--muted)" }}>
                  Sprzedawca deklaruje możliwość finansowania. Skontaktuj się, aby poznać
                  dostępne warunki. BRYKADO nie udziela kredytów ani leasingu.
                </p>
              </div>
            ) : null}

            <div className="seller-card">
              <h3 style={{ fontSize: 15 }}>Lokalizacja</h3>
              <p style={{ marginTop: 6 }}>
                {listing.location_city}
                {listing.location_region ? `, ${listing.location_region}` : ""}
              </p>
              <a
                className="link-arrow"
                style={{ marginTop: 10 }}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.location_city}, Polska`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pokaż na mapie <ChevronRight size={14} />
              </a>
            </div>

            <div className="seller-card">
              <h3 style={{ fontSize: 15 }}>Identyfikator ogłoszenia</h3>
              <p style={{ marginTop: 6, fontFamily: "monospace", fontSize: 11 }}>{listing.public_id}</p>
              <p className="tiny muted" style={{ marginTop: 7 }}>
                Ostatnia aktualizacja: {formatDate(listing.updated_at)}
              </p>
            </div>
          </aside>
        </div>

        <section className="detail-section" style={{ marginTop: 20 }}>
          <div className="detail-section-head">
            <h2>Podobne samochody</h2>
            <Link href="/samochody" className="link-arrow">
              Zobacz więcej <ChevronRight size={14} />
            </Link>
          </div>
          {similar.length ? (
            <div className="car-grid car-grid-3">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CarFront size={22} />}
              title="Brak podobnych ogłoszeń"
              description="Gdy pojawią się kolejne samochody, pokażemy je tutaj."
              compact
            />
          )}
        </section>

        <div className="listing-disclaimer">
          Ogłoszenie {listing.public_id}. BRYKADO nie jest stroną transakcji i nie gwarantuje
          stanu pojazdu. Zgłoszenia niezgodności trafiają do moderacji.
        </div>
      </div>
    </div>
  );
}
