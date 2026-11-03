import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  HandCoins,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/queries/user";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/lib/actions/user";
import { formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Powiadomienia",
  robots: { index: false, follow: false },
};

function iconFor(type: string) {
  if (type.startsWith("deal")) return <HandCoins size={17} />;
  if (type.startsWith("swap")) return <ArrowRight size={17} />;
  if (type.startsWith("message")) return <MessageCircle size={17} />;
  if (type.startsWith("proof")) return <ShieldCheck size={17} />;
  if (type.startsWith("moderation") || type.startsWith("report")) return <TriangleAlert size={17} />;
  if (type.startsWith("saved")) return <Sparkles size={17} />;
  return <Bell size={17} />;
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

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Powiadomienia</h1>
          <p>Zmiany w negocjacjach, zamianach, wiadomościach i ogłoszeniach.</p>
        </div>
        <div className="panel-page-actions">
          {unread ? (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="btn btn-outline btn-sm"><CheckCheck size={15} /> Oznacz wszystkie jako przeczytane</button>
            </form>
          ) : null}
        </div>
      </div>

      {params.przeczytano ? <div className="alert alert-success panel-alert"><Check size={16} /> Wszystkie powiadomienia zostały oznaczone jako przeczytane.</div> : null}

      <div className="panel-tabs">
        <Link href="/panel/powiadomienia" className={`panel-tab${!onlyUnread ? " active" : ""}`}>Wszystkie <span className="pill">{all.length}</span></Link>
        <Link href="/panel/powiadomienia?filtr=unread" className={`panel-tab${onlyUnread ? " active" : ""}`}>Nieprzeczytane <span className="pill">{unread}</span></Link>
      </div>

      {notifications.length ? (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <div className={`notification-card${notification.read_at ? "" : " unread"}`} key={notification.id}>
              <span className="notification-card-icon">{iconFor(notification.type)}</span>
              <div className="notification-card-main">
                <div>
                  <strong>{notification.title}</strong>
                  {!notification.read_at ? <span className="notification-unread-dot" /> : null}
                </div>
                <p>{notification.body}</p>
                <span>{formatRelative(notification.created_at)}</span>
              </div>
              <div className="notification-card-actions">
                {notification.link ? <Link href={notification.link} className="btn btn-outline btn-sm">Otwórz</Link> : null}
                {!notification.read_at ? (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="id" value={notification.id} />
                    <button type="submit" className="icon-button" aria-label="Oznacz jako przeczytane" title="Oznacz jako przeczytane">
                      <Check size={14} />
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon"><Bell size={22} /></div>
          <h3>{onlyUnread ? "Brak nieprzeczytanych powiadomień" : "Brak powiadomień"}</h3>
          <p>{onlyUnread ? "Wszystko przeczytane." : "Gdy pojawią się nowe wiadomości, negocjacje lub dopasowania zamiany, zobaczysz je tutaj."}</p>
        </div>
      )}
    </>
  );
}
