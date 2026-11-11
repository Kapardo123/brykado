import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  ExternalLink,
  Info,
  MessageCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSwapDetails } from "@/lib/queries/swap";
import { SwapActions } from "@/components/panel/swap-actions";
import { Badge } from "@/components/ui/badge";
import { SWAP_STATUS_LABELS, BODY_LABEL } from "@/lib/constants";
import { SWAP_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative } from "@/lib/format";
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
  const otherName = iAmInitiator ? proposal.receiver_name : proposal.initiator_name;
  const otherPhone = iAmInitiator ? receiverListing.seller_phone : initiatorListing.seller_phone;
  const lastCounter = counteroffers[counteroffers.length - 1];
  const lastActorId = lastCounter?.sender_id ?? proposal.initiator_id;
  const isAccepted = ["accepted", "completed"].includes(proposal.status);
  const cashLabel =
    proposal.cash_direction === "none"
      ? "Bez dopłaty"
      : proposal.cash_direction === "initiator_pays"
        ? `${proposal.initiator_name} dopłaca ${formatPrice(proposal.cash_amount)}`
        : `${proposal.receiver_name} dopłaca ${formatPrice(proposal.cash_amount)}`;
  const bodyA = initiatorListing.body_type ? BODY_LABEL[initiatorListing.body_type] : null;
  const bodyB = receiverListing.body_type ? BODY_LABEL[receiverListing.body_type] : null;

  return (
    <>
      <div className="panel-page-head">
        <div>
          <div className="cluster">
            <Badge tone={swapTone(proposal.status)}>{SWAP_STATUS_LABELS[proposal.status] || proposal.status}</Badge>
            <span className="tiny muted">Propozycja #{proposal.id}</span>
            <span className="tiny muted">{formatRelative(proposal.updated_at)}</span>
          </div>
          <h1>Zamiana: {initiatorListing.brand} {initiatorListing.model} ↔ {receiverListing.brand} {receiverListing.model}</h1>
          <p>
            {iAmInitiator ? "Twoja propozycja" : "Otrzymana propozycja"} · rozmówca: {otherName}
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href={`/panel/wiadomosci/${proposal.conversation_id}`} className="btn btn-outline">
            <MessageCircle size={14} /> Wiadomości
          </Link>
        </div>
      </div>

      {query.wyslano === "1" ? (
        <div className="alert alert-success panel-alert">
          Propozycja zamiany została wysłana. Druga strona może ją zaakceptować, odrzucić lub zaproponować inne warunki.
        </div>
      ) : null}

      {isAccepted ? (
        <div className="deal-agreement">
          <div className="deal-agreement-icon"><ArrowLeftRight size={24} /></div>
          <div>
            <span className="section-index">Propozycja zaakceptowana do rozmów</span>
            <h2>{cashLabel}</h2>
            <p>
              Strony mogą kontynuować rozmowę i ustalić szczegóły. To nie jest umowa
              zamiany ani przeniesienie własności pojazdów. Platforma nie rozlicza dopłaty.
            </p>
            {proposal.status !== "completed" && proposal.receiver_id === user.id && otherPhone ? (
              <div className="deal-contact-box">
                <div>
                  <span>Kontakt do drugiej strony</span>
                  <strong>{otherName}</strong>
                  <a href={`tel:${otherPhone.replace(/\s/g, "")}`}>{otherPhone}</a>
                </div>
                <div>
                  <span>Otwórz rozmowę</span>
                  <Link href={`/panel/wiadomosci/${proposal.conversation_id}`}>Przejdź do wiadomości</Link>
                </div>
              </div>
            ) : otherPhone ? (
              <div className="deal-contact-box">
                <div>
                  <span>Kontakt do drugiej strony</span>
                  <strong>{otherName}</strong>
                  <a href={`tel:${otherPhone.replace(/\s/g, "")}`}>{otherPhone}</a>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {["rejected", "cancelled", "expired", "completed"].includes(proposal.status) ? (
        <div className="alert alert-info panel-alert">
          <Info size={16} />
          <span>
            {proposal.status === "completed"
              ? "Proces zamiany został oznaczony jako zakończony. Platforma nie brała udziału w przeniesieniu własności."
              : proposal.status === "rejected"
                ? "Propozycja została odrzucona. Wciąż możesz sprawdzić inne dopasowania lub napisać w wiadomościach."
                : proposal.status === "cancelled"
                  ? "Ta propozycja została anulowana."
                  : "Ta propozycja wygasła."}
          </span>
        </div>
      ) : null}

      <div className="swap-detail-layout">
        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Proponowane warunki</h2><p>Zestawienie obu samochodów i dopłaty</p></div>
              <Badge tone={swapTone(proposal.status)}>{SWAP_STATUS_LABELS[proposal.status] || proposal.status}</Badge>
            </div>
            <div className="swap-detail-cars">
              <Link href={`/samochody/${initiatorListing.slug}`} className="swap-detail-car">
                {initiatorListing.primary_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={initiatorListing.primary_image} alt="" />
                ) : null}
                <div className="swap-detail-car-body">
                  <span className="tiny muted">{iAmInitiator ? "Twój samochód" : `Inicjator · ${proposal.initiator_name}`}</span>
                  <strong>{initiatorListing.brand} {initiatorListing.model}</strong>
                  <span>{initiatorListing.year}{bodyA ? ` · ${bodyA}` : ""} · {initiatorListing.mileage.toLocaleString("pl-PL")} km</span>
                  <strong className="swap-compare-price">{formatPrice(initiatorListing.price)}</strong>
                </div>
              </Link>
              <div className="swap-detail-connector">
                <ArrowLeftRight size={20} />
                <span>{cashLabel}</span>
              </div>
              <Link href={`/samochody/${receiverListing.slug}`} className="swap-detail-car">
                {receiverListing.primary_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={receiverListing.primary_image} alt="" />
                ) : null}
                <div className="swap-detail-car-body">
                  <span className="tiny muted">{iAmInitiator ? `Odbiorca · ${proposal.receiver_name}` : "Twój samochód"}</span>
                  <strong>{receiverListing.brand} {receiverListing.model}</strong>
                  <span>{receiverListing.year}{bodyB ? ` · ${bodyB}` : ""} · {receiverListing.mileage.toLocaleString("pl-PL")} km</span>
                  <strong className="swap-compare-price">{formatPrice(receiverListing.price)}</strong>
                </div>
              </Link>
            </div>
            <div className="panel-card-body" style={{ borderTop: "1px solid var(--border)" }}>
              <div className="swap-cash-summary">
                <Wallet size={18} />
                <div>
                  <span>Proponowana dopłata</span>
                  <strong>{proposal.cash_amount === 0 ? "Brak dopłaty" : formatPrice(proposal.cash_amount)}</strong>
                  <small>{proposal.cash_direction === "initiator_pays" ? `Płaci ${proposal.initiator_name}` : proposal.cash_direction === "receiver_pays" ? `Płaci ${proposal.receiver_name}` : "Strony nie proponują dopłaty"}</small>
                </div>
              </div>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Historia propozycji</h2><p>Warunki mogą być zmieniane przez obie strony</p></div>
            </div>
            <div className="deal-timeline">
              <div className={`deal-offer${proposal.initiator_id === user.id ? " mine" : ""}`}>
                <div className="deal-offer-marker">1</div>
                <div className="deal-offer-body">
                  <div className="deal-offer-head">
                    <div>
                      <strong>{proposal.initiator_name} rozpoczął propozycję</strong>
                      <span>Pierwsze warunki · {formatDateTime(proposal.created_at)}</span>
                    </div>
                    <strong className="deal-offer-amount">{formatPrice(proposal.initial_cash_amount)}</strong>
                  </div>
                  {proposal.message ? <p className="deal-offer-message">{proposal.message}</p> : null}
                  <Badge tone="neutral">{proposal.initial_cash_direction === "none" ? "Bez dopłaty" : "Z dopłatą"}</Badge>
                </div>
              </div>
              {counteroffers.map((counter, index) => (
                <div key={counter.id} className={`deal-offer${counter.sender_id === user.id ? " mine" : ""}`}>
                  <div className="deal-offer-marker">{index + 2}</div>
                  <div className="deal-offer-body">
                    <div className="deal-offer-head">
                      <div>
                        <strong>{counter.sender_name} zaproponował nowe warunki</strong>
                        <span>Kontrpropozycja · {formatDateTime(counter.created_at)}</span>
                      </div>
                      <strong className="deal-offer-amount">{formatPrice(counter.cash_amount)}</strong>
                    </div>
                    {counter.message ? <p className="deal-offer-message">{counter.message}</p> : null}
                    <Badge tone="warning">
                      {counter.cash_direction === "initiator_pays"
                        ? `Dopłaca ${proposal.initiator_name}`
                        : counter.cash_direction === "receiver_pays"
                          ? `Dopłaca ${proposal.receiver_name}`
                          : "Bez dopłaty"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <div className="panel-card-body" style={{ borderTop: "1px solid var(--border)" }}>
              <SwapActions
                proposalId={proposal.id}
                status={proposal.status}
                userId={user.id}
                lastActorId={lastActorId}
                currentCash={proposal.cash_amount}
                currentDirection={proposal.cash_direction}
              />
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-body">
              <div className="deal-rules">
                <ShieldCheck size={19} />
                <div>
                  <h3>Zamiana poza platformą</h3>
                  <p>
                    Akceptacja propozycji nie przenosi własności ani nie zobowiązuje
                    do zawarcia umowy. Strony samodzielnie ustalają oględziny, dokumenty,
                    sposób rozliczenia dopłaty i finalizację. Zachowaj ostrożność przy
                    przekazywaniu jakichkolwiek środków.
                  </p>
                  <Link href="/bezpieczenstwo">Zasady bezpieczeństwa</Link>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="deal-detail-side">
          <div className="panel-card">
            <div className="panel-card-body">
              <h3 style={{ fontSize: 14 }}>Informacje o propozycji</h3>
              <div className="deal-side-row"><span>Twoja rola</span><strong>{iAmInitiator ? "Inicjator" : "Odbiorca"}</strong></div>
              <div className="deal-side-row"><span>Druga strona</span><strong>{otherName}</strong></div>
              <div className="deal-side-row"><span>Utworzono</span><strong>{formatDateTime(proposal.created_at)}</strong></div>
              <div className="deal-side-row"><span>Aktualizacja</span><strong>{formatDateTime(proposal.updated_at)}</strong></div>
              <Link href={`/samochody/${iAmInitiator ? receiverListing.slug : initiatorListing.slug}`} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 12 }}>
                <ExternalLink size={14} /> Zobacz drugie ogłoszenie
              </Link>
            </div>
          </div>

          {details.initiatorPref || details.receiverPref ? (
            <div className="panel-card">
              <div className="panel-card-head"><div><h2>Preferencje stron</h2></div></div>
              <div className="panel-card-body">
                {[details.initiatorPref, details.receiverPref].map((pref, index) =>
                  pref ? (
                    <div key={index} className="swap-pref-summary">
                      <strong>{index === 0 ? proposal.initiator_name : proposal.receiver_name}</strong>
                      <span>Marki: {safeJsonParse<string[]>(pref.interested_brands, []).join(", ") || (pref.open_to_any === 1 ? "dowolne" : "—")}</span>
                      <span>Nadwozia: {safeJsonParse<string[]>(pref.body_types, []).map((item) => BODY_LABEL[item] || item).join(", ") || "dowolne"}</span>
                      <span>Budżet: {pref.target_value_min ? formatPrice(pref.target_value_min) : "brak"} – {pref.target_value_max ? formatPrice(pref.target_value_max) : "brak"}</span>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          ) : null}

          <div className="panel-card">
            <div className="panel-card-body">
              <div className="deal-deadline">
                <Info size={17} />
                <p>Dopłata jest propozycją stron. Nie jest automatyczną wyceną rynkową pojazdów.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="detail-section" style={{ marginTop: 22 }}>
        <Link href="/panel/swap" className="link-arrow">
          <ArrowRight size={14} style={{ transform: "rotate(180deg)" }} /> Wróć do centrum zamian
        </Link>
      </div>
    </>
  );
}
