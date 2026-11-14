import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, Info } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get } from "@/lib/db/helpers";
import { getMySwapListings } from "@/lib/queries/swap";
import { SwapProposalForm } from "@/components/swap/swap-proposal-form";
import { ServiceEmpty, ServiceHeader, ServicePage, ServiceSection } from "@/components/panel/service-ui";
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

  if (!target || target.status !== "active" || target.swap_available !== 1 || target.seller_id === user.id) {
    const own = Boolean(target && target.seller_id === user.id);
    return (
      <ServicePage tone="swap">
        <ServiceEmpty
          icon={own ? <Info size={24} /> : <ArrowLeftRight size={24} />}
          title={own ? "To Twoje ogłoszenie" : "Ta zamiana nie jest już dostępna"}
          description={
            own
              ? "Nie możesz zaproponować zamiany samemu sobie. Wybierz samochód innego użytkownika."
              : "Ogłoszenie nie istnieje, nie jest aktywne albo właściciel wyłączył możliwość zamiany."
          }
          actions={
            <>
              <Link href="/zamiana" className="btn btn-primary btn-sm">Przeglądaj auta na zamianę</Link>
              <Link href="/panel/swap/dopasowania" className="btn btn-ghost btn-sm">Twoje dopasowania</Link>
            </>
          }
        />
      </ServicePage>
    );
  }

  return (
    <ServicePage tone="swap">
      <ServiceHeader
        back={{ href: "/panel/swap", label: "Wszystkie zamiany" }}
        eyebrow="Brykado Swap · nowa propozycja"
        title={`Zamiana na ${target.brand} ${target.model}`}
        description="Wybierz swoje auto, ustal dopłatę i wyślij propozycję. Druga strona może ją przyjąć, odrzucić albo zaproponować inną dopłatę."
      />
      <ServiceSection>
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
      </ServiceSection>
    </ServicePage>
  );
}
