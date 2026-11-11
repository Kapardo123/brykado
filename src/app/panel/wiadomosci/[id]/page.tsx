import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Info, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getConversationDetails, getConversationsForUser } from "@/lib/queries/messages";
import { ConversationsList } from "@/components/panel/conversations-list";
import { MessageThread } from "@/components/panel/message-thread";
import { ConversationSafety } from "@/components/panel/conversation-safety";
import { Badge } from "@/components/ui/badge";
import { getConversationType, CONVERSATION_TYPE_META } from "@/lib/conversation-type";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Rozmowa",
  robots: { index: false, follow: false },
};

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser("/panel/wiadomosci");
  const { id } = await params;
  const conversationId = Number(id);
  if (!Number.isInteger(conversationId)) notFound();
  const details = getConversationDetails(conversationId, user.id, { markRead: true });
  if (!details) notFound();
  const conversations = getConversationsForUser(user.id);
  const { conversation, listing, buyer, otherUser, isBlocked } = details;
  const conversationType = getConversationType(conversation.subject);
  const conversationTypeMeta = CONVERSATION_TYPE_META[conversationType];
  const displayMessages = details.messages.map((message, index) => {
    const date = new Date(message.created_at);
    const previous = index > 0 ? new Date(details.messages[index - 1].created_at) : null;
    const dateLabel =
      !previous || previous.toDateString() !== date.toDateString()
        ? new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" }).format(date)
        : null;
    return {
      id: message.id,
      sender_id: message.sender_id,
      body: message.body,
      kind: message.kind,
      created_at: message.created_at,
      sender_name: message.sender_name || "",
      timeLabel: new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" }).format(date),
      dateLabel,
    };
  });

  return (
    <>
      <Link href="/panel/wiadomosci" className="messages-back-link">
        <ArrowLeft size={14} /> Wszystkie rozmowy
      </Link>
      <div className="messages-layout messages-layout-thread">
        <aside className="conversation-panel conversation-panel-desktop">
          <div className="conversation-panel-head">
            <strong>Rozmowy</strong>
            <span>{conversations.length}</span>
          </div>
          <ConversationsList conversations={conversations} activeId={conversationId} />
        </aside>
        <section className="conversation-main">
          <div className="conversation-head">
            <div className="conversation-head-user">
              <span className="contact-seller-avatar">{otherUser.display_name.slice(0, 1)}</span>
              <div>
                <strong>{otherUser.display_name}</strong>
                <span>{otherUser.role === "professional" ? "Sprzedawca profesjonalny" : "Osoba prywatna"}</span>
                <span className={`conversation-type ${conversationType}`}>{conversationTypeMeta.label}</span>
              </div>
            </div>
            <div className="conversation-head-actions">
              <ConversationSafety listingId={listing.id} conversationId={conversation.id} otherUserId={otherUser.id} otherName={otherUser.display_name} />
            </div>
          </div>
          <div className="conversation-listing-bar">
            {listing.primary_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={listing.primary_image} alt="" />
            ) : (
              <span className="conversation-thumb conversation-thumb-empty"><MessageCircle size={16} /></span>
            )}
            <div>
              <span className="tiny muted">Rozmowa dotyczy ogłoszenia</span>
              <Link href={`/samochody/${listing.slug}`}>{listing.brand} {listing.model}</Link>
              <span>{listing.year} · {formatPrice(listing.price)}</span>
            </div>
            <Link href={`/samochody/${listing.slug}`} className="btn btn-ghost btn-sm">
              Otwórz <ExternalLink size={12} />
            </Link>
          </div>
          {conversation.subject ? <div className="conversation-subject"><Info size={13} /> {conversation.subject}</div> : null}
          <MessageThread
            conversationId={conversation.id}
            messages={displayMessages}
            currentUserId={user.id}
            otherName={otherUser.display_name}
            isBlocked={isBlocked}
          />
          <div className="conversation-footnote">
            <Info size={13} />
            <span>
              Nigdy nie wysyłaj zaliczki przed oględzinami. BRYKADO nie jest stroną transakcji.
              Ostatnia aktywność: {formatDate(conversation.updated_at)}.
            </span>
            <Badge tone="neutral">{buyer.id === user.id ? "Kupujący" : "Sprzedający"}</Badge>
          </div>
        </section>
      </div>
    </>
  );
}
