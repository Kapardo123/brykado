import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Info,
  MapPin,
  Settings2,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMySwapListings, getSwapMatchesForListing } from "@/lib/queries/swap";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMileage, formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dopasowania zamiany",
  robots: { index: false, follow: false },
};

export default async function SwapMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ moje?: string }>;
}) {
  const user = await requireUser("/panel/swap/dopasowania");
  const params = await searchParams;
  const myListings = getMySwapListings(user.id);
  const requestedId = Number(params.moje);
  const selected = myListings.find((item) => item.id === requestedId) || myListings[0];
  const data = selected ? getSwapMatchesForListing(selected.id, user.id, 12) : null;
  const matches = data?.matches || [];

  return (
    <>
      <div className="panel-page-head">
        <div>
          <span className="section-index">Inteligentne dopasowania</span>
          <h1>Potencjalne zamiany</h1>
          <p>
            Porównujemy preferencje obu stron, wartości samochodów, możliwą dopłatę
            i odległość. Ranking nie gwarantuje, że druga strona zaakceptuje propozycję.
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href="/zamiana" className="btn btn-outline">
            <ArrowLeftRight size={15} /> Przeglądaj zamiany
          </Link>
        </div>
      </div>

      {!myListings.length ? (
        <EmptyState
          icon={<ArrowLeftRight size={24} />}
          title="Nie masz auta dostępnego na zamianę"
          description="Aby znaleźć dopasowania, włącz opcję Brykado Swap w swoim ogłoszeniu i określ preferencje."
          action={{ href: "/panel/ogloszenia", label: "Przejdź do ogłoszeń" }}
          secondaryAction={{ href: "/wystaw", label: "Dodaj samochód" }}
        />
      ) : (
        <>
          <div className="swap-selector">
            <span className="tiny muted">Dopasowania dla:</span>
            {myListings.map((listing) => (
              <Link
                key={listing.id}
                href={`/panel/swap/dopasowania?moje=${listing.id}`}
                className={`swap-selector-item${selected?.id === listing.id ? " active" : ""}`}
              >
                {listing.primary_image ? (
                  <img src={listing.primary_image} alt="" />
                ) : null}
                <span>{listing.brand} {listing.model}</span>
                <Badge tone="neutral">{listing.year}</Badge>
              </Link>
            ))}
          </div>

          {selected ? (
            <div className="swap-match-header">
              <div>
                <span className="tiny muted">Twoje auto w rankingu</span>
                <h2>{selected.brand} {selected.model} <span className="muted">· {formatPrice(selected.price)}</span></h2>
                <p>
                  {formatMileage(selected.mileage)} · {selected.year} · {selected.location_city}
                </p>
              </div>
              <Link href={`/panel/ogloszenia/${selected.id}/edytuj`} className="btn btn-outline btn-sm">
                <Settings2 size={14} /> Edytuj preferencje
              </Link>
            </div>
          ) : null}

          {matches.length ? (
            <>
              <div className="swap-match-explainer">
                <Info size={16} />
                <p>
                  Wynik to wskazówka oparta na zgodności preferencji, budżecie dopłaty,
                  odległości i podobieństwie auta. Nie jest wyceną ani gwarancją akceptacji.
                </p>
              </div>
              <div className="swap-match-list">
                {matches.map((match) => (
                  <div className="swap-match-row" key={match.listing.id}>
                    <div className="swap-match-score-block">
                      <strong>{match.score}%</strong>
                      <span>dopasowanie</span>
                    </div>
                    <div className="swap-match-compare">
                      <div className="swap-match-auto">
                        {selected?.primary_image ? (
                          <img src={selected.primary_image} alt="" />
                        ) : null}
                        <div>
                          <span>Twoje auto</span>
                          <strong>{selected?.brand} {selected?.model}</strong>
                          <small>{formatPrice(selected?.price)}</small>
                        </div>
                      </div>
                      <div className="swap-match-symbol"><ArrowLeftRight size={18} /></div>
                      <div className="swap-match-auto">
                        {match.listing.primary_image ? (
                          <img src={match.listing.primary_image} alt="" />
                        ) : null}
                        <div>
                          <span>Propozycja</span>
                          <strong>{match.listing.brand} {match.listing.model}</strong>
                          <small>{match.listing.year} · {formatMileage(match.listing.mileage)}</small>
                          <small>{formatPrice(match.listing.price)}</small>
                        </div>
                      </div>
                      <div className="swap-match-location">
                        <MapPin size={12} /> {match.listing.location_city}
                      </div>
                    </div>
                    <div className="swap-match-details">
                      <div className="swap-match-cash">
                        <Wallet size={15} />
                        <span>
                          {match.suggestedCash === 0
                            ? "Bez dopłaty"
                            : match.cashDirection === "initiator_pays"
                              ? `Twoja dopłata: ${formatPrice(match.suggestedCash)}`
                              : `Dopłata drugiej strony: ${formatPrice(match.suggestedCash)}`}
                        </span>
                      </div>
                      <div className="swap-match-reasons">
                        {match.reasons.map((reason) => <span key={reason}><Check size={10} /> {reason}</span>)}
                      </div>
                      <div className="swap-match-actions">
                        <Link href={`/samochody/${match.listing.slug}`} className="btn btn-outline btn-sm">
                          Zobacz auto
                        </Link>
                        <Link href={`/panel/swap/nowa?cel=${match.listing.id}&moje=${selected?.id}`} className="btn btn-primary btn-sm">
                          Zaproponuj zamianę <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              icon={<ArrowLeftRight size={24} />}
              title="Brak dopasowań do obecnych preferencji"
              description="Możesz rozszerzyć zakres roczników, budżet, odległość lub zaznaczyć „Rozważę każdą ciekawą propozycję” w preferencjach zamiany."
              context={
                <div className="pv2-empty-context">
                  <span>Twoje auta z włączoną zamianą: {myListings.length}. Wybrane: {selected ? `${selected.brand} ${selected.model}` : "brak"}.</span>
                </div>
              }
              action={{ href: selected ? `/panel/ogloszenia/${selected.id}/edytuj` : "/panel/ogloszenia", label: "Zmień preferencje" }}
              secondaryAction={{ href: "/zamiana", label: "Przeglądaj wszystkie zamiany" }}
            />
          )}

          <div className="panel-cta-banner">
            <div>
              <h3><ShieldCheck size={16} /> Zamiana wymaga porozumienia stron</h3>
              <p>Dopłata jest propozycją. Platforma nie wycenia aut i nie przenosi własności.</p>
            </div>
            <Link href="/swap" className="btn btn-dark btn-sm"><Info size={14} /> Jak działa Swap</Link>
          </div>
        </>
      )}
    </>
  );
}
