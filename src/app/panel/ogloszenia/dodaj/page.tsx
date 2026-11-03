import type { Metadata } from "next";
import { requireUser, getUserBusiness } from "@/lib/auth";
import { getCatalogFacets } from "@/lib/queries/listings";
import { ListingWizard } from "@/components/panel/listing-wizard";

export const metadata: Metadata = {
  title: "Dodaj samochód",
  robots: { index: false, follow: false },
};

export default async function AddListingPage() {
  const user = await requireUser("/panel/ogloszenia/dodaj");
  const business = await getUserBusiness(user.id);
  const facets = getCatalogFacets();

  return (
    <>
      <div className="panel-page-head">
        <div>
          <span className="section-index">Bezpłatna publikacja</span>
          <h1>Dodaj samochód</h1>
          <p>
            Wystawienie ogłoszenia kosztuje 0 zł. Możesz włączyć Brykado Deal i Swap,
            a dokumentację Proof uzupełnić później.
          </p>
        </div>
        <div className="panel-page-actions">
          <span className="badge badge-mint">0 zł za ogłoszenie</span>
        </div>
      </div>
      <ListingWizard brands={facets.brands} models={facets.models} hasBusiness={Boolean(business)} />
    </>
  );
}
