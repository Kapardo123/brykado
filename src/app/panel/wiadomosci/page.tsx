import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getConversationsForUser } from "@/lib/queries/messages";
import { ConversationsList } from "@/components/panel/conversations-list";

export const metadata: Metadata = {
  title: "Wiadomości",
  robots: { index: false, follow: false },
};

export default async function MessagesPage() {
  const user = await requireUser("/panel/wiadomosci");
  const conversations = getConversationsForUser(user.id);
  const unread = conversations.reduce((sum, conversation) => sum + (conversation.unread_count || 0), 0);

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Wiadomości</h1>
          <p>Prywatne rozmowy powiązane z ogłoszeniami. Widzą je tylko uczestnicy.</p>
        </div>
        <div className="panel-page-actions">
          <span className="badge badge-mint">{unread} nieprzeczytanych</span>
        </div>
      </div>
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
    </>
  );
}
