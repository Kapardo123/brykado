import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3, HandCoins, Inbox, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDealsForUser } from "@/lib/queries/deal";
import { getListingCards } from "@/lib/queries/listings";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DEAL_STATUS_LABELS } from "@/lib/constants";
import { DEAL_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Deal",
  robots: { index: false, follow: false },
};

function dealTone(status: string) {
  return status === "viewed" ? "deal" : DEAL_TONE[status] || "neutral";
}

export default async function DealCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/deal");
  const params = await searchParams;
  const tab = params.zakladka === "outgoing" ? "outgoing" : params.zakladka === "closed" ? "closed" : "incoming";
  const allDeals = getDealsForUser(user.id, "all");
  const activeDeals = allDeals.filter((deal) => ["sent", "viewed", "countered"].includes(deal.status));
  const incoming = activeDeals.filter((deal) => deal.seller_id === user.id);
  const outgoing = activeDeals.filter((deal) => deal.buyer_id === user.id);
  const closed = allDeals.filter((deal) => !["sent", "viewed", "countered"].includes(deal.status));
  const shown = tab === "outgoing" ? outgoing : tab === "closed" ? closed : incoming;
  const waitingForYou = activeDeals.filter((deal) => deal.last_actor_id !== user.id);
  const accepted = allDeals.filter((deal) => ["accepted", "closed"].includes(deal.status));
  const featuredDeals = getListingCards({ limit: 1, viewerId: user.id, where: "l.status='active' AND l.deal_enabled=1" });

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Brykado Deal</h1>
          <p>Odpowiadaj na propozycje i kontroferty. Każda zmiana jest zapisana dla obu stron.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/samochody?deal=1" className="btn btn-primary">
            <HandCoins size={15} /> Oferty do negocjacji
          </Link>
        </div>
      </div>

      {allDeals.length ? (
        <div className="deal-summary-grid">
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><HandCoins size={17} /></span>
            <strong>{activeDeals.length}</strong>
            <span>aktywnych negocjacji</span>
          </div>
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><Inbox size={17} /></span>
            <strong>{waitingForYou.length}</strong>
            <span>czeka na Twoją odpowiedź</span>
          </div>
          <div className="deal-summary-card">
            <span className="deal-summary-icon"><Sparkles size={17} /></span>
            <strong>{accepted.length}</strong>
            <span>porozumień</span>
          </div>
        </div>
      ) : null}

      <div className="panel-toolbar">
        <div className="panel-tabs">
          <Link href="/panel/deal?zakladka=incoming" className={`panel-tab${tab === "incoming" ? " active" : ""}`}>
            Otrzymane <span className="pill">{incoming.length}</span>
          </Link>
          <Link href="/panel/deal?zakladka=outgoing" className={`panel-tab${tab === "outgoing" ? " active" : ""}`}>
            Wysłane <span className="pill">{outgoing.length}</span>
          </Link>
          <Link href="/panel/deal?zakladka=closed" className={`panel-tab${tab === "closed" ? " active" : ""}`}>
            Zakończone <span className="pill">{closed.length}</span>
          </Link>
        </div>
      </div>

      {shown.length ? (
        <div className="deal-list">
          {shown.map((deal) => {
            const iAmSeller = deal.seller_id === user.id;
            const needsReply = ["sent", "viewed", "countered"].includes(deal.status) && deal.last_actor_id !== user.id;
            const statusLabel =
              iAmSeller && ["sent", "viewed"].includes(deal.status)
                ? "Nowa propozycja"
                : deal.status === "countered"
                  ? "Kontroferta"
                  : DEAL_STATUS_LABELS[deal.status] || deal.status;
            return (
              <article className="deal-list-card" key={deal.id}>
                {deal.listing_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={deal.listing_image} alt="" className="deal-list-image" />
                ) : (
                  <span className="deal-list-image deal-list-image-empty"><HandCoins size={19} /></span>
                )}
                <div className="deal-list-main">
                  <div className="cluster">
                    <Badge tone={dealTone(deal.status)}>
                      {statusLabel}
                    </Badge>
                    <span className="tiny muted">{iAmSeller ? "Otrzymana" : "Wysłana"} · {deal.other_user_name}</span>
                  </div>
                  <strong>{deal.listing_brand} {deal.listing_model}</strong>
                  <span className="tiny muted">Cena ofertowa {formatPrice(deal.listing_price)}</span>
                  <div className="deal-list-meta">
                    <span>Aktualna propozycja <strong>{formatPrice(deal.current_offer_amount)}</strong></span>
                    <span><Clock3 size={11} /> {formatRelative(deal.updated_at)}</span>
                    {["sent", "viewed", "countered"].includes(deal.status) ? (
                      <span>Ważna do {formatDateTime(deal.expires_at).split(",")[0]}</span>
                    ) : null}
                  </div>
                </div>
                <div className="deal-list-side">
                  <Link href={`/panel/deal/${deal.id}`} className={`btn ${needsReply ? "btn-primary" : "btn-outline"} btn-sm`}>
                    {needsReply ? "Odpowiedz" : "Zobacz negocjację"} <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          compact
          icon={<HandCoins size={24} />}
          title={tab === "closed" ? "Brak zakończonych negocjacji" : tab === "outgoing" ? "Nie wysłałeś jeszcze propozycji" : "Brak otrzymanych propozycji"}
          description={tab === "closed" ? "Zakończone negocjacje pozostaną tutaj dostępne w historii." : "Otwórz ogłoszenie oznaczone jako Brykado Deal i zaproponuj cenę. Sprzedający może odpowiedzieć kontrofertą."}
          action={{ href: "/samochody?deal=1", label: "Zobacz auta do negocjacji" }}
        />
      )}

      {!allDeals.length && featuredDeals.length ? (
        <div className="panel-cta-banner">
          <div>
            <h3>Sprzedajesz? Włącz Brykado Deal</h3>
            <p>Pozwól kupującym złożyć konkretną propozycję, zachowując kontrolę nad każdą decyzją.</p>
          </div>
          <Link href="/panel/ogloszenia" className="btn btn-dark btn-sm">Ustawienia ogłoszeń <ArrowRight size={14} /></Link>
        </div>
      ) : null}
    </>
  );
}
