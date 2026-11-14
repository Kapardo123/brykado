import type { Metadata } from "next";
import { requireUser, getUserBusiness } from "@/lib/auth";
import { getCatalogFacets } from "@/lib/queries/listings";
import { ListingCreator } from "@/components/creator/listing-creator";
import "../styles/panel-v2.css";

export const metadata: Metadata = {
  title: "Wystaw pojazd",
  description: "Wystaw samochód, motocykl, maszynę lub przyczepę na Brykado w 7 prostych krokach. Publikacja jest bezpłatna.",
  robots: { index: false, follow: false },
};

export default async function CreateListingPage() {
  const user = await requireUser("/wystaw");
  const business = await getUserBusiness(user.id);
  const facets = getCatalogFacets();

  return (
    <div className="panel-app panel-app-wizard-only creator-standalone">
      <div className="creator-page">
        <ListingCreator
          brands={facets.catalogBrands.map(({ id, category, name }) => ({ id, category, name }))}
          hasBusiness={Boolean(business)}
          hasPhone={Boolean(user.phone)}
        />
      </div>
    </div>
  );
}
