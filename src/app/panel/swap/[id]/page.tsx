import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Info,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSwapDetails } from "@/lib/queries/swap";
import { SwapActions } from "@/components/panel/swap-actions";
import { Badge } from "@/components/ui/badge";
import { SwapIcon } from "@/components/ui/service-icon";
import {
  KeyValueList,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  ServiceSection,
  Timeline,
  TimelineItem,
  VehicleThumb,
} from "@/components/panel/service-ui";
import { SWAP_STATUS_LABELS, BODY_LABEL } from "@/lib/constants";
import { SWAP_TONE } from "@/lib/status";
import { formatDateTime, formatMileage, formatPrice, formatRelative } from "@/lib/format";
import { safeJsonParse } from "@/lib/db/helpers";

export const metadata: Metadata = {
  title: "Propozycja zamiany",
  robots: { index: false, follow: false },
};

function swapTone(status: string) {
  return status === "viewed" ? "swap" : SWAP_TONE[status] || "neutral";
}

export default async function SwapDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ wyslano?: string }>;
}) {
  const user = await requireUser("/panel/swap");
  const { id } = await params;
  const query = await searchParams;
  const proposalId = Number(id);
  if (!Number.isInteger(proposalId)) notFound();
  const details = getSwapDetails(proposalId, user.id, { markViewed: true });
  if (!details) notFound();
  const { proposal, initiatorListing, receiverListing, counteroffers } = details;
  const iAmInitiator = proposal.initiator_id === user.id;
  const otherName = (iAmInitiator ? proposal.receiver_name : proposal.initiator_name) || "Druga strona";
  const otherPhone = iAmInitiator ? receiverListing.seller_phone : initiatorListing.seller_phone;
  const lastCounter = counteroffers[counteroffers.length - 1];
  const lastActorId = lastCounter?.sender_id ?? proposal.initiator_id;
  const isOpen = ["sent", "viewed", "countered"].includes(proposal.status);
  const isAccepted = ["accepted", "completed"].includes(proposal.status);
  const canRespond = isOpen && lastActorId !== user.id;
  const myListing = iAmInitiator ? initiatorListing : receiverListing;
  const otherListing = iAmInitiator ? receiverListing : initiatorListing;
  const nameFor = (direction: string | null | undefined) =>
    direction === "initiator_pays"
      ? iAmInitiator ? "Ty" : proposal.initiator_name
      : iAmInitiator ? proposal.receiver_name : "Ty";
  const cashLine = (direction: string | null | undefined, amount: number | null | undefined) =>
    direction === "none" || !amount
      ? "Bez dopłaty"
      : `${nameFor(direction)} ${nameFor(direction) === "Ty" ? "dopłacasz" : "dopłaca"} ${formatPrice(amount)}`;
  const iPay =
    (proposal.cash_direction === "initiator_pays" && iAmInitiator) ||
    (proposal.cash_direction === "receiver_pays" && !iAmInitiator);
  const statusLabel = SWAP_STATUS_LABELS[proposal.status] || proposal.status;
  const phoneHref = otherPhone ? `tel:${otherPhone.replace(/\s/g, "")}` : null;

  const actionTitle = proposal.status === "accepted"
    ? "Warunki zaakceptowane"
    : canRespond ? "Twoja odpowiedź" : "Czekasz na drugą stronę";
  const actionDescription = proposal.status === "accepted"
    ? "Umówcie oględziny obu aut i formalności. Po zamianie oznacz proces jako zakończony."
    : canRespond
      ? `${otherName} proponuje ${proposal.cash_direction === "none" || !proposal.cash_amount ? "zamianę bez dopłaty" : iPay ? `Twoją dopłatę ${formatPrice(proposal.cash_amount)}` : `dopłatę ${formatPrice(proposal.cash_amount)} dla Ciebie`}. Zaakceptuj, odrzuć albo zmień dopłatę.`
      : "Twoje warunki są zapisane. Dostaniesz powiadomienie o odpowiedzi.";

  const carCard = (listing: typeof initiatorListing, label: string) => {
    const body = listing.body_type ? BODY_LABEL[listing.body_type] : null;
    return (
      <Link href={`/samochody/${listing.slug}`} className="svc-compare-car">
        <VehicleThumb src={listing.primary_image} fallback={<SwapIcon size={22} />} />
        <div>
          <span>{label}</span>
          <strong>{listing.brand} {listing.model}</strong>
          <small>{listing.year}{body ? ` · ${body}` : ""} · {formatMileage(listing.mileage)}</small>
          <em>{formatPrice(listing.price)}</em>
        </div>
      </Link>
    );
  };

  return (
    <ServicePage tone="swap">
      <ServiceHeader
        back={{ href: "/panel/swap", label: "Wszystkie zamiany" }}
        eyebrow={`Brykado Swap · propozycja #${proposal.id}`}
        title={<>{myListing.brand} {myListing.model} <span className="svc-title-sep">↔</span> {otherListing.brand} {otherListing.model}</>}
        meta={
          <>
            <Badge tone={canRespond ? "warning" : swapTone(proposal.status)}>
              {canRespond ? "Czeka na Twoją odpowiedź" : statusLabel}
            </Badge>
            <span>{iAmInitiator ? "Wysłana przez Ciebie" : "Otrzymana"} · {otherName}</span>
            <span><Clock3 size={12} /> {formatRelative(proposal.updated_at)}</span>
          </>
        }
        actions={
          <>
            <Link href={`/panel/wiadomosci/${proposal.conversation_id}`} className="btn btn-outline">
              <MessageCircle size={15} /> Wiadomości
            </Link>
            <Link href={`/samochody/${otherListing.slug}`} className="btn btn-ghost">
              <ExternalLink size={15} /> Auto drugiej strony
            </Link>
          </>
        }
      />

      {query.wyslano === "1" ? (
        <ServiceNotice tone="success" icon={<Check size={16} />}>
          Propozycja zamiany została wysłana. Druga strona może ją przyjąć, odrzucić lub zaproponować inną dopłatę.
        </ServiceNotice>
      ) : null}

      {["rejected", "cancelled", "expired"].includes(proposal.status) ? (
        <ServiceNotice
          tone={proposal.status === "rejected" ? "danger" : "neutral"}
          icon={proposal.status === "rejected" ? <X size={16} /> : <Info size={16} />}
          action={{ href: "/panel/swap/dopasowania", label: "Inne dopasowania" }}
        >
          {proposal.status === "rejected"
            ? "Propozycja została odrzucona."
            : proposal.status === "cancelled" ? "Ta propozycja została anulowana." : "Ta propozycja wygasła."}
        </ServiceNotice>
      ) : null}

      {isAccepted ? (
        <div className="svc-outcome">
          <span className="svc-outcome-icon"><CheckCircle2 size={24} /></span>
          <div className="svc-outcome-copy">
            <span>{proposal.status === "completed" ? "Zamiana zakończona" : "Uzgodnione warunki"}</span>
            <strong>{cashLine(proposal.cash_direction, proposal.cash_amount)}</strong>
            <p>
              {proposal.status === "completed"
                ? "Proces oznaczono jako zakończony. Platforma nie brała udziału w przeniesieniu własności."
                : "To porozumienie do dalszych rozmów, nie umowa zamiany. Dopłatę rozliczacie samodzielnie."}
            </p>
          </div>
          {proposal.status !== "completed" ? (
            <div className="svc-outcome-contact">
              <span>Kontakt: {otherName}</span>
              {phoneHref ? (
                <a href={phoneHref} className="btn btn-primary btn-sm"><Phone size={14} /> {otherPhone}</a>
              ) : (
                <span className="svc-muted">Telefon nie został podany</span>
              )}
              <Link href={`/panel/wiadomosci/${proposal.conversation_id}`} className="btn btn-outline btn-sm">
                <MessageCircle size={14} /> Napisz wiadomość
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="svc-detail">
        <div className="svc-detail-main">
          <div className="svc-compare">
            {carCard(myListing, "Oddajesz")}
            <div className="svc-compare-mid">
              <span className="svc-compare-icon"><ArrowLeftRight size={18} /></span>
            </div>
            {carCard(otherListing, `Otrzymujesz · ${otherName}`)}
            <div className={`svc-compare-cash${iPay ? " is-out" : proposal.cash_direction === "none" ? "" : " is-in"}`}>
              <Wallet size={17} />
              <div>
                <span>Proponowana dopłata</span>
                <strong>
                  {proposal.cash_direction === "none" || !proposal.cash_amount
                    ? "Bez dopłaty"
                    : iPay ? `Dopłacasz ${formatPrice(proposal.cash_amount)}` : `Otrzymujesz ${formatPrice(proposal.cash_amount)}`}
                </strong>
              </div>
              <small>
                Różnica cen ofertowych: {formatPrice(Math.abs(otherListing.price - myListing.price))}
                {otherListing.price !== myListing.price
                  ? otherListing.price > myListing.price ? " na korzyść auta drugiej strony" : " na korzyść Twojego auta"
                  : ""}
              </small>
            </div>
          </div>

          {isOpen || proposal.status === "accepted" ? (
            <ServiceSection title={actionTitle} description={actionDescription} className={canRespond ? "svc-card-action" : ""}>
              <SwapActions
                proposalId={proposal.id}
                status={proposal.status}
                userId={user.id}
                lastActorId={lastActorId}
                currentCash={proposal.cash_amount}
                currentDirection={proposal.cash_direction}
                iAmInitiator={iAmInitiator}
                otherName={otherName}
              />
            </ServiceSection>
          ) : null}

          <ServiceSection title="Historia warunków" description="Każda zmiana dopłaty zostaje zapisana">
            <Timeline>
              <TimelineItem
                mine={iAmInitiator}
                marker={1}
                title={iAmInitiator ? "Ty" : proposal.initiator_name}
                meta={`Pierwsza propozycja · ${formatDateTime(proposal.created_at)}`}
                value={cashLine(proposal.initial_cash_direction, proposal.initial_cash_amount)}
                message={proposal.message}
                state={counteroffers.length ? "muted" : isOpen ? "pending" : undefined}
              />
              {counteroffers.map((counter, index) => (
                <TimelineItem
                  key={counter.id}
                  mine={counter.sender_id === user.id}
                  marker={index + 2}
                  title={counter.sender_id === user.id ? "Ty" : counter.sender_name}
                  meta={`Nowe warunki · ${formatDateTime(counter.created_at)}`}
                  value={cashLine(counter.cash_direction, counter.cash_amount)}
                  message={counter.message}
                  state={index === counteroffers.length - 1 && isOpen ? "pending" : "muted"}
                />
              ))}
            </Timeline>
          </ServiceSection>
        </div>

        <aside className="svc-detail-side">
          <ServiceSection title="Szczegóły">
            <KeyValueList
              rows={[
                { label: "Twoja rola", value: iAmInitiator ? "Proponujący" : "Odbiorca" },
                { label: "Druga strona", value: otherName },
                { label: "Utworzono", value: formatDateTime(proposal.created_at) },
                { label: "Ostatnia zmiana", value: formatRelative(proposal.updated_at) },
              ]}
            />
            <div className="svc-side-actions">
              <Link href={`/panel/wiadomosci/${proposal.conversation_id}`} className="btn btn-outline btn-sm btn-block">
                <MessageCircle size={14} /> Otwórz rozmowę
              </Link>
            </div>
          </ServiceSection>

          {details.initiatorPref || details.receiverPref ? (
            <ServiceSection title="Czego szukają strony">
              <div className="svc-prefs">
                {[
                  { pref: details.initiatorPref, name: iAmInitiator ? "Ty" : proposal.initiator_name },
                  { pref: details.receiverPref, name: iAmInitiator ? proposal.receiver_name : "Ty" },
                ].map(({ pref, name }) =>
                  pref ? (
                    <div key={name} className="svc-pref">
                      <strong>{name}</strong>
                      <KeyValueList
                        rows={[
                          {
                            label: "Marki",
                            value: safeJsonParse<string[]>(pref.interested_brands, []).join(", ") || (pref.open_to_any === 1 ? "dowolne" : "—"),
                          },
                          {
                            label: "Nadwozia",
                            value: safeJsonParse<string[]>(pref.body_types, []).map((item) => BODY_LABEL[item] || item).join(", ") || "dowolne",
                          },
                          {
                            label: "Budżet",
                            value: pref.target_value_min || pref.target_value_max
                              ? `${pref.target_value_min ? formatPrice(pref.target_value_min) : "—"} – ${pref.target_value_max ? formatPrice(pref.target_value_max) : "—"}`
                              : "bez limitu",
                          },
                        ]}
                      />
                    </div>
                  ) : null,
                )}
              </div>
            </ServiceSection>
          ) : null}

          <div className="svc-rules">
            <h3><ShieldCheck size={16} /> Zamiana poza platformą</h3>
            <ul>
              <li>Akceptacja nie przenosi własności i nie jest umową zamiany.</li>
              <li>Obejrzyj auto i dokumenty przed podpisaniem umowy.</li>
              <li>Dopłatę rozliczacie samodzielnie — ostrożnie z przelewami.</li>
            </ul>
            <Link href="/bezpieczenstwo">Zasady bezpieczeństwa →</Link>
          </div>
        </aside>
      </div>
    </ServicePage>
  );
}
