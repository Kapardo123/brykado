import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, Bookmark, Building2, Check, CheckCheck, MessageCircle, TriangleAlert } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/queries/user";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  openNotificationAction,
} from "@/lib/actions/user";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";
import { ServiceEmpty, ServiceHeader, ServiceNotice, ServicePage, ServiceTabs } from "@/components/panel/service-ui";
import { formatRelative, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Powiadomienia",
  robots: { index: false, follow: false },
};

type Kind = "deal" | "swap" | "proof" | "message" | "alert" | "search" | "business" | "other";

const KIND_META: Record<Kind, { label: string; icon: ReactNode }> = {
  deal: { label: "Brykado Deal", icon: <DealIcon size={18} /> },
  swap: { label: "Brykado Swap", icon: <SwapIcon size={18} /> },
  proof: { label: "Brykado Proof", icon: <ProofIcon size={18} /> },
  message: { label: "Wiadomość", icon: <MessageCircle size={17} /> },
  alert: { label: "Moderacja", icon: <TriangleAlert size={17} /> },
  search: { label: "Zapisane wyszukiwanie", icon: <Bookmark size={17} /> },
  business: { label: "Profil firmy", icon: <Building2 size={17} /> },
  other: { label: "Brykado", icon: <Bell size={17} /> },
};

function kindOf(type: string): Kind {
  if (type.startsWith("deal")) return "deal";
  if (type.startsWith("swap")) return "swap";
  if (type.startsWith("proof")) return "proof";
  if (type.startsWith("message")) return "message";
  if (type.startsWith("moderation") || type.startsWith("report")) return "alert";
  if (type.startsWith("saved") || type === "price_drop") return "search";
  if (type.startsWith("business")) return "business";
  return "other";
}

function dayGroup(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const time = date.getTime();
  if (time >= startToday) return "Dzisiaj";
  if (time >= startToday - 86_400_000) return "Wczoraj";
  if (time >= startToday - 6 * 86_400_000) return "W tym tygodniu";
  return "Wcześniej";
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filtr?: string; przeczytano?: string }>;
}) {
  const user = await requireUser("/panel/powiadomienia");
  const params = await searchParams;
  const all = getNotifications(user.id, 100);
  const onlyUnread = params.filtr === "unread";
  const notifications = onlyUnread ? all.filter((notification) => !notification.read_at) : all;
  const unread = all.filter((notification) => !notification.read_at).length;

  const groups: Array<{ label: string; items: typeof notifications }> = [];
  for (const notification of notifications) {
    const label = dayGroup(notification.created_at);
    const group = groups.find((item) => item.label === label);
    if (group) group.items.push(notification);
    else groups.push({ label, items: [notification] });
  }

  return (
    <ServicePage tone="panel">
      <ServiceHeader
        eyebrow="Komunikacja"
        title="Powiadomienia"
        description={
          unread
            ? `${unread} ${pluralize(unread, "nowe powiadomienie", "nowe powiadomienia", "nowych powiadomień")}. Kliknij, żeby przejść do sprawy — powiadomienie oznaczy się jako przeczytane.`
            : "Zmiany w negocjacjach, zamianach, wiadomościach i ogłoszeniach."
        }
        actions={
          unread ? (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="btn btn-outline">
                <CheckCheck size={15} /> Oznacz wszystkie jako przeczytane
              </button>
            </form>
          ) : null
        }
      />

      {params.przeczytano ? (
        <ServiceNotice tone="success" icon={<Check size={16} />}>
          Wszystkie powiadomienia są oznaczone jako przeczytane.
        </ServiceNotice>
      ) : null}

      <ServiceTabs
        label="Filtr powiadomień"
        items={[
          { href: "/panel/powiadomienia", label: "Wszystkie", count: all.length, active: !onlyUnread },
          {
            href: "/panel/powiadomienia?filtr=unread",
            label: "Nieprzeczytane",
            count: unread,
            active: onlyUnread,
            attention: unread,
          },
        ]}
      />

      {groups.length ? (
        <div className="ntf-groups">
          {groups.map((group) => (
            <section key={group.label} className="ntf-group" aria-label={group.label}>
              <h2 className="ntf-group-title">{group.label}</h2>
              <ul className="ntf-list">
                {group.items.map((notification) => {
                  const kind = kindOf(notification.type);
                  const meta = KIND_META[kind];
                  const isUnread = !notification.read_at;
                  const content = (
                    <>
                      <span className={`ntf-icon is-${kind}`} aria-hidden="true">{meta.icon}</span>
                      <span className="ntf-body">
                        <span className="ntf-meta">
                          <span className={`ntf-kind is-${kind}`}>{meta.label}</span>
                          <time dateTime={notification.created_at}>{formatRelative(notification.created_at)}</time>
                        </span>
                        <strong>{notification.title}</strong>
                        {notification.body ? <span className="ntf-text">{notification.body}</span> : null}
                      </span>
                    </>
                  );
                  return (
                    <li key={notification.id} className={`ntf-item${isUnread ? " is-unread" : ""}`}>
                      {notification.link ? (
                        <form action={openNotificationAction} className="ntf-open-form">
                          <input type="hidden" name="id" value={notification.id} />
                          <button type="submit" className="ntf-main">
                            {content}
                          </button>
                        </form>
                      ) : (
                        <div className="ntf-main">{content}</div>
                      )}
                      {isUnread ? (
                        <form action={markNotificationReadAction} className="ntf-mark">
                          <input type="hidden" name="id" value={notification.id} />
                          <button type="submit" className="icon-button" aria-label="Oznacz jako przeczytane" title="Oznacz jako przeczytane">
                            <Check size={14} />
                          </button>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ServiceEmpty
          icon={<Bell size={24} />}
          title={onlyUnread ? "Wszystko przeczytane" : "Brak powiadomień"}
          description={
            onlyUnread
              ? "Nie masz nowych powiadomień. Starsze znajdziesz w zakładce Wszystkie."
              : "Gdy ktoś napisze, złoży propozycję ceny albo zamiany, zobaczysz to tutaj."
          }
          actions={onlyUnread ? <Link href="/panel/powiadomienia" className="btn btn-outline btn-sm">Pokaż wszystkie</Link> : undefined}
        />
      )}
    </ServicePage>
  );
}
