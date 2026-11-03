import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  Check,
  CircleAlert,
  FileText,
  Info,
  Play,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  BODY_VIEW_LABEL,
  DAMAGE_SEVERITY_LABEL,
  DAMAGE_TYPE_LABEL,
  PROOF_CATEGORIES,
  PROOF_STAGES,
  type ProofCategory,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { ProofOverview } from "@/lib/types";

export function ProofPublic({
  proof,
  isOwner,
  listingId,
}: {
  proof: ProofOverview | null;
  isOwner: boolean;
  listingId: number;
}) {
  if (!proof) {
    return (
      <section className="detail-section" id="proof">
        <div className="proof-public">
          <div className="proof-public-head">
            <div>
              <h2><ShieldCheck size={19} /> Brykado Proof</h2>
              <p>
                Sprzedający nie dodał jeszcze uporządkowanej dokumentacji stanu pojazdu.
                Możesz zapytać o dodatkowe zdjęcia i filmy w wiadomości.
              </p>
            </div>
            <Badge tone="neutral">Brak materiałów</Badge>
          </div>
          {isOwner ? (
            <Link href={`/panel/proof/${listingId}`} className="btn btn-outline btn-sm" style={{ marginTop: 14 }}>
              Dodaj dokumentację Proof
            </Link>
          ) : (
            <Link href="/proof" className="link-arrow" style={{ marginTop: 14 }}>
              Jak działa Brykado Proof
            </Link>
          )}
        </div>
      </section>
    );
  }

  const mediaByStage = PROOF_STAGES.map((stage) => ({
    stage,
    items: proof.media.filter(
      (item) => PROOF_CATEGORIES[item.proof_category as ProofCategory]?.stage === stage,
    ),
  })).filter((group) => group.items.length);

  return (
    <section className="detail-section" id="proof">
      <div className="proof-public">
        <div className="proof-public-head">
          <div>
            <h2><ShieldCheck size={20} /> Brykado Proof</h2>
            <p>
              Dokumentacja stanu dodana przez sprzedającego. Pokazuje wykonane materiały,
              nie jest badaniem technicznym ani niezależną inspekcją.
            </p>
            <div className="cluster" style={{ marginTop: 9 }}>
              <Badge tone="info">Materiały dodane przez sprzedającego</Badge>
              {proof.checklist.format_verified === 1 ? (
                <Badge tone="mint"><Check size={11} /> Format zweryfikowany</Badge>
              ) : (
                <Badge tone="neutral">Bez weryfikacji formatu</Badge>
              )}
              <Badge tone="neutral">Aktualizacja: {formatDate(proof.checklist.updated_at)}</Badge>
            </div>
          </div>
          <div className="proof-progress">
            <div
              className="proof-progress-ring"
              style={{ "--value": proof.completeness } as React.CSSProperties}
              aria-label={`Kompletność wymaganych materiałów: ${proof.completeness}%`}
            >
              <div>
                <strong>{proof.completeness}%</strong>
                <small>materiałów</small>
              </div>
            </div>
          </div>
        </div>

        <div className="proof-stages">
          {PROOF_STAGES.map((stage) => {
            const progress = proof.stages[stage] || { required: 0, provided: 0, complete: false };
            return (
              <div key={stage} className={`proof-stage${progress.complete ? " complete" : ""}`}>
                <span>{stage}</span>
                <strong>
                  {progress.complete ? <Check size={11} /> : null}
                  {progress.provided}/{progress.required || "—"}
                </strong>
              </div>
            );
          })}
        </div>

        <p className="proof-disclaimer">
          <Info size={12} style={{ display: "inline", marginRight: 4 }} />
          Procent oznacza kompletność wymaganych materiałów, a nie sprawność techniczną
          pojazdu, bezwypadkowość ani gwarancję stanu.
        </p>

        <div className="stack-lg" style={{ marginTop: 20 }}>
          {mediaByStage.map((group) => (
            <div key={group.stage}>
              <h3 style={{ marginBottom: 9 }}>{group.stage}</h3>
              <div className="proof-category-grid">
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="proof-category-card"
                  >
                    <div className="proof-category-media">
                      {item.kind === "video" ? (
                        <>
                          <video src={item.url} preload="metadata" muted />
                          <span className="proof-media-play"><Play size={16} /></span>
                        </>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.url} alt={item.proof_title || PROOF_CATEGORIES[item.proof_category as ProofCategory]?.label || "Dokumentacja"} loading="lazy" />
                      )}
                    </div>
                    <div>
                      <span>{PROOF_CATEGORIES[item.proof_category as ProofCategory]?.stage || "Materiał"}</span>
                      <strong>{item.proof_title || PROOF_CATEGORIES[item.proof_category as ProofCategory]?.label || item.proof_category}</strong>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        {proof.damageMarkers.length ? (
          <div style={{ marginTop: 22 }}>
            <h3 style={{ marginBottom: 9 }}>Zgłoszone wady i uszkodzenia</h3>
            <div className="proof-damage-list">
              {proof.damageMarkers.map((marker) => (
                <div key={marker.id} className="proof-damage-item">
                  <CircleAlert size={15} />
                  <div>
                    <strong>
                      {DAMAGE_TYPE_LABEL[marker.damage_type] || marker.damage_type} ·{" "}
                      {DAMAGE_SEVERITY_LABEL[marker.severity] || marker.severity}
                    </strong>
                    <span>
                      {BODY_VIEW_LABEL[marker.body_view] || marker.body_view}
                      {marker.description ? ` — ${marker.description}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : proof.media.length ? (
          <p className="proof-disclaimer" style={{ marginTop: 18 }}>
            Sprzedający nie zgłosił żadnych wad w sekcji „Wady i uszkodzenia”. Brak
            zgłoszenia nie potwierdza, że pojazd jest bezwypadkowy lub bez usterek.
          </p>
        ) : null}

        {proof.documents.length ? (
          <div style={{ marginTop: 22 }}>
            <h3 style={{ marginBottom: 9 }}>Dokumenty udostępnione publicznie</h3>
            <div className="proof-document-list">
              {proof.documents.map((document) => (
                <a
                  key={document.id}
                  href={document.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="proof-document-link"
                >
                  <FileText size={14} /> {document.title} <ArrowUpRight size={12} style={{ marginLeft: "auto" }} />
                </a>
              ))}
            </div>
          </div>
        ) : null}

        <div className="cluster" style={{ marginTop: 18 }}>
          {isOwner ? (
            <Link href={`/panel/proof/${listingId}`} className="btn btn-outline btn-sm">
              <Camera size={15} /> Edytuj dokumentację Proof
            </Link>
          ) : null}
          <Link href="/proof" className="link-arrow">
            Czym jest Brykado Proof <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
