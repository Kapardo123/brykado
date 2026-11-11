import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Info } from "lucide-react";
import { requireUser, getUserBusiness } from "@/lib/auth";
import { getCatalogFacets, getListingForOwner, getListingMedia } from "@/lib/queries/listings";
import { getSwapPreference } from "@/lib/services/swap";
import { getDb } from "@/lib/db";
import { safeJsonParse } from "@/lib/db/helpers";
import { ListingWizard, type EditingListing, type WizardValues } from "@/components/panel/listing-wizard";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Edytuj ogłoszenie",
  robots: { index: false, follow: false },
};

export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ zapisano?: string; skopiowano?: string }>;
}) {
  const user = await requireUser("/panel/ogloszenia");
  const { id } = await params;
  const query = await searchParams;
  const listingId = Number(id);
  if (!Number.isInteger(listingId)) notFound();
  const listing = getListingForOwner(listingId, user.id);
  if (!listing) notFound();
  const business = await getUserBusiness(user.id);
  if (listing.status === "sold" || listing.status === "removed") {
    return (
      <EmptyState
        icon={<Info size={24} />}
        title={listing.status === "sold" ? "Ogłoszenie jest oznaczone jako sprzedane" : "Ogłoszenie zostało usunięte"}
        description="Tego ogłoszenia nie można edytować w kreatorze. Możesz skopiować je jako nową wersję roboczą z listy ogłoszeń albo wrócić do panelu."
        action={{ href: "/panel/ogloszenia", label: "Wróć do ogłoszeń" }}
      />
    );
  }
  const media = getListingMedia(listing.id).filter((item) => item.kind === "image");
  const swap = getSwapPreference(getDb(), listing.id);
  const facets = getCatalogFacets();
  const status = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;

  const values: WizardValues = {
    category: listing.vehicle_category || "car",
    brand: listing.brand,
    model: listing.model,
    generation: listing.generation || "",
    version: listing.version || "",
    year: String(listing.year),
    mileage: String(listing.mileage),
    fuel: listing.fuel,
    transmission: listing.transmission,
    engineCc: listing.engine_cc == null ? "" : String(listing.engine_cc),
    powerHp: listing.power_hp == null ? "" : String(listing.power_hp),
    bodyType: listing.body_type || "",
    drive: listing.drive || "",
    doors: listing.doors == null ? "" : String(listing.doors),
    seats: listing.seats == null ? "" : String(listing.seats),
    standingPlaces: listing.standing_places == null ? "" : String(listing.standing_places),
    grossWeightKg: listing.gross_weight_kg == null ? "" : String(listing.gross_weight_kg),
    payloadKg: listing.payload_kg == null ? "" : String(listing.payload_kg),
    axles: listing.axles == null ? "" : String(listing.axles),
    euroStandard: listing.euro_standard || "",
    cabinType: listing.cabin_type || "",
    operatingHours: listing.operating_hours == null ? "" : String(listing.operating_hours),
    lengthMm: listing.length_mm == null ? "" : String(listing.length_mm),
    widthMm: listing.width_mm == null ? "" : String(listing.width_mm),
    heightMm: listing.height_mm == null ? "" : String(listing.height_mm),
    color: listing.color || "",
    countryOrigin: listing.country_origin || "",
    firstRegistration: listing.first_registration || "",
    vin: listing.vin || "",
    condition: listing.condition || "",
    accidentFreeDeclared:
      listing.accident_free_declared == null ? "" : listing.accident_free_declared === 1 ? "1" : "0",
    serviceHistory: listing.service_history || "",
    registeredInPl: listing.registered_in_pl === 1,
    vatInvoice: listing.vat_invoice || "",
    financingAvailable: listing.financing_available === 1,
    city: listing.location_city,
    region: listing.location_region || "",
    price: String(listing.price),
    description: listing.description,
    equipment: safeJsonParse<string[]>(listing.equipment_json, []),
    dealEnabled: listing.deal_enabled === 1,
    dealMinPrice: listing.deal_min_price == null ? "" : String(listing.deal_min_price),
    swapEnabled: listing.swap_available === 1,
    swapOpenToAny: swap?.open_to_any === 1,
    swapBrands: safeJsonParse<string[]>(swap?.interested_brands, []).join(", "),
    swapModels: safeJsonParse<string[]>(swap?.interested_models, []).join(", "),
    swapBodyTypes: safeJsonParse<string[]>(swap?.body_types, []),
    swapYearMin: swap?.year_min == null ? "" : String(swap.year_min),
    swapYearMax: swap?.year_max == null ? "" : String(swap.year_max),
    swapMaxMileage: swap?.max_mileage == null ? "" : String(swap.max_mileage),
    swapTargetMin: swap?.target_value_min == null ? "" : String(swap.target_value_min),
    swapTargetMax: swap?.target_value_max == null ? "" : String(swap.target_value_max),
    swapCashAddMax: swap?.cash_add_max == null ? "" : String(swap.cash_add_max),
    swapCashAcceptMax: swap?.cash_accept_max == null ? "" : String(swap.cash_accept_max),
    swapCity: swap?.city || "",
    swapDistance: swap?.max_distance_km == null ? "" : String(swap.max_distance_km),
  };

  const initial: EditingListing = {
    listingId: listing.id,
    values,
    media: media.map((item) => ({ id: item.id, url: item.url, kind: item.kind })),
  };

  return (
    <>
      <div className="panel-page-head">
        <div>
          <div className="cluster">
            <Badge tone={status.tone}>{status.label}</Badge>
            <span className="tiny muted">ID: {listing.public_id}</span>
          </div>
          <h1>Edytuj: {listing.brand} {listing.model}</h1>
          <p>Zmiany zapisują się na koncie. Publikacja i edycja są bezpłatne.</p>
        </div>
        <div className="panel-page-actions">
          <span className="panel-price">{formatPrice(listing.price)}</span>
          {listing.status === "active" ? (
            <Link href={`/samochody/${listing.slug}`} className="btn btn-outline">
              <ExternalLink size={14} /> Podgląd
            </Link>
          ) : null}
        </div>
      </div>
      {query.zapisano === "1" ? (
        <div className="alert alert-success panel-alert">Zmiany zostały zapisane.</div>
      ) : null}
      {query.skopiowano === "1" ? (
        <div className="alert alert-info panel-alert">
          Utworzono kopię ogłoszenia jako wersję roboczą. Sprawdź dane i opublikuj, gdy będzie gotowa.
        </div>
      ) : null}
      <ListingWizard
        brands={facets.catalogBrands.map(({ id, category, name }) => ({ id, category, name }))}
        models={facets.catalogModels.map(({ id, brand_id, name }) => ({ id, brand_id, name }))}
        initial={initial}
        hasBusiness={Boolean(business)}
      />
    </>
  );
}
