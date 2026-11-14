import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, SearchX, TextSearch } from "lucide-react";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { SaveSearchButton } from "@/components/catalog/save-search-button";
import { SortSelect } from "@/components/catalog/sort-select";
import { ListingRowCard } from "@/components/listing-row-card";
import { VehicleCategoryCarousel } from "@/components/vehicle-category-carousel";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth";
import {
  getCatalogFacets,
  parseListingFilters,
  searchListings,
} from "@/lib/queries/listings";
import {
  BODY_LABEL,
  CATEGORY_LABEL,
  CONDITION_LABEL,
  DRIVE_LABEL,
  FUEL_LABEL,
  SELLER_TYPES,
  SERVICE_LABEL,
  TRANSMISSION_LABEL,
  VEHICLE_CATEGORIES,
} from "@/lib/constants";
import { formatMileage } from "@/lib/format";
import { SITE } from "@/lib/constants";
import type { ListingFilters } from "@/lib/types";

type RawParams = Record<string, string | string[] | undefined>;

function activeChips(filters: ListingFilters): Array<{ key: string; label: string }> {
  const chips: Array<{ key: string; label: string }> = [];
  if (filters.kategoria) {
    chips.push({
      key: "kategoria",
      label: CATEGORY_LABEL[filters.kategoria as keyof typeof CATEGORY_LABEL] || filters.kategoria,
    });
  }
  if (filters.q) chips.push({ key: "q", label: `„${filters.q}”` });
  if (filters.marka) chips.push({ key: "marka", label: filters.marka });
  if (filters.model) chips.push({ key: "model", label: filters.model });
  if (filters.generacja) chips.push({ key: "generacja", label: `Generacja: ${filters.generacja}` });
  if (filters.wersja) chips.push({ key: "wersja", label: `Wersja: ${filters.wersja}` });
  if (filters.cena_od || filters.cena_do) {
    chips.push({
      key: "cena_od|cena_do",
      label: `Cena: ${filters.cena_od ? `${filters.cena_od.toLocaleString("pl-PL")} zł` : "0 zł"} – ${filters.cena_do ? `${filters.cena_do.toLocaleString("pl-PL")} zł` : "bez limitu"}`,
    });
  }
  if (filters.rok_od || filters.rok_do) {
    chips.push({
      key: "rok_od|rok_do",
      label: `Rocznik: ${filters.rok_od || "dowolny"} – ${filters.rok_do || "dowolny"}`,
    });
  }
  if (filters.przebieg_od || filters.przebieg_do) {
    chips.push({
      key: "przebieg_od|przebieg_do",
      label: `Przebieg: ${filters.przebieg_od ? formatMileage(filters.przebieg_od) : "dowolny"} – ${filters.przebieg_do ? formatMileage(filters.przebieg_do) : "bez limitu"}`,
    });
  }
  if (filters.lokalizacja) {
    chips.push({
      key: "lokalizacja|promien",
      label: `${filters.lokalizacja}${filters.promien ? ` + ${filters.promien} km` : ""}`,
    });
  }
  if (filters.nadwozie) chips.push({ key: "nadwozie", label: BODY_LABEL[filters.nadwozie] || filters.nadwozie });
  if (filters.paliwo) chips.push({ key: "paliwo", label: FUEL_LABEL[filters.paliwo] || filters.paliwo });
  if (filters.skrzynia) chips.push({ key: "skrzynia", label: TRANSMISSION_LABEL[filters.skrzynia] || filters.skrzynia });
  if (filters.moc_od || filters.moc_do) {
    chips.push({ key: "moc_od|moc_do", label: `Moc: ${filters.moc_od || "0"} – ${filters.moc_do || "bez limitu"} KM` });
  }
  if (filters.naped) chips.push({ key: "naped", label: DRIVE_LABEL[filters.naped] || filters.naped });
  if (filters.stan) chips.push({ key: "stan", label: CONDITION_LABEL[filters.stan] || filters.stan });
  if (filters.serwis) chips.push({ key: "serwis", label: `Serwis: ${SERVICE_LABEL[filters.serwis] || filters.serwis}` });
  if (filters.kolor) chips.push({ key: "kolor", label: filters.kolor });
  if (filters.kraj) chips.push({ key: "kraj", label: filters.kraj });
  if (filters.dmc_do !== undefined) chips.push({ key: "dmc_do", label: `DMC do ${filters.dmc_do} kg` });
  if (filters.ladownosc_od !== undefined) chips.push({ key: "ladownosc_od", label: `Ładowność od ${filters.ladownosc_od} kg` });
  if (filters.osie_od !== undefined) chips.push({ key: "osie_od", label: `Osie od ${filters.osie_od}` });
  if (filters.euro) chips.push({ key: "euro", label: filters.euro });
  if (filters.kabina) chips.push({ key: "kabina", label: `Kabina: ${filters.kabina}` });
  if (filters.motogodziny_do !== undefined) chips.push({ key: "motogodziny_do", label: `Motogodziny do ${filters.motogodziny_do}` });
  if (filters.sprzedawca) {
    const seller = SELLER_TYPES.find((item) => item.value === filters.sprzedawca);
    chips.push({ key: "sprzedawca", label: seller?.label || filters.sprzedawca });
  }
  if (filters.bezwypadkowy) chips.push({ key: "bezwypadkowy", label: "Bezwypadkowy" });
  if (filters.zarejestrowany) chips.push({ key: "zarejestrowany", label: "Zarejestrowany w PL" });
  if (filters.finansowanie) chips.push({ key: "finansowanie", label: "Finansowanie" });
  if (filters.vat) chips.push({ key: "vat", label: "Faktura VAT" });
  if (filters.deal) chips.push({ key: "deal", label: "Brykado Deal" });
  if (filters.proof) chips.push({ key: "proof", label: "Brykado Proof" });
  if (filters.swap) chips.push({ key: "swap", label: "Brykado Swap" });
  for (const feature of filters.wyposazenie || []) {
    chips.push({ key: `wyposazenie:${feature}`, label: feature });
  }
  return chips;
}

