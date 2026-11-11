import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  FileText,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Video,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getProofOverview } from "@/lib/queries/proof";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { LISTING_STATUS_META } from "@/lib/status";
import { PROOF_STAGES } from "@/lib/constants";
import { formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Proof",
  robots: { index: false, follow: false },
};

export default async function ProofCenterPage() {
  const user = await requireUser("/panel/proof");
  const listings = getUserListings(user.id).filter((listing) => listing.status !== "removed");
  const rows = listings.map((listing) => ({
    listing,
    proof: getProofOverview(listing.id, { includePrivate: true }),
  }));
  const started = rows.filter((row) => row.proof && row.proof.media.length + row.proof.documents.length > 0);
  const completedStages = rows.reduce(
    (sum, row) => sum + Object.values(row.proof?.stages || {}).filter((stage) => stage.complete).length,
    0,
  );
  const totalStages = rows.length * PROOF_STAGES.length;

  return (
    <>
      <div className="panel-page-head">
        <div>
          <span className="section-index">Więcej niż zdjęcia</span>
          <h1>Brykado Proof</h1>
          <p>
            Uporządkuj zdjęcia, filmy i zgłoszone wady według etapów. Proof nie jest
            certyfikacją techniczną ani niezależną inspekcją — pokazuje, co przekazał sprzedający.
          </p>
        </div>
        <div className="panel-page-actions">
          <Link href="/proof" className="btn btn-outline">
            <ShieldCheck size={15} /> Jak działa Proof
          </Link>
        </div>
      </div>

      <div className="proof-hero-panel">
        <div>
          <Badge tone="proof">Dokumentacja stanu</Badge>
          <h2>{started.length ? "Zbuduj pełniejszy obraz swojego auta" : "Pokaż kupującemu więcej"}</h2>
          <p>
            Kompletność dokumentacji liczymy na podstawie wymaganych materiałów.
            Nie oznacza ona sprawności pojazdu ani bezwypadkowości.
          </p>
        </div>
        <div className="proof-overall-score">
          <strong>{completedStages}/{totalStages}</strong>
          <span>ukończonych etapów dokumentacji</span>
        </div>
      </div>

      {listings.length ? (
        <div className="proof-listing-grid">
          {rows.map(({ listing, proof }) => {
            const status = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
            const completed = Object.values(proof?.stages || {}).filter((stage) => stage.complete).length;
            return (
              <article className="proof-listing-card" key={listing.id}>
                <div className="proof-listing-media">
                  {listing.primary_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={listing.primary_image} alt="" />
                  ) : (
                    <div className="proof-listing-placeholder"><Camera size={24} /></div>
                  )}
                  <div className="proof-listing-score">
                    <strong>{completed}/{PROOF_STAGES.length}</strong>
                    <span>etapów</span>
                  </div>
                  <Badge tone={status.tone} className="proof-listing-badge">{status.label}</Badge>
                </div>
                <div className="proof-listing-body">
                  <span className="tiny muted">{listing.year} · {listing.public_id}</span>
                  <h3>{listing.brand} {listing.model}</h3>
                  <div className="proof-listing-stats">
                    <span><Camera size={12} /> {proof?.media.filter((item) => item.kind === "image").length || 0} zdjęć</span>
                    <span><Video size={12} /> {proof?.media.filter((item) => item.kind === "video").length || 0} filmów</span>
                    <span><FileText size={12} /> {proof?.documents.length || 0} dokumentów</span>
                    <span><TriangleAlert size={12} /> {proof?.damageMarkers.length || 0} wad</span>
                  </div>
                  <div className="proof-listing-stages">
                    {PROOF_STAGES.map((stage) => {
                      const progress = proof?.stages[stage];
                      return (
                        <span key={stage} className={progress?.complete ? "done" : ""}>
                          {progress?.complete ? <Check size={10} /> : null}
                          {stage}
                        </span>
                      );
                    })}
                  </div>
                  <div className="proof-listing-foot">
                    <span className="tiny muted">
                      {proof ? `Aktualizacja ${formatRelative(proof.checklist.updated_at)}` : "Dokumentacja nie rozpoczęta"}
                    </span>
                    <Link href={`/panel/proof/${listing.id}`} className="btn btn-dark btn-sm">
                      {proof && proof.media.length + proof.documents.length > 0 ? "Kontynuuj dokumentację" : "Rozpocznij dokumentację"} <ArrowRight size={13} />
                    </Link>
                  </div>
                  {listing.status === "active" && proof && proof.media.length > 0 ? (
                    <Link href={`/samochody/${listing.slug}#proof`} className="proof-public-link">
                      Zobacz profil publiczny <ArrowRight size={12} />
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          compact
          icon={<ShieldCheck size={25} />}
          title="Dodaj ogłoszenie, aby zbudować dokumentację Proof"
          description="Proof jest opcjonalny i nie blokuje publikacji. Możesz zacząć od zdjęć zewnętrznych, a resztę uzupełnić później."
          action={{ href: "/wystaw", label: "Dodaj samochód za 0 zł" }}
          secondaryAction={{ href: "/proof", label: "Poznaj Brykado Proof" }}
        />
      )}

      <div className="proof-stage-callout">
        <div className="proof-stage-callout-icon"><Sparkles size={23} /></div>
        <div>
          <h3>Pięć etapów, jedna spójna historia</h3>
          <p>Nadwozie, wnętrze, stan techniczny, wady i filmy. Dodawaj tylko prawdziwe materiały.</p>
          <div className="proof-stage-chips">
            {["Nadwozie", "Wnętrze", "Stan techniczny", "Wady", "Filmy"].map((stage) => (
              <span key={stage}><Check size={11} /> {stage}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-cta-banner">
        <div>
          <h3><TriangleAlert size={16} /> Uczciwe oznaczenia</h3>
          <p>Materiały są podpisane jako dodane przez sprzedającego. Weryfikację formatu wykonuje moderator.</p>
        </div>
        <Link href="/bezpieczenstwo" className="btn btn-dark btn-sm">Zasady bezpieczeństwa</Link>
      </div>
    </>
  );
}
