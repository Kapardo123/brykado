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

function ProofEmpty({ isOwner, listingId }: { isOwner: boolean; listingId: number }) {
  return (
    <section className="listing-section listing-proof listing-proof-empty" id="proof">
      <div className="listing-proof-banner">
        <span className="listing-proof-icon"><ShieldCheck size={24} /></span>
        <div className="listing-proof-copy">
          <span className="listing-proof-eyebrow">Brykado Proof</span>
          <h2>Dokumentacja stanu pojazdu</h2>
          <p>
            Sprzedający nie dodał jeszcze uporządkowanej dokumentacji zdjęć, filmów
            i zgłoszonych wad. Możesz zapytać o dodatkowe materiały w wiadomości.
          </p>
        </div>
        <Badge tone="neutral">Brak dokumentacji</Badge>
      </div>
      <div className="listing-proof-empty-grid">
        <span><Camera size={18} /> Zdjęcia</span>
        <span><Play size={18} /> Filmy</span>
        <span><CircleAlert size={18} /> Wady</span>
        <span><FileText size={18} /> Dokumenty</span>
      </div>
      <div className="listing-proof-actions">
        {isOwner ? (
          <Link href={`/panel/proof/${listingId}`} className="btn btn-primary">
            Uzupełnij Brykado Proof
          </Link>
        ) : (
          <Link href="/proof" className="link-arrow">
            Jak działa Brykado Proof <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
    </section>
  );
}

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
    return <ProofEmpty isOwner={isOwner} listingId={listingId} />;
  }

  const hasMaterials = proof.media.length > 0 || proof.documents.length > 0 || proof.damageMarkers.length > 0;
  if (!isOwner && !hasMaterials) {
    return <ProofEmpty isOwner={false} listingId={listingId} />;
  }

  const mediaByStage = PROOF_STAGES.map((stage) => ({
    stage,
    items: proof.media.filter(
      (item) => PROOF_CATEGORIES[item.proof_category as ProofCategory]?.stage === stage,
    ),
  })).filter((group) => group.items.length);
  const photoCount = proof.media.filter((item) => item.kind === "image").length;
  const videoCount = proof.media.filter((item) => item.kind === "video").length;
  const damageCount = proof.damageMarkers.length;
  const documentCount = proof.documents.length;
  const isIncomplete = proof.completeness < 100;
  const statusLabel = isIncomplete ? "Dokumentacja częściowa" : "Dokumentacja kompletna";
  const statItems = [
    { icon: Camera, count: photoCount, label: "zdjęć" },
    { icon: Play, count: videoCount, label: "filmów" },
    { icon: CircleAlert, count: damageCount, label: "zgłoszonych wad" },
    { icon: FileText, count: documentCount, label: "dokumentów" },
  ];
  const visibleStats = isOwner || !isIncomplete ? statItems : statItems.filter((item) => item.count > 0);

  if (isOwner && isIncomplete) {
    return (
      <section className="listing-section listing-proof listing-proof-owner-compact" id="proof">
        <div className="listing-proof-banner">
          <span className="listing-proof-icon"><ShieldCheck size={24} /></span>
          <div className="listing-proof-copy">
            <span className="listing-proof-eyebrow">Brykado Proof</span>
            <h2>Dokumentacja stanu pojazdu</h2>
            <p>
              Uzupełnij materiały, aby kupujący zobaczył zdjęcia, filmy, zgłoszone wady
              i dokumenty w jednym miejscu.
            </p>
          </div>
          <Badge tone="info">W trakcie uzupełniania</Badge>
        </div>
        <div className="listing-proof-owner-compact-progress">
          <div>
            <span>Kompletność materiałów</span>
            <strong>{proof.completeness}%</strong>
          </div>
          <div className="listing-proof-progress" aria-hidden="true">
            <span style={{ width: `${proof.completeness}%` }} />
          </div>
        </div>
        <div className="listing-proof-owner-compact-meta">
          <span>{photoCount} zdjęć</span>
          <span>{videoCount} filmów</span>
          <span>{damageCount} zgłoszonych wad</span>
          <span>{documentCount} dokumentów</span>
          <span>Aktualizacja: {formatDate(proof.checklist.updated_at)}</span>
        </div>
        <div className="listing-proof-actions">
          <Link href={`/panel/proof/${listingId}`} className="btn btn-primary">
            Uzupełnij Brykado Proof
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="listing-section listing-proof" id="proof">
      <div className="listing-proof-banner">
        <span className="listing-proof-icon"><ShieldCheck size={24} /></span>
        <div className="listing-proof-copy">
          <span className="listing-proof-eyebrow">Brykado Proof</span>
          <h2>Dokumentacja stanu pojazdu</h2>
          <p>
            Materiały uporządkowane przez sprzedającego. Pokazują zdjęcia, filmy,
            zgłoszone wady i dokumenty — nie są niezależną inspekcją techniczną.
          </p>
        </div>
        <Badge tone={isIncomplete ? "info" : "mint"}>{statusLabel}</Badge>
      </div>

      <div className={`listing-proof-stats${visibleStats.length < 4 ? " listing-proof-stats-partial" : ""}`}>
        {visibleStats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label}>
              <Icon size={18} />
              <strong>{item.count}</strong>
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      <div className="listing-proof-meta">
        <span>Materiały dodane przez sprzedającego</span>
        {proof.checklist.format_verified === 1 ? <span><Check size={13} /> Format zweryfikowany</span> : null}
        <span>Aktualizacja: {formatDate(proof.checklist.updated_at)}</span>
      </div>

      {!isOwner && isIncomplete ? (
        <p className="listing-inline-note">
          <Info size={16} />
          Dokumentacja jest niepełna. Pokazujemy wyłącznie materiały udostępnione
          przez sprzedającego; kompletność materiałów nie jest oceną stanu pojazdu.
        </p>
      ) : (
        <p className="listing-inline-note">
          <Info size={16} />
          Brykado Proof pokazuje kompletność materiałów, a nie stan techniczny pojazdu
          ani niezależną weryfikację bezwypadkowości.
        </p>
      )}

      {mediaByStage.length ? (
        <div className="listing-proof-gallery">
          {mediaByStage.map((group) => (
            <div className="listing-proof-stage" key={group.stage}>
              <h3>{group.stage}</h3>
              <div className="listing-proof-media-grid">
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="listing-proof-media"
                  >
                    <div className="listing-proof-media-visual">
                      {item.kind === "video" ? (
                        <>
                          <video src={item.url} preload="metadata" muted />
                          <span className="listing-proof-play"><Play size={16} /></span>
                        </>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.url}
                          alt={item.proof_title || PROOF_CATEGORIES[item.proof_category as ProofCategory]?.label || "Dokumentacja"}
                          loading="lazy"
                        />
                      )}
                    </div>
                    <span>{PROOF_CATEGORIES[item.proof_category as ProofCategory]?.stage || "Materiał"}</span>
                    <strong>
                      {item.proof_title || PROOF_CATEGORIES[item.proof_category as ProofCategory]?.label || item.proof_category}
                    </strong>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="listing-empty">Brak opublikowanych materiałów zdjęciowych lub wideo.</p>
      )}

      {proof.damageMarkers.length ? (
        <div className="listing-proof-block">
          <h3>Zgłoszone wady i uszkodzenia</h3>
          <div className="listing-proof-damages">
            {proof.damageMarkers.map((marker) => (
              <div key={marker.id} className="listing-proof-damage">
                <CircleAlert size={16} />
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
        <p className="listing-inline-note">
          <Info size={16} />
          Sprzedający nie zgłosił wad. Brak zgłoszenia nie potwierdza bezwypadkowości
          ani braku usterek.
        </p>
      ) : null}

      {proof.documents.length ? (
        <div className="listing-proof-block">
          <h3>Dokumenty udostępnione publicznie</h3>
          <div className="listing-proof-documents">
            {proof.documents.map((document) => (
              <a
                key={document.id}
                href={document.url}
                target="_blank"
                rel="noopener noreferrer"
                className="listing-proof-document"
              >
                <FileText size={15} /> {document.title}
                <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <div className="listing-proof-actions">
        {isOwner ? (
          <Link href={`/panel/proof/${listingId}`} className="btn btn-outline">
            <Camera size={16} /> Edytuj dokumentację Proof
          </Link>
        ) : (
          <Link href="/proof" className="link-arrow">
            Czym jest Brykado Proof <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
    </section>
  );
}
