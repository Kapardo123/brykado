"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Car,
  CarFront,
  ChevronDown,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { SearchCombobox } from "@/components/hero-search";
import {
  ALL_FUEL_TYPES,
  ALL_TRANSMISSIONS,
  BODY_TYPES_ALL,
  CATEGORY_BODY_TYPES,
  CATEGORY_DRIVE_TYPES,
  CATEGORY_FEATURES,
  CATEGORY_FUEL_TYPES,
  CATEGORY_TRANSMISSIONS,
  CABIN_TYPES,
  COLORS,
  COUNTRIES,
  DRIVE_TYPES,
  EURO_STANDARDS,
  SERVICE_HISTORY,
  VEHICLE_CONDITIONS,
  VEHICLE_FEATURES,
  type VehicleCategory,
} from "@/lib/constants";
import type { ListingFilters } from "@/lib/types";

interface Props {
  filters: ListingFilters;
  brands: Array<{ id: number; category: string; name: string; slug: string }>;
  models: Array<{
    id: number;
    brand_id: number;
    category: string;
    name: string;
    slug: string;
  }>;
  cities: Array<{ city: string; count: number }>;
}

export function CatalogFilters({ filters, brands, models, cities }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [brand, setBrand] = useState(filters.marka || "");
  const [model, setModel] = useState(filters.model || "");
  const category = (filters.kategoria || "car") as VehicleCategory;
  const categoryBrands = filters.kategoria
    ? brands.filter((item) => item.category === filters.kategoria)
    : brands.filter((item) => item.category === "car");
  const featureGroups =
    CATEGORY_FEATURES[category] || VEHICLE_FEATURES;
  const bodyTypes = filters.kategoria ? CATEGORY_BODY_TYPES[category] : BODY_TYPES_ALL;
  const fuelTypes = filters.kategoria ? CATEGORY_FUEL_TYPES[category] : ALL_FUEL_TYPES;
  const transmissionTypes = filters.kategoria
    ? CATEGORY_TRANSMISSIONS[category]
    : ALL_TRANSMISSIONS;
  const driveTypes = filters.kategoria ? CATEGORY_DRIVE_TYPES[category] : DRIVE_TYPES;
  const showCommercial = ["van", "truck", "bus", "trailer", "agricultural", "construction"].includes(filters.kategoria || "");

  const selectedBrand = categoryBrands.find((item) => item.name === brand);
  const availableModels = selectedBrand
    ? models.filter((item) => item.brand_id === selectedBrand.id)
    : [];

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      if (typeof value !== "string") continue;
      if (!value.trim()) continue;
      params.append(key, value.trim());
    }
    if (filters.sort) params.set("sort", filters.sort);
    setMobileOpen(false);
    startTransition(() => {
      router.push(`/samochody${params.size ? `?${params.toString()}` : ""}`);
    });
  }

  function autoSubmit() {
    window.setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      if (typeof form.requestSubmit === "function") form.requestSubmit();
      else form.submit();
    }, 20);
  }

  return (
    <>
      <button type="button" className="filters-mobile-toggle" onClick={() => setMobileOpen(true)}>
        <SlidersHorizontal size={17} /> Filtry
      </button>
      {mobileOpen ? (
        <button
          type="button"
          className="filters-mobile-backdrop"
          aria-label="Zamknij filtry"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}
      <aside className={`filters-card${mobileOpen ? " filters-open" : ""}`}>
        <div className="filters-head">
          <div>
            <h2>Filtry</h2>
            <p>Zawęź wyniki do swojego auta</p>
          </div>
          <button
            type="button"
            className="icon-button filters-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Zamknij filtry"
          >
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="filters-form">
          {filters.kategoria ? <input type="hidden" name="kategoria" value={filters.kategoria} /> : null}

          <div className="filter-quick">
            <div className="buy-switches">
              <label
                className={`buy-switch${filters.deal ? " active" : ""}`}
                title="Brykado Deal — negocjacje ceny"
              >
                <input
                  type="checkbox"
                  name="deal"
                  value="1"
                  defaultChecked={Boolean(filters.deal)}
                  onChange={autoSubmit}
                />
                <span className="buy-switch-logo">
                  <img src="/brand/brykado-deal-pill.webp" alt="" width={1000} height={333} />
                  <img src="/brand/brykado-deal-text-glow.webp" alt="" width={1000} height={333} className="buy-switch-text-glow" />
                </span>
                <span className="sr-only">Brykado Deal — negocjacje ceny</span>
              </label>
              <label
                className={`buy-switch${filters.proof ? " active" : ""}`}
                title="Brykado Proof — dokumentacja auta"
              >
                <input
                  type="checkbox"
                  name="proof"
                  value="1"
                  defaultChecked={Boolean(filters.proof)}
                  onChange={autoSubmit}
                />
                <span className="buy-switch-logo">
                  <img src="/brand/brykado-proof-pill.webp" alt="" width={1000} height={333} />
                  <img src="/brand/brykado-proof-text-glow.webp" alt="" width={1000} height={333} className="buy-switch-text-glow" />
                </span>
                <span className="sr-only">Brykado Proof — dokumentacja auta</span>
              </label>
              <label
                className={`buy-switch${filters.swap ? " active" : ""}`}
                title="Brykado Swap — możliwa zamiana"
              >
                <input
                  type="checkbox"
                  name="swap"
                  value="1"
                  defaultChecked={Boolean(filters.swap)}
                  onChange={autoSubmit}
                />
                <span className="buy-switch-logo">
                  <img src="/brand/brykado-swap-pill.webp" alt="" width={1000} height={333} />
                  <img src="/brand/brykado-swap-text-glow.webp" alt="" width={1000} height={333} className="buy-switch-text-glow" />
                </span>
                <span className="sr-only">Brykado Swap — możliwa zamiana</span>
              </label>
            </div>
          </div>

          <div className="filter-basic">
            <h3 className="filter-title">Podstawowe</h3>
            <div className="filter-fields">
              <SearchCombobox
                name="marka"
                label="Marka"
                placeholder="Każda marka"
                emptyLabel="Wszystkie marki"
                value={brand}
                options={categoryBrands.map((item) => item.name)}
                icon={<Car size={14} aria-hidden="true" />}
                onChange={(next) => {
                  setBrand(next);
                  setModel("");
                }}
              />
              <SearchCombobox
                name="model"
                label="Model"
                placeholder={brand ? "Każdy model" : "Najpierw marka"}
                emptyLabel="Wszystkie modele"
                value={model}
                options={availableModels.map((item) => item.name)}
                icon={<CarFront size={14} aria-hidden="true" />}
                onChange={setModel}
                showInitialOptions={Boolean(brand)}
                initialHint="Najpierw wybierz markę."
                disabled={!brand}
              />
              <div className="field">
                <label>Cena</label>
                <div className="range-row">
                  <input name="cena_od" type="number" min="0" className="input" defaultValue={filters.cena_od ?? ""} placeholder="od" aria-label="Cena od" />
                  <span>—</span>
                  <input name="cena_do" type="number" min="0" className="input" defaultValue={filters.cena_do ?? ""} placeholder="do" aria-label="Cena do" />
                </div>
              </div>
              <div className="field">
                <label>Rocznik</label>
                <div className="range-row">
                  <input name="rok_od" type="number" min="1950" className="input" defaultValue={filters.rok_od ?? ""} placeholder="od" aria-label="Rok od" />
                  <span>—</span>
                  <input name="rok_do" type="number" min="1950" className="input" defaultValue={filters.rok_do ?? ""} placeholder="do" aria-label="Rok do" />
                </div>
              </div>
              <div className="field">
                <label>Przebieg</label>
                <div className="range-row">
                  <input name="przebieg_od" type="number" min="0" className="input" defaultValue={filters.przebieg_od ?? ""} placeholder="od" aria-label="Przebieg od" />
                  <span>—</span>
                  <input name="przebieg_do" type="number" min="0" className="input" defaultValue={filters.przebieg_do ?? ""} placeholder="do" aria-label="Przebieg do" />
                </div>
              </div>
              <div className="field">
                <label htmlFor="filter-paliwo">Paliwo</label>
                <select id="filter-paliwo" name="paliwo" className="select" defaultValue={filters.paliwo || ""}>
                  <option value="">Wszystkie</option>
                  {fuelTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <details className="filter-details filter-more">
            <summary>
              Więcej filtrów <ChevronDown size={16} />
            </summary>
            <div className="filter-details-body">
              <div className="filter-fields">
                <div className="field">
                  <label htmlFor="filter-nadwozie">Typ nadwozia</label>
                  <select id="filter-nadwozie" name="nadwozie" className="select" defaultValue={filters.nadwozie || ""}>
                    <option value="">Wszystkie</option>
                    {bodyTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-lokalizacja">Lokalizacja</label>
                  <select id="filter-lokalizacja" name="lokalizacja" className="select" defaultValue={filters.lokalizacja || ""}>
                    <option value="">Cała Polska</option>
                    {cities.map((item) => (
                      <option key={item.city} value={item.city}>{item.city}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-generacja">Generacja</label>
                  <input id="filter-generacja" name="generacja" className="input" defaultValue={filters.generacja || ""} placeholder="np. F30" />
                </div>
                <div className="field">
                  <label htmlFor="filter-wersja">Wersja</label>
                  <input id="filter-wersja" name="wersja" className="input" defaultValue={filters.wersja || ""} placeholder="np. M Sport" />
                </div>
                <div className="field">
                  <label htmlFor="filter-promien">Promień</label>
                  <select id="filter-promien" name="promien" className="select" defaultValue={filters.promien ?? ""}>
                    <option value="">Bez limitu</option>
                    <option value="25">25 km</option>
                    <option value="50">50 km</option>
                    <option value="100">100 km</option>
                    <option value="200">200 km</option>
                    <option value="500">500 km</option>
                    <option value="1000">1000 km</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-skrzynia">Skrzynia</label>
                  <select id="filter-skrzynia" name="skrzynia" className="select" defaultValue={filters.skrzynia || ""}>
                    <option value="">Wszystkie</option>
                    {transmissionTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Moc silnika (KM)</label>
                  <div className="range-row">
                    <input name="moc_od" type="number" min="0" className="input" defaultValue={filters.moc_od ?? ""} placeholder="od" aria-label="Moc od" />
                    <span>—</span>
                    <input name="moc_do" type="number" min="0" className="input" defaultValue={filters.moc_do ?? ""} placeholder="do" aria-label="Moc do" />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="filter-naped">Typ napędu</label>
                  <select id="filter-naped" name="naped" className="select" defaultValue={filters.naped || ""}>
                    <option value="">Wszystkie</option>
                    {driveTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Pojemność (cm³)</label>
                  <div className="range-row">
                    <input name="pojemnosc_od" type="number" min="0" className="input" defaultValue={filters.pojemnosc_od ?? ""} placeholder="od" aria-label="Pojemność od" />
                    <span>—</span>
                    <input name="pojemnosc_do" type="number" min="0" className="input" defaultValue={filters.pojemnosc_do ?? ""} placeholder="do" aria-label="Pojemność do" />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="filter-drzwi">Liczba drzwi</label>
                  <select id="filter-drzwi" name="drzwi" className="select" defaultValue={filters.drzwi ?? ""}>
                    <option value="">Wszystkie</option>
                    {[2, 3, 4, 5, 6].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-miejsca">Liczba miejsc</label>
                  <select id="filter-miejsca" name="miejsca" className="select" defaultValue={filters.miejsca ?? ""}>
                    <option value="">Wszystkie</option>
                    {[2, 4, 5, 6, 7, 8, 9].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </div>
                {showCommercial ? (
                  <>
                    <div className="field">
                      <label htmlFor="filter-dmc">DMC do (kg)</label>
                      <input id="filter-dmc" name="dmc_do" type="number" min="0" className="input" defaultValue={filters.dmc_do ?? ""} placeholder="np. 3500" />
                    </div>
                    <div className="field">
                      <label htmlFor="filter-ladownosc">Ładowność od (kg)</label>
                      <input id="filter-ladownosc" name="ladownosc_od" type="number" min="0" className="input" defaultValue={filters.ladownosc_od ?? ""} placeholder="np. 1000" />
                    </div>
                    <div className="field">
                      <label htmlFor="filter-osie">Liczba osi od</label>
                      <select id="filter-osie" name="osie_od" className="select" defaultValue={filters.osie_od ?? ""}>
                        <option value="">Wszystkie</option>
                        {[2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}+</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="filter-euro">Norma Euro</label>
                      <select id="filter-euro" name="euro" className="select" defaultValue={filters.euro || ""}>
                        <option value="">Wszystkie</option>
                        {EURO_STANDARDS.map((value) => <option key={value} value={value}>{value}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="filter-kabina">Kabina</label>
                      <select id="filter-kabina" name="kabina" className="select" defaultValue={filters.kabina || ""}>
                        <option value="">Wszystkie</option>
                        {CABIN_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="filter-motogodziny">Motogodziny do</label>
                      <input id="filter-motogodziny" name="motogodziny_do" type="number" min="0" className="input" defaultValue={filters.motogodziny_do ?? ""} placeholder="np. 5000" />
                    </div>
                  </>
                ) : null}
                <div className="field">
                  <label htmlFor="filter-kolor">Kolor</label>
                  <select id="filter-kolor" name="kolor" className="select" defaultValue={filters.kolor || ""}>
                    <option value="">Wszystkie</option>
                    {COLORS.map((color) => <option key={color} value={color}>{color}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-kraj">Kraj pochodzenia</label>
                  <select id="filter-kraj" name="kraj" className="select" defaultValue={filters.kraj || ""}>
                    <option value="">Wszystkie</option>
                    {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-rejestracja">Pierwsza rejestracja od</label>
                  <input id="filter-rejestracja" name="rejestracja_od" type="month" className="input" defaultValue={filters.rejestracja_od || ""} />
                </div>
                <div className="field">
                  <label htmlFor="filter-stan">Stan pojazdu</label>
                  <select id="filter-stan" name="stan" className="select" defaultValue={filters.stan || ""}>
                    <option value="">Wszystkie</option>
                    {VEHICLE_CONDITIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-serwis">Historia serwisowa</label>
                  <select id="filter-serwis" name="serwis" className="select" defaultValue={filters.serwis || ""}>
                    <option value="">Wszystkie</option>
                    {SERVICE_HISTORY.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="filter-sprzedawca">Typ sprzedawcy</label>
                  <select id="filter-sprzedawca" name="sprzedawca" className="select" defaultValue={filters.sprzedawca || ""}>
                    <option value="">Wszyscy</option>
                    <option value="private">Osoba prywatna</option>
                    <option value="professional">Sprzedawca profesjonalny</option>
                  </select>
                </div>
              </div>

              <div className="filter-checkboxes">
                <label className="checkbox-label">
                  <input type="checkbox" name="bezwypadkowy" value="1" defaultChecked={Boolean(filters.bezwypadkowy)} />
                  <span>Bezwypadkowy według deklaracji sprzedającego</span>
                </label>
                <label className="checkbox-label">
                  <input type="checkbox" name="zarejestrowany" value="1" defaultChecked={Boolean(filters.zarejestrowany)} />
                  <span>Zarejestrowany w Polsce</span>
                </label>
                <label className="checkbox-label">
                  <input type="checkbox" name="finansowanie" value="1" defaultChecked={Boolean(filters.finansowanie)} />
                  <span>Możliwość finansowania</span>
                </label>
                <label className="checkbox-label">
                  <input type="checkbox" name="vat" value="1" defaultChecked={Boolean(filters.vat)} />
                  <span>Faktura VAT</span>
                </label>
              </div>

              <div className="feature-filter">
                <h4>Wyposażenie</h4>
                {featureGroups.map((group) => (
                  <details key={group.group} className="feature-filter-group">
                    <summary>{group.group}<ChevronDown size={14} /></summary>
                    <div className="feature-filter-items">
                      {group.items.map((feature) => (
                        <label key={feature} className="checkbox-label">
                          <input
                            type="checkbox"
                            name="wyposazenie"
                            value={feature}
                            defaultChecked={filters.wyposazenie?.includes(feature)}
                          />
                          <span>{feature}</span>
                        </label>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </details>

          <div className="filters-actions">
            <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
              {pending ? <Loader2 size={16} className="spin" /> : <SlidersHorizontal size={16} />}
              Zastosuj filtry
            </button>
            <button
              type="button"
              className="filters-reset"
              onClick={() => router.push("/samochody")}
            >
              <RotateCcw size={13} /> Wyczyść wszystkie
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
