import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, HandCoins, Inbox, Settings2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDealsForUser } from "@/lib/queries/deal";
import { Badge } from "@/components/ui/badge";
import { DealIcon } from "@/components/ui/service-icon";
import {
  ServiceEmpty,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  ServiceStats,
  ServiceTabs,
  VehicleThumb,
} from "@/components/panel/service-ui";
import { DEAL_STATUS_LABELS } from "@/lib/constants";
import { DEAL_TONE } from "@/lib/status";
import { formatDateTime, formatPrice, formatRelative, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Deal",
  robots: { index: false, follow: false },
};

const ACTIVE = ["sent", "viewed", "countered"];

function dealTone(status: string) {
  return status === "viewed" ? "deal" : DEAL_TONE[status] || "neutral";
}

function priceDiff(offer: number | null | undefined, price: number | null | undefined): string | null {
  if (!price || !offer) return null;
  const pct = Math.round(((offer - price) / price) * 100);
  if (pct === 0) return "cena z ogłoszenia";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct)}% od ceny`;
}

export default async function DealCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/deal");
  const params = await searchParams;
  const tab = params.zakladka === "outgoing" ? "outgoing" : params.zakladka === "closed" ? "closed" : "incoming";
  const allDeals = getDealsForUser(user.id, "all");
  const activeDeals = allDeals.filter((deal) => ACTIVE.includes(deal.status));
  const needsReply = (deal: (typeof allDeals)[number]) => ACTIVE.includes(deal.status) && deal.last_actor_id !== user.id;
  const incoming = activeDeals.filter((deal) => deal.seller_id === user.id);
  const outgoing = activeDeals.filter((deal) => deal.buyer_id === user.id);
  const closed = allDeals.filter((deal) => !ACTIVE.includes(deal.status));
  const waitingForYou = activeDeals.filter(needsReply);
  const accepted = allDeals.filter((deal) => ["accepted", "closed"].includes(deal.status));
  const shown = (tab === "outgoing" ? outgoing : tab === "closed" ? closed : incoming)
    .slice()
    .sort((a, b) => Number(needsReply(b)) - Number(needsReply(a)));

  return (
    <ServicePage tone="deal">
      <ServiceHeader
        icon={<DealIcon size={26} />}
        eyebrow="Brykado Deal"
        title="Negocjacje cen"
        description="Propozycje cenowe od kupujących i Twoje oferty w jednym miejscu. Każda zmiana zostaje w historii widocznej dla obu stron."
        actions={
          <>
            <Link href="/samochody?deal=1" className="btn btn-primary">
              <HandCoins size={15} /> Auta do negocjacji
            </Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline">
              <Settings2 size={15} /> Włącz Deal w ogłoszeniu
            </Link>
          </>
        }
      />

      <ServiceStats
        items={[
          {
            icon: <Inbox size={18} />,
            value: waitingForYou.length,
            label: "do Twojej odpowiedzi",
            href: waitingForYou.length ? (incoming.some(needsReply) ? "/panel/deal?zakladka=incoming" : "/panel/deal?zakladka=outgoing") : undefined,
            highlight: waitingForYou.length > 0,
          },
          {
            icon: <HandCoins size={18} />,
            value: activeDeals.length,
            label: pluralize(activeDeals.length, "aktywna negocjacja", "aktywne negocjacje", "aktywnych negocjacji"),
          },
          {
            icon: <CheckCircle2 size={18} />,
            value: accepted.length,
            label: pluralize(accepted.length, "porozumienie", "porozumienia", "porozumień"),
            href: accepted.length ? "/panel/deal?zakladka=closed" : undefined,
          },
        ]}
      />

      <ServiceTabs
        label="Rodzaj negocjacji"
        items={[
          {
            href: "/panel/deal?zakladka=incoming",
            label: "Otrzymane",
            count: incoming.length,
            active: tab === "incoming",
            attention: incoming.filter(needsReply).length,
          },
          {
            href: "/panel/deal?zakladka=outgoing",
            label: "Wysłane",
            count: outgoing.length,
            active: tab === "outgoing",
            attention: outgoing.filter(needsReply).length,
          },
          { href: "/panel/deal?zakladka=closed", label: "Zakończone", count: closed.length, active: tab === "closed" },
        ]}
      />

      {shown.length ? (
        <ul className="svc-list">
          {shown.map((deal) => {
            const iAmSeller = deal.seller_id === user.id;
            const reply = needsReply(deal);
            const isActive = ACTIVE.includes(deal.status);
            const statusLabel = reply
              ? deal.status === "countered" ? "Nowa kontroferta" : "Nowa propozycja"
              : isActive ? "Czeka na drugą stronę" : DEAL_STATUS_LABELS[deal.status] || deal.status;
            const diff = priceDiff(deal.current_offer_amount, deal.listing_price);
            return (
              <li key={deal.id} className={`svc-row${reply ? " needs-action" : ""}`}>
                <VehicleThumb src={deal.listing_image} fallback={<HandCoins size={20} />} />
                <div className="svc-row-main">
                  <div className="svc-row-tags">
                    <Badge tone={reply ? "warning" : dealTone(deal.status)}>{statusLabel}</Badge>
                    <span>{iAmSeller ? "Kupujący" : "Sprzedający"}: {deal.other_user_name}</span>
                  </div>
                  <h3>
                    <Link href={`/panel/deal/${deal.id}`}>{deal.listing_brand} {deal.listing_model}</Link>
                  </h3>
                  <div className="svc-row-meta">
                    <span><Clock3 size={12} /> {formatRelative(deal.updated_at)}</span>
                    {isActive ? <span>Ważna do {formatDateTime(deal.expires_at)}</span> : null}
                  </div>
                </div>
                <div className="svc-row-figures">
                  <div>
                    <span>Cena w ogłoszeniu</span>
                    <strong className="is-muted">{formatPrice(deal.listing_price)}</strong>
                  </div>
                  <div>
                    <span>{isActive ? "Aktualna propozycja" : "Ostatnia propozycja"}</span>
                    <strong>{formatPrice(deal.current_offer_amount)}</strong>
                    {diff ? <small>{diff}</small> : null}
                  </div>
                </div>
                <div className="svc-row-action">
                  <Link href={`/panel/deal/${deal.id}`} className={`btn btn-sm ${reply ? "btn-primary" : "btn-outline"}`}>
                    {reply ? "Odpowiedz" : "Szczegóły"} <ArrowRight size={14} />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ServiceEmpty
          icon={<HandCoins size={24} />}
          title={
            tab === "closed"
              ? "Brak zakończonych negocjacji"
              : tab === "outgoing" ? "Nie wysłano jeszcze żadnej propozycji" : "Brak otrzymanych propozycji"
          }
          description={
            tab === "closed"
              ? "Zaakceptowane, odrzucone i wygasłe negocjacje trafią tutaj jako historia."
              : tab === "outgoing"
                ? "Otwórz ogłoszenie z oznaczeniem Brykado Deal i zaproponuj swoją cenę. Sprzedający może ją przyjąć albo odpowiedzieć kontrofertą."
                : "Włącz Brykado Deal w ogłoszeniu, a kupujący będą mogli składać konkretne propozycje ceny zamiast pytać w wiadomościach."
          }
          actions={
            tab === "incoming" ? (
              <Link href="/panel/ogloszenia" className="btn btn-primary btn-sm">Przejdź do ogłoszeń</Link>
            ) : (
              <Link href="/samochody?deal=1" className="btn btn-primary btn-sm">Zobacz auta do negocjacji</Link>
            )
          }
          hint={
            tab !== "outgoing" && outgoing.length ? (
              <Link href="/panel/deal?zakladka=outgoing">Masz {outgoing.length} {pluralize(outgoing.length, "wysłaną propozycję", "wysłane propozycje", "wysłanych propozycji")} →</Link>
            ) : tab !== "incoming" && incoming.length ? (
              <Link href="/panel/deal?zakladka=incoming">Masz {incoming.length} {pluralize(incoming.length, "otrzymaną propozycję", "otrzymane propozycje", "otrzymanych propozycji")} →</Link>
            ) : null
          }
        />
      )}

      <ServiceNotice icon={<HandCoins size={16} />} action={{ href: "/deal", label: "Jak działa Deal" }}>
        Akceptacja ceny to porozumienie, nie umowa sprzedaży. Minimalna cena, którą ustawisz w ogłoszeniu, nigdy nie jest pokazywana kupującym.
      </ServiceNotice>
    </ServicePage>
  );
}
