import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Inbox,
  Plus,
  Send,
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

export default async function SwapCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/swap");
  const params = await searchParams;
  const tab = params.zakladka === "incoming" ? "incoming" : params.zakladka === "outgoing" ? "outgoing" : "all";
  const proposals = getSwapProposalsForUser(user.id);
  const incoming = proposals.filter((proposal) => proposal.receiver_id === user.id);
  const outgoing = proposals.filter((proposal) => proposal.initiator_id === user.id);
  const active = proposals.filter((proposal) => ["sent", "viewed", "countered", "accepted"].includes(proposal.status));
  const shown = tab === "incoming" ? incoming : tab === "outgoing" ? outgoing : proposals;
  const myListings = getMySwapListings(user.id);
  const matches = getSwapMatchesForUser(user.id).reduce((count, group) => count + group.matches.length, 0);
  const pendingResponse = incoming.filter((proposal) => ["sent", "viewed", "countered"].includes(proposal.status));

  return (
    <>
      <div className="panel-page-head">
        <div>
          <span className="section-index">Brykado Swap</span>
          <h1>Centrum zamian</h1>
          <p>Znajdź dopasowania, proponuj warunki i negocjuj dopłaty. Zamiana nie przenosi własności automatycznie.</p>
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
        <div className="deal-summary-card">
          <span className="deal-summary-icon"><Send size={17} /></span>
          <strong>{myListings.length}</strong>
          <span>aut dostępnych na zamianę</span>
        </div>
      </div>

      {!myListings.length ? (
        <div className="panel-cta-banner" style={{ marginTop: 0, marginBottom: 16 }}>
          <div>
            <h3>Włącz zamianę w swoim ogłoszeniu</h3>
            <p>Bez tego nie możemy porównać Twojego auta z preferencjami innych użytkowników.</p>
          </div>
          <Link href="/panel/ogloszenia" className="btn btn-dark btn-sm">Przejdź do ogłoszeń <ArrowRight size={14} /></Link>
        </div>
      ) : null}

      <div className="panel-tabs">
        <Link href="/panel/swap" className={`panel-tab${tab === "all" ? " active" : ""}`}>Wszystkie <span className="pill">{proposals.length}</span></Link>
        <Link href="/panel/swap?zakladka=incoming" className={`panel-tab${tab === "incoming" ? " active" : ""}`}>Otrzymane <span className="pill">{incoming.length}</span></Link>
        <Link href="/panel/swap?zakladka=outgoing" className={`panel-tab${tab === "outgoing" ? " active" : ""}`}>Wysłane <span className="pill">{outgoing.length}</span></Link>
      </div>

      {shown.length ? (
        <div className="swap-proposal-list">
          {shown.map((proposal) => {
            const iAmReceiver = proposal.receiver_id === user.id;
            const cashText =
              proposal.cash_direction === "none"
                ? "Bez dopłaty"
                : proposal.cash_direction === "initiator_pays"
                  ? `${proposal.initiator_name} dopłaca ${formatPrice(proposal.cash_amount)}`
                  : `${proposal.receiver_name} dopłaca ${formatPrice(proposal.cash_amount)}`;
            return (
              <Link key={proposal.id} href={`/panel/swap/${proposal.id}`} className="swap-proposal-card">
                <div className="swap-proposal-cars">
                  <div className="swap-proposal-car">
                    {proposal.initiator_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={proposal.initiator_image} alt="" />
                    ) : null}
                    <span>{proposal.initiator_brand} {proposal.initiator_model}</span>
                    <strong>{formatPrice(proposal.initiator_price)}</strong>
                    <small>{proposal.initiator_year} · {proposal.initiator_name}</small>
                  </div>
                  <span className="swap-proposal-arrow"><ArrowLeftRight size={16} /></span>
                  <div className="swap-proposal-car">
                    {proposal.receiver_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={proposal.receiver_image} alt="" />
                    ) : null}
                    <span>{proposal.receiver_brand} {proposal.receiver_model}</span>
                    <strong>{formatPrice(proposal.receiver_price)}</strong>
                    <small>{proposal.receiver_year} · {proposal.receiver_name}</small>
                  </div>
                </div>
                <div className="swap-proposal-side">
                  <div className="cluster">
                    <Badge tone={SWAP_TONE[proposal.status] || "neutral"}>{SWAP_STATUS_LABELS[proposal.status] || proposal.status}</Badge>
                    <span className="tiny muted">{iAmReceiver ? "Otrzymana" : "Wysłana"}</span>
                  </div>
                  <div className="swap-proposal-cash"><Wallet size={14} /> {cashText}</div>
                  <span className="tiny muted">Ostatnia zmiana {formatRelative(proposal.updated_at)}</span>
                  <ArrowRight size={16} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<ArrowLeftRight size={24} />}
          title="Brak propozycji zamiany"
          description="Włącz zamianę w ogłoszeniu i sprawdź potencjalne dopasowania. Możesz też zaproponować zamianę bezpośrednio z ogłoszenia innego auta."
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
