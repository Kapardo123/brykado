import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getFavoriteListings } from "@/lib/queries/listings";
import { getRecentlyViewedListings } from "@/lib/queries/user";
import { ListingCard } from "@/components/listing-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Ulubione",
  robots: { index: false, follow: false },
};

export default async function FavoritesPage() {
  const user = await requireUser("/panel/ulubione");
  const favorites = getFavoriteListings(user.id);
  const recentlyViewed = getRecentlyViewedListings(user.id, 4).filter(
    (listing) => !favorites.some((favorite) => favorite.id === listing.id),
  );

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Ulubione</h1>
          <p>Zapisane ogłoszenia. Otrzymasz powiadomienie, gdy sprzedający obniży cenę.</p>
        </div>
        <div className="panel-page-actions">
          <span className="badge badge-mint"><Heart size={11} /> {favorites.length} zapisanych</span>
        </div>
      </div>

      {favorites.length ? (
        <div className="car-grid car-grid-3">
          {favorites.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      ) : (
        <EmptyState
          icon={<Heart size={25} />}
          title="Nie masz jeszcze ulubionych samochodów"
          description="Kliknij serce na karcie lub stronie ogłoszenia, aby zapisać auto. Wróć do niego później i sprawdź, czy pojawiło się w negocjacjach lub zamianie."
          context={
            <div className="pv2-empty-context">
              <span>{recentlyViewed.length ? `Ostatnio oglądałeś ${recentlyViewed.length} aut — są poniżej.` : "Oglądane auta pojawią się poniżej, gdy zaczniesz przeglądać katalog."}</span>
            </div>
          }
          action={{ href: "/samochody", label: "Przeglądaj samochody" }}
        />
      )}

      {recentlyViewed.length ? (
        <section className="section-tight">
          <div className="section-head" style={{ marginTop: 38 }}>
            <div className="section-head-copy">
              <span className="section-index">Historia przeglądania</span>
              <h2>Ostatnio oglądane</h2>
            </div>
            <Link href="/samochody" className="link-arrow"><Search size={14} /> Szukaj więcej</Link>
          </div>
          <div className="car-grid car-grid-3">
            {recentlyViewed.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
          </div>
        </section>
      ) : null}
    </>
  );
}
