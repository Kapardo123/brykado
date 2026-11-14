import type { Metadata } from "next";
import Link from "next/link";
import {
  CarFront,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import {
  bulkListingAction,
  changeListingStatusAction,
  cloneListingAction,
  deleteListingAction,
} from "@/lib/actions/listings";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SelectAllListings } from "@/components/panel/select-all-listings";
import { CopyListingId } from "@/components/panel/copy-listing-id";
import { LISTING_STATUS_META } from "@/lib/status";
import { CATEGORY_LABEL } from "@/lib/constants";
import { formatPrice, formatRelative, pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Moje ogłoszenia",
  robots: { index: false, follow: false },
};

const statusTabs = [
  { value: "all", label: "Wszystkie" },
  { value: "active", label: "Aktywne" },
  { value: "draft", label: "Wersje robocze" },
  { value: "hidden", label: "Ukryte" },
  { value: "sold", label: "Sprzedane" },
];

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; zapisano?: string; usunieto?: string; zmieniono?: string; masowo?: string; blad?: string }>;
}) {
  const user = await requireUser("/panel/ogloszenia");
  const params = await searchParams;
  const allListings = getUserListings(user.id);
  const status = statusTabs.some((tab) => tab.value === params.status) ? params.status : "all";
  const rawQuery = (params.q || "").trim();
  const query = rawQuery.toLowerCase();
  const listings = allListings.filter((listing) => {
    if (status !== "all" && listing.status !== status) return false;
    if (query) {
      const haystack = `${listing.brand} ${listing.model} ${listing.version || ""} ${listing.public_id}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
  const counts = new Map<string, number>();
  for (const listing of allListings) counts.set(listing.status, (counts.get(listing.status) || 0) + 1);
  const statusCounts = {
    active: counts.get("active") || 0,
    draft: counts.get("draft") || 0,
    hidden: counts.get("hidden") || 0,
    sold: counts.get("sold") || 0,
  };

  function tabHref(value: string) {
    const next = new URLSearchParams();
    if (value !== "all") next.set("status", value);
    if (rawQuery) next.set("q", rawQuery);
    return `/panel/ogloszenia${next.size ? `?${next.toString()}` : ""}`;
  }

  return (
    <div className="panel-listings-page">
      <div className="panel-page-head">
        <div>
          <h1>Moje ogłoszenia</h1>
          <p>Zmień status, ukryj ogłoszenie albo oznacz auto jako sprzedane. Edycja jest bezpłatna.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/wystaw" className="btn btn-primary"><Plus size={15} /> Dodaj pojazd</Link>
        </div>
      </div>

      {params.zapisano === "1" ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Ogłoszenie zostało zapisane.</div> : null}
      {params.usunieto === "1" ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Ogłoszenie zostało usunięte.</div> : null}
      {params.zmieniono ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Status ogłoszenia został zmieniony.</div> : null}
      {params.masowo ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Zaktualizowano {params.masowo} ogłoszeń.</div> : null}
      {params.blad ? <div className="alert alert-error panel-alert">{params.blad}</div> : null}

      <div className="panel-toolbar">
        <div className="panel-tabs">
          {statusTabs.map((tab) => (
            <Link key={tab.value} href={tabHref(tab.value)} className={`panel-tab${status === tab.value ? " active" : ""}`}>
              {tab.label}
              <span className="pill">{tab.value === "all" ? allListings.length : counts.get(tab.value) || 0}</span>
            </Link>
          ))}
        </div>
      </div>

      <form method="get" className="panel-search-row">
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="filter-search" style={{ flex: 1 }}>
          <Search size={15} />
          <input name="q" defaultValue={rawQuery} placeholder="Szukaj po marce, modelu lub ID" aria-label="Szukaj ogłoszeń" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm">Szukaj</button>
      </form>

      {listings.length ? (
        <>
          <form id="bulk-listings-form" action={bulkListingAction} className="bulk-toolbar">
            <span className="checkbox-label">Zaznacz ogłoszenia, aby wykonać akcję masową.</span>
            <SelectAllListings />
            <div className="cluster">
              <select name="action" className="select">
                <option value="activate">Aktywuj</option>
                <option value="hide">Ukryj</option>
                <option value="sold">Oznacz jako sprzedane</option>
                <option value="draft">Zapisz jako robocze</option>
              </select>
              <button type="submit" className="btn btn-outline btn-sm">Wykonaj</button>
            </div>
          </form>

          <div className="panel-listing-head">
            <span className="panel-listing-head-check" aria-hidden="true" />
            <span>Pojazd</span>
            <span>Cena</span>
            <span>Status</span>
            <span>Wyświetlenia</span>
            <span>Dodano</span>
            <span>Akcje</span>
          </div>

          <div className="panel-listing-list">
            {listings.map((listing) => {
              const meta = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
              const isActive = listing.status === "active";
              return (
                <article className="panel-listing-row" key={listing.id}>
                  <label className="panel-listing-check">
                    <input type="checkbox" name="listingIds" value={listing.id} form="bulk-listings-form" aria-label={`Wybierz ${listing.brand} ${listing.model}`} />
                  </label>

                  <div className="panel-listing-car">
                    {listing.primary_image ? (
                      <img src={listing.primary_image} alt="" />
                    ) : (
                      <span className="panel-listing-thumb-empty"><CarFront size={18} /></span>
                    )}
                    <div className="panel-listing-car-copy">
                      <strong>{listing.brand} {listing.model}</strong>
                      <span>{CATEGORY_LABEL[listing.vehicle_category as keyof typeof CATEGORY_LABEL] || "Pojazd"} · {listing.year} · {listing.location_city}</span>
                      <div className="panel-listing-tags">
                        {listing.deal_enabled === 1 ? <span className="panel-listing-tag">Deal</span> : null}
                        {listing.proof_media_count && listing.proof_media_count > 0 ? <span className="panel-listing-tag proof">Proof</span> : null}
                        {listing.swap_available === 1 ? <span className="panel-listing-tag swap">Swap</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="panel-listing-price">{formatPrice(listing.price)}</div>
                  <div className="panel-listing-status"><Badge tone={meta.tone}>{meta.label}</Badge></div>
                  <div className="panel-listing-stat">{listing.views} {pluralize(listing.views, "wyświetlenie", "wyświetlenia", "wyświetleń")}</div>
                  <div className="panel-listing-date">{formatRelative(listing.published_at || listing.created_at)}</div>

                  <div className="panel-listing-actions">
                    <Link href={`/panel/ogloszenia/${listing.id}/edytuj`} className="btn btn-outline btn-sm"><Pencil size={13} /> Edytuj</Link>
                    <Link href={`/samochody/${listing.slug}`} className="btn btn-ghost btn-sm"><Eye size={13} /> Zobacz</Link>
                    <details className="panel-more">
                      <summary aria-label={`Więcej działań dla ${listing.brand} ${listing.model}`} title="Więcej działań">
                        <MoreHorizontal size={16} />
                      </summary>
                      <div className="panel-more-menu">
                        <form action={cloneListingAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <button type="submit"><Copy size={14} /> Duplikuj</button>
                        </form>
                        <CopyListingId value={listing.public_id} />
                        <form action={deleteListingAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <ConfirmSubmitButton className="danger" message={`Czy na pewno usunąć ogłoszenie ${listing.brand} ${listing.model}? Tej operacji nie można cofnąć.`}>
                            <Trash2 size={14} /> Usuń
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </details>
                  </div>

                  <div className="panel-listing-status-actions">
                    {isActive ? (
                      <>
                        <form action={changeListingStatusAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <input type="hidden" name="status" value="hidden" />
                          <button type="submit" className="pv2-status-btn"><EyeOff size={13} /> Ukryj</button>
                        </form>
                        <form action={changeListingStatusAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <input type="hidden" name="status" value="sold" />
                          <button type="submit" className="pv2-status-btn"><CheckCircle2 size={13} /> Oznacz jako sprzedane</button>
                        </form>
                      </>
                    ) : null}
                    {listing.status === "draft" || listing.status === "hidden" ? (
                      <form action={changeListingStatusAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <input type="hidden" name="status" value="active" />
                        <button type="submit" className="pv2-status-btn"><Eye size={13} /> Aktywuj</button>
                      </form>
                    ) : null}
                    {listing.status === "sold" ? (
                      <form action={changeListingStatusAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <input type="hidden" name="status" value="active" />
                        <button type="submit" className="pv2-status-btn"><RotateCcw size={13} /> Przywróć</button>
                      </form>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <EmptyState
          compact
          icon={<CarFront size={25} />}
          title={query || status !== "all" ? "Brak wyników" : "Nie masz jeszcze ogłoszeń"}
          description={
            query || status !== "all"
              ? "Zmień filtr lub wyczyść wyszukiwanie."
              : "Dodaj pierwszy samochód bezpłatnie. Możesz zapisać wersję roboczą i wrócić do niej później."
          }
          context={
            <div className="pv2-empty-context">
              <span>Masz {allListings.length} {pluralize(allListings.length, "ogłoszenie", "ogłoszenia", "ogłoszeń")}: {statusCounts.active} aktywnych, {statusCounts.draft} roboczych, {statusCounts.hidden} ukrytych, {statusCounts.sold} sprzedanych.</span>
              {status !== "all" || query ? <Link href="/panel/ogloszenia">Pokaż wszystkie</Link> : null}
            </div>
          }
          action={{ href: "/wystaw", label: "Dodaj samochód" }}
          secondaryAction={status !== "all" || query ? { href: "/panel/ogloszenia", label: "Wyczyść filtr" } : undefined}
        />
      )}
    </div>
  );
}
