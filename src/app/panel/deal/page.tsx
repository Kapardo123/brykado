import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3, HandCoins, Inbox, Send, Sparkles } from "lucide-react";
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

export default async function DealCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/deal");
  const params = await searchParams;
  const tab = params.zakladka === "incoming" ? "incoming" : params.zakladka === "outgoing" ? "outgoing" : "all";
  const allDeals = getDealsForUser(user.id, "all");
  const incoming = allDeals.filter((deal) => deal.seller_id === user.id);
  const outgoing = allDeals.filter((deal) => deal.buyer_id === user.id);
  const deals =
    tab === "incoming" ? incoming : tab === "outgoing" ? outgoing : allDeals;
  const active = allDeals.filter((deal) => ["sent", "viewed", "countered"].includes(deal.status));
  const waitingForYou = active.filter((deal) => deal.seller_id === user.id && ["sent", "viewed"].includes(deal.status));
  const accepted = allDeals.filter((deal) => ["accepted", "closed"].includes(deal.status));
  const featuredDeals = getListingCards({ limit: 1, viewerId: user.id, where: "l.status='active' AND l.deal_enabled=1" });

  return (
    <>
      <div className="panel-page-head">
        <div>
          <span className="section-index">Negocjacje w jednym miejscu</span>
          <h1>Brykado Deal</h1>
          <p>
            Składaj propozycje, odpowiadaj kontrofertami i wracaj do ustaleń.
            Każda zmiana jest zapisana dla obu stron.
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href="/samochody?deal=1" className="btn btn-primary">
            <HandCoins size={15} /> Oferty do negocjacji
          </Link>
        </div>
      </div>

      <div className="deal-summary-grid">
        <div className="deal-summary-card">
          <span className="deal-summary-icon"><HandCoins size={17} /></span>
          <strong>{active.length}</strong>
          <span>aktywnych negocjacji</span>
        </div>
        <div className="deal-summary-card">
          <span className="deal-summary-icon"><Inbox size={17} /></span>
          <strong>{waitingForYou.length}</strong>
          <span>czeka na Twoją odpowiedź</span>
        </div>
        <div className="deal-summary-card">
          <span className="deal-summary-icon"><Send size={17} /></span>
          <strong>{outgoing.length}</strong>
          <span>Twoich propozycji</span>
        </div>
        <div className="deal-summary-card">
          <span className="deal-summary-icon"><Sparkles size={17} /></span>
          <strong>{accepted.length}</strong>
          <span>porozumień</span>
        </div>
      </div>

      <div className="panel-tabs">
        <Link href="/panel/deal" className={`panel-tab${tab === "all" ? " active" : ""}`}>
          Wszystkie <span className="pill">{allDeals.length}</span>
        </Link>
        <Link href="/panel/deal?zakladka=incoming" className={`panel-tab${tab === "incoming" ? " active" : ""}`}>
          Otrzymane <span className="pill">{incoming.length}</span>
        </Link>
        <Link href="/panel/deal?zakladka=outgoing" className={`panel-tab${tab === "outgoing" ? " active" : ""}`}>
          Wysłane <span className="pill">{outgoing.length}</span>
        </Link>
      </div>

      {deals.length ? (
        <div className="deal-list">
          {deals.map((deal) => {
            const iAmSeller = deal.seller_id === user.id;
            return (
              <Link href={`/panel/deal/${deal.id}`} className="deal-list-card" key={deal.id}>
                {deal.listing_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={deal.listing_image} alt="" className="deal-list-image" />
                ) : (
                  <span className="deal-list-image deal-list-image-empty"><HandCoins size={19} /></span>
                )}
                <div className="deal-list-main">
                  <div className="cluster">
                    <Badge tone={DEAL_TONE[deal.status] || "neutral"}>
                      {DEAL_STATUS_LABELS[deal.status] || deal.status}
                    </Badge>
                    <span className="tiny muted">{iAmSeller ? "Otrzymana propozycja" : "Twoja propozycja"}</span>
                    <span className="tiny muted">· {deal.other_user_name}</span>
                  </div>
                  <strong>{deal.listing_brand} {deal.listing_model}</strong>
                  <span className="tiny muted">{deal.listing_year} · cena ofertowa {formatPrice(deal.listing_price)}</span>
                  <div className="deal-list-meta">
                    <span>Aktualna propozycja <strong>{formatPrice(deal.current_offer_amount)}</strong></span>
                    <span><Clock3 size={11} /> {formatRelative(deal.updated_at)}</span>
                  </div>
                </div>
                <div className="deal-list-side">
                  <Badge tone={["sent", "viewed", "countered"].includes(deal.status) ? "warning" : "neutral"}>
                    {["sent", "viewed", "countered"].includes(deal.status)
                      ? `Ważna do ${formatDateTime(deal.expires_at).split(",")[0]}`
                      : formatRelative(deal.updated_at)}
                  </Badge>
                  <ArrowRight size={15} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<HandCoins size={24} />}
          title="Brak negocjacji w tej zakładce"
          description="Otwórz ogłoszenie oznaczone jako Brykado Deal i zaproponuj cenę. Sprzedający może odpowiedzieć kontrofertą, a cała rozmowa pozostanie zapisana."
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
