import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Inbox,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMySwapListings, getSwapProposalsForUser, getSwapMatchesForUser } from "@/lib/queries/swap";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SWAP_STATUS_LABELS } from "@/lib/constants";
import { SWAP_TONE } from "@/lib/status";
import { formatPrice, formatRelative } from "@/lib/format";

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
    (proposal) =>
      ["sent", "viewed", "countered"].includes(proposal.status) &&
      proposal.last_actor_id !== user.id,
  );

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Centrum zamian</h1>
          <p>Porównuj warunki, negocjuj dopłaty i wracaj do rozmów. Zamiana nie przenosi własności automatycznie.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/panel/swap/dopasowania" className="btn btn-primary">
            <Sparkles size={15} /> Znajdź dopasowanie
          </Link>
          <Link href="/panel/ogloszenia" className="btn btn-outline">
            <Plus size={15} /> Włącz zamianę
          </Link>
        </div>
      </div>

      {proposals.length ? (
        <div className="deal-summary-grid">
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><ArrowLeftRight size={17} /></span>
            <strong>{active.length}</strong>
            <span>aktywnych rozmów</span>
          </div>
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><Inbox size={17} /></span>
            <strong>{pendingResponse.length}</strong>
            <span>propozycji do odpowiedzi</span>
          </div>
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><Sparkles size={17} /></span>
            <strong>{matches}</strong>
            <span>potencjalnych dopasowań</span>
          </div>
        </div>
      ) : null}

      {!myListings.length ? (
        <div className="panel-cta-banner" style={{ marginTop: 0, marginBottom: 14 }}>
          <div>
            <h3>Włącz zamianę w swoim ogłoszeniu</h3>
            <p>Bez tego nie możemy porównać Twojego auta z preferencjami innych użytkowników.</p>
          </div>
          <Link href="/panel/ogloszenia" className="btn btn-dark btn-sm">Przejdź do ogłoszeń <ArrowRight size={14} /></Link>
        </div>
      ) : null}

      <div className="panel-toolbar">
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
            const needsReply =
              iAmReceiver &&
              ["sent", "viewed", "countered"].includes(proposal.status) &&
              proposal.last_actor_id !== user.id;
            const statusLabel =
              needsReply && ["sent", "viewed"].includes(proposal.status)
                ? "Nowa propozycja"
                : proposal.status === "countered"
                  ? proposal.last_actor_id === user.id
                    ? "Twoja kontroferta"
                    : "Nowe warunki"
                  : SWAP_STATUS_LABELS[proposal.status] || proposal.status;
            const cashText =
              proposal.cash_direction === "none"
                ? "Bez dopłaty"
                : proposal.cash_direction === "initiator_pays"
                  ? iAmInitiator
                    ? `Ty dopłacasz ${formatPrice(proposal.cash_amount)}`
                    : `${proposal.initiator_name} dopłaca ${formatPrice(proposal.cash_amount)}`
                  : iAmInitiator
                    ? `${proposal.receiver_name} dopłaca ${formatPrice(proposal.cash_amount)}`
                    : `Ty dopłacasz ${formatPrice(proposal.cash_amount)}`;

            return (
              <article className="swap-proposal-card" key={proposal.id}>
                <div className="swap-proposal-cars">
                  <div className="swap-proposal-car">
                    {iAmInitiator ? (
                      proposal.initiator_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={proposal.initiator_image} alt="" />
                      ) : null
                    ) : proposal.receiver_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={proposal.receiver_image} alt="" />
                    ) : null}
                    <div className="swap-proposal-car-copy">
                      <span className="swap-car-role mine">Twój samochód</span>
                      <strong>{myBrand} {myModel}</strong>
                      <span className="swap-car-price">{formatPrice(myPrice)}</span>
                      <small>{myYear}</small>
                    </div>
                  </div>
                  <span className="swap-proposal-arrow"><ArrowLeftRight size={16} /></span>
                  <div className="swap-proposal-car">
                    {iAmInitiator ? (
                      proposal.receiver_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={proposal.receiver_image} alt="" />
                      ) : null
                    ) : proposal.initiator_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={proposal.initiator_image} alt="" />
                    ) : null}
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
          description={tab === "closed" ? "Zakończone propozycje pozostaną tutaj dostępne w historii." : "Włącz zamianę w ogłoszeniu i sprawdź dopasowania. Możesz też zaproponować zamianę z ogłoszenia innego auta."}
          action={{ href: "/panel/swap/dopasowania", label: "Znajdź dopasowania" }}
          secondaryAction={{ href: "/zamiana", label: "Przeglądaj auta na zamianę" }}
        />
      )}

      <div className="panel-cta-banner">
        <div>
          <h3><Wallet size={16} /> Dopłata to propozycja, nie wycena</h3>
          <p>Kwota dopłaty nie jest automatycznie ustaloną wartością rynkową. Ostateczne warunki ustalają strony.</p>
        </div>
        <Link href="/swap" className="btn btn-dark btn-sm">Jak działa Swap <ArrowRight size={14} /></Link>
      </div>
    </>
  );
}
