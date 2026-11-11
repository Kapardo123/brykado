import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock3,
  ExternalLink,
  HandCoins,
  Info,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDealDetails } from "@/lib/queries/deal";
import { DealActions } from "@/components/panel/deal-actions";
import { Badge } from "@/components/ui/badge";
import { DEAL_STATUS_LABELS } from "@/lib/constants";
import { DEAL_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Szczegóły negocjacji",
  robots: { index: false, follow: false },
};

function dealTone(status: string) {
  return status === "viewed" ? "deal" : DEAL_TONE[status] || "neutral";
}

export default async function DealDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ wyslano?: string }>;
}) {
  const user = await requireUser("/panel/deal");
  const { id } = await params;
  const query = await searchParams;
  const negotiationId = Number(id);
  if (!Number.isInteger(negotiationId)) notFound();
  const details = getDealDetails(negotiationId, user.id, { markViewed: true });
  if (!details) notFound();
  const { negotiation, offers, listing, buyer, seller } = details;
  const iAmSeller = negotiation.seller_id === user.id;
  const otherParty = iAmSeller ? buyer : seller;
  const latestPending = [...offers].reverse().find((offer) => offer.status === "pending") || null;
  const isAccepted = ["accepted", "closed"].includes(negotiation.status);
  const isActive = ["sent", "viewed", "countered"].includes(negotiation.status);
  const contactsReleased = isAccepted;

  return (
    <>
      <div className="panel-page-head">
        <div>
          <div className="cluster">
            <Badge tone={dealTone(negotiation.status)}>
              {DEAL_STATUS_LABELS[negotiation.status] || negotiation.status}
            </Badge>
            <span className="tiny muted">Negocjacja {negotiation.public_id}</span>
            {isActive ? (
              <span className="tiny muted"><Clock3 size={11} /> ważna do {formatDateTime(negotiation.expires_at)}</span>
            ) : null}
          </div>
          <h1>Negocjacja: {listing.brand} {listing.model}</h1>
          <p>
            {iAmSeller ? "Otrzymana propozycja" : "Twoja propozycja"} · rozmówca: {otherParty.display_name}
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`} className="btn btn-outline">
            <MessageCircle size={14} /> Wiadomości
          </Link>
          <Link href={`/samochody/${listing.slug}`} className="btn btn-outline">
            <ExternalLink size={14} /> Ogłoszenie
          </Link>
        </div>
      </div>

      {query.wyslano === "1" ? (
        <div className="alert alert-success panel-alert">
          Propozycja została wysłana. Sprzedający otrzyma powiadomienie i może odpowiedzieć.
        </div>
      ) : null}

      {isAccepted ? (
        <div className="deal-agreement">
          <div className="deal-agreement-icon"><HandCoins size={24} /></div>
          <div>
            <span className="section-index">Porozumienie cenowe</span>
            <h2>{formatPrice(negotiation.current_offer_amount)}</h2>
            <p>
              Strony zaakceptowały tę kwotę. To nie jest umowa sprzedaży ani przeniesienie
              własności — ustalcie oględziny i finalizację bezpośrednio.
            </p>
            {contactsReleased ? (
              <div className="deal-contact-box">
                <div>
                  <span>Kontakt do drugiej strony</span>
                  <strong>{otherParty.display_name}</strong>
                  <a href={`tel:${otherParty.phone?.replace(/\s/g, "") || ""}`}>
                    {otherParty.phone || "Telefon nie został podany"}
                  </a>
                </div>
                <div>
                  <span>Numer ogłoszenia</span>
                  <strong>{listing.public_id}</strong>
                  <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`}>Otwórz rozmowę</Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {["rejected", "cancelled", "expired"].includes(negotiation.status) ? (
        <div className={`alert ${negotiation.status === "expired" ? "alert-warning" : "alert-info"} panel-alert`}>
          {negotiation.status === "rejected" ? <X size={16} /> : <Info size={16} />}
          <span>
            {negotiation.status === "rejected"
              ? "Propozycja została odrzucona. Nadal możesz skontaktować się ze sprzedającym w wiadomościach."
              : negotiation.status === "cancelled"
                ? "Ta negocjacja została anulowana."
                : "Ta negocjacja wygasła. Możesz rozpocząć nową rozmowę o cenie z ogłoszenia, o ile nadal jest aktywne."}
          </span>
        </div>
      ) : null}

      <div className="deal-detail-layout">
        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head">
              <div>
                <h2>Oś negocjacji</h2>
                <p>Każda propozycja i odpowiedź jest zapisana w historii</p>
              </div>
              <Badge tone={dealTone(negotiation.status)}>
                {DEAL_STATUS_LABELS[negotiation.status] || negotiation.status}
              </Badge>
            </div>
            <div className="deal-timeline">
              {offers.map((offer, index) => {
                const mine = offer.sender_id === user.id;
                const offerStatus = offer.status;
                return (
                  <div key={offer.id} className={`deal-offer${mine ? " mine" : ""}${offerStatus === "accepted" ? " accepted" : ""}`}>
                    <div className="deal-offer-marker">
                      {offerStatus === "accepted" ? <Check size={13} /> : index + 1}
                    </div>
                    <div className="deal-offer-body">
                      <div className="deal-offer-head">
                        <div>
                          <strong>{mine ? "Twoja propozycja" : `Propozycja: ${offer.sender_name}`}</strong>
                          <span>{offer.kind === "counter" ? "Kontroferta" : "Pierwsza propozycja"} · {formatDateTime(offer.created_at)}</span>
                        </div>
                        <strong className="deal-offer-amount">{formatPrice(offer.amount)}</strong>
                      </div>
                      {offer.message ? <p className="deal-offer-message">{offer.message}</p> : null}
                      <div className="cluster">
                        <Badge tone={
                          offerStatus === "accepted" ? "mint"
                            : offerStatus === "pending" ? "warning"
                            : offerStatus === "rejected" ? "danger" : "neutral"
                        }>
                          {offerStatus === "accepted" ? "Zaakceptowana"
                            : offerStatus === "pending" ? "Oczekuje"
                            : offerStatus === "rejected" ? "Odrzucona"
                            : offerStatus === "superseded" ? "Zastąpiona"
                            : offerStatus === "expired" ? "Wygasła" : offerStatus}
                        </Badge>
                        {offer.expires_at ? <span className="tiny muted">Ważna do {formatDateTime(offer.expires_at)}</span> : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="panel-card-body" style={{ borderTop: "1px solid var(--border)" }}>
              <DealActions
                negotiationId={negotiation.id}
                status={negotiation.status}
                userId={user.id}
                latestPending={latestPending ? { ...latestPending } : null}
                listingPrice={listing.price}
              />
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-body">
              <div className="deal-rules">
                <ShieldCheck size={19} />
                <div>
                  <h3>Zasady Brykado Deal</h3>
                  <p>
                    Deal służy do prowadzenia rozmowy o cenie. Zaakceptowanie propozycji
                    nie tworzy umowy sprzedaży i nie przenosi własności pojazdu.
                    Ostateczne warunki, oględziny i płatność ustalają strony poza platformą.
                    Nie wysyłaj zaliczki przed weryfikacją auta i dokumentów.
                  </p>
                  <Link href="/bezpieczenstwo">Zasady bezpieczeństwa</Link>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="deal-detail-side">
          <div className="panel-card">
            <div className="panel-card-head">
              <div><h2>Przedmiot negocjacji</h2></div>
            </div>
            <Link href={`/samochody/${listing.slug}`} className="deal-listing-preview">
              {listing.primary_image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={listing.primary_image} alt="" />
              ) : null}
              <span>{listing.brand} {listing.model}</span>
              <strong>{formatPrice(listing.price)}</strong>
              <small>{listing.year} · {listing.location_city}</small>
            </Link>
            <div className="panel-card-body">
              <div className="deal-side-row">
                <span>Rola</span>
                <strong>{iAmSeller ? "Sprzedający" : "Kupujący"}</strong>
              </div>
              <div className="deal-side-row">
                <span>Druga strona</span>
                <strong>{otherParty.display_name}</strong>
              </div>
              <div className="deal-side-row">
                <span>Ostatnia propozycja</span>
                <strong>{formatPrice(negotiation.current_offer_amount)}</strong>
              </div>
              <div className="deal-side-row">
                <span>Ostatnia aktywność</span>
                <strong>{formatRelative(negotiation.updated_at)}</strong>
              </div>
              {isActive ? (
                <div className="deal-side-row">
                  <span>Termin ważności</span>
                  <strong>{formatDateTime(negotiation.expires_at)}</strong>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-body">
              <h3 style={{ fontSize: 14, marginBottom: 8 }}>Kontakt</h3>
              <p className="tiny muted">
                {isAccepted
                  ? "Porozumienie osiągnięte. Skontaktuj się bezpośrednio, aby umówić oględziny."
                  : "Przed akceptacją możesz zadawać pytania w prywatnej rozmowie."}
              </p>
              <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 11 }}>
                <MessageCircle size={14} /> Otwórz rozmowę
              </Link>
              {isAccepted && otherParty.phone ? (
                <a href={`tel:${otherParty.phone.replace(/\s/g, "")}`} className="btn btn-primary btn-sm btn-block" style={{ marginTop: 7 }}>
                  Zadzwoń: {otherParty.phone}
                </a>
              ) : null}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-body">
              <div className="deal-deadline">
                <CalendarClock size={17} />
                <p>Odpowiadaj spokojnie, ale pamiętaj o terminie ważności oferty. Po jego upływie negocjacja zostanie oznaczona jako wygasła.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="detail-section" style={{ marginTop: 22 }}>
        <Link href="/panel/deal" className="link-arrow">
          <ArrowRight size={14} style={{ transform: "rotate(180deg)" }} /> Wróć do centrum Deal
        </Link>
      </div>
    </>
  );
}
