import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CarFront, CheckCircle2, MessageCircle, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getConversationsForUser } from "@/lib/queries/messages";
import { getDealsForUser } from "@/lib/queries/deal";
import { getSwapProposalsForUser } from "@/lib/queries/swap";
import { getUserStats } from "@/lib/queries/user";
import { getProofOverview } from "@/lib/queries/proof";
import { Badge } from "@/components/ui/badge";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";
import { SERVICE_ART } from "@/components/panel/service-ui";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice, formatRelative, pluralize, truncate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mój panel",
  robots: { index: false, follow: false },
};

interface AttentionItem {
  key: string;
  title: string;
  context: string;
  detail: string;
  href: string;
  action: string;
  icon: ReactNode;
  tone?: "deal" | "proof" | "swap" | "message";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ witaj?: string }>;
}) {
  const user = await requireUser("/panel");
  const params = await searchParams;
  const stats = getUserStats(user.id);
  const listings = getUserListings(user.id);
  const conversations = getConversationsForUser(user.id);
  const deals = getDealsForUser(user.id, "all");
  const swaps = getSwapProposalsForUser(user.id);

  const activeListings = listings.filter((listing) => listing.status === "active");
  const activeDeals = deals.filter((deal) => ["sent", "viewed", "countered"].includes(deal.status));
  const dealsAwaiting = activeDeals.filter((deal) => deal.last_actor_id !== user.id);
  const incomingSwaps = swaps.filter(
    (proposal) =>
      proposal.receiver_id === user.id &&
      ["sent", "viewed", "countered"].includes(proposal.status) &&
      proposal.last_actor_id !== user.id,
  );
  const unreadConversations = conversations.filter((conversation) => conversation.unread_count);
  const incompleteListings = listings.filter(
    (listing) =>
      listing.status === "draft" ||
      (listing.status === "active" &&
        (!listing.primary_image || !listing.description || listing.description.trim().length < 30)),
  );
  const proofRows = listings
    .filter((listing) => listing.status !== "removed")
    .map((listing) => ({ listing, proof: getProofOverview(listing.id, { includePrivate: true }) }))
    .filter(
      (row) =>
        row.proof &&
        row.proof.completeness > 0 &&
        row.proof.completeness < 100 &&
        row.proof.media.length + row.proof.documents.length > 0,
    );
  const recentListings = listings.slice(0, 4);

  const attention: AttentionItem[] = [];

  for (const deal of dealsAwaiting.slice(0, 3)) {
    const iAmSeller = deal.seller_id === user.id;
    attention.push({
      key: `deal-${deal.id}`,
      title: deal.status === "countered"
        ? `Odpowiedz na kontrofertę: ${deal.other_user_name}`
        : `Odpowiedz ${iAmSeller ? "kupującemu" : "sprzedającemu"}: ${deal.other_user_name}`,
      context: `${deal.listing_brand} ${deal.listing_model} · ${formatPrice(deal.current_offer_amount)}`,
      detail: `${iAmSeller ? "Kupujący" : "Sprzedający"} czeka · ${formatRelative(deal.updated_at)}`,
      href: `/panel/deal/${deal.id}`,
      action: "Odpowiedz",
      icon: <DealIcon size={18} />,
      tone: "deal",
    });
  }

  for (const proposal of incomingSwaps.slice(0, 2)) {
    const cashText =
      proposal.cash_direction === "none"
        ? "Bez dopłaty"
        : proposal.cash_direction === "initiator_pays"
          ? `${proposal.initiator_name} dopłaca ${formatPrice(proposal.cash_amount)}`
          : `${proposal.receiver_name} dopłaca ${formatPrice(proposal.cash_amount)}`;
    attention.push({
      key: `swap-${proposal.id}`,
      title: `Odpowiedz na propozycję zamiany: ${proposal.initiator_name}`,
      context: `${proposal.initiator_brand} ${proposal.initiator_model} ↔ ${proposal.receiver_brand} ${proposal.receiver_model}`,
      detail: `${cashText} · ${formatRelative(proposal.updated_at)}`,
      href: `/panel/swap/${proposal.id}`,
      action: "Otwórz",
      icon: <SwapIcon size={18} />,
      tone: "swap",
    });
  }

  for (const conversation of unreadConversations.slice(0, 2)) {
    attention.push({
      key: `message-${conversation.id}`,
      title: "Odpowiedz na wiadomość",
      context: `${conversation.other_user_name || "Użytkownik"} · ${conversation.listing_brand} ${conversation.listing_model}`,
      detail: `${truncate(conversation.last_message || "Brak wiadomości", 80)} · ${conversation.last_message_at ? formatRelative(conversation.last_message_at) : ""}`,
      href: `/panel/wiadomosci/${conversation.id}`,
      action: "Odpowiedz",
      icon: <MessageCircle size={18} />,
      tone: "message",
    });
  }

  for (const listing of incompleteListings.slice(0, 2)) {
    const missingImage = !listing.primary_image;
    const missingDescription = !listing.description || listing.description.trim().length < 30;
    attention.push({
      key: `listing-${listing.id}`,
      title: listing.status === "draft"
        ? `Dokończ wersję roboczą: ${listing.brand} ${listing.model}`
        : `Uzupełnij: ${listing.brand} ${listing.model}`,
      context: `${listing.year} · ${listing.location_city}`,
      detail: missingImage ? "Brak zdjęcia głównego" : missingDescription ? "Opis ma mniej niż 30 znaków" : "Sprawdź dane przed publikacją",
      href: `/panel/ogloszenia/${listing.id}/edytuj`,
      action: "Edytuj",
      icon: <CarFront size={18} />,
    });
  }

  for (const row of proofRows.slice(0, 2)) {
    const materialCount = (row.proof?.media.length || 0) + (row.proof?.documents.length || 0);
    attention.push({
      key: `proof-${row.listing.id}`,
      title: `Dokończ zdjęcia: ${row.listing.brand} ${row.listing.model}`,
      context: `${row.listing.year} · ${row.listing.location_city}`,
      detail: `${materialCount} ${pluralize(materialCount, "materiał", "materiały", "materiałów")} w dokumentacji`,
      href: `/panel/proof/${row.listing.id}`,
      action: "Dodaj",
      icon: <ProofIcon size={18} />,
      tone: "proof",
    });
  }

  const visibleAttention = attention.slice(0, 7);
  const taskLead = visibleAttention.length
    ? `Masz ${visibleAttention.length} ${pluralize(visibleAttention.length, "rzecz", "rzeczy", "rzeczy")} do zrobienia.`
    : "Nie masz nic do zrobienia. Możesz dodać ogłoszenie albo przejrzeć katalog.";
  const statItems = [
    { label: pluralize(stats.active_listings, "aktywne ogłoszenie", "aktywne ogłoszenia", "aktywnych ogłoszeń"), value: stats.active_listings, href: "/panel/ogloszenia?status=active", icon: <CarFront size={17} />, tone: "car" },
    { label: pluralize(stats.unread_messages, "nieprzeczytana wiadomość", "nieprzeczytane wiadomości", "nieprzeczytanych wiadomości"), value: stats.unread_messages, href: "/panel/wiadomosci", icon: <MessageCircle size={17} />, tone: "message" },
    { label: pluralize(dealsAwaiting.length, "negocjacja do odpowiedzi", "negocjacje do odpowiedzi", "negocjacji do odpowiedzi"), value: dealsAwaiting.length, href: "/panel/deal?zakladka=incoming", icon: <DealIcon size={17} />, tone: "deal" },
    { label: pluralize(incomingSwaps.length, "zamiana do odpowiedzi", "zamiany do odpowiedzi", "zamian do odpowiedzi"), value: incomingSwaps.length, href: "/panel/swap?zakladka=incoming", icon: <SwapIcon size={17} />, tone: "swap" },
  ];
  const dealStatus = dealsAwaiting.length
    ? `${dealsAwaiting.length} do odpowiedzi`
    : activeDeals.length
      ? `${activeDeals.length} aktywnych negocjacji`
      : "Brak nowych negocjacji";
  const swapStatus = incomingSwaps.length
    ? `${incomingSwaps.length} nowych propozycji`
    : "Brak nowych propozycji";
  const proofStatus = proofRows.length
    ? `${proofRows.length} do uzupełnienia`
    : "Brak otwartych dokumentacji";

  return (
    <>
      {params.witaj === "1" ? (
        <div className="alert alert-success panel-alert">
          <CheckCircle2 size={17} /> Konto zostało utworzone. Możesz bezpłatnie wystawić pierwszy samochód.
        </div>
      ) : null}

      <section className="pv2-today">
        <div className="pv2-today-head">
          <div>
            <span className="pv3-eyebrow">Cześć, {user.display_name.split(" ")[0]}</span>
            <h1>Do zrobienia</h1>
            <p>{taskLead}</p>
          </div>
          <div className="pv2-today-actions">
            <Link href="/wystaw" className="btn btn-primary"><Plus size={16} /> Dodaj pojazd</Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline">Moje ogłoszenia <ArrowRight size={15} /></Link>
          </div>
        </div>
        <div className="pv2-stats">
          {statItems.map((item) => (
            <Link href={item.href} className={`pv2-stat pv3-stat tone-${item.tone}`} key={item.label}>
              <span className="pv3-stat-icon">{item.icon}</span>
              <span className="pv3-stat-copy">
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="pv2-tasks" aria-labelledby="pv2-tasks-title">
        <div className="pv2-section-head">
          <div>
            <h2 id="pv2-tasks-title">Dzisiaj</h2>
            <p>{visibleAttention.length ? "Zacznij od pierwszej pozycji." : "Gdy coś się pojawi, będzie tutaj."}</p>
          </div>
        </div>
        {visibleAttention.length ? (
          <div className="pv2-task-list">
            {visibleAttention.map((item) => (
              <div className="pv2-task" key={item.key}>
                <span className={`pv2-task-icon${item.tone ? ` tone-${item.tone}` : ""}`}>{item.icon}</span>
                <div className="pv2-task-copy">
                  <strong>{item.title}</strong>
                  <span>{item.context}</span>
                  <small>{item.detail}</small>
                </div>
                <Link href={item.href} className="pv2-task-action">{item.action} <ArrowRight size={13} /></Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="pv2-empty-ok">
            <CheckCircle2 size={18} />
            <div>
              <strong>Wszystko na bieżąco</strong>
              <span>Gdy przyjdzie oferta, wiadomość albo propozycja zamiany, zobaczysz ją tutaj.</span>
            </div>
          </div>
        )}
      </section>

      <section className="pv3-services" aria-labelledby="pv3-services-title">
        <div className="pv2-section-head">
          <div>
            <h2 id="pv3-services-title">Systemy Brykado</h2>
            <p>Negocjacje, zamiany i dokumentacja w jednym miejscu.</p>
          </div>
        </div>
        <div className="pv3-service-grid">
          <Link href="/panel/deal" className="pv3-service-card has-badge tone-deal">
            <img src={SERVICE_ART.deal.badge} alt="" width={64} height={64} className="pv3-service-badge" />
            <div className="pv3-service-copy">
              <strong>Brykado Deal</strong>
              <span>Negocjuj cenę i odpowiadaj na kontroferty.</span>
            </div>
            <span className={`pv3-service-status${dealsAwaiting.length ? " has-alert" : ""}`}>{dealStatus}</span>
            <ArrowRight size={16} className="pv3-service-arrow" />
          </Link>
          <Link href="/panel/swap" className="pv3-service-card has-badge tone-swap">
            <img src={SERVICE_ART.swap.badge} alt="" width={64} height={64} className="pv3-service-badge" />
            <div className="pv3-service-copy">
              <strong>Brykado Swap</strong>
              <span>Zarządzaj propozycjami zamiany i dopłatami.</span>
            </div>
            <span className={`pv3-service-status${incomingSwaps.length ? " has-alert" : ""}`}>{swapStatus}</span>
            <ArrowRight size={16} className="pv3-service-arrow" />
          </Link>
          <Link href="/panel/proof" className="pv3-service-card has-badge tone-proof">
            <img src={SERVICE_ART.proof.badge} alt="" width={64} height={64} className="pv3-service-badge" />
            <div className="pv3-service-copy">
              <strong>Brykado Proof</strong>
              <span>Uzupełniaj zdjęcia, dokumenty i zgłoszone wady.</span>
            </div>
            <span className={`pv3-service-status${proofRows.length ? " has-alert" : ""}`}>{proofStatus}</span>
            <ArrowRight size={16} className="pv3-service-arrow" />
          </Link>
        </div>
      </section>

      <section className="pv2-lower" aria-labelledby="pv2-cars-title">
        <div className="pv2-section-head">
          <div>
            <h2 id="pv2-cars-title">Moje pojazdy</h2>
            <p>{activeListings.length} {pluralize(activeListings.length, "aktywny", "aktywne", "aktywnych")} z {listings.length}</p>
          </div>
          <Link href="/panel/ogloszenia" className="link-arrow">Zarządzaj <ArrowRight size={13} /></Link>
        </div>
        {recentListings.length ? (
          <div className="dashboard-car-list">
            {recentListings.map((listing) => {
              const status = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
              return (
                <Link
                  key={listing.id}
                  href={listing.status === "active" ? `/samochody/${listing.slug}` : `/panel/ogloszenia/${listing.id}/edytuj`}
                  className="dashboard-car-row"
                >
                  {listing.primary_image ? (
                    <img src={listing.primary_image} alt="" className="dashboard-car-thumb" />
                  ) : (
                    <span className="dashboard-car-thumb dashboard-car-thumb-empty"><CarFront size={17} /></span>
                  )}
                  <span className="dashboard-car-main">
                    <strong>{listing.brand} {listing.model}</strong>
                    <span>{listing.year} · {listing.location_city}</span>
                    <small><Badge tone={status.tone}>{status.label}</Badge></small>
                  </span>
                  <span className="dashboard-car-side">
                    <strong>{formatPrice(listing.price)}</strong>
                    <span>{listing.views} {pluralize(listing.views, "wyświetlenie", "wyświetlenia", "wyświetleń")}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="pv2-empty-ok">
            <CarFront size={18} />
            <div>
              <strong>Nie masz jeszcze ogłoszeń</strong>
              <span>Dodaj pierwsze auto. Możesz zapisać wersję roboczą i wrócić do niej później.</span>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
