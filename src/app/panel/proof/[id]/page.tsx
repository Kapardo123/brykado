import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Info,
  Play,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Video,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProofForOwner } from "@/lib/queries/proof";
import { ProofUploadButton } from "@/components/proof/proof-upload-button";
import { DamageMarkerTool } from "@/components/proof/damage-marker-tool";
import { Badge } from "@/components/ui/badge";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import {
  PROOF_CATEGORIES,
  PROOF_STAGES,
  type ProofCategory,
} from "@/lib/constants";
import {
  deleteProofMediaAction,
  toggleProofVisibilityAction,
} from "@/lib/actions/proof";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kreator Brykado Proof",
  robots: { index: false, follow: false },
};

export default async function ProofBuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dodano?: string; usunieto?: string; zmieniono?: string; blad?: string; akceptacja?: string }>;
}) {
  const user = await requireUser("/panel/proof");
  const { id } = await params;
  const query = await searchParams;
  const listingId = Number(id);
  if (!Number.isInteger(listingId)) notFound();
  const data = getProofForOwner(listingId, user.id);
  if (!data) notFound();
  const { listing, proof } = data;
  if (!proof) notFound();
  const mediaByCategory = new Map<string, typeof proof.media>();
  for (const item of proof.media) {
    const key = item.proof_category;
    const bucket = mediaByCategory.get(key) || [];
    bucket.push(item);
    mediaByCategory.set(key, bucket);
  }
  const documents = proof.documents;
  const isPublicProof = listing.status === "active";

  return (
    <>
      <div className="panel-page-head">
        <div>
          <Link href="/panel/proof" className="link-arrow" style={{ marginBottom: 8 }}>
            <ArrowLeft size={13} /> Centrum Proof
          </Link>
          <div className="cluster">
            <Badge tone={proof.checklist.format_verified === 1 ? "mint" : "warning"}>
              {proof.checklist.format_verified === 1 ? <Check size={11} /> : <Info size={11} />}
              {proof.checklist.format_verified === 1 ? "Format zweryfikowany" : "Materiały sprzedającego"}
            </Badge>
            <span className="tiny muted">Aktualizacja {formatDate(proof.checklist.updated_at)}</span>
          </div>
          <h1>{listing.brand} {listing.model} — Proof</h1>
          <p>Uzupełnij dowody stanu krok po kroku. Wszystkie materiały możesz później usunąć lub zmienić ich widoczność.</p>
        </div>
        <div className="panel-page-actions">
          {isPublicProof && proof.media.length ? (
            <Link href={`/samochody/${listing.slug}#proof`} className="btn btn-outline">
              <ExternalLink size={14} /> Podgląd publiczny
            </Link>
          ) : null}
          <Link href={`/panel/ogloszenia/${listing.id}/edytuj`} className="btn btn-ghost">
            Edytuj ogłoszenie
          </Link>
        </div>
      </div>

      {query.dodano === "wade" ? <div className="alert alert-success panel-alert"><Check size={16} /> Wada została wskazana w dokumentacji.</div> : null}
      {query.usunieto ? <div className="alert alert-success panel-alert"><Check size={16} /> Materiał został usunięty.</div> : null}
      {query.zmieniono ? <div className="alert alert-success panel-alert"><Check size={16} /> Widoczność materiału została zmieniona.</div> : null}
      {query.blad ? <div className="alert alert-error panel-alert">{query.blad}</div> : null}

      <div className="proof-builder-summary">
        <div className="proof-progress-ring proof-builder-ring" style={{ "--value": proof.completeness } as React.CSSProperties}>
          <div>
            <strong>{proof.completeness}%</strong>
            <small>materiałów</small>
          </div>
        </div>
        <div>
          <h2>Kompletność dokumentacji</h2>
          <p>
            Liczymy pełne etapy na podstawie wymaganych materiałów. To nie jest ocena
            stanu technicznego ani potwierdzenie bezwypadkowości.
          </p>
        </div>
        <div className="proof-builder-badges">
          <Badge tone="info"><Camera size={11} /> {proof.media.filter((item) => item.kind === "image").length} zdjęć</Badge>
          <Badge tone="info"><Video size={11} /> {proof.media.filter((item) => item.kind === "video").length} filmów</Badge>
          <Badge tone="info"><FileText size={11} /> {documents.length} dokumentów</Badge>
          <Badge tone="warning"><TriangleAlert size={11} /> {proof.damageMarkers.length} wad</Badge>
        </div>
      </div>

      {proof.media.length === 0 ? (
        <div className="proof-start-banner">
          <Camera size={22} />
          <div>
            <strong>Zacznij od zdjęć zewnętrznych</strong>
            <p>Wymagane są co najmniej ujęcia przodu, tyłu, lewego i prawego boku, dachu, felg oraz opon. Resztę możesz dodać później.</p>
          </div>
        </div>
      ) : null}

      <div className="proof-builder">
        {PROOF_STAGES.map((stage, stageIndex) => {
          const categories = (Object.entries(PROOF_CATEGORIES) as Array<[ProofCategory, (typeof PROOF_CATEGORIES)[ProofCategory]]>)
            .filter(([, definition]) => definition.stage === stage);
          const progress = proof.stages[stage] || { required: 0, provided: 0, complete: false };
          return (
            <section className="proof-builder-stage" key={stage} id={`proof-stage-${stageIndex + 1}`}>
              <div className="proof-builder-stage-head">
                <div>
                  <span className="proof-stage-number">{String(stageIndex + 1).padStart(2, "0")}</span>
                  <div>
                    <h2>{stage}</h2>
                    <p>{stageGuide(stage)}</p>
                  </div>
                </div>
                <Badge tone={progress.complete ? "mint" : "neutral"}>
                  {progress.complete ? <Check size={11} /> : null}
                  {progress.required ? `${progress.provided} / ${progress.required} wymaganych` : "Sekcja opcjonalna"}
                </Badge>
              </div>
              <div className="proof-category-editor-grid">
                {categories.map(([key, definition]) => {
                  const items = mediaByCategory.get(key) || [];
                  const docItems = key === "service_docs" ? documents : [];
                  return (
                    <div className="proof-editor-card" key={key}>
                      <div className="proof-editor-head">
                        <div>
                          <strong>{definition.label}</strong>
                          <span>{definition.required ? "Wymagane" : "Opcjonalne"} · {definition.kind === "image" ? "zdjęcie" : definition.kind === "video" ? "film" : "PDF"}</span>
                        </div>
                        {items.length || docItems.length ? <span className="proof-editor-count">{items.length + docItems.length}</span> : null}
                      </div>
                      {items.length ? (
                        <div className="proof-editor-items">
                          {items.map((item) => (
                            <div className="proof-editor-item" key={item.id}>
                              <a href={item.url} target="_blank" rel="noopener noreferrer" className="proof-editor-thumb">
                                {item.kind === "video" ? (
                                  <>
                                    <video src={item.url} muted preload="metadata" />
                                    <span><Play size={15} /></span>
                                  </>
                                ) : (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={item.url} alt="" loading="lazy" />
                                )}
                              </a>
                              <div className="proof-editor-item-info">
                                <strong>{item.proof_title || definition.label}</strong>
                                <span>{item.visibility === "public" ? "Publiczne" : "Prywatne"}</span>
                                <div className="proof-editor-item-actions">
                                  <form action={toggleProofVisibilityAction}>
                                    <input type="hidden" name="listingId" value={listing.id} />
                                    <input type="hidden" name="mediaId" value={item.id} />
                                    <button type="submit" className="icon-button" title="Zmień widoczność" aria-label="Zmień widoczność">
                                      {item.visibility === "public" ? <Eye size={13} /> : <EyeOff size={13} />}
                                    </button>
                                  </form>
                                  <form action={deleteProofMediaAction}>
                                    <input type="hidden" name="listingId" value={listing.id} />
                                    <input type="hidden" name="mediaId" value={item.id} />
                                    <ConfirmSubmitButton className="icon-button" message="Czy usunąć ten materiał z dokumentacji?">
                                      <Trash2 size={13} />
                                    </ConfirmSubmitButton>
                                  </form>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {docItems.length ? (
                        <div className="proof-editor-docs">
                          {docItems.map((document) => (
                            <div key={document.id} className="proof-editor-doc-row">
                              <a href={document.url} target="_blank" rel="noopener noreferrer">
                                <FileText size={14} /> {document.title}
                              </a>
                              <div className="cluster">
                                <span className="tiny muted">{document.visibility === "public" ? "Publiczny" : "Prywatny"}</span>
                                <form action={toggleProofVisibilityAction}>
                                  <input type="hidden" name="listingId" value={listing.id} />
                                  <input type="hidden" name="mediaId" value={document.media_id} />
                                  <button type="submit" className="icon-button" aria-label="Zmień widoczność dokumentu"><Eye size={13} /></button>
                                </form>
                                <form action={deleteProofMediaAction}>
                                  <input type="hidden" name="listingId" value={listing.id} />
                                  <input type="hidden" name="mediaId" value={document.media_id} />
                                  <ConfirmSubmitButton className="icon-button" message="Czy usunąć ten dokument?">
                                    <Trash2 size={13} />
                                  </ConfirmSubmitButton>
                                </form>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <ProofUploadButton
                        listingId={listing.id}
                        category={key}
                        label={definition.label}
                        kind={definition.kind}
                        required={definition.required}
                      />
                      {key === "service_docs" ? (
                        <p className="proof-doc-hint">
                          <EyeOff size={12} /> Dokumenty są domyślnie prywatne. Zasłoń dane osobowe,
                          jeśli chcesz udostępnić je publicznie.
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {stage === "Wady i uszkodzenia" ? (
                <div id="wady">
                  <DamageMarkerTool listingId={listing.id} markers={proof.damageMarkers.map((marker) => ({ ...marker }))} />
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="proof-final-notes">
        <div>
          <Info size={17} />
          <p>
            Nie dodawaj materiałów z innych pojazdów ani nie usuwaj oznaczeń dat. Moderacja
            może zgłosić niezgodność, a kupujący może zgłosić podejrzenie oszustwa.
          </p>
        </div>
        <div>
          <ShieldCheck size={17} />
          <p>
            Proof pokazuje wyłącznie materiał dodany przez sprzedającego. Nie jest
            certyfikacją techniczną. Oznaczenie „Format zweryfikowany” nie potwierdza stanu pojazdu.
          </p>
        </div>
        <Link href={isPublicProof ? `/samochody/${listing.slug}#proof` : `/panel/ogloszenia/${listing.id}/edytuj`} className="btn btn-dark btn-sm">
          {isPublicProof ? <>Zobacz publiczny profil Proof <ArrowRight size={14} /></> : "Aktywuj ogłoszenie"}
        </Link>
      </div>
    </>
  );
}

function stageGuide(stage: string): string {
  switch (stage) {
    case "Nadwozie":
      return "Zdjęcia z zewnątrz przy dobrym świetle. Pokaż całe auto, felgi i opony.";
    case "Wnętrze":
      return "Deska rozdzielcza, fotele, tylna kanapa, bagażnik, kierownica i licznik.";
    case "Stan techniczny":
      return "Komora silnika, uruchomienie i działanie wyposażenia. Dokumenty mogą pozostać prywatne.";
    case "Wady i uszkodzenia":
      return "Wskaż znane rysy, wgniecenia i usterki na sylwetce. Uczciwość jest ważniejsza niż idealny obraz.";
    case "Filmy":
      return "Krótkie filmy pokazują ruch i dźwięk. Ogranicz wielkość i czas nagrania.";
    default:
      return "";
  }
}
