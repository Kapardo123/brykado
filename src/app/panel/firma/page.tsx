import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CarFront,
  Check,
  Clock3,
  ExternalLink,
  Eye,
  MapPin,
  MessageCircle,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { getUserBusiness, requireUser } from "@/lib/auth";
import { getSellerPerformance, getUserStats } from "@/lib/queries/user";
import { getUserListings } from "@/lib/queries/listings";
import { requestBusinessVerificationAction } from "@/lib/actions/user";
import { BusinessProfileForm, CreateBusinessForm } from "@/components/panel/business-forms";
import { ImageUploader } from "@/components/panel/image-uploader";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Profil firmy",
  robots: { index: false, follow: false },
};

export default async function BusinessPage({
  searchParams,
}: {
  searchParams: Promise<{ utworzono?: string; weryfikacja?: string; status?: string; blad?: string }>;
}) {
  const user = await requireUser("/panel/firma");
  const params = await searchParams;
  const business = await getUserBusiness(user.id);

  if (!business) {
    return (
      <>
        <div className="panel-page-head">
          <div><h1>Profil firmy</h1><p>Zbuduj wiarygodny profil dla komisu lub salonu.</p></div>
        </div>
        <CreateBusinessForm defaultEmail={user.email} defaultCity={user.city || ""} />
      </>
    );
  }

  const stats = getUserStats(user.id);
  const listings = getUserListings(user.id);
  const performance = getSellerPerformance(listings.map((listing) => listing.id));
  const activeListings = listings.filter((listing) => listing.status === "active").length;
  const activeLabel = activeListings === 1 ? "aktywne auto" : activeListings < 5 ? "aktywne auta" : "aktywnych aut";
  const contactsLabel = stats.conversations === 1 ? "kontakt" : stats.conversations < 5 ? "kontakty" : "kontaktów";
  const verification = business.verification_status;
  const verificationLabel =
    verification === "verified"
      ? "Profil zweryfikowany"
      : verification === "pending"
        ? "Weryfikacja w toku"
        : verification === "rejected"
          ? "Weryfikacja odrzucona"
          : "Profil niezweryfikowany";

  return (
    <>
      <div className="panel-page-head">
        <div>
          <div className="cluster">
            <Badge tone={verification === "verified" ? "mint" : verification === "pending" ? "warning" : "neutral"}>
              {verification === "verified" ? <BadgeCheck size={11} /> : verification === "pending" ? <Clock3 size={11} /> : <TriangleAlert size={11} />}
              {verificationLabel}
            </Badge>
            <span className="tiny muted">Profil firmy · bezpłatne ogłoszenia</span>
          </div>
          <h1>{business.name}</h1>
          <p>
            Zarządzaj danymi firmy, logo i prezentacją. Wystawianie samochodów jest bezpłatne
            na tych samych zasadach co dla osób prywatnych.
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href="/panel/firma/statystyki" className="btn btn-outline"><BarChart3 size={14} /> Statystyki</Link>
          <Link href="/wystaw" className="btn btn-primary"><CarFront size={14} /> Dodaj auto</Link>
        </div>
      </div>

      {params.utworzono ? <div className="alert alert-success panel-alert"><Check size={16} /> Profil firmy został utworzony.</div> : null}
      {params.weryfikacja === "wyslano" ? <div className="alert alert-success panel-alert"><Check size={16} /> Wniosek o weryfikację został przekazany do moderacji.</div> : null}
      {params.blad ? <div className="alert alert-error panel-alert">Nie udało się wykonać operacji.</div> : null}

      <div className="business-summary">
        <div className="business-logo-box">
          <ImageUploader purpose="business" currentUrl={business.logo_url} name={business.name} shape="square" />
        </div>
        <div className="business-summary-info">
          <h2>{business.name}</h2>
          <p>{business.description || "Uzupełnij opis firmy, aby kupujący wiedzieli, czego się spodziewać."}</p>
          <div className="business-summary-meta">
            <span><MapPin size={13} /> {business.city || "Brak miasta"}</span>
            <span><Clock3 size={13} /> {business.opening_hours || "Brak godzin pracy"}</span>
            {business.website ? (
              <a href={business.website} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink size={13} /> {business.website.replace(/^https?:\/\//, "")}</a>
            ) : null}
          </div>
        </div>
        <div className="business-summary-stats">
          <div><strong>{activeListings}</strong><span>{activeLabel}</span></div>
          <div><strong>{stats.total_views.toLocaleString("pl-PL")}</strong><span>wyświetleń</span></div>
          <div><strong>{stats.conversations}</strong><span>{contactsLabel}</span></div>
        </div>
      </div>

      <div className="business-columns">
        <div className="panel-card">
          <div className="panel-card-head">
            <div><h2><Building2 size={16} /> Dane firmy</h2><p>Widoczne przy Twoich ogłoszeniach</p></div>
          </div>
          <div className="panel-card-body">
            <BusinessProfileForm
              business={{
                name: business.name,
                nip: business.nip || "",
                description: business.description || "",
                address: business.address || "",
                city: business.city || "",
                postalCode: business.postal_code || "",
                region: business.region || "",
                phone: business.phone || "",
                email: business.email || "",
                website: business.website || "",
                openingHours: business.opening_hours || "",
              }}
            />
          </div>
        </div>

        <div className="stack-md">
          <div className="panel-card">
            <div className="panel-card-head"><div><h2><ShieldCheck size={16} /> Weryfikacja</h2></div></div>
            <div className="panel-card-body">
              <p className="tiny muted">
                Weryfikacja polega na sprawdzeniu przez moderację danych firmy. Nie jest
                gwarancją jakości pojazdów ani uczciwości transakcji. Nie pokazujemy odznaki
                przed wykonaniem procesu.
              </p>
              {verification === "verified" ? (
                <div className="alert alert-success" style={{ marginTop: 12 }}><BadgeCheck size={16} /> Profil firmy został zweryfikowany.</div>
              ) : verification === "pending" ? (
                <div className="alert alert-warning" style={{ marginTop: 12 }}><Clock3 size={16} /> Wniosek oczekuje na sprawdzenie.</div>
              ) : (
                <form action={requestBusinessVerificationAction} style={{ marginTop: 12 }}>
                  <button type="submit" className="btn btn-outline btn-sm">Poproś o weryfikację</button>
                </form>
              )}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-head"><div><h2>Szybki podgląd</h2></div></div>
            <div className="panel-card-body">
              <div className="settings-side-row"><span><CarFront size={13} /> Aktywne ogłoszenia</span><strong>{activeListings}</strong></div>
              <div className="settings-side-row"><span><Eye size={13} /> Wyświetlenia</span><strong>{stats.total_views.toLocaleString("pl-PL")}</strong></div>
              <div className="settings-side-row"><span><MessageCircle size={13} /> Rozmowy</span><strong>{stats.conversations}</strong></div>
              <div className="settings-side-row"><span><ShieldCheck size={13} /> Proof</span><strong>{stats.average_proof == null ? "—" : `${stats.average_proof}%`}</strong></div>
              <Link href="/panel/firma/statystyki" className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>Pełne statystyki <BarChart3 size={13} /></Link>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-head"><div><h2>Najlepsze ogłoszenia</h2></div></div>
            <div className="panel-list panel-card-body-flush">
              {performance.slice(0, 3).map((row) => {
                const listing = listings.find((item) => item.id === row.listing_id);
                if (!listing) return null;
                return (
                  <Link href={`/panel/ogloszenia/${listing.id}/edytuj`} key={listing.id} className="panel-list-item">
                    {listing.primary_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.primary_image} alt="" className="panel-list-thumb" />
                    ) : null}
                    <span className="panel-list-main">
                      <strong>{listing.brand} {listing.model}</strong>
                      <span>{formatPrice(listing.price)} · {row.views} wyświetleń</span>
                      <small>
                        {row.conversations} {row.conversations === 1 ? "kontakt" : row.conversations < 5 ? "kontakty" : "kontaktów"}
                        {" · "}
                        {row.favorites} {row.favorites === 1 ? "ulubione" : "ulubionych"}
                      </small>
                    </span>
                  </Link>
                );
              })}
              {!performance.length ? <div className="panel-empty"><span>Brak danych. Dodaj pierwsze ogłoszenie.</span></div> : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
