import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Check, Info, MapPin, Settings2, Sparkles, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMySwapListings, getSwapMatchesForListing } from "@/lib/queries/swap";
import { SwapIcon } from "@/components/ui/service-icon";
import {
  ServiceEmpty,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  VehicleThumb,
} from "@/components/panel/service-ui";
import { formatMileage, formatPrice, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dopasowania zamiany",
  robots: { index: false, follow: false },
};

function scoreLevel(score: number): string {
  if (score >= 75) return "Bardzo dobre";
  if (score >= 50) return "Dobre";
  return "Możliwe";
}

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
    <ServicePage tone="swap">
      <ServiceHeader
        back={{ href: "/panel/swap", label: "Wszystkie zamiany" }}
        icon={<Sparkles size={24} />}
        eyebrow="Brykado Swap"
        title="Dopasowania"
        description="Auta, których właściciele mogą być zainteresowani Twoim — porównujemy preferencje obu stron, ceny, dopłatę i odległość."
        actions={
          <Link href="/zamiana" className="btn btn-outline">
            <ArrowLeftRight size={15} /> Wszystkie auta na zamianę
          </Link>
        }
      />

      {!myListings.length ? (
        <ServiceEmpty
          icon={<ArrowLeftRight size={24} />}
          title="Nie masz auta dostępnego na zamianę"
          description="Włącz opcję Brykado Swap w ogłoszeniu i określ, czego szukasz. Wtedy pokażemy pasujące auta."
          actions={
            <>
              <Link href="/panel/ogloszenia" className="btn btn-primary btn-sm">Przejdź do ogłoszeń</Link>
              <Link href="/wystaw" className="btn btn-ghost btn-sm">Dodaj samochód</Link>
            </>
          }
        />
      ) : (
        <>
          <nav className="svc-picker" aria-label="Wybierz swoje auto">
            {myListings.map((listing) => (
              <Link
                key={listing.id}
                href={`/panel/swap/dopasowania?moje=${listing.id}`}
                className={`svc-picker-item${selected?.id === listing.id ? " is-active" : ""}`}
                aria-current={selected?.id === listing.id ? "true" : undefined}
              >
                <VehicleThumb src={listing.primary_image} fallback={<SwapIcon size={16} />} />
                <span>
                  <strong>{listing.brand} {listing.model}</strong>
                  <small>{listing.year} · {formatPrice(listing.price)}</small>
                </span>
              </Link>
            ))}
          </nav>

          {selected ? (
            <div className="svc-toolbar">
              <p>
                <strong>{matches.length}</strong> {pluralize(matches.length, "dopasowanie", "dopasowania", "dopasowań")} dla{" "}
                <strong>{selected.brand} {selected.model}</strong> · {formatMileage(selected.mileage)} · {selected.location_city}
              </p>
              <Link href={`/panel/ogloszenia/${selected.id}/edytuj`} className="btn btn-ghost btn-sm">
                <Settings2 size={14} /> Zmień preferencje
              </Link>
            </div>
          ) : null}

          {matches.length ? (
            <ul className="svc-matches">
              {matches.map((match) => {
                const cashText =
                  match.suggestedCash === 0
                    ? "Bez dopłaty"
                    : match.cashDirection === "initiator_pays"
                      ? `Dopłacasz ok. ${formatPrice(match.suggestedCash)}`
                      : `Otrzymujesz ok. ${formatPrice(match.suggestedCash)}`;
                return (
                  <li key={match.listing.id} className="svc-match">
                    <Link href={`/samochody/${match.listing.slug}`} className="svc-match-media">
                      <VehicleThumb src={match.listing.primary_image} fallback={<SwapIcon size={24} />} />
                      <span className="svc-score" style={{ "--score": match.score } as React.CSSProperties}>
                        <strong>{match.score}%</strong>
                        <small>{scoreLevel(match.score)}</small>
                      </span>
                    </Link>
                    <div className="svc-match-body">
                      <h3>{match.listing.brand} {match.listing.model}</h3>
                      <p className="svc-match-meta">
                        {match.listing.year} · {formatMileage(match.listing.mileage)} · <MapPin size={12} /> {match.listing.location_city}
                      </p>
                      <strong className="svc-match-price">{formatPrice(match.listing.price)}</strong>
                      <div className={`svc-cash${match.suggestedCash === 0 ? "" : match.cashDirection === "initiator_pays" ? " is-out" : " is-in"}`}>
                        <Wallet size={14} /> {cashText}
                      </div>
                      {match.reasons.length ? (
                        <ul className="svc-reasons">
                          {match.reasons.slice(0, 4).map((reason) => (
                            <li key={reason}><Check size={12} /> {reason}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <div className="svc-match-actions">
                      <Link href={`/panel/swap/nowa?cel=${match.listing.id}&moje=${selected?.id}`} className="btn btn-primary btn-sm">
                        Zaproponuj zamianę <ArrowRight size={14} />
                      </Link>
                      <Link href={`/samochody/${match.listing.slug}`} className="btn btn-ghost btn-sm">Zobacz auto</Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ServiceEmpty
              icon={<Sparkles size={24} />}
              title="Brak dopasowań przy obecnych preferencjach"
              description="Poszerz zakres roczników, budżet lub odległość albo zaznacz „Rozważę każdą ciekawą propozycję” w ustawieniach zamiany."
              actions={
                <>
                  <Link href={selected ? `/panel/ogloszenia/${selected.id}/edytuj` : "/panel/ogloszenia"} className="btn btn-primary btn-sm">
                    Zmień preferencje
                  </Link>
                  <Link href="/zamiana" className="btn btn-ghost btn-sm">Przeglądaj wszystkie zamiany</Link>
                </>
              }
            />
          )}

          <ServiceNotice icon={<Info size={16} />} action={{ href: "/swap", label: "Jak liczymy wynik" }}>
            Wynik to wskazówka, nie wycena ani gwarancja akceptacji. Sugerowana dopłata wynika z różnicy cen ofertowych.
          </ServiceNotice>
        </>
      )}
    </ServicePage>
  );
}
