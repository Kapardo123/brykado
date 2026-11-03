import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Check, ClipboardCheck, ExternalLink, ShieldCheck, X } from "lucide-react";
import { listProofsForAdmin } from "@/lib/queries/proof";
import { adminProofAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Moderacja Proof",
  robots: { index: false, follow: false },
};

export default async function AdminProofPage({
  searchParams,
}: {
  searchParams: Promise<{ komunikat?: string }>;
}) {
  const params = await searchParams;
  const proofs = listProofsForAdmin();

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Dokumentacje Proof</h1>
          <p>
            Sprawdzaj format materiałów. Weryfikacja nie może być traktowana jako
            potwierdzenie stanu technicznego, bezwypadkowości ani jakości pojazdu.
          </p>
        </div>
        <div className="panel-page-actions"><Badge tone="proof"><ClipboardCheck size={11} /> {proofs.length} dokumentacji</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      <div className="table-wrap">
        <table className="data-table admin-table">
          <thead><tr><th>Ogłoszenie</th><th>Sprzedający</th><th>Materiały</th><th>Kompletność</th><th>Weryfikacja</th><th>Status auta</th><th>Akcje</th></tr></thead>
          <tbody>
            {proofs.map((proof) => {
              const listingStatus = LISTING_STATUS_META[proof.listing_status] || LISTING_STATUS_META.draft;
              return (
                <tr key={proof.id}>
                  <td>
                    <div>
                      <strong>{proof.brand} {proof.model} {proof.year}</strong>
                      <div className="tiny muted">Aktualizacja {formatDate(proof.updated_at)}</div>
                    </div>
                  </td>
                  <td className="small">{proof.seller_name}</td>
                  <td>{proof.media_count}</td>
                  <td>
                    <div className="performance-bar">
                      <span>{proof.completeness}%</span>
                      <span className="performance-bar-track"><i style={{ width: `${proof.completeness}%` }} /></span>
                    </div>
                  </td>
                  <td>
                    <Badge tone={proof.format_verified === 1 ? "mint" : "neutral"}>
                      {proof.format_verified === 1 ? <BadgeCheck size={10} /> : <ShieldCheck size={10} />}
                      {proof.format_verified === 1 ? "Format zweryfikowany" : "Bez weryfikacji"}
                    </Badge>
                  </td>
                  <td><Badge tone={listingStatus.tone}>{listingStatus.label}</Badge></td>
                  <td>
                    <div className="td-actions">
                      {proof.listing_status === "active" ? (
                        <Link href={`/samochody/${proof.slug}#proof`} target="_blank" className="icon-button" aria-label="Podgląd Proof"><ExternalLink size={14} /></Link>
                      ) : null}
                      <form action={adminProofAction} className="admin-inline-form">
                        <input type="hidden" name="checklistId" value={proof.id} />
                        <input name="notes" className="input admin-inline-note" placeholder="Notatka" maxLength={1000} />
                        {proof.format_verified === 1 ? (
                          <button type="submit" name="action" value="clear" className="btn btn-outline btn-sm">Cofnij</button>
                        ) : (
                          <button type="submit" name="action" value="verify_format" className="btn btn-primary btn-sm"><Check size={12} /> Format OK</button>
                        )}
                        <button type="submit" name="action" value="reject" className="btn btn-danger-ghost btn-sm"><X size={12} /> Odrzuć</button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!proofs.length ? <tr><td colSpan={7}><div className="table-empty">Brak dokumentacji Proof.</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="admin-warning">
        <ShieldCheck size={17} />
        <p>Materiały publiczne należą do sprzedającego. Nie przenoś ich ani nie wykorzystuj w innych ogłoszeniach.</p>
      </div>
    </>
  );
}
