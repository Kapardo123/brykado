import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  MessageCircle,
  Plus,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getConversationsForUser } from "@/lib/queries/messages";
import { getDealsForUser } from "@/lib/queries/deal";
import { getSwapProposalsForUser } from "@/lib/queries/swap";
import { getUserStats } from "@/lib/queries/user";
import { getProofOverview } from "@/lib/queries/proof";
import { Badge } from "@/components/ui/badge";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice, formatRelative, truncate } from "@/lib/format";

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
  const firstName = user.display_name.split(" ")[0];

  const activeListings = listings.filter((listing) => listing.status === "active");
  const activeDeals = deals.filter((deal) =>
    ["sent", "viewed", "countered"].includes(deal.status),
  );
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
    .map((listing) => ({
      listing,
      proof: getProofOverview(listing.id, { includePrivate: true }),
    }))
    .filter(
      (row) =>
        row.proof &&
        row.proof.completeness > 0 &&
        row.proof.completeness < 100 &&
        row.proof.media.length + row.proof.documents.length > 0,
    );
  const recentListings = listings.slice(0, 4);
  const plural = (count: number, one: string, few: string, many: string) =>
    count === 1 ? one : count >= 2 && count <= 4 ? few : many;
  const listingsWord = plural(listings.length, "ogłoszenie", "ogłoszenia", "ogłoszeń");
  const conversationsWord = plural(conversations.length, "rozmowa", "rozmowy", "rozmów");
  const activeDealsWord = plural(activeDeals.length, "aktywna negocjacja", "aktywne negocjacje", "aktywnych negocjacji");
  const swapsWord = plural(swaps.length, "propozycja", "propozycje", "propozycji");
  const activeListingsWord = plural(activeListings.length, "aktywny", "aktywne", "aktywnych");

  const attention: AttentionItem[] = [];

  for (const deal of dealsAwaiting.slice(0, 3)) {
    const iAmSeller = deal.seller_id === user.id;
    attention.push({
      key: `deal-${deal.id}`,
      title: deal.status === "countered" ? "Nowa kontroferta Deal" : iAmSeller ? "Nowa propozycja Deal" : "Odpowiedź w negocjacji",
      context: `${deal.listing_brand} ${deal.listing_model} · ${formatPrice(deal.current_offer_amount)}`,
      detail: `${iAmSeller ? "Kupujący" : "Sprzedający"}: ${deal.other_user_name} · ${formatRelative(deal.updated_at)}`,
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
      title: "Propozycja zamiany do odpowiedzi",
      context: `${proposal.initiator_brand} ${proposal.initiator_model} ↔ ${proposal.receiver_brand} ${proposal.receiver_model}`,
      detail: `${cashText} · ${formatRelative(proposal.updated_at)}`,
      href: `/panel/swap/${proposal.id}`,
      action: "Otwórz propozycję",
      icon: <SwapIcon size={18} />,
      tone: "swap",
    });
  }

  for (const conversation of unreadConversations.slice(0, 2)) {
    attention.push({
      key: `message-${conversation.id}`,
      title: `Nowa wiadomość od ${conversation.other_user_name || "użytkownika"}`,
      context: `${conversation.listing_brand} ${conversation.listing_model}`,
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
      title: listing.status === "draft" ? "Dokończ wersję roboczą" : "Uzupełnij ogłoszenie",
      context: `${listing.brand} ${listing.model} ${listing.year}`,
      detail: missingImage ? "Brak zdjęcia głównego" : missingDescription ? "Opis wymaga uzupełnienia" : "Sprawdź dane i opublikuj",
      href: `/panel/ogloszenia/${listing.id}/edytuj`,
      action: "Kontynuuj",
      icon: <CarFront size={18} />,
    });
  }

  for (const row of proofRows.slice(0, 2)) {
    const materialCount = (row.proof?.media.length || 0) + (row.proof?.documents.length || 0);
    const materialLabel = materialCount === 1 ? "materiał" : materialCount < 5 ? "materiały" : "materiałów";
    attention.push({
      key: `proof-${row.listing.id}`,
      title: "Dokończ dokumentację Proof",
      context: `${row.listing.brand} ${row.listing.model} ${row.listing.year}`,
      detail: `${materialCount} ${materialLabel} w dokumentacji · kontynuuj uzupełnianie`,
      href: `/panel/proof/${row.listing.id}`,
      action: "Kontynuuj",
      icon: <ProofIcon size={18} />,
      tone: "proof",
    });
  }

  const visibleAttention = attention.slice(0, 7);
  const attentionCount = visibleAttention.length;
  const attentionWord = attentionCount === 1 ? "sprawa" : attentionCount < 5 ? "sprawy" : "spraw";
  const attentionSentenceWord = attentionCount === 1 ? "sprawę" : attentionCount < 5 ? "sprawy" : "spraw";

  return (
    <>
      {params.witaj === "1" ? (
        <div className="alert alert-success panel-alert">
          <CheckCircle2 size={17} /> Konto zostało utworzone. Możesz bezpłatnie wystawić pierwszy samochód.
        </div>
      ) : null}

      <section className="dashboard-welcome">
        <div>
          <h1>Cześć, {firstName}.</h1>
          <p>
            {visibleAttention.length
              ? `Masz ${attentionCount} ${attentionSentenceWord} do przejrzenia. Zaczynamy od najważniejszych.`
              : "Wszystko na bieżąco. Możesz zająć się nowymi ogłoszeniami albo przejrzeć katalog."}
          </p>
        </div>
        <div className="dashboard-welcome-actions">
          <Link href="/wystaw" className="btn btn-primary">
            <Plus size={16} /> Dodaj pojazd za 0 zł
          </Link>
          <Link href="/panel/ogloszenia" className="btn btn-outline">
            Moje ogłoszenia <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <div className="dashboard-metrics">
        <Link href="/panel/ogloszenia?status=active" className="dashboard-metric accent">
          <span className="dashboard-metric-label"><CarFront size={14} /> Aktywne ogłoszenia</span>
          <strong>{stats.active_listings}</strong>
          <small>{listings.length} {listingsWord} łącznie</small>
        </Link>
        <Link href="/panel/wiadomosci" className="dashboard-metric">
          <span className="dashboard-metric-label"><MessageCircle size={14} /> Nowe wiadomości</span>
          <strong>{stats.unread_messages}</strong>
          <small>{conversations.length} {conversationsWord} łącznie</small>
        </Link>
        <Link href="/panel/deal?zakladka=incoming" className="dashboard-metric">
          <span className="dashboard-metric-label"><DealIcon size={14} /> Deal do odpowiedzi</span>
          <strong>{dealsAwaiting.length}</strong>
          <small>{activeDeals.length} {activeDealsWord}</small>
        </Link>
        <Link href="/panel/swap?zakladka=incoming" className="dashboard-metric">
          <span className="dashboard-metric-label"><SwapIcon size={14} /> Swap do odpowiedzi</span>
          <strong>{incomingSwaps.length}</strong>
          <small>{swaps.length} {swapsWord} łącznie</small>
        </Link>
      </div>

      <section className="panel-card dashboard-attention">
        <div className="panel-card-head">
          <div>
            <h2>Wymaga Twojej uwagi</h2>
            <p>Sprawy, w których druga strona czeka na Twoją reakcję.</p>
          </div>
          {visibleAttention.length ? (
            <Badge tone="warning">{attentionCount} {attentionWord}</Badge>
          ) : null}
        </div>
        {visibleAttention.length ? (
          <div className="attention-list">
            {visibleAttention.map((item) => (
              <div className="attention-item" key={item.key}>
                <span className={`attention-icon${item.tone ? ` tone-${item.tone}` : ""}`}>
                  {item.icon}
                </span>
                <span className="attention-copy">
                  <strong>{item.title}</strong>
                  <span>{item.context}</span>
                  <small>{item.detail}</small>
                </span>
                <Link href={item.href} className="attention-action">
                  {item.action} <ArrowRight size={12} />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="attention-empty">
            <span className="attention-icon"><CheckCircle2 size={18} /></span>
            <div>
              <strong>Brak spraw wymagających reakcji</strong>
              <span>Gdy pojawi się oferta, wiadomość albo propozycja zamiany, zobaczysz ją tutaj.</span>
            </div>
          </div>
        )}
      </section>

      <div className="dashboard-lower">
        <section className="panel-card">
          <div className="panel-card-head">
            <div>
              <h2>Moje pojazdy</h2>
              <p>{activeListings.length} {activeListingsWord} z {listings.length}</p>
            </div>
            <Link href="/panel/ogloszenia" className="link-arrow">
              Zarządzaj <ArrowRight size={13} />
            </Link>
          </div>
          {recentListings.length ? (
            <div className="dashboard-car-list">
              {recentListings.map((listing) => {
                const status = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
                const viewsWord = plural(listing.views, "wyświetlenie", "wyświetlenia", "wyświetleń");
                return (
                  <Link
                    key={listing.id}
                    href={listing.status === "active" ? `/samochody/${listing.slug}` : `/panel/ogloszenia/${listing.id}/edytuj`}
                    className="dashboard-car-row"
                  >
                    {listing.primary_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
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
                      <span>{listing.views} {viewsWord}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="attention-empty">
              <span className="attention-icon"><CarFront size={18} /></span>
              <div>
                <strong>Nie masz jeszcze ogłoszeń</strong>
                <span>Dodaj pierwsze auto za 0 zł. Możesz zapisać wersję roboczą.</span>
              </div>
            </div>
          )}
        </section>

      </div>
    </>
  );
}
