import type { Metadata } from "next";
import Link from "next/link";
import { Bell, BellOff, Bookmark, Search, Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSavedSearches } from "@/lib/queries/user";
import { getPlatformStats } from "@/lib/queries/listings";
import { deleteSavedSearchAction, toggleSavedSearchNotifyAction } from "@/lib/actions/listings";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { buildCatalogUrl } from "@/lib/format";
import { BODY_LABEL, FUEL_LABEL } from "@/lib/constants";
import type { ListingFilters } from "@/lib/types";

export const metadata: Metadata = {
  title: "Zapisane wyszukiwania",
  robots: { index: false, follow: false },
};

function criteriaSummary(filters: ListingFilters): string {
  const parts: string[] = [];
  if (filters.marka) parts.push(filters.marka);
  if (filters.model) parts.push(filters.model);
  if (filters.nadwozie) parts.push(BODY_LABEL[filters.nadwozie] || "");
  if (filters.paliwo) parts.push(FUEL_LABEL[filters.paliwo] || "");
  if (filters.cena_do) parts.push(`do ${filters.cena_do.toLocaleString("pl-PL")} zł`);
  if (filters.rok_od) parts.push(`od ${filters.rok_od}`);
  if (filters.lokalizacja) parts.push(filters.lokalizacja);
  if (filters.deal) parts.push("Brykado Deal");
  if (filters.proof) parts.push("Brykado Proof");
  if (filters.swap) parts.push("Brykado Swap");
  return parts.filter(Boolean).join(" · ") || "Wszystkie samochody";
}

function searchUrl(query: string): string {
  try {
    const filters = JSON.parse(query) as ListingFilters;
    return buildCatalogUrl({
      ...filters,
      wyposazenie: filters.wyposazenie,
    } as Record<string, string | number | boolean | string[] | undefined>);
  } catch {
    return "/samochody";
  }
}

export default async function SavedSearchesPage({
  searchParams,
}: {
  searchParams: Promise<{ usunieto?: string; zmieniono?: string }>;
}) {
  const user = await requireUser("/panel/zapisane-wyszukiwania");
  const params = await searchParams;
  const searches = getSavedSearches(user.id);
  const platform = getPlatformStats();

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Zapisane wyszukiwania</h1>
          <p>Wróć do wybranych kryteriów i włącz powiadomienia o nowych pasujących samochodach.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/samochody" className="btn btn-primary"><Search size={14} /> Nowe wyszukiwanie</Link>
        </div>
      </div>

      {params.usunieto ? <div className="alert alert-success panel-alert">Wyszukiwanie zostało usunięte.</div> : null}
      {params.zmieniono ? <div className="alert alert-success panel-alert">Ustawienia powiadomień zostały zmienione.</div> : null}

      {searches.length ? (
        <div className="saved-searches-list">
          {searches.map((search) => {
            let filters: ListingFilters = {};
            try {
              filters = JSON.parse(search.query_json) as ListingFilters;
            } catch {
              filters = {};
            }
            return (
              <div className="saved-search-card" key={search.id}>
                <span className="saved-search-icon"><Bookmark size={19} /></span>
                <div className="saved-search-main">
                  <strong>{search.name}</strong>
                  <span>{criteriaSummary(filters)}</span>
                  <small>{search.notify ? <><Bell size={11} /> Powiadomienia włączone</> : <><BellOff size={11} /> Powiadomienia wyłączone</>}</small>
                </div>
                <div className="saved-search-actions">
                  <Link href={searchUrl(search.query_json)} className="btn btn-outline btn-sm">Otwórz wyniki</Link>
                  <form action={toggleSavedSearchNotifyAction}>
                    <input type="hidden" name="id" value={search.id} />
                    <button type="submit" className="icon-button" title={search.notify ? "Wyłącz powiadomienia" : "Włącz powiadomienia"} aria-label={search.notify ? "Wyłącz powiadomienia" : "Włącz powiadomienia"}>
                      {search.notify ? <Bell size={15} /> : <BellOff size={15} />}
                    </button>
                  </form>
                  <form action={deleteSavedSearchAction}>
                    <input type="hidden" name="id" value={search.id} />
                    <ConfirmSubmitButton className="icon-button" message="Czy usunąć zapisane wyszukiwanie?">
                      <Trash2 size={15} />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bookmark size={24} />}
          title="Nie masz zapisanych wyszukiwań"
          description="Ustaw filtry w katalogu i kliknij „Zapisz wyszukiwanie”. Możesz włączyć powiadomienia o nowych ofertach pasujących do kryteriów."
          context={
            <div className="pv2-empty-context">
              <span>W katalogu jest {platform?.active ?? 0} aktywnych ogłoszeń. Zapisz filtry, żeby wracać do nich jednym kliknięciem.</span>
            </div>
          }
          action={{ href: "/samochody", label: "Przejdź do katalogu" }}
        />
      )}
    </>
  );
}
