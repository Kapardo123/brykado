import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Inbox, Plus, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMySwapListings, getSwapProposalsForUser, getSwapMatchesForUser } from "@/lib/queries/swap";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SwapIcon } from "@/components/ui/service-icon";
import { ServiceCenterHeader } from "@/components/panel/service-center-header";
import { ServiceStats } from "@/components/panel/service-stats";
import { SWAP_STATUS_LABELS } from "@/lib/constants";
import { SWAP_TONE } from "@/lib/status";
import { formatPrice, formatRelative, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Swap",
  robots: { index: false, follow: false },
};

function swapTone(status: string) {
  return status === "viewed" ? "swap" : SWAP_TONE[status] || "neutral";
}

export default async function SwapCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/swap");
  const params = await searchParams;
  const tab = params.zakladka === "outgoing" ? "outgoing" : params.zakladka === "closed" ? "closed" : "incoming";
  const proposals = getSwapProposalsForUser(user.id);
  const active = proposals.filter((proposal) => ["sent", "viewed", "countered", "accepted"].includes(proposal.status));
  const incoming = active.filter((proposal) => proposal.receiver_id === user.id);
  const outgoing = active.filter((proposal) => proposal.initiator_id === user.id);
  const closed = proposals.filter((proposal) => !["sent", "viewed", "countered", "accepted"].includes(proposal.status));
  const shown = tab === "outgoing" ? outgoing : tab === "closed" ? closed : incoming;
  const myListings = getMySwapListings(user.id);
  const matches = getSwapMatchesForUser(user.id).reduce((count, group) => count + group.matches.length, 0);
  const pendingResponse = incoming.filter(
    (proposal) => ["sent", "viewed", "countered"].includes(proposal.status) && proposal.last_actor_id !== user.id,
  );

  return (
    <div className="pv3-service-page tone-swap">
      <ServiceCenterHeader
        tone="swap"
        icon={<SwapIcon size={23} />}
        title="Brykado Swap"
        description="Sprawdź otrzymane propozycje, odpowiedz na kontroferty i ustal dopłatę. Zamiana nie przenosi własności automatycznie."
        actions={
          <>
            <Link href="/panel/swap/dopasowania" className="btn btn-primary">
              <ArrowLeftRight size={15} /> Znajdź dopasowanie
            </Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline">
              <Plus size={15} /> Włącz zamianę
            </Link>
          </>
        }
      />

      <ServiceStats
        tone="swap"
        items={[
          {
            icon: <ArrowLeftRight size={17} />,
            value: active.length,
            label: pluralize(active.length, "aktywna rozmowa", "aktywne rozmowy", "aktywnych rozmów"),
          },
          {
            icon: <Inbox size={17} />,
            value: pendingResponse.length,
            label: pluralize(pendingResponse.length, "propozycja do odpowiedzi", "propozycje do odpowiedzi", "propozycji do odpowiedzi"),
            href: "/panel/swap?zakladka=incoming",
          },
          {
            icon: <Wallet size={17} />,
            value: matches,
            label: pluralize(matches, "potencjalne dopasowanie", "potencjalne dopasowania", "potencjalnych dopasowań"),
            href: "/panel/swap/dopasowania",
          },
        ]}
      />

      {!myListings.length ? (
        <div className="pv2-note pv3-service-note">
          <Plus size={15} />
          <span>Włącz zamianę w jednym z ogłoszeń. Bez tego nie porównamy Twojego auta z preferencjami innych użytkowników.</span>
          <Link href="/panel/ogloszenia" className="pv2-note-link">Przejdź do ogłoszeń <ArrowRight size={13} /></Link>
        </div>
      ) : null}

      <div className="panel-toolbar pv3-service-toolbar">
        <div className="panel-tabs">
          <Link href="/panel/swap?zakladka=incoming" className={`panel-tab${tab === "incoming" ? " active" : ""}`}>
            Otrzymane <span className="pill">{incoming.length}</span>
          </Link>
          <Link href="/panel/swap?zakladka=outgoing" className={`panel-tab${tab === "outgoing" ? " active" : ""}`}>
            Wysłane <span className="pill">{outgoing.length}</span>
          </Link>
          <Link href="/panel/swap?zakladka=closed" className={`panel-tab${tab === "closed" ? " active" : ""}`}>
            Zakończone <span className="pill">{closed.length}</span>
          </Link>
        </div>
      </div>

      {shown.length ? (
        <div className="swap-proposal-list">
          {shown.map((proposal) => {
            const iAmReceiver = proposal.receiver_id === user.id;
            const iAmInitiator = proposal.initiator_id === user.id;
            const myBrand = iAmInitiator ? proposal.initiator_brand : proposal.receiver_brand;
            const myModel = iAmInitiator ? proposal.initiator_model : proposal.receiver_model;
            const myPrice = iAmInitiator ? proposal.initiator_price : proposal.receiver_price;
            const myYear = iAmInitiator ? proposal.initiator_year : proposal.receiver_year;
            const otherBrand = iAmInitiator ? proposal.receiver_brand : proposal.initiator_brand;
            const otherModel = iAmInitiator ? proposal.receiver_model : proposal.initiator_model;
            const otherPrice = iAmInitiator ? proposal.receiver_price : proposal.initiator_price;
            const otherYear = iAmInitiator ? proposal.receiver_year : proposal.initiator_year;
            const otherName = iAmInitiator ? proposal.receiver_name : proposal.initiator_name;
            const needsReply = iAmReceiver && ["sent", "viewed", "countered"].includes(proposal.status) && proposal.last_actor_id !== user.id;
            const statusLabel =
              needsReply && ["sent", "viewed"].includes(proposal.status)
                ? "Nowa propozycja"
                : proposal.status === "countered"
                  ? proposal.last_actor_id === user.id ? "Twoja kontroferta" : "Nowe warunki"
                  : SWAP_STATUS_LABELS[proposal.status] || proposal.status;
            const cashText =
              proposal.cash_direction === "none"
                ? "Bez dopłaty"
                : proposal.cash_direction === "initiator_pays"
                  ? iAmInitiator ? `Ty dopłacasz ${formatPrice(proposal.cash_amount)}` : `${proposal.initiator_name} dopłaca ${formatPrice(proposal.cash_amount)}`
                  : iAmInitiator ? `${proposal.receiver_name} dopłaca ${formatPrice(proposal.cash_amount)}` : `Ty dopłacasz ${formatPrice(proposal.cash_amount)}`;

            return (
              <article className="swap-proposal-card" key={proposal.id}>
                <div className="swap-proposal-cars">
                  <div className="swap-proposal-car">
                    {iAmInitiator ? (proposal.initiator_image ? <img src={proposal.initiator_image} alt="" /> : null)
                      : proposal.receiver_image ? <img src={proposal.receiver_image} alt="" /> : null}
                    <div className="swap-proposal-car-copy">
                      <span className="swap-car-role mine">Twój samochód</span>
                      <strong>{myBrand} {myModel}</strong>
                      <span className="swap-car-price">{formatPrice(myPrice)}</span>
                      <small>{myYear}</small>
                    </div>
                  </div>
                  <span className="swap-proposal-arrow"><ArrowLeftRight size={16} /></span>
                  <div className="swap-proposal-car">
                    {iAmInitiator ? (proposal.receiver_image ? <img src={proposal.receiver_image} alt="" /> : null)
                      : proposal.initiator_image ? <img src={proposal.initiator_image} alt="" /> : null}
                    <div className="swap-proposal-car-copy">
                      <span className="swap-car-role">Samochód drugiej strony</span>
                      <strong>{otherBrand} {otherModel}</strong>
                      <span className="swap-car-price">{formatPrice(otherPrice)}</span>
                      <small>{otherYear} · {otherName}</small>
                    </div>
                  </div>
                </div>
                <div className="swap-proposal-side">
                  <div className="cluster">
                    <Badge tone={swapTone(proposal.status)}>{statusLabel}</Badge>
                    <span className="tiny muted">{iAmReceiver ? "Otrzymana" : "Wysłana"}</span>
                  </div>
                  <div className="swap-proposal-cash"><Wallet size={14} /> {cashText}</div>
                  <span className="tiny muted">Ostatnia zmiana {formatRelative(proposal.updated_at)}</span>
                  <Link href={`/panel/swap/${proposal.id}`} className={`btn ${needsReply ? "btn-primary" : "btn-outline"} btn-sm`}>
                    {needsReply ? "Odpowiedz" : "Otwórz propozycję"} <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          compact
          icon={<ArrowLeftRight size={24} />}
          title={tab === "closed" ? "Brak zakończonych zamian" : tab === "outgoing" ? "Nie wysłałeś jeszcze propozycji" : "Brak otrzymanych propozycji"}
          description={tab === "closed" ? "Zakończone propozycje pozostaną tutaj w historii." : "Włącz zamianę w ogłoszeniu i sprawdź dopasowania albo zaproponuj zamianę z ogłoszenia innego auta."}
          context={
            <div className="pv2-empty-context">
              <span>Wysłane: {outgoing.length} · Zakończone: {closed.length} · Dopasowania: {matches}</span>
              <span className="pv2-empty-links">
                {outgoing.length ? <Link href="/panel/swap?zakladka=outgoing">Zobacz wysłane</Link> : null}
                {matches ? <Link href="/panel/swap/dopasowania">Zobacz dopasowania</Link> : null}
              </span>
            </div>
          }
          action={{ href: "/zamiana", label: "Przeglądaj auta na zamianę" }}
          secondaryAction={{ href: "/panel/swap/dopasowania", label: "Sprawdź dopasowania" }}
        />
      )}

      <div className="pv2-note pv3-service-note">
        <Wallet size={15} />
        <span>Dopłata to propozycja, nie wycena. Ostateczne warunki ustalają strony; platforma nie przenosi własności.</span>
        <Link href="/swap" className="pv2-note-link">Jak działa Swap <ArrowRight size={13} /></Link>
      </div>
    </div>
  );
}
