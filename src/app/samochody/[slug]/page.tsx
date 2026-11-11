import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Cog,
  Eye,
  Info,
  MapPin,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ListingGallery } from "@/components/listing/listing-gallery";
import { ListingMap } from "@/components/listing/listing-map";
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
  CATEGORY_LABEL,
  CATEGORY_FEATURES,
  CONDITION_LABEL,
  DRIVE_LABEL,
  FUEL_LABEL,
  SERVICE_LABEL,
  SITE,
  TRANSMISSION_LABEL,
  VEHICLE_FEATURES,
  type VehicleCategory,
} from "@/lib/constants";
import { formatDate, formatMileage, formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/types";

type PageParams = { slug: string };
type SpecItem = { label: string; value: string };
type HistoryItem = { label: string; value: string; source: "declared" | "unknown" };

function displayName(listing: Listing): string {
  return [listing.brand, listing.model, listing.version].filter(Boolean).join(" ");
}

function yesNo(value: number | null, yes = "Tak", no = "Nie"): string {
  if (value == null) return "Nie podano";
  return value === 1 ? yes : no;
}

function EquipmentGroup({ group }: { group: { label: string; items: string[] } }) {
  return (
    <div className="listing-equipment-group">
      <h3>{group.label}</h3>
      <ul>
        {group.items.map((item) => (
          <li key={item}>
            <Check size={14} /> {item}
          </li>
        ))}
      </ul>
    </div>
  );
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
  const sellerCity = business?.city || seller.city || listing.location_city;
  const sellerPhone = business?.phone || seller.phone || null;
  const equipmentGroups = (
    CATEGORY_FEATURES[listing.vehicle_category as VehicleCategory] || VEHICLE_FEATURES
  ).map((group) => ({
    label: group.group,
    items: (group.items as readonly string[]).filter((item) => features.includes(item)),
  })).filter((group) => group.items.length);
  const knownEquipment = new Set<string>(equipmentGroups.flatMap((group) => group.items));
  const otherEquipment = features.filter((feature) => !knownEquipment.has(feature));
  const allEquipmentGroups = otherEquipment.length
    ? [...equipmentGroups, { label: "Pozostałe", items: otherEquipment }]
    : equipmentGroups;
  const visibleEquipmentGroups = allEquipmentGroups.slice(0, 4);
  const moreEquipmentGroups = allEquipmentGroups.slice(4);
  const allImages = media.filter((item) => item.kind === "image");
  const title = displayName(listing);
  const shortTitle = `${listing.brand} ${listing.model}`;
  const category = listing.vehicle_category as VehicleCategory;
  const categoryName = CATEGORY_LABEL[category] || "Osobowe";
  const subtitle = [categoryName, listing.generation, listing.version].filter(Boolean).join(" · ");
  const isActive = listing.status === "active";
  const businessVerified = business?.verification_status === "verified";

  const keySpecs: SpecItem[] = [];
  const primarySpecs: SpecItem[] = [];
  const extraSpecs: SpecItem[] = [];

  function pushSpec(target: SpecItem[], label: string, value: string | number | null | undefined) {
    if (value == null || value === "") return;
    target.push({ label, value: String(value) });
  }

  const isWorkingMachine = category === "agricultural" || category === "construction";

  pushSpec(keySpecs, "Rok", listing.year);
  if (isWorkingMachine) {
    pushSpec(keySpecs, "Motogodziny", listing.operating_hours ? `${listing.operating_hours.toLocaleString("pl-PL")} mth` : null);
  } else if (category !== "trailer") {
    pushSpec(keySpecs, "Przebieg", formatMileage(listing.mileage));
  }
  if (category !== "trailer") {
    pushSpec(keySpecs, "Paliwo", FUEL_LABEL[listing.fuel] || listing.fuel);
    if (listing.power_hp) pushSpec(keySpecs, "Moc", `${listing.power_hp} KM`);
    pushSpec(keySpecs, "Skrzynia", TRANSMISSION_LABEL[listing.transmission] || listing.transmission);
    if (listing.drive) pushSpec(keySpecs, "Napęd", DRIVE_LABEL[listing.drive] || listing.drive);
  }

  pushSpec(primarySpecs, "Kategoria", categoryName);
  pushSpec(primarySpecs, "Rok produkcji", listing.year);
  if (isWorkingMachine) {
    pushSpec(primarySpecs, "Motogodziny", listing.operating_hours ? `${listing.operating_hours.toLocaleString("pl-PL")} mth` : null);
  } else if (category !== "trailer") {
    pushSpec(primarySpecs, "Przebieg", formatMileage(listing.mileage));
  }
  if (category !== "trailer") {
    pushSpec(primarySpecs, "Rodzaj paliwa", FUEL_LABEL[listing.fuel] || listing.fuel);
    if (listing.power_hp) pushSpec(primarySpecs, "Moc", `${listing.power_hp} KM`);
    pushSpec(primarySpecs, "Skrzynia biegów", TRANSMISSION_LABEL[listing.transmission] || listing.transmission);
    if (listing.drive) pushSpec(primarySpecs, "Napęd", DRIVE_LABEL[listing.drive] || listing.drive);
  }
  if (listing.body_type) pushSpec(primarySpecs, "Nadwozie", BODY_LABEL[listing.body_type] || listing.body_type);
  if (listing.engine_cc) pushSpec(primarySpecs, "Pojemność silnika", `${listing.engine_cc.toLocaleString("pl-PL")} cm³`);

  pushSpec(primarySpecs, "DMC", listing.gross_weight_kg ? `${listing.gross_weight_kg.toLocaleString("pl-PL")} kg` : null);
  pushSpec(primarySpecs, "Ładowność", listing.payload_kg ? `${listing.payload_kg.toLocaleString("pl-PL")} kg` : null);
  pushSpec(primarySpecs, "Liczba osi", listing.axles);
  pushSpec(primarySpecs, "Norma Euro", listing.euro_standard);
  pushSpec(primarySpecs, "Kabina", listing.cabin_type);
  pushSpec(primarySpecs, "Miejsca stojące", listing.standing_places);

  pushSpec(extraSpecs, "Generacja", listing.generation);
  pushSpec(extraSpecs, "Wersja", listing.version);
  pushSpec(extraSpecs, "Liczba drzwi", listing.doors);
  pushSpec(extraSpecs, "Liczba miejsc", listing.seats);
  pushSpec(extraSpecs, "Długość", listing.length_mm ? `${listing.length_mm.toLocaleString("pl-PL")} mm` : null);
  pushSpec(extraSpecs, "Szerokość", listing.width_mm ? `${listing.width_mm.toLocaleString("pl-PL")} mm` : null);
  pushSpec(extraSpecs, "Wysokość", listing.height_mm ? `${listing.height_mm.toLocaleString("pl-PL")} mm` : null);
  pushSpec(extraSpecs, "Kolor", listing.color);
  pushSpec(extraSpecs, "Kraj pochodzenia", listing.country_origin);
  pushSpec(extraSpecs, "Pierwsza rejestracja", listing.first_registration);
  if (listing.condition) {
    pushSpec(extraSpecs, "Stan pojazdu", CONDITION_LABEL[listing.condition] || listing.condition);
  }
  if (listing.service_history) {
    pushSpec(extraSpecs, "Historia serwisowa", SERVICE_LABEL[listing.service_history] || listing.service_history);
  }
  if (listing.registered_in_pl != null) pushSpec(extraSpecs, "Zarejestrowany w Polsce", yesNo(listing.registered_in_pl));
  pushSpec(extraSpecs, "Faktura VAT", listing.vat_invoice);

  const historyItems: HistoryItem[] = [];
  historyItems.push({
    label: "Bezwypadkowość",
    value:
      listing.accident_free_declared == null
        ? "Nie podano"
        : listing.accident_free_declared === 1
          ? "Bezwypadkowy — deklaracja sprzedającego"
          : "Pojazd po zdarzeniu / brak deklaracji",
    source: listing.accident_free_declared == null ? "unknown" : "declared",
  });
  historyItems.push({
    label: "Historia serwisowa",
    value: listing.service_history ? SERVICE_LABEL[listing.service_history] || listing.service_history : "Nie podano",
    source: listing.service_history ? "declared" : "unknown",
  });
  historyItems.push({
    label: "Zarejestrowany w Polsce",
    value: listing.registered_in_pl == null ? "Nie podano" : yesNo(listing.registered_in_pl),
    source: listing.registered_in_pl == null ? "unknown" : "declared",
  });
  historyItems.push({
    label: "Kraj pochodzenia",
    value: listing.country_origin || "Nie podano",
    source: listing.country_origin ? "declared" : "unknown",
  });
  historyItems.push({
    label: "Pierwsza rejestracja",
    value: listing.first_registration || "Nie podano",
    source: listing.first_registration ? "declared" : "unknown",
  });
  if (listing.vin) {
    historyItems.push({
      label: "VIN",
      value: listing.vin,
      source: "declared",
    });
  }
  historyItems.push({
    label: "Faktura VAT",
    value: listing.vat_invoice || "Brak informacji",
    source: listing.vat_invoice ? "declared" : "unknown",
  });

  const jsonLdType =
    category === "motorcycle" ? "Motorcycle" : category === "car" ? "Car" : "Vehicle";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": jsonLdType,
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
    <div className="page-shell-sm listing-page listing-detail-v2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="container">
        <nav className="breadcrumbs" aria-label="Okruszki">
          <Link href="/">Strona główna</Link>
          <span className="sep">/</span>
          <Link href="/samochody">Pojazdy</Link>
          <span className="sep">/</span>
          <Link href={`/samochody?kategoria=${encodeURIComponent(listing.vehicle_category)}&marka=${encodeURIComponent(listing.brand)}`}>{listing.brand}</Link>
          <span className="sep">/</span>
          <span>{listing.model}</span>
        </nav>

        {!isActive ? (
          <div className={`alert ${listing.status === "sold" ? "alert-info" : "alert-warning"}`}>
            <Info size={17} />
            <span>
              {listing.status === "sold"
                ? "To ogłoszenie zostało oznaczone jako sprzedane. Dane pozostają dostępne archiwalnie."
                : `To ogłoszenie ma status „${listing.status}” i nie jest widoczne publicznie. Widzisz je jako właściciel lub administrator.`}
            </span>
          </div>
        ) : null}

        <header className="listing-hero">
          <div className="listing-hero-copy">
            <div className="listing-badges">
              {listing.is_featured === 1 ? <Badge tone="mint">Wyróżnione</Badge> : null}
              {listing.deal_enabled === 1 ? (
                <Badge tone="deal">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/icons/deal.svg" alt="" width={13} height={13} className="badge-brand-icon" /> Brykado Deal
                </Badge>
              ) : null}
              {listing.proof_media_count && listing.proof_media_count > 0 ? (
                <Badge tone="proof">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/icons/proof.svg" alt="" width={13} height={13} className="badge-brand-icon" /> Brykado Proof
                </Badge>
              ) : null}
              {listing.swap_available === 1 ? (
                <Badge tone="swap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/icons/swap.svg" alt="" width={13} height={13} className="badge-brand-icon" /> Brykado Swap
                </Badge>
              ) : null}
            </div>
            <h1>{shortTitle}</h1>
            <div className="listing-hero-subline">
              {subtitle ? <span>{subtitle}</span> : null}
              <span className="listing-hero-location"><MapPin size={14} /> {sellerCity}</span>
            </div>
            <div className="listing-key-specs">
              {keySpecs.map((spec) => (
                <div className="listing-key-spec" key={spec.label}>
                  <span>{spec.label}</span>
                  <strong>{spec.value}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="listing-hero-tools">
            <FavoriteButton listingId={listing.id} initial={isFavorite} variant="inline" label="Zapisz" />
            <ShareButton
              title={`${title} — ${formatPrice(listing.price)} | BRYKADO`}
              url={`${SITE.url}/samochody/${listing.slug}`}
            />
          </div>
        </header>

        <div className="listing-layout">
          <ListingGallery
            media={media}
            title={title}
            isOwner={isOwner}
            editHref={`/panel/ogloszenia/${listing.id}/edytuj`}
          />

          <nav className="listing-anchor-nav" aria-label="Sekcje ogłoszenia">
            <a href="#opis">Opis</a>
            <a href="#dane-techniczne">Dane techniczne</a>
            <a href="#wyposazenie">Wyposażenie</a>
            <a href="#lokalizacja">Lokalizacja</a>
            <a href="#historia">Historia</a>
            <a href="#proof">Brykado Proof</a>
          </nav>

          <aside className="listing-sticky">
            <ListingActions
              listingId={listing.id}
              title={title}
              price={listing.price}
              dealEnabled={Boolean(listing.deal_enabled) && isActive}
              swapAvailable={Boolean(listing.swap_available) && isActive}
              sellerName={sellerName}
              sellerPhone={viewer ? sellerPhone : null}
              sellerPhoneAvailable={Boolean(sellerPhone)}
              isActive={isActive}
              isOwner={isOwner}
              isLoggedIn={Boolean(viewer)}
            />

            <section className="listing-seller-card">
              <div className="listing-seller-head">
                <span className="listing-seller-avatar">
                  {business?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={business.logo_url} alt="" />
                  ) : (
                    sellerInitials || "B"
                  )}
                </span>
                <div className="listing-seller-identity">
                  <strong>{sellerName}</strong>
                  <span>
                    {business ? "Sprzedawca profesjonalny" : "Osoba prywatna"}
                  </span>
                </div>
                {businessVerified ? (
                  <span className="listing-verified" title="Profil firmy zweryfikowany">
                    <BadgeCheck size={17} /> Zweryfikowany
                  </span>
                ) : null}
              </div>
              <div className="listing-seller-facts">
                <span><MapPin size={15} /> {sellerCity}</span>
                <span><Store size={15} /> {sellerListingCount} aktywnych ogłoszeń</span>
                <span><CalendarDays size={15} /> Na Brykado od {formatDate(seller.created_at)}</span>
                {business?.opening_hours ? <span><Cog size={15} /> {business.opening_hours}</span> : null}
              </div>
              {business?.description || seller.bio ? (
                <p className="listing-seller-bio">{business?.description || seller.bio}</p>
              ) : null}
              {listing.financing_available === 1 ? (
                <div className="listing-seller-financing">
                  <Info size={15} />
                  <span>Sprzedawca deklaruje możliwość finansowania. BRYKADO nie udziela kredytów ani leasingu.</span>
                </div>
              ) : null}
              {business?.website ? (
                <a
                  href={business.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="listing-seller-link"
                >
                  Strona firmy <ArrowUpRight size={14} />
                </a>
              ) : null}
            </section>
          </aside>

          <div className="listing-content">
            <section className="listing-section" id="opis">
              <div className="listing-section-head">
                <div>
                  <h2>Opis sprzedającego</h2>
                  <p>Informacje przygotowane przez osobę wystawiającą ogłoszenie.</p>
                </div>
              </div>
              <p className="listing-description">{listing.description}</p>
            </section>

            <section className="listing-section" id="dane-techniczne">
              <div className="listing-section-head">
                <div>
                  <h2>Dane techniczne</h2>
                  <p>Parametry podane przez sprzedającego.</p>
                </div>
              </div>
              <div className="listing-spec-grid">
                {primarySpecs.map((spec) => (
                  <div className="listing-spec-row" key={spec.label}>
                    <span>{spec.label}</span>
                    <strong>{spec.value}</strong>
                  </div>
                ))}
              </div>
              {extraSpecs.length ? (
                <details className="listing-more">
                  <summary>
                    Pokaż pełną specyfikację <ChevronDown size={16} />
                  </summary>
                  <div className="listing-spec-grid listing-spec-grid-more">
                    {extraSpecs.map((spec) => (
                      <div className="listing-spec-row" key={spec.label}>
                        <span>{spec.label}</span>
                        <strong>{spec.value}</strong>
                      </div>
                    ))}
                  </div>
                </details>
              ) : null}
            </section>

            <section className="listing-section" id="wyposazenie">
              <div className="listing-section-head">
                <div>
                  <h2>Wyposażenie</h2>
                  <p>{features.length ? `${features.length} pozycji zgłoszonych przez sprzedającego.` : "Lista nie została uzupełniona."}</p>
                </div>
              </div>
              {features.length ? (
                <>
                  <div className="listing-equipment-grid">
                    {visibleEquipmentGroups.map((group) => (
                      <EquipmentGroup key={group.label} group={group} />
                    ))}
                  </div>
                  {moreEquipmentGroups.length ? (
                    <details className="listing-more">
                      <summary>
                        Pokaż całe wyposażenie <ChevronDown size={16} />
                      </summary>
                      <div className="listing-equipment-grid listing-equipment-grid-more">
                        {moreEquipmentGroups.map((group) => (
                          <EquipmentGroup key={group.label} group={group} />
                        ))}
                      </div>
                    </details>
                  ) : null}
                </>
              ) : (
                <p className="listing-empty">Sprzedający nie uzupełnił listy wyposażenia.</p>
              )}
            </section>

            <section className="listing-section" id="lokalizacja">
              <div className="listing-section-head">
                <div>
                  <h2>Lokalizacja</h2>
                  <p>Orientacyjne miejsce ogłoszenia. Dokładny adres ustal ze sprzedającym.</p>
                </div>
              </div>
              <ListingMap
                city={listing.location_city}
                region={listing.location_region}
                latitude={listing.latitude}
                longitude={listing.longitude}
                title={`${title} — lokalizacja`}
              />
            </section>

            <section className="listing-section" id="historia">
              <div className="listing-section-head">
                <div>
                  <h2>Historia i stan pojazdu</h2>
                  <p>Informacje deklarowane przez sprzedającego — nie stanowią niezależnej weryfikacji.</p>
                </div>
              </div>
              <div className="listing-history-grid">
                {historyItems.map((item) => (
                  <div className="listing-history-card" key={item.label}>
                    <div className="listing-history-top">
                      <span>{item.label}</span>
                      <span className={`listing-source listing-source-${item.source}`}>
                        {item.source === "declared" ? "Deklaracja" : "Brak danych"}
                      </span>
                    </div>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
              <p className="listing-inline-note">
                <CircleAlert size={16} />
                Przed zakupem zweryfikuj pojazd osobiście lub z pomocą niezależnego mechanika.
              </p>
            </section>

            <ProofPublic proof={proof} isOwner={isOwner} listingId={listing.id} />

            <section className="listing-section listing-safety" id="bezpieczenstwo">
              <span className="listing-safety-icon"><ShieldCheck size={22} /></span>
              <div>
                <h2>Bezpieczna transakcja</h2>
                <p>
                  Oglądaj auto w bezpiecznym miejscu, sprawdź dowód rejestracyjny, VIN
                  i tożsamość sprzedającego. Nie przelewaj zaliczki przed oględzinami.
                </p>
                <Link href="/bezpieczenstwo" className="link-arrow">
                  Zasady bezpieczeństwa <ChevronRight size={14} />
                </Link>
              </div>
            </section>

            <div className="listing-metadata">
              <span>ID: {listing.public_id}</span>
              <span>Opublikowano: {formatDate(listing.published_at)}</span>
              <span>Aktualizacja: {formatDate(listing.updated_at)}</span>
              {isOwner ? <span><Eye size={14} /> {listing.views.toLocaleString("pl-PL")} wyświetleń</span> : null}
            </div>
          </div>
        </div>

        <section className="listing-similar">
          <div className="listing-similar-head">
            <div>
              <h2>Podobne samochody</h2>
              <p>Inne oferty, które mogą Cię zainteresować.</p>
            </div>
            <Link href="/samochody" className="link-arrow">
              Zobacz więcej <ChevronRight size={14} />
            </Link>
          </div>
          {similar.length ? (
            <div className="listing-similar-grid">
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
