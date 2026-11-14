import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, ExternalLink, HandCoins } from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getConversationDetails,
  getConversationLinks,
  getConversationsForUser,
} from "@/lib/queries/messages";
import {
  ConversationsPanel,
  avatarHue,
  initials,
  parseConversationFilter,
} from "@/components/panel/conversations-list";
import { MessageThread } from "@/components/panel/message-thread";
import { ConversationSafety } from "@/components/panel/conversation-safety";
import { ServicePage } from "@/components/panel/service-ui";
import { getConversationType } from "@/lib/conversation-type";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Rozmowa",
  robots: { index: false, follow: false },
};

const GROUP_GAP_MS = 5 * 60 * 1000;

function relativeDayKeys(): { today: string; yesterday: string } {
  const now = new Date();
  const before = new Date(now);
  before.setDate(now.getDate() - 1);
  return { today: now.toDateString(), yesterday: before.toDateString() };
}

export default async function ConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filtr?: string }>;
}) {
  const user = await requireUser("/panel/wiadomosci");
  const { id } = await params;
  const query = await searchParams;
  const filter = parseConversationFilter(query.filtr);
  const conversationId = Number(id);
  if (!Number.isInteger(conversationId)) notFound();
  const details = getConversationDetails(conversationId, user.id, { markRead: true });
  if (!details) notFound();
  const conversations = getConversationsForUser(user.id);
  const links = getConversationLinks(conversationId);
  const { conversation, listing, buyer, otherUser, isBlocked } = details;
  const conversationType = getConversationType(conversation.subject);
  const iAmBuyer = buyer.id === user.id;
  const dayFormat = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  const timeFormat = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const { today, yesterday } = relativeDayKeys();

  const displayMessages = details.messages.map((message, index) => {
    const date = new Date(message.created_at);
    const previous = index > 0 ? details.messages[index - 1] : null;
    const next = index < details.messages.length - 1 ? details.messages[index + 1] : null;
    const previousDate = previous ? new Date(previous.created_at) : null;
    const newDay = !previousDate || previousDate.toDateString() !== date.toDateString();
    const dayKey = date.toDateString();
    const dateLabel = newDay
      ? dayKey === today ? "Dzisiaj" : dayKey === yesterday ? "Wczoraj" : dayFormat.format(date)
      : null;
    const sameAsPrevious =
      !newDay && previous?.sender_id === message.sender_id &&
      date.getTime() - new Date(previous.created_at).getTime() < GROUP_GAP_MS;
    const sameAsNext =
      next?.sender_id === message.sender_id &&
      new Date(next.created_at).toDateString() === dayKey &&
      new Date(next.created_at).getTime() - date.getTime() < GROUP_GAP_MS;
    return {
      id: message.id,
      sender_id: message.sender_id,
      body: message.body,
      kind: message.kind,
      created_at: message.created_at,
      sender_name: message.sender_name || "",
      timeLabel: timeFormat.format(date),
      dateLabel,
      groupStart: !sameAsPrevious,
      groupEnd: !sameAsNext,
    };
  });

  return (
    <ServicePage tone="panel">
      <div className="msg-layout msg-layout-thread">
        <ConversationsPanel
          conversations={conversations}
          activeId={conversationId}
          currentUserId={user.id}
          filter={filter}
          className="msg-sidebar-desktop"
        />

        <section className="msg-thread" aria-label={`Rozmowa z ${otherUser.display_name}`}>
          <header className="msg-thread-head">
            <Link href={`/panel/wiadomosci${filter === "all" ? "" : `?filtr=${filter}`}`} className="msg-back" aria-label="Wszystkie rozmowy">
              <ArrowLeft size={18} />
            </Link>
            <span className="msg-avatar msg-avatar-lg" style={{ "--hue": avatarHue(otherUser.display_name) } as React.CSSProperties} aria-hidden="true">
              {initials(otherUser.display_name)}
            </span>
            <div className="msg-thread-who">
              <strong>{otherUser.display_name}</strong>
              <span>
                {otherUser.role === "professional" ? "Sprzedawca profesjonalny" : "Osoba prywatna"}
                {" · "}
                {iAmBuyer ? "sprzedaje to auto" : "pyta o Twoje auto"}
              </span>
            </div>
            <div className="msg-thread-actions">
              {links.dealId ? (
                <Link href={`/panel/deal/${links.dealId}`} className="btn btn-outline btn-sm msg-link-deal">
                  <HandCoins size={14} /> Negocjacja
                </Link>
              ) : null}
              {links.swapId ? (
                <Link href={`/panel/swap/${links.swapId}`} className="btn btn-outline btn-sm msg-link-swap">
                  <ArrowLeftRight size={14} /> Zamiana
                </Link>
              ) : null}
              <ConversationSafety
                listingId={listing.id}
                conversationId={conversation.id}
                otherUserId={otherUser.id}
                otherName={otherUser.display_name}
              />
            </div>
          </header>

          <Link href={`/samochody/${listing.slug}`} className="msg-listing">
            {listing.primary_image ? <img src={listing.primary_image} alt="" /> : <span className="msg-listing-empty" />}
            <span className="msg-listing-copy">
              <strong>{listing.brand} {listing.model}</strong>
              <span>
                {listing.year} · {formatPrice(listing.price)}
                {conversationType === "deal" ? " · rozmowa o cenie" : conversationType === "swap" ? " · rozmowa o zamianie" : ""}
              </span>
            </span>
            <span className="msg-listing-open">Ogłoszenie <ExternalLink size={13} /></span>
          </Link>

          <MessageThread
            conversationId={conversation.id}
            messages={displayMessages}
            currentUserId={user.id}
            otherName={otherUser.display_name}
            otherHue={avatarHue(otherUser.display_name)}
            isBlocked={isBlocked}
          />
        </section>
      </div>
    </ServicePage>
  );
}
