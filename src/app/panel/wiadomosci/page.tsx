import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getConversationsForUser } from "@/lib/queries/messages";
import {
  ConversationsPanel,
  parseConversationFilter,
} from "@/components/panel/conversations-list";
import { ServiceEmpty, ServiceHeader, ServicePage } from "@/components/panel/service-ui";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Wiadomości",
  robots: { index: false, follow: false },
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtr?: string }>;
}) {
  const user = await requireUser("/panel/wiadomosci");
  const params = await searchParams;
  const filter = parseConversationFilter(params.filtr);
  const conversations = getConversationsForUser(user.id);
  const unread = conversations.reduce((sum, conversation) => sum + (conversation.unread_count || 0), 0);
  const unreadThreads = conversations.filter((conversation) => (conversation.unread_count || 0) > 0).length;

  return (
    <ServicePage tone="panel">
      <ServiceHeader
        eyebrow="Komunikacja"
        title="Wiadomości"
        description={
          unread
            ? `${unread} ${pluralize(unread, "nieprzeczytana wiadomość", "nieprzeczytane wiadomości", "nieprzeczytanych wiadomości")} w ${unreadThreads} ${pluralize(unreadThreads, "rozmowie", "rozmowach", "rozmowach")}.`
            : "Prywatne rozmowy o ogłoszeniach. Widzą je tylko uczestnicy."
        }
      />

      {conversations.length ? (
        <div className="msg-layout">
          <ConversationsPanel conversations={conversations} currentUserId={user.id} filter={filter} />
          <section className="msg-placeholder" aria-hidden="true">
            <MessageCircle size={28} />
            <h2>Wybierz rozmowę z listy</h2>
            <p>Rozmowy z nieprzeczytanymi wiadomościami są pogrubione i mają licznik.</p>
          </section>
        </div>
      ) : (
        <ServiceEmpty
          icon={<MessageCircle size={24} />}
          title="Nie masz jeszcze żadnych rozmów"
          description="Gdy kupujący napisze w sprawie Twojego ogłoszenia albo Ty napiszesz do sprzedającego, rozmowa pojawi się tutaj."
          actions={<Link href="/samochody" className="btn btn-primary btn-sm">Przeglądaj samochody</Link>}
        />
      )}
    </ServicePage>
  );
}
