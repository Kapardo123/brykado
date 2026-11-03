import type { Metadata } from "next";
import Link from "next/link";
import { CarFront, Eye, EyeOff, Search, Star, Trash2, Undo2 } from "lucide-react";
import { adminListings } from "@/lib/queries/admin";
import { adminListingAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice, formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Moderacja ogłoszeń",
  robots: { index: false, follow: false },
};

const statuses = [
  { value: "all", label: "Wszystkie" },
  { value: "active", label: "Aktywne" },
  { value: "hidden", label: "Ukryte" },
  { value: "removed", label: "Usunięte" },
  { value: "sold", label: "Sprzedane" },
  { value: "draft", label: "Szkice" },
];

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; komunikat?: string }>;
}) {
  const params = await searchParams;
  const status = statuses.some((item) => item.value === params.status) ? params.status || "all" : "all";
  const query = (params.q || "").trim();
  const listings = adminListings(query, status || "all");

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Ogłoszenia</h1><p>Przeglądaj treści i podejmuj działania moderacyjne. Każda operacja trafia do dziennika.</p></div>
      </div>

      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      <div className="panel-tabs">
        {statuses.map((item) => (
          <Link key={item.value} href={`/panel/admin/ogloszenia${item.value === "all" ? "" : `?status=${item.value}`}`} className={`panel-tab${status === item.value ? " active" : ""}`}>{item.label}</Link>
        ))}
      </div>
      <form method="get" className="panel-search-row">
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="filter-search" style={{ flex: 1 }}>
          <Search size={15} />
          <input name="q" defaultValue={query} placeholder="Marka, model, sprzedający lub ID" aria-label="Szukaj ogłoszeń" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm">Szukaj</button>
      </form>

      <div className="table-wrap">
        <table className="data-table admin-table">
          <thead>
            <tr><th>Ogłoszenie</th><th>Sprzedający</th><th>Cena</th><th>Status</th><th>Widoczność</th><th>Akcje</th></tr>
          </thead>
          <tbody>
            {listings.map((listing) => {
              const meta = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
              return (
                <tr key={listing.id}>
                  <td>
                    <div className="td-title">
                      {listing.primary_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={listing.primary_image} alt="" className="td-thumb" />
                      ) : null}
                      <div>
                        <Link href={`/panel/admin/ogloszenia?q=${encodeURIComponent(listing.public_id)}`}><strong>{listing.brand} {listing.model}</strong></Link>
                        <div className="tiny muted">{listing.year} · {listing.public_id} · {formatRelative(listing.created_at)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="small">{listing.seller_name}</span></td>
                  <td><span className="panel-price">{formatPrice(listing.price)}</span></td>
                  <td><Badge tone={meta.tone}>{meta.label}</Badge></td>
                  <td>
                    <div className="cluster">
                      {listing.is_featured === 1 ? <Badge tone="mint"><Star size={10} /> Wyróżnione</Badge> : <span className="tiny muted">Zwykłe</span>}
                      {listing.is_demo === 1 ? <Badge tone="warning">Demo</Badge> : null}
                    </div>
                  </td>
                  <td>
                    <div className="td-actions">
                      {listing.status === "active" ? (
                        <Link href={`/samochody/${listing.slug}`} target="_blank" className="icon-button" aria-label="Podgląd publiczny"><Eye size={14} /></Link>
                      ) : null}
                      {listing.status !== "hidden" ? (
                        <form action={adminListingAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <button type="submit" name="action" value="hide" className="icon-button" title="Ukryj" aria-label="Ukryj"><EyeOff size={14} /></button>
                        </form>
                      ) : (
                        <form action={adminListingAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <button type="submit" name="action" value="restore" className="icon-button" title="Przywróć" aria-label="Przywróć"><Undo2 size={14} /></button>
                        </form>
                      )}
                      <form action={adminListingAction}>
                        <input type="hidden" name="listingId" value={listing.id} />
                        <button type="submit" name="action" value={listing.is_featured === 1 ? "unfeature" : "feature"} className="icon-button" title={listing.is_featured === 1 ? "Wyłącz wyróżnienie" : "Wyróżnij"} aria-label={listing.is_featured === 1 ? "Wyłącz wyróżnienie" : "Wyróżnij"}><Star size={14} /></button>
                      </form>
                      {listing.status !== "removed" ? (
                        <form action={adminListingAction}>
                          <input type="hidden" name="listingId" value={listing.id} />
                          <button type="submit" name="action" value="remove" className="icon-button" title="Usuń z platformy" aria-label="Usuń z platformy"><Trash2 size={14} /></button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!listings.length ? (
              <tr><td colSpan={6}><div className="table-empty">Brak ogłoszeń spełniających kryteria.</div></td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <div className="admin-warning">
        <CarFront size={17} />
        <p>Ukrycie nie usuwa danych. Usunięcie przez moderację ustawia status „Usunięte” i blokuje ofertę w katalogu.</p>
      </div>
    </>
  );
}
