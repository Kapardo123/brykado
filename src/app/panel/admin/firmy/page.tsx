import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Building2, Check, Clock3, ExternalLink, Mail, MapPin, Phone, X } from "lucide-react";
import { adminBusinesses } from "@/lib/queries/admin";
import { adminBusinessAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Weryfikacja firm",
  robots: { index: false, follow: false },
};

const statusLabels = {
  unverified: "Niezweryfikowana",
  pending: "Oczekuje",
  verified: "Zweryfikowana",
  rejected: "Odrzucona",
};

export default async function AdminBusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ komunikat?: string }>;
}) {
  const params = await searchParams;
  const businesses = adminBusinesses();

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Firmy i komisy</h1><p>Weryfikuj dane firm. Odznaka nie może sugerować jakości pojazdów ani bezpieczeństwa transakcji.</p></div>
        <div className="panel-page-actions"><Badge tone="neutral"><Building2 size={11} /> {businesses.length} firm</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      <div className="admin-business-grid">
        {businesses.map((business) => (
          <article className="admin-business-card" key={business.id}>
            <div className="admin-business-head">
              <span className="seller-logo">
                {business.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={business.logo_url} alt="" />
                ) : business.name.slice(0, 2)}
              </span>
              <div>
                <strong>{business.name}</strong>
                <span>{business.city || "Brak miasta"}{business.region ? `, ${business.region}` : ""}</span>
              </div>
              <Badge tone={business.verification_status === "verified" ? "mint" : business.verification_status === "pending" ? "warning" : business.verification_status === "rejected" ? "danger" : "neutral"}>
                {business.verification_status === "verified" ? <BadgeCheck size={11} /> : business.verification_status === "pending" ? <Clock3 size={11} /> : null}
                {statusLabels[business.verification_status]}
              </Badge>
            </div>
            <p>{business.description || "Brak opisu firmy."}</p>
            <div className="admin-business-meta">
              <span><MapPin size={12} /> {business.address || "Brak adresu"}, {business.postal_code || ""}</span>
              <span><Mail size={12} /> {business.email || "Brak e-maila"}</span>
              <span><Phone size={12} /> {business.phone || "Brak telefonu"}</span>
              <span>NIP: {business.nip || "nie podano"}</span>
            </div>
            <div className="admin-business-owner">
              <span>Właściciel: <strong>{business.owner_name}</strong> · {business.owner_email}</span>
              <span>{business.listing_count} ogłoszeń · zgłoszona {formatDate(business.created_at)}</span>
            </div>
            <div className="admin-business-actions">
              <Link href={`/panel/admin/ogloszenia?q=${encodeURIComponent(business.owner_name)}`} className="btn btn-outline btn-sm"><ExternalLink size={12} /> Ogłoszenia</Link>
              <form action={adminBusinessAction} className="admin-moderation-form">
                <input type="hidden" name="businessId" value={business.id} />
                <input name="notes" className="input" placeholder="Notatka weryfikacji" maxLength={1000} />
                {business.verification_status !== "verified" ? (
                  <button type="submit" name="action" value="verify" className="btn btn-primary btn-sm"><Check size={13} /> Zweryfikuj</button>
                ) : (
                  <button type="submit" name="action" value="pending" className="btn btn-outline btn-sm">Cofnij weryfikację</button>
                )}
                {business.verification_status !== "rejected" ? (
                  <button type="submit" name="action" value="reject" className="btn btn-danger-ghost btn-sm"><X size={13} /> Odrzuć</button>
                ) : null}
              </form>
            </div>
          </article>
        ))}
        {!businesses.length ? <div className="panel-card"><div className="panel-empty"><Building2 size={23} /><span>Brak profili firm.</span></div></div> : null}
      </div>
    </>
  );
}