function hasFilters(filters: ListingFilters): boolean {
  return activeChips(filters).length > 0;
}

function hrefWithout(params: RawParams, key: string): string {
  const keys = key.split("|");
  const featureKey = key.startsWith("wyposazenie:") ? key.slice("wyposazenie:".length) : null;
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (keys.includes(name) || name === "page") continue;
    if (Array.isArray(value)) {
      const filtered = featureKey
        ? value.filter((item) => item !== featureKey)
        : value;
      filtered.forEach((item) => item && search.append(name, item));
    } else if (value) {
      search.append(name, value);
    }
  }
  return `/samochody${search.size ? `?${search.toString()}` : ""}`;
}

function categoryHref(params: RawParams, category: string): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (name === "kategoria" || name === "page") continue;
    if (Array.isArray(value)) value.forEach((item) => item && search.append(name, item));
    else if (value) search.append(name, value);
  }
  if (category) search.set("kategoria", category);
  return `/samochody${search.size ? `?${search.toString()}` : ""}`;
}

function pageHref(params: RawParams, page: number): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (name === "page") continue;
    if (Array.isArray(value)) value.forEach((item) => item && search.append(name, item));
    else if (value) search.append(name, value);
  }
  if (page > 1) search.set("page", String(page));
  return `/samochody${search.size ? `?${search.toString()}` : ""}`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}): Promise<Metadata> {
  const raw = await searchParams;
  const filters = parseListingFilters(raw);
  const filtered = hasFilters(filters);
  const activeCategory = filters.kategoria || "car";
  const categoryName = CATEGORY_LABEL[activeCategory as keyof typeof CATEGORY_LABEL] || "Pojazdy";
  const brandTitle = filters.marka
    ? `${categoryName} ${filters.marka}${filters.model ? ` ${filters.model}` : ""}`
    : `${categoryName} używane i nowe`;
  const title = `${brandTitle} — ogłoszenia`;
  return {
    title,
    description:
      "Przeglądaj samochody, motocykle, pojazdy dostawcze, ciężarowe, przyczepy i maszyny na BRYKADO. Filtruj po marce, cenie, roczniku, przebiegu i wyposażeniu. Sprawdź oferty z Brykado Deal, Proof i Swap.",
    alternates: { canonical: "/samochody" },
    robots: filtered ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description: "Pojazdy na sprzedaż i zamianę. Wystawienie jest darmowe.",
      url: "/samochody",
      type: "website",
    },
  };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const filters = parseListingFilters(raw);
  const activeCategory = filters.kategoria || "car";
  const effectiveFilters = filters.kategoria ? filters : { ...filters, kategoria: activeCategory };
  const viewer = await getCurrentUser();
  const result = searchListings(effectiveFilters, viewer?.id ?? null);
  const facets = getCatalogFacets();
  const categoryCounts = new Map(
    facets.categoryCounts.map((item) => [item.category, item.count]),
  );
  const filterCategory = activeCategory;
  const filterBrands = facets.catalogBrands.filter(
    (item) => item.category === filterCategory,
  );
  const filterBrandIds = new Set(filterBrands.map((item) => item.id));
  const filterModels = facets.catalogModels.filter((item) =>
    filterBrandIds.has(item.brand_id),
  );
  const chips = activeChips(filters);
  const sortedQuery: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value !== undefined) sortedQuery[key] = value;
  }
  const saveFilters = {
    ...Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""),
    ),
    kategoria: activeCategory,
  };
  const categoryLabel = CATEGORY_LABEL[activeCategory as keyof typeof CATEGORY_LABEL] || "Pojazdy";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: filters.marka
      ? `${categoryLabel} ${filters.marka}`
      : `${categoryLabel} na BRYKADO`,
    numberOfItems: result.total,
    itemListElement: result.items.slice(0, 20).map((listing, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE.url}/samochody/${listing.slug}`,
      name: `${listing.brand} ${listing.model} ${listing.year}`,
    })),
  };

  return (
    <div className="page-shell catalog-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container">
        <nav className="breadcrumbs" aria-label="Okruszki">
          <Link href="/">Strona główna</Link>
          <span className="sep">/</span>
          <span>Pojazdy</span>
        </nav>
        <div className="catalog-heading">
          <div>
            <span className="section-index">Katalog pojazdów</span>
            <h1>
              {filters.marka
                ? `${filters.marka}${filters.model ? ` ${filters.model}` : ""} na sprzedaż`
                : `${categoryLabel} na sprzedaż`}
            </h1>
            <p>
              {result.total === 0
                ? "Sprawdź inne kryteria lub wyczyść filtry."
                : `${result.total.toLocaleString("pl-PL")} ${result.total === 1 ? "ogłoszenie" : result.total < 5 ? "ogłoszenia" : "ogłoszeń"} w katalogu`}
            </p>
          </div>
          <div className="catalog-heading-actions">
            <SaveSearchButton filters={saveFilters} loggedIn={Boolean(viewer)} />
          </div>
        </div>
        <form action="/szukaj" method="get" className="smart-search-bar">
          <span className="smart-search-icon"><TextSearch size={18} /></span>
          <div className="smart-search-copy">
            <label htmlFor="smart-search-query">Opisz, czego szukasz</label>
            <input
              id="smart-search-query"
              name="q"
              placeholder="np. rodzinny SUV do 80 tysięcy, automat, benzyna, od 2019"
              autoComplete="off"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Dopasuj filtry</button>
        </form>

        {raw.smart === "1" ? (
          <div className="smart-result-note">
            <TextSearch size={15} />
            <span>
              Wyniki na podstawie opisu{typeof raw.opis === "string" ? `: „${raw.opis}”` : ""}.
              Możesz doprecyzować filtry po lewej stronie.
            </span>
            <Link href="/samochody">Wyczyść</Link>
          </div>
        ) : null}

        <div className="catalog-categories">
          <VehicleCategoryCarousel
            value={activeCategory}
            items={VEHICLE_CATEGORIES.map((item) => ({
              value: item.value,
              label: item.label,
              href: categoryHref(raw, item.value),
              count: categoryCounts.get(item.value),
            }))}
          />
        </div>

        <div className="catalog-layout">
          <CatalogFilters
            filters={filters}
            brands={filterBrands}
            models={filterModels}
            cities={facets.cities}
          />
          <div className="catalog-results">
            <div className="catalog-toolbar">
              <div className="catalog-count">
                <strong>{result.total.toLocaleString("pl-PL")}</strong>
                <span>wyników</span>
                {filters.deal ? <Badge tone="deal">Deal</Badge> : null}
                {filters.proof ? <Badge tone="proof">Proof</Badge> : null}
                {filters.swap ? <Badge tone="swap">Swap</Badge> : null}
              </div>
              <div className="catalog-toolbar-right">
                {chips.length ? (
                  <Link href="/samochody" className="catalog-clear">
                    Wyczyść filtry
                  </Link>
                ) : null}
                <SortSelect currentSort={filters.sort || "trafnosc"} query={sortedQuery} />
              </div>
            </div>
            {chips.length ? (
              <div className="active-filters" aria-label="Aktywne filtry">
                {chips.map((chip) => (
                  <Link key={chip.key} href={hrefWithout(raw, chip.key)} className="filter-chip">
                    {chip.label}
                    <span aria-hidden="true">×</span>
                  </Link>
                ))}
              </div>
            ) : null}

            {result.items.length ? (
              <div className="catalog-car-list">
                {result.items.map((listing, index) => (
                  <ListingRowCard key={listing.id} listing={listing} priority={index < 4} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<SearchX size={25} />}
                title="Brak pojazdów spełniających kryteria"
                description="Zmień zakres ceny, usuń część filtrów lub zapisz wyszukiwanie, aby wrócić do niego później. Możesz też sprawdzić cały katalog."
                action={{ href: "/samochody", label: "Wyczyść filtry" }}
                secondaryAction={{ href: "/wystaw", label: "Dodaj swój pojazd" }}
              />
            )}

            {result.pages > 1 ? (
              <nav className="pagination" aria-label="Paginacja">
                {result.page > 1 ? (
                  <Link href={pageHref(raw, result.page - 1)} className="pagination-arrow" aria-label="Poprzednia strona">
                    <ArrowLeft size={16} />
                  </Link>
                ) : (
                  <span className="pagination-arrow disabled"><ArrowLeft size={16} /></span>
                )}
                {Array.from({ length: result.pages }, (_, index) => index + 1)
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === result.pages ||
                      Math.abs(page - result.page) <= 2,
                  )
                  .map((page, index, pages) => (
                    <span key={page} className="pagination-item">
                      {index > 0 && page - pages[index - 1] > 1 ? <span className="pagination-gap">…</span> : null}
                      <Link
                        href={pageHref(raw, page)}
                        className={`pagination-link${page === result.page ? " active" : ""}`}
                        aria-current={page === result.page ? "page" : undefined}
                      >
                        {page}
                      </Link>
                    </span>
                  ))}
                {result.page < result.pages ? (
                  <Link href={pageHref(raw, result.page + 1)} className="pagination-arrow" aria-label="Następna strona">
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <span className="pagination-arrow disabled"><ArrowRight size={16} /></span>
                )}
              </nav>
            ) : null}

            <div className="catalog-note">
              <p>
                Ceny i informacje pochodzą od sprzedających. Przed zakupem sprawdź pojazd
                osobiście i zweryfikuj dokumenty. BRYKADO nie jest stroną transakcji.
              </p>
              <Link href="/bezpieczenstwo" className="link-arrow">
                Zasady bezpiecznych zakupów <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
