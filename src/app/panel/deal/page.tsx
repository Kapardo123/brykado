import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, HandCoins, Inbox } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDealsForUser } from "@/lib/queries/deal";
import { getListingCards } from "@/lib/queries/listings";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DealIcon } from "@/components/ui/service-icon";
import { ServiceCenterHeader } from "@/components/panel/service-center-header";
import { ServiceStats } from "@/components/panel/service-stats";
import { DEAL_STATUS_LABELS } from "@/lib/constants";
import { DEAL_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative, pluralize } from "@/lib/format";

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
    <div className="pv3-service-page tone-deal">
      <ServiceCenterHeader
        tone="deal"
        icon={<DealIcon size={23} />}
        title="Brykado Deal"
        description="Odpowiadaj na propozycje i kontroferty. Każda zmiana jest zapisana dla obu stron."
        actions={
          <>
            <Link href="/samochody?deal=1" className="btn btn-primary">
              <HandCoins size={15} /> Oferty do negocjacji
            </Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline">
              Ustawienia ogłoszeń
            </Link>
          </>
        }
      />

      <ServiceStats
        tone="deal"
        items={[
          {
            icon: <HandCoins size={17} />,
            value: activeDeals.length,
            label: pluralize(activeDeals.length, "aktywna negocjacja", "aktywne negocjacje", "aktywnych negocjacji"),
          },
          {
            icon: <Inbox size={17} />,
            value: waitingForYou.length,
            label: pluralize(waitingForYou.length, "negocjacja do odpowiedzi", "negocjacje do odpowiedzi", "negocjacji do odpowiedzi"),
            href: "/panel/deal?zakladka=incoming",
          },
          {
            icon: <CheckCircle2 size={17} />,
            value: accepted.length,
            label: pluralize(accepted.length, "porozumienie", "porozumienia", "porozumień"),
          },
        ]}
      />

      <div className="panel-toolbar pv3-service-toolbar">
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
                : deal.status === "countered" ? "Kontroferta" : DEAL_STATUS_LABELS[deal.status] || deal.status;
            return (
              <article className="deal-list-card" key={deal.id}>
                {deal.listing_image ? (
                  <img src={deal.listing_image} alt="" className="deal-list-image" />
                ) : (
                  <span className="deal-list-image deal-list-image-empty"><HandCoins size={19} /></span>
                )}
                <div className="deal-list-main">
                  <div className="cluster">
                    <Badge tone={dealTone(deal.status)}>{statusLabel}</Badge>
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
          description={tab === "closed" ? "Zakończone negocjacje pozostaną tutaj w historii." : "Otwórz ogłoszenie oznaczone jako Brykado Deal i zaproponuj cenę. Sprzedający może odpowiedzieć kontrofertą."}
          context={
            <div className="pv2-empty-context">
              <span>Wysłane: {outgoing.length} · Zakończone: {closed.length}</span>
              <span className="pv2-empty-links">
                {outgoing.length ? <Link href="/panel/deal?zakladka=outgoing">Zobacz wysłane</Link> : null}
                {closed.length ? <Link href="/panel/deal?zakladka=closed">Zobacz zakończone</Link> : null}
              </span>
            </div>
          }
          action={{ href: "/samochody?deal=1", label: "Zobacz auta do negocjacji" }}
        />
      )}

      {!allDeals.length && featuredDeals.length ? (
        <div className="pv2-note pv3-service-note">
          <HandCoins size={15} />
          <span>Możesz włączyć Brykado Deal w swoim ogłoszeniu, żeby kupujący składali konkretne propozycje ceny.</span>
          <Link href="/panel/ogloszenia" className="pv2-note-link">Ustawienia ogłoszeń <ArrowRight size={13} /></Link>
        </div>
      ) : null}
    </div>
  );
}
