import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Clock3, Inbox, Plus, Sparkles, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMySwapListings, getSwapProposalsForUser, getSwapMatchesForUser } from "@/lib/queries/swap";
import { Badge } from "@/components/ui/badge";
import { SwapIcon } from "@/components/ui/service-icon";
import {
  ServiceEmpty,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  ServiceStats,
  ServiceTabs,
  VehicleThumb,
} from "@/components/panel/service-ui";
import { SWAP_STATUS_LABELS } from "@/lib/constants";
import { SWAP_TONE } from "@/lib/status";
import { formatPrice, formatRelative, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Swap",
  robots: { index: false, follow: false },
};

const OPEN = ["sent", "viewed", "countered"];

function swapTone(status: string) {
  return status === "viewed" ? "swap" : SWAP_TONE[status] || "neutral";
}

export default async function SwapCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ zakladka?: string }>;
}) {
  const user = await requireUser("/panel/swap");
  const params = await searchParams;
  const tab = params.zakladka === "outgoing" ? "outgoing" : params.zakladka === "closed" ? "closed" : "incoming";
  const proposals = getSwapProposalsForUser(user.id);
  const needsReply = (proposal: (typeof proposals)[number]) =>
    OPEN.includes(proposal.status) && proposal.last_actor_id !== user.id;
  const active = proposals.filter((proposal) => [...OPEN, "accepted"].includes(proposal.status));
  const incoming = active.filter((proposal) => proposal.receiver_id === user.id);
  const outgoing = active.filter((proposal) => proposal.initiator_id === user.id);
  const closed = proposals.filter((proposal) => ![...OPEN, "accepted"].includes(proposal.status));
  const shown = (tab === "outgoing" ? outgoing : tab === "closed" ? closed : incoming)
    .slice()
    .sort((a, b) => Number(needsReply(b)) - Number(needsReply(a)));
  const myListings = getMySwapListings(user.id);
  const matches = getSwapMatchesForUser(user.id).reduce((count, group) => count + group.matches.length, 0);
  const pendingResponse = active.filter(needsReply);

  return (
    <ServicePage tone="swap">
      <ServiceHeader
        icon={<SwapIcon size={26} />}
        eyebrow="Brykado Swap"
        title="Zamiany aut"
        description="Propozycje zamiany z dopłatą lub bez. Porównaj oba auta, ustal kto dopłaca i dogadaj szczegóły w wiadomościach."
        actions={
          <>
            <Link href="/panel/swap/dopasowania" className="btn btn-primary">
              <Sparkles size={15} /> Dopasowania
            </Link>
            <Link href="/zamiana" className="btn btn-outline">
              <ArrowLeftRight size={15} /> Przeglądaj zamiany
            </Link>
          </>
        }
      />

      <ServiceStats
        items={[
          {
            icon: <Inbox size={18} />,
            value: pendingResponse.length,
            label: "do Twojej odpowiedzi",
            highlight: pendingResponse.length > 0,
            href: pendingResponse.length
              ? incoming.some(needsReply) ? "/panel/swap?zakladka=incoming" : "/panel/swap?zakladka=outgoing"
              : undefined,
          },
          {
            icon: <ArrowLeftRight size={18} />,
            value: active.length,
            label: pluralize(active.length, "aktywna propozycja", "aktywne propozycje", "aktywnych propozycji"),
          },
          {
            icon: <Sparkles size={18} />,
            value: matches,
            label: pluralize(matches, "dopasowanie dla Twoich aut", "dopasowania dla Twoich aut", "dopasowań dla Twoich aut"),
            href: "/panel/swap/dopasowania",
          },
        ]}
      />

      {!myListings.length ? (
        <ServiceNotice tone="accent" icon={<Plus size={16} />} action={{ href: "/panel/ogloszenia", label: "Przejdź do ogłoszeń" }}>
          <strong>Włącz zamianę w ogłoszeniu.</strong> Dopiero wtedy pokażemy dopasowania i będziesz mógł proponować zamiany.
        </ServiceNotice>
      ) : null}

      <ServiceTabs
        label="Rodzaj propozycji"
        items={[
          {
            href: "/panel/swap?zakladka=incoming",
            label: "Otrzymane",
            count: incoming.length,
            active: tab === "incoming",
            attention: incoming.filter(needsReply).length,
          },
          {
            href: "/panel/swap?zakladka=outgoing",
            label: "Wysłane",
            count: outgoing.length,
            active: tab === "outgoing",
            attention: outgoing.filter(needsReply).length,
          },
          { href: "/panel/swap?zakladka=closed", label: "Zakończone", count: closed.length, active: tab === "closed" },
        ]}
      />

      {shown.length ? (
        <ul className="svc-list">
          {shown.map((proposal) => {
            const iAmInitiator = proposal.initiator_id === user.id;
            const mine = iAmInitiator
              ? { brand: proposal.initiator_brand, model: proposal.initiator_model, price: proposal.initiator_price, year: proposal.initiator_year, image: proposal.initiator_image }
              : { brand: proposal.receiver_brand, model: proposal.receiver_model, price: proposal.receiver_price, year: proposal.receiver_year, image: proposal.receiver_image };
            const other = iAmInitiator
              ? { brand: proposal.receiver_brand, model: proposal.receiver_model, price: proposal.receiver_price, year: proposal.receiver_year, image: proposal.receiver_image }
              : { brand: proposal.initiator_brand, model: proposal.initiator_model, price: proposal.initiator_price, year: proposal.initiator_year, image: proposal.initiator_image };
            const otherName = iAmInitiator ? proposal.receiver_name : proposal.initiator_name;
            const reply = needsReply(proposal);
            const isOpen = OPEN.includes(proposal.status);
            const statusLabel = reply
              ? proposal.status === "countered" ? "Nowe warunki" : "Nowa propozycja"
              : isOpen ? "Czeka na drugą stronę" : SWAP_STATUS_LABELS[proposal.status] || proposal.status;
            const iPay =
              (proposal.cash_direction === "initiator_pays" && iAmInitiator) ||
              (proposal.cash_direction === "receiver_pays" && !iAmInitiator);
            const cashText =
              proposal.cash_direction === "none" || !proposal.cash_amount
                ? "Bez dopłaty"
                : iPay ? `Dopłacasz ${formatPrice(proposal.cash_amount)}` : `Otrzymujesz ${formatPrice(proposal.cash_amount)}`;

            return (
              <li key={proposal.id} className={`svc-row svc-row-swap${reply ? " needs-action" : ""}`}>
                <div className="svc-pair">
                  <div className="svc-pair-car">
                    <VehicleThumb src={mine.image} fallback={<SwapIcon size={18} />} />
                    <div>
                      <span>Twoje</span>
                      <strong>{mine.brand} {mine.model}</strong>
                      <small>{mine.year} · {formatPrice(mine.price)}</small>
                    </div>
                  </div>
                  <span className="svc-pair-arrow" aria-label="w zamian za"><ArrowLeftRight size={15} /></span>
                  <div className="svc-pair-car">
                    <VehicleThumb src={other.image} fallback={<SwapIcon size={18} />} />
                    <div>
                      <span>{otherName}</span>
                      <strong>{other.brand} {other.model}</strong>
                      <small>{other.year} · {formatPrice(other.price)}</small>
                    </div>
                  </div>
                </div>
                <div className="svc-row-main">
                  <div className="svc-row-tags">
                    <Badge tone={reply ? "warning" : swapTone(proposal.status)}>{statusLabel}</Badge>
                  </div>
                  <div className={`svc-cash${iPay ? " is-out" : proposal.cash_direction === "none" ? "" : " is-in"}`}>
                    <Wallet size={14} /> {cashText}
                  </div>
                  <div className="svc-row-meta">
                    <span><Clock3 size={12} /> {formatRelative(proposal.updated_at)}</span>
                  </div>
                </div>
                <div className="svc-row-action">
                  <Link href={`/panel/swap/${proposal.id}`} className={`btn btn-sm ${reply ? "btn-primary" : "btn-outline"}`}>
                    {reply ? "Odpowiedz" : "Szczegóły"} <ArrowRight size={14} />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ServiceEmpty
          icon={<ArrowLeftRight size={24} />}
          title={
            tab === "closed"
              ? "Brak zakończonych zamian"
              : tab === "outgoing" ? "Nie wysłano jeszcze propozycji zamiany" : "Brak otrzymanych propozycji"
          }
          description={
            tab === "closed"
              ? "Zakończone, odrzucone i wygasłe propozycje trafią tutaj jako historia."
              : matches
                ? `Mamy ${matches} ${pluralize(matches, "dopasowanie", "dopasowania", "dopasowań")} dla Twoich aut. Sprawdź je i wyślij pierwszą propozycję.`
                : "Włącz zamianę w ogłoszeniu i określ, na jakie auto chcesz się zamienić. Pokażemy pasujące oferty."
          }
          actions={
            <>
              <Link href="/panel/swap/dopasowania" className="btn btn-primary btn-sm">Sprawdź dopasowania</Link>
              <Link href="/zamiana" className="btn btn-ghost btn-sm">Wszystkie auta na zamianę</Link>
            </>
          }
          hint={
            tab !== "outgoing" && outgoing.length ? (
              <Link href="/panel/swap?zakladka=outgoing">Masz {outgoing.length} {pluralize(outgoing.length, "wysłaną propozycję", "wysłane propozycje", "wysłanych propozycji")} →</Link>
            ) : tab !== "incoming" && incoming.length ? (
              <Link href="/panel/swap?zakladka=incoming">Masz {incoming.length} {pluralize(incoming.length, "otrzymaną propozycję", "otrzymane propozycje", "otrzymanych propozycji")} →</Link>
            ) : null
          }
        />
      )}

      <ServiceNotice icon={<Wallet size={16} />} action={{ href: "/swap", label: "Jak działa Swap" }}>
        Dopłata to propozycja stron, nie wycena. Akceptacja otwiera dalsze rozmowy — platforma nie przenosi własności.
      </ServiceNotice>
    </ServicePage>
  );
}
