import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getConversationType, CONVERSATION_TYPE_META } from "@/lib/conversation-type";
import { formatPrice, formatRelative, truncate } from "@/lib/format";
import type { Conversation } from "@/lib/types";

export function ConversationsList({
  conversations,
  activeId,
  basePath = "/panel/wiadomosci",
}: {
  conversations: Conversation[];
  activeId?: number;
  basePath?: string;
}) {
  if (!conversations.length) {
    return (
      <div className="conversation-list-empty">
        <MessageCircle size={24} />
        <strong>Brak rozmów</strong>
        <span>Napisz do sprzedającego z poziomu ogłoszenia, aby rozpocząć rozmowę.</span>
        <Link href="/samochody" className="btn btn-outline btn-sm">Przeglądaj samochody</Link>
      </div>
    );
  }
  return (
    <div className="conversations-list">
      {conversations.map((conversation) => {
        const active = conversation.id === activeId;
        const type = getConversationType(conversation.subject);
        const typeMeta = CONVERSATION_TYPE_META[type];
        return (
          <Link
            key={conversation.id}
            href={`${basePath}/${conversation.id}`}
            className={`conversation-row${active ? " active" : ""}`}
          >
            {conversation.listing_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={conversation.listing_image} alt="" className="conversation-thumb" />
            ) : (
              <span className="conversation-thumb conversation-thumb-empty"><MessageCircle size={16} /></span>
            )}
            <div className="conversation-info">
              <div className="conversation-info-top">
                <strong>{conversation.other_user_name || "Użytkownik"}</strong>
                <span>{conversation.last_message_at ? formatRelative(conversation.last_message_at) : ""}</span>
              </div>
              <span className="conversation-listing">{conversation.listing_brand} {conversation.listing_model} · {formatPrice(conversation.listing_price || null)}</span>
              <p>{truncate(conversation.last_message || "Brak wiadomości", 55)}</p>
              <span className={`conversation-type ${type}`}>{typeMeta.label}</span>
            </div>
            {conversation.unread_count ? <span className="conversation-unread">{conversation.unread_count}</span> : null}
          </Link>
        );
      })}
    </div>
  );
}
