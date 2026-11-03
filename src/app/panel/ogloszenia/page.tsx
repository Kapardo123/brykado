import type { Metadata } from "next";
import Link from "next/link";
import {
  CarFront,
  Copy,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  EyeOff,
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
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice, formatRelative } from "@/lib/format";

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
  const query = (params.q || "").trim().toLowerCase();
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
  const statusTone = (value: string) => LISTING_STATUS_META[value] || LISTING_STATUS_META.draft;

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Moje ogłoszenia</h1>
          <p>Zarządzaj samochodami, statusami i widocznością. Każde ogłoszenie możesz edytować bez opłat.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary">
            <Plus size={15} /> Dodaj samochód
          </Link>
        </div>
      </div>

      {params.zapisano === "1" ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Ogłoszenie zostało zapisane.</div> : null}
      {params.usunieto === "1" ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Ogłoszenie zostało usunięte.</div> : null}
      {params.zmieniono ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Status ogłoszenia został zmieniony.</div> : null}
      {params.masowo ? <div className="alert alert-success panel-alert"><CheckCircle2 size={17} /> Zaktualizowano {params.masowo} ogłoszeń.</div> : null}
      {params.blad ? <div className="alert alert-error panel-alert">{params.blad}</div> : null}

      <div className="panel-tabs">
        {statusTabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/panel/ogloszenia${tab.value === "all" ? "" : `?status=${tab.value}`}`}
            className={`panel-tab${status === tab.value ? " active" : ""}`}
          >
            {tab.label}
            <span style={{ marginLeft: 4, opacity: 0.55 }}>
              {tab.value === "all" ? allListings.length : counts.get(tab.value) || 0}
            </span>
          </Link>
        ))}
      </div>

      <form method="get" className="panel-search-row">
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="filter-search" style={{ flex: 1 }}>
          <Search size={15} />
          <input name="q" defaultValue={params.q || ""} placeholder="Szukaj po marce, modelu lub ID" aria-label="Szukaj ogłoszeń" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm">Szukaj</button>
      </form>

      {listings.length ? (
        <>
          <form id="bulk-listings-form" action={bulkListingAction} className="bulk-toolbar">
            <label className="checkbox-label">
              <span>Zaznacz ogłoszenia, aby wykonać akcję masową.</span>
            </label>
            <div className="cluster">
              <select name="action" className="select" style={{ width: 185, minHeight: 35, fontSize: 11 }}>
                <option value="activate">Aktywuj</option>
                <option value="hide">Ukryj</option>
                <option value="sold">Oznacz jako sprzedane</option>
                <option value="draft">Zapisz jako robocze</option>
              </select>
              <button type="submit" className="btn btn-outline btn-sm">Wykonaj</button>
            </div>
          </form>

          <div className="table-wrap panel-listing-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Samochód</th>
                  <th>Cena</th>
                  <th>Status</th>
                  <th>Wyświetlenia</th>
                  <th>Dodano</th>
                  <th>Akcje</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => {
                  const meta = statusTone(listing.status);
                  return (
                    <tr key={listing.id}>
                      <td data-label="Wybór">
                        <input
                          type="checkbox"
                          name="listingIds"
                          value={listing.id}
                          form="bulk-listings-form"
                          aria-label={`Wybierz ${listing.brand} ${listing.model}`}
                          style={{ accentColor: "var(--mint-strong)" }}
                        />
                      </td>
                      <td data-label="Samochód">
                        <div className="td-title">
                          {listing.primary_image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={listing.primary_image} alt="" className="td-thumb" />
                          ) : (
                            <span className="td-thumb" style={{ display: "grid", placeItems: "center" }}><CarFront size={16} /></span>
                          )}
                          <div>
                            <strong>{listing.brand} {listing.model}</strong>
                            <div className="tiny muted">{listing.year} · {listing.location_city} · {listing.public_id}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Cena"><span className="panel-price">{formatPrice(listing.price)}</span></td>
                      <td data-label="Status">
                        <div className="panel-listing-status">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          {listing.deal_enabled === 1 ? <span className="tiny muted">Deal</span> : null}
                          {listing.swap_available === 1 ? <span className="tiny muted">Swap</span> : null}
                        </div>
                      </td>
                      <td data-label="Wyświetlenia"><span className="small"><Eye size={12} /> {listing.views}</span></td>
                      <td data-label="Dodano"><span className="tiny muted">{formatRelative(listing.published_at || listing.created_at)}</span></td>
                      <td data-label="Akcje">
                        <div className="td-actions">
                          <Link href={`/panel/ogloszenia/${listing.id}/edytuj`} className="icon-button" title="Edytuj" aria-label="Edytuj">
                            <Pencil size={14} />
                          </Link>
                          {listing.status === "active" ? (
                            <Link href={`/samochody/${listing.slug}`} className="icon-button" title="Zobacz publicznie" aria-label="Zobacz publicznie">
                              <Eye size={14} />
                            </Link>
                          ) : null}
                          <form action={cloneListingAction}>
                            <input type="hidden" name="listingId" value={listing.id} />
                            <button type="submit" className="icon-button" title="Kopiuj ogłoszenie" aria-label="Kopiuj ogłoszenie">
                              <Copy size={14} />
                            </button>
                          </form>
                          {listing.status === "active" ? (
                            <>
                              <form action={changeListingStatusAction}>
                                <input type="hidden" name="listingId" value={listing.id} />
                                <input type="hidden" name="status" value="hidden" />
                                <button type="submit" className="icon-button" title="Ukryj" aria-label="Ukryj"><EyeOff size={14} /></button>
                              </form>
                              <form action={changeListingStatusAction}>
                                <input type="hidden" name="listingId" value={listing.id} />
                                <input type="hidden" name="status" value="sold" />
                                <button type="submit" className="btn btn-outline btn-sm">Sprzedane</button>
                              </form>
                            </>
                          ) : listing.status === "draft" || listing.status === "hidden" ? (
                            <form action={changeListingStatusAction}>
                              <input type="hidden" name="listingId" value={listing.id} />
                              <input type="hidden" name="status" value="active" />
                              <button type="submit" className="btn btn-outline btn-sm">Aktywuj</button>
                            </form>
                          ) : listing.status === "sold" ? (
                            <form action={changeListingStatusAction}>
                              <input type="hidden" name="listingId" value={listing.id} />
                              <input type="hidden" name="status" value="active" />
                              <button type="submit" className="btn btn-outline btn-sm">Przywróć</button>
                            </form>
                          ) : null}
                          <form action={deleteListingAction}>
                            <input type="hidden" name="listingId" value={listing.id} />
                            <ConfirmSubmitButton
                              className="icon-button"
                              message={`Czy na pewno usunąć ogłoszenie ${listing.brand} ${listing.model}? Tej operacji nie można cofnąć.`}
                            >
                              <Trash2 size={14} />
                            </ConfirmSubmitButton>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState
          icon={<CarFront size={25} />}
          title={query || status !== "all" ? "Brak wyników" : "Nie masz jeszcze ogłoszeń"}
          description={
            query || status !== "all"
              ? "Zmień filtr lub wyczyść wyszukiwanie."
              : "Dodaj pierwszy samochód bezpłatnie. Możesz zapisać wersję roboczą i wrócić do niej później."
          }
          action={{ href: "/panel/ogloszenia/dodaj", label: "Dodaj samochód" }}
          secondaryAction={status !== "all" || query ? { href: "/panel/ogloszenia", label: "Wyczyść filtr" } : undefined}
        />
      )}
    </>
  );
}
