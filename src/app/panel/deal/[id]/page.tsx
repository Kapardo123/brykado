import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Info,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDealDetails } from "@/lib/queries/deal";
import { DealActions } from "@/components/panel/deal-actions";
import { Badge } from "@/components/ui/badge";
import {
  KeyValueList,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  ServiceSection,
  Timeline,
  TimelineItem,
  VehicleThumb,
  ServiceBadge,
} from "@/components/panel/service-ui";
import { DEAL_STATUS_LABELS } from "@/lib/constants";
import { DEAL_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Szczegóły negocjacji",
  robots: { index: false, follow: false },
};

const OFFER_STATUS: Record<string, { label: string; tone: "mint" | "warning" | "danger" | "neutral" }> = {
  accepted: { label: "Zaakceptowana", tone: "mint" },
  pending: { label: "Oczekuje na odpowiedź", tone: "warning" },
  rejected: { label: "Odrzucona", tone: "danger" },
  superseded: { label: "Zastąpiona nową", tone: "neutral" },
  expired: { label: "Wygasła", tone: "neutral" },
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
  const canRespond = Boolean(isActive && latestPending && latestPending.sender_id !== user.id);
  const statusLabel = DEAL_STATUS_LABELS[negotiation.status] || negotiation.status;
  const current = negotiation.current_offer_amount ?? 0;
  const diff = current - listing.price;
  const diffPct = listing.price ? Math.round((diff / listing.price) * 100) : 0;
  const phoneHref = otherParty.phone ? `tel:${otherParty.phone.replace(/\s/g, "")}` : null;

  const actionTitle = negotiation.status === "accepted"
    ? "Porozumienie osiągnięte"
    : canRespond
      ? "Twoja odpowiedź"
      : "Czekasz na drugą stronę";
  const actionDescription = negotiation.status === "accepted"
    ? "Umówcie oględziny. Gdy ustalicie dalsze kroki, zamknij negocjację."
    : canRespond
      ? `${otherParty.display_name} proponuje ${formatPrice(latestPending?.amount)}. Zaakceptuj, odrzuć albo zaproponuj własną kwotę.`
      : "Twoja propozycja jest zapisana. Dostaniesz powiadomienie, gdy pojawi się odpowiedź.";

  return (
    <ServicePage tone="deal">
      <ServiceHeader
        back={{ href: "/panel/deal", label: "Wszystkie negocjacje" }}
        icon={<ServiceBadge tone="deal" size={52} />}
        eyebrow={`Brykado Deal · ${negotiation.public_id}`}
        title={`${listing.brand} ${listing.model}`}
        meta={
          <>
            <Badge tone={canRespond ? "warning" : dealTone(negotiation.status)}>
              {canRespond ? "Czeka na Twoją odpowiedź" : statusLabel}
            </Badge>
            <span>{iAmSeller ? "Sprzedajesz" : "Kupujesz"} · {otherParty.display_name}</span>
            {isActive ? <span><Clock3 size={12} /> ważna do {formatDateTime(negotiation.expires_at)}</span> : null}
          </>
        }
        actions={
          <>
            <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`} className="btn btn-outline">
              <MessageCircle size={15} /> Wiadomości
            </Link>
            <Link href={`/samochody/${listing.slug}`} className="btn btn-ghost">
              <ExternalLink size={15} /> Ogłoszenie
            </Link>
          </>
        }
      />

      {query.wyslano === "1" ? (
        <ServiceNotice tone="success" icon={<Check size={16} />}>
          Propozycja została wysłana. Sprzedający dostanie powiadomienie i może odpowiedzieć.
        </ServiceNotice>
      ) : null}

      {["rejected", "cancelled", "expired"].includes(negotiation.status) ? (
        <ServiceNotice
          tone={negotiation.status === "rejected" ? "danger" : negotiation.status === "expired" ? "warning" : "neutral"}
          icon={negotiation.status === "rejected" ? <X size={16} /> : <Info size={16} />}
          action={negotiation.status === "expired" && !iAmSeller ? { href: `/samochody/${listing.slug}`, label: "Wróć do ogłoszenia" } : undefined}
        >
          {negotiation.status === "rejected"
            ? "Propozycja została odrzucona. Możesz nadal napisać do drugiej strony w wiadomościach."
            : negotiation.status === "cancelled"
              ? "Ta negocjacja została anulowana."
              : "Termin ważności minął. Jeśli ogłoszenie jest aktywne, możesz rozpocząć nową negocjację."}
        </ServiceNotice>
      ) : null}

      {isAccepted ? (
        <div className="svc-outcome">
          <span className="svc-outcome-icon"><CheckCircle2 size={24} /></span>
          <div className="svc-outcome-copy">
            <span>Uzgodniona cena</span>
            <strong>{formatPrice(current)}</strong>
            <p>To porozumienie cenowe, nie umowa sprzedaży. Oględziny, dokumenty i płatność ustalacie bezpośrednio.</p>
          </div>
          <div className="svc-outcome-contact">
            <span>Kontakt: {otherParty.display_name}</span>
            {phoneHref ? (
              <a href={phoneHref} className="btn btn-primary btn-sm"><Phone size={14} /> {otherParty.phone}</a>
            ) : (
              <span className="svc-muted">Telefon nie został podany</span>
            )}
            <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`} className="btn btn-outline btn-sm">
              <MessageCircle size={14} /> Napisz wiadomość
            </Link>
          </div>
        </div>
      ) : null}

      <div className="svc-detail">
        <div className="svc-detail-main">
          <div className="svc-figures">
            <div>
              <span>Cena w ogłoszeniu</span>
              <strong>{formatPrice(listing.price)}</strong>
            </div>
            <div className="is-primary">
              <span>{isAccepted ? "Uzgodniona cena" : "Aktualna propozycja"}</span>
              <strong>{formatPrice(current)}</strong>
            </div>
            <div>
              <span>Różnica</span>
              <strong className={diff === 0 ? "" : (diff < 0) === iAmSeller ? "is-down" : "is-up"}>
                {diff === 0 ? "0 zł" : `${diff > 0 ? "+" : "−"}${formatPrice(Math.abs(diff))}`}
              </strong>
              {diff !== 0 ? <small>{diffPct > 0 ? "+" : "−"}{Math.abs(diffPct)}%</small> : null}
            </div>
          </div>

          {isActive || negotiation.status === "accepted" ? (
            <ServiceSection
              title={actionTitle}
              description={actionDescription}
              className={canRespond ? "svc-card-action" : ""}
            >
              <DealActions
                negotiationId={negotiation.id}
                status={negotiation.status}
                userId={user.id}
                latestPending={latestPending ? { ...latestPending } : null}
                listingPrice={listing.price}
              />
            </ServiceSection>
          ) : null}

          <ServiceSection
            title="Historia negocjacji"
            description={`${offers.length} ${offers.length === 1 ? "propozycja" : offers.length < 5 ? "propozycje" : "propozycji"} · od najstarszej`}
          >
            <Timeline>
              {offers.map((offer, index) => {
                const mine = offer.sender_id === user.id;
                const status = OFFER_STATUS[offer.status] || { label: offer.status, tone: "neutral" as const };
                return (
                  <TimelineItem
                    key={offer.id}
                    mine={mine}
                    state={offer.status === "accepted" ? "accepted" : offer.status === "pending" ? "pending" : "muted"}
                    marker={offer.status === "accepted" ? <Check size={13} /> : index + 1}
                    title={mine ? "Ty" : offer.sender_name}
                    meta={`${offer.kind === "counter" ? "Kontroferta" : "Pierwsza propozycja"} · ${formatDateTime(offer.created_at)}`}
                    value={formatPrice(offer.amount)}
                    message={offer.message}
                    footer={
                      <>
                        <Badge tone={status.tone}>{status.label}</Badge>
                        {offer.status === "pending" && offer.expires_at ? (
                          <span>ważna do {formatDateTime(offer.expires_at)}</span>
                        ) : null}
                      </>
                    }
                  />
                );
              })}
            </Timeline>
          </ServiceSection>
        </div>

        <aside className="svc-detail-side">
          <ServiceSection flush>
            <Link href={`/samochody/${listing.slug}`} className="svc-vehicle">
              <VehicleThumb src={listing.primary_image} />
              <div>
                <strong>{listing.brand} {listing.model}</strong>
                <span>{listing.year} · {listing.location_city}</span>
                <span className="svc-vehicle-id">Nr {listing.public_id}</span>
              </div>
            </Link>
            <div className="svc-card-body">
              <KeyValueList
                rows={[
                  { label: "Twoja rola", value: iAmSeller ? "Sprzedający" : "Kupujący" },
                  { label: "Druga strona", value: otherParty.display_name },
                  { label: "Ostatnia aktywność", value: formatRelative(negotiation.updated_at) },
                  isActive && { label: "Termin ważności", value: formatDateTime(negotiation.expires_at) },
                ]}
              />
              <div className="svc-side-actions">
                <Link href={`/panel/wiadomosci/${negotiation.conversation_id}`} className="btn btn-outline btn-sm btn-block">
                  <MessageCircle size={14} /> Otwórz rozmowę
                </Link>
                {isAccepted && phoneHref ? (
                  <a href={phoneHref} className="btn btn-primary btn-sm btn-block">
                    <Phone size={14} /> Zadzwoń
                  </a>
                ) : null}
              </div>
            </div>
          </ServiceSection>

          <div className="svc-rules">
            <h3><ShieldCheck size={16} /> Zasady Brykado Deal</h3>
            <ul>
              <li>Akceptacja ceny nie jest umową sprzedaży i nie przenosi własności.</li>
              <li>Propozycje wygasają po ustalonym czasie — odpowiadaj przed terminem.</li>
              <li>Nie wpłacaj zaliczki przed obejrzeniem auta i dokumentów.</li>
            </ul>
            <Link href="/bezpieczenstwo">Zasady bezpieczeństwa →</Link>
          </div>
        </aside>
      </div>
    </ServicePage>
  );
}
