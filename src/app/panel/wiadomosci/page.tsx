import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getConversationsForUser } from "@/lib/queries/messages";
import { getUserListings } from "@/lib/queries/listings";
import { ConversationsList } from "@/components/panel/conversations-list";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Wiadomości",
  robots: { index: false, follow: false },
};

export default async function MessagesPage() {
  const user = await requireUser("/panel/wiadomosci");
  const conversations = getConversationsForUser(user.id);
  const unread = conversations.reduce((sum, conversation) => sum + (conversation.unread_count || 0), 0);
  const activeListings = getUserListings(user.id).filter((listing) => listing.status === "active").length;
  const unreadLabel = unread === 1 ? "nieprzeczytana" : unread > 1 && unread < 5 ? "nieprzeczytane" : "nieprzeczytanych";

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Wiadomości</h1>
          <p>Prywatne rozmowy powiązane z ogłoszeniami. Widzą je tylko uczestnicy.</p>
        </div>
        {unread > 0 ? (
          <div className="panel-page-actions">
            <span className="badge badge-mint">{unread} {unreadLabel}</span>
          </div>
        ) : null}
      </div>
      {conversations.length ? (
        <div className="messages-layout">
          <aside className="conversation-panel">
            <div className="conversation-panel-head">
              <strong>Rozmowy</strong>
              <span>{conversations.length}</span>
            </div>
            <ConversationsList conversations={conversations} />
          </aside>
          <section className="conversation-placeholder">
            <span className="conversation-placeholder-icon"><MessageCircle size={27} /></span>
            <h2>Wybierz rozmowę</h2>
            <p>
              Kliknij rozmowę po lewej stronie, aby zobaczyć historię wiadomości
              i odpowiedzieć sprzedającemu lub kupującemu.
            </p>
            <Link href="/samochody" className="btn btn-outline btn-sm">
              Przeglądaj samochody <ArrowRight size={14} />
            </Link>
          </section>
        </div>
      ) : (
        <EmptyState
          compact
          icon={<MessageCircle size={24} />}
          title="Brak wiadomości"
          description="Gdy kupujący lub sprzedający napisze w sprawie ogłoszenia, rozmowa pojawi się tutaj."
          context={
            <div className="pv2-empty-context">
              <span>Masz {activeListings} aktywnych ogłoszeń, ale nikt jeszcze nie napisał.</span>
            </div>
          }
          action={{ href: "/samochody", label: "Przeglądaj samochody" }}
        />
      )}
    </>
  );
}
