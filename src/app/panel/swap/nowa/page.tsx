import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowLeft, Info } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get } from "@/lib/db/helpers";
import { getMySwapListings } from "@/lib/queries/swap";
import { SwapProposalForm } from "@/components/swap/swap-proposal-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import type { Listing } from "@/lib/types";

export const metadata: Metadata = {
  title: "Nowa propozycja zamiany",
  robots: { index: false, follow: false },
};

export default async function NewSwapPage({
  searchParams,
}: {
  searchParams: Promise<{ cel?: string; moje?: string }>;
}) {
  const user = await requireUser("/panel/swap/nowa");
  const params = await searchParams;
  const targetId = Number(params.cel);
  const initialMyId = Number(params.moje);
  const myListings = getMySwapListings(user.id);
  const target = Number.isInteger(targetId)
    ? get<Listing>(
        getDb(),
        `SELECT l.*,
           (SELECT url FROM vehicle_media m WHERE m.listing_id = l.id AND m.purpose = 'listing' ORDER BY m.position ASC, m.id ASC LIMIT 1) AS primary_image
         FROM vehicle_listings l WHERE l.id = ?`,
        [targetId],
      )
    : undefined;

  if (!target || target.status !== "active" || target.swap_available !== 1) {
    return (
      <EmptyState
        icon={<ArrowLeftRight size={24} />}
        title="Ta zamiana nie jest już dostępna"
        description="Ogłoszenie nie istnieje, nie jest aktywne lub jego właściciel wyłączył możliwość zamiany. Sprawdź inne samochody."
        context={
          <div className="pv2-empty-context">
            <span>Masz {myListings.length} aut z włączoną zamianą.</span>
          </div>
        }
        action={{ href: "/zamiana", label: "Przeglądaj zamiany" }}
      />
    );
  }
  if (target.seller_id === user.id) {
    return (
      <EmptyState
        icon={<Info size={24} />}
        title="To Twoje ogłoszenie"
        description="Nie możesz zaproponować zamiany samemu sobie. Wybierz samochód innego użytkownika."
        action={{ href: "/zamiana", label: "Znajdź auto na zamianę" }}
      />
    );
  }

  return (
    <>
      <div className="panel-page-head">
        <div>
          <Link href="/panel/swap" className="link-arrow" style={{ marginBottom: 8 }}>
            <ArrowLeft size={13} /> Centrum zamian
          </Link>
          <h1>Zaproponuj zamianę</h1>
          <p>Wybierz swój samochód, ustal dopłatę i wyślij propozycję. Druga strona może przyjąć warunki, odrzucić je lub odpowiedzieć kontrpropozycją.</p>
        </div>
        <div className="panel-page-actions">
          <Badge tone="swap"><ArrowLeftRight size={12} /> Brykado Swap</Badge>
        </div>
      </div>
      <div className="panel-card">
        <div className="panel-card-body">
          <SwapProposalForm
            target={{
              id: target.id,
              slug: target.slug,
              brand: target.brand,
              model: target.model,
              year: target.year,
              price: target.price,
              primary_image: target.primary_image,
            }}
            myListings={myListings.map((listing) => ({
              id: listing.id,
              brand: listing.brand,
              model: listing.model,
              year: listing.year,
              price: listing.price,
              primary_image: listing.primary_image,
            }))}
            initialMyListingId={Number.isInteger(initialMyId) ? initialMyId : undefined}
          />
        </div>
      </div>
    </>
  );
}
