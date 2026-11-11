import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  SearchX,
  Sparkles,
  Wallet,
} from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { SwapSearch } from "@/components/swap/swap-search";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SwapIcon } from "@/components/ui/service-icon";
import { getCurrentUser } from "@/lib/auth";
import {
  getCatalogFacets,
  parseListingFilters,
  searchListings,
} from "@/lib/queries/listings";
import { getSwapMatchesForUser, getMySwapListings } from "@/lib/queries/swap";
import { formatPrice } from "@/lib/format";
import type { SwapMatch } from "@/lib/types";

export const metadata: Metadata = {
  title: "Zamień samochód na inny",
  description:
    "Przeglądaj samochody dostępne na zamianę i znajdź dopasowanie. BRYKADO porównuje preferencje, wartości i proponowane dopłaty.",
  alternates: { canonical: "/zamiana" },
};

type RawParams = Record<string, string | string[] | undefined>;

export default async function SwapPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const raw = await searchParams;
  const filters = { ...parseListingFilters(raw), swap: true };
  const viewer = await getCurrentUser();
  const result = searchListings(filters, viewer?.id ?? null);
  const facets = getCatalogFacets();
  const mySwapListings = viewer ? getMySwapListings(viewer.id) : [];
  const myMatches = viewer ? getSwapMatchesForUser(viewer.id).filter((group) => group.matches.length) : [];
  const topMatches: Array<{ myListingId: number; myListingName: string; match: SwapMatch }> = myMatches
    .flatMap((group) =>
      group.matches.slice(0, 2).map((match) => ({
        myListingId: group.myListing.id,
        myListingName: `${group.myListing.brand} ${group.myListing.model}`,
        match,
      })),
    )
    .slice(0, 3);
  const cleanQuery: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") cleanQuery[key] = value;
    if (Array.isArray(value) && value[0]) cleanQuery[key] = value[0];
  }

  return (
    <>
      <section className="swap-hero">
        <div className="container swap-hero-inner">
          <div className="swap-hero-copy">
            <Badge tone="swap"><SwapIcon size={12} /> Brykado Swap</Badge>
            <h1>Zamień samochód na inny</h1>
            <p>
              Nie musisz najpierw sprzedawać. Znajdź auto, którego właściciel jest
              otwarty na zamianę, porównaj wartości i zaproponuj dopłatę.
            </p>
            <div className="swap-hero-points">
              <span><Check size={13} /> Preferencje obu stron</span>
              <span><Check size={13} /> Dopłata po ustaleniu</span>
              <span><Check size={13} /> Kontakt i historia w panelu</span>
            </div>
          </div>
          <div className="swap-hero-art" aria-hidden="true">
            <div className="swap-hero-car swap-hero-car-a">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/pexels-car-4.jpg" alt="" />
              <span>Twoje auto</span>
            </div>
            <div className="swap-hero-swap"><SwapIcon size={22} /></div>
            <div className="swap-hero-car swap-hero-car-b">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/pexels-car-2.jpg" alt="" />
              <span>Nowy wybór</span>
            </div>
            <div className="swap-hero-note">
              <Sparkles size={13} /> Dopasowania według preferencji
            </div>
          </div>
        </div>
      </section>

      <div className="container swap-search-wrap">
        <SwapSearch
          brands={facets.brands}
          cities={facets.cities}
          initial={{
            q: cleanQuery.q || "",
            marka: cleanQuery.marka || "",
            nadwozie: cleanQuery.nadwozie || "",
            cena_do: cleanQuery.cena_do || "",
            rok_od: cleanQuery.rok_od || "",
            lokalizacja: cleanQuery.lokalizacja || "",
            sort: cleanQuery.sort || "trafnosc",
          }}
        />
      </div>

      {viewer ? (
        topMatches.length ? (
          <section className="section section-tight">
            <div className="container">
              <div className="section-head">
                <div className="section-head-copy">
                  <span className="section-index">Inteligentne dopasowania</span>
                  <h2>Potencjalne zamiany dla Ciebie</h2>
                  <p>
                    Ranking uwzględnia preferencje, wartość pojazdów, dopłaty i odległość.
                    Dopasowanie to wskazówka, a nie gwarancja akceptacji.
                  </p>
                </div>
                <Link href="/panel/swap/dopasowania" className="link-arrow">
                  Wszystkie dopasowania <ArrowRight size={15} />
                </Link>
              </div>
              <div className="swap-match-strip">
                {topMatches.map(({ myListingId, myListingName, match }) => (
                  <div className="swap-match-card" key={`${myListingId}-${match.listing.id}`}>
                    <div className="swap-match-score">{match.score}%</div>
                    <div className="swap-match-cars">
                      <div>
                        <span>Twoje auto</span>
                        <strong>{myListingName}</strong>
                      </div>
                      <SwapIcon size={16} />
                      <div>
                        <span>Propozycja</span>
                        <strong>{match.listing.brand} {match.listing.model}</strong>
                        <small>{match.listing.year} · {match.listing.location_city}</small>
                      </div>
                    </div>
                    <div className="swap-match-cash">
                      <Wallet size={14} />
                      <span>
                        {match.suggestedCash
                          ? `${match.cashDirection === "initiator_pays" ? "Twoja dopłata" : "Dopłata drugiej strony"}: ${formatPrice(match.suggestedCash)}`
                          : "Bez dopłaty"}
                      </span>
                    </div>
                    <div className="swap-match-reasons">
                      {match.reasons.slice(0, 3).map((reason) => <span key={reason}>{reason}</span>)}
                    </div>
                    <Link href={`/panel/swap/nowa?cel=${match.listing.id}&moje=${myListingId}`} className="btn btn-primary btn-sm">
                      Zaproponuj zamianę <ArrowRight size={14} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null
      ) : (
        <div className="container">
          <div className="swap-login-nudge">
            <div>
              <strong><SwapIcon size={16} /> Chcesz sprawdzić dopasowania do swoich preferencji?</strong>
              <p>Zaloguj się, ustaw preferencje zamiany i zobacz, kto może być zainteresowany Twoim autem.</p>
            </div>
            <Link href="/logowanie?dalszy=%2Fpanel%2Fswap%2Fdopasowania" className="btn btn-dark btn-sm">Zaloguj się</Link>
          </div>
        </div>
      )}

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Dostępne zamiany</span>
              <h2>Samochody otwarte na zmianę</h2>
              <p>
                {result.total ? `${result.total} ${result.total === 1 ? "ogłoszenie" : "ogłoszeń"} z możliwością zamiany.` : "Sprawdź, czy któryś z właścicieli szuka właśnie takiego auta jak Twoje."}
              </p>
            </div>
            {mySwapListings.length ? (
              <Link href="/panel/swap/dopasowania" className="btn btn-outline btn-sm">
                <Sparkles size={14} /> Moje dopasowania
              </Link>
            ) : viewer ? (
              <Link href="/panel/ogloszenia" className="btn btn-outline btn-sm">
                Włącz zamianę w ogłoszeniu
              </Link>
            ) : null}
          </div>

          {result.items.length ? (
            <div className="car-grid">
              {result.items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          ) : (
            <EmptyState
              icon={<SearchX size={24} />}
              title="Brak ogłoszeń na zamianę dla wybranych kryteriów"
              description="Zmień filtry lub dodaj swoje auto z włączoną opcją zamiany. Osoby, które szukają podobnego samochodu, mogą odezwać się później."
              action={{ href: "/zamiana", label: "Wyczyść filtry" }}
              secondaryAction={{ href: "/panel/ogloszenia", label: "Włącz zamianę" }}
            />
          )}

          <div className="swap-info-box">
            <div><SwapIcon size={19} /><strong>Jak to działa?</strong><span>Ustaw preferencje, porównaj propozycje i prowadź rozmowę o dopłacie w panelu.</span></div>
            <Link href="/swap" className="link-arrow">Poznaj Brykado Swap <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
