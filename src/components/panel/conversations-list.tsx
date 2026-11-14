import Link from "next/link";
import { getConversationType, CONVERSATION_TYPE_META } from "@/lib/conversation-type";
import { formatRelative, truncate } from "@/lib/format";
import type { Conversation } from "@/lib/types";

export type ConversationFilter = "all" | "unread" | "deal" | "swap";

export function filterConversations(conversations: Conversation[], filter: ConversationFilter): Conversation[] {
  if (filter === "unread") return conversations.filter((item) => (item.unread_count || 0) > 0);
  if (filter === "deal" || filter === "swap") {
    return conversations.filter((item) => getConversationType(item.subject) === filter);
  }
  return conversations;
}

export function initials(name: string | null | undefined): string {
  const parts = (name || "?").trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "?";
}

/** Stały kolor awatara wyliczony z nazwy, żeby rozmówcy byli rozróżnialni. */
export function avatarHue(name: string | null | undefined): number {
  let hash = 0;
  for (const char of name || "") hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

export function ConversationsList({
  conversations,
  activeId,
  currentUserId,
  filter = "all",
  basePath = "/panel/wiadomosci",
}: {
  conversations: Conversation[];
  activeId?: number;
  currentUserId: number;
  filter?: ConversationFilter;
  basePath?: string;
}) {
  if (!conversations.length) {
    return (
      <div className="msg-list-empty">
        <strong>{filter === "unread" ? "Wszystko przeczytane" : "Brak rozmów w tym widoku"}</strong>
        <span>
          {filter === "all"
            ? "Napisz do sprzedającego z poziomu ogłoszenia, aby rozpocząć rozmowę."
            : "Zmień filtr, żeby zobaczyć pozostałe rozmowy."}
        </span>
      </div>
    );
  }
  const query = filter === "all" ? "" : `?filtr=${filter}`;
  return (
    <ul className="msg-list">
      {conversations.map((conversation) => {
        const active = conversation.id === activeId;
        const type = getConversationType(conversation.subject);
        const unread = conversation.unread_count || 0;
        const mineLast = conversation.last_sender_id === currentUserId;
        const name = conversation.other_user_name || "Użytkownik";
        return (
          <li key={conversation.id}>
            <Link
              href={`${basePath}/${conversation.id}${query}`}
              className={`msg-row${active ? " is-active" : ""}${unread ? " is-unread" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="msg-avatar" style={{ "--hue": avatarHue(name) } as React.CSSProperties} aria-hidden="true">
                {initials(name)}
                {conversation.listing_image ? <img src={conversation.listing_image} alt="" /> : null}
              </span>
              <span className="msg-row-body">
                <span className="msg-row-top">
                  <strong>{name}</strong>
                  <time dateTime={conversation.last_message_at || undefined}>
                    {conversation.last_message_at ? formatRelative(conversation.last_message_at) : ""}
                  </time>
                </span>
                <span className="msg-row-listing">
                  {type !== "message" ? (
                    <span className={`msg-type is-${type}`}>{CONVERSATION_TYPE_META[type].label}</span>
                  ) : null}
                  {conversation.listing_brand} {conversation.listing_model}
                </span>
                <span className="msg-row-preview">
                  {mineLast ? <span className="msg-row-you">Ty: </span> : null}
                  {truncate(conversation.last_message || "Brak wiadomości", 80)}
                </span>
              </span>
              {unread ? (
                <span className="msg-unread" aria-label={`${unread} nieprzeczytanych`}>{unread > 9 ? "9+" : unread}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const FILTERS: Array<{ key: ConversationFilter; label: string }> = [
  { key: "all", label: "Wszystkie" },
  { key: "unread", label: "Nieprzeczytane" },
  { key: "deal", label: "Deal" },
  { key: "swap", label: "Swap" },
];

export function parseConversationFilter(value: string | undefined): ConversationFilter {
  return value === "unread" || value === "deal" || value === "swap" ? value : "all";
}

/** Lewa kolumna skrzynki: filtry + lista rozmów. */
export function ConversationsPanel({
  conversations,
  activeId,
  currentUserId,
  filter,
  className = "",
}: {
  conversations: Conversation[];
  activeId?: number;
  currentUserId: number;
  filter: ConversationFilter;
  className?: string;
}) {
  const counts: Record<ConversationFilter, number> = {
    all: conversations.length,
    unread: filterConversations(conversations, "unread").length,
    deal: filterConversations(conversations, "deal").length,
    swap: filterConversations(conversations, "swap").length,
  };
  const base = activeId ? `/panel/wiadomosci/${activeId}` : "/panel/wiadomosci";
  return (
    <aside className={`msg-sidebar${className ? ` ${className}` : ""}`} aria-label="Lista rozmów">
      <nav className="msg-filters" aria-label="Filtr rozmów">
        {FILTERS.filter((item) => item.key === "all" || item.key === filter || counts[item.key] > 0).map((item) => (
          <Link
            key={item.key}
            href={item.key === "all" ? base : `${base}?filtr=${item.key}`}
            className={`msg-filter${filter === item.key ? " is-active" : ""}${item.key === "unread" && counts.unread ? " has-unread" : ""}`}
            aria-current={filter === item.key ? "page" : undefined}
          >
            {item.label}
            <span>{counts[item.key]}</span>
          </Link>
        ))}
      </nav>
      <ConversationsList
        conversations={filterConversations(conversations, filter)}
        activeId={activeId}
        currentUserId={currentUserId}
        filter={filter}
      />
    </aside>
  );
}
