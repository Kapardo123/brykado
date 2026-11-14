import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Info,
  Pencil,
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
import { formatDate, pluralize } from "@/lib/format";
import { ProgressBar, ServiceHeader, ServiceNotice, ServicePage, ServiceBadge } from "@/components/panel/service-ui";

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

  const imageCount = proof.media.filter((item) => item.kind === "image").length;
  const videoCount = proof.media.filter((item) => item.kind === "video").length;
  const stageList = PROOF_STAGES.map((stage, index) => {
    const progress = proof.stages[stage] || { required: 0, provided: 0, complete: false };
    const optional = progress.required === 0;
    const stageCategories = (Object.entries(PROOF_CATEGORIES) as Array<[ProofCategory, (typeof PROOF_CATEGORIES)[ProofCategory]]>)
      .filter(([, definition]) => definition.stage === stage);
    const anyProvided = stageCategories.some(([key]) => (mediaByCategory.get(key)?.length ?? 0) > 0)
      || (stage === "Wady i uszkodzenia" && proof.damageMarkers.length > 0);
    return {
      stage,
      index,
      progress,
      optional,
      categories: stageCategories,
      complete: optional ? anyProvided : progress.complete,
    };
  });

  return (
    <ServicePage tone="proof">
      <ServiceHeader
        back={{ href: "/panel/proof", label: "Wszystkie auta" }}
        icon={<ServiceBadge tone="proof" size={52} />}
        eyebrow="Brykado Proof · dokumentacja"
        title={`${listing.brand} ${listing.model}`}
        meta={
          <>
            <Badge tone={proof.checklist.format_verified === 1 ? "mint" : "neutral"}>
              {proof.checklist.format_verified === 1 ? <Check size={11} /> : <Info size={11} />}
              {proof.checklist.format_verified === 1 ? "Format zweryfikowany" : "Materiały sprzedającego"}
            </Badge>
            <span>Aktualizacja {formatDate(proof.checklist.updated_at)}</span>
            {!isPublicProof ? <span>Ogłoszenie nieaktywne — Proof niewidoczny publicznie</span> : null}
          </>
        }
        actions={
          <>
            {isPublicProof && proof.media.length ? (
              <Link href={`/samochody/${listing.slug}#proof`} className="btn btn-outline">
                <ExternalLink size={15} /> Podgląd publiczny
              </Link>
            ) : null}
            <Link href={`/panel/ogloszenia/${listing.id}/edytuj`} className="btn btn-ghost">
              <Pencil size={15} /> Edytuj ogłoszenie
            </Link>
          </>
        }
      />

      {query.dodano === "wade" ? <ServiceNotice tone="success" icon={<Check size={16} />}>Wada została zaznaczona w dokumentacji.</ServiceNotice> : null}
      {query.usunieto ? <ServiceNotice tone="success" icon={<Check size={16} />}>Materiał został usunięty.</ServiceNotice> : null}
      {query.zmieniono ? <ServiceNotice tone="success" icon={<Check size={16} />}>Widoczność materiału została zmieniona.</ServiceNotice> : null}
      {query.blad ? <ServiceNotice tone="danger" icon={<TriangleAlert size={16} />}>{query.blad}</ServiceNotice> : null}

      <div className="svc-proof-summary">
        <div className="svc-proof-summary-main">
          <span>Kompletność dokumentacji</span>
          <strong>{proof.completeness}%</strong>
          <ProgressBar value={proof.completeness} label="Kompletność dokumentacji" />
        </div>
        <ul className="svc-proof-counts">
          <li><Camera size={15} /><strong>{imageCount}</strong> {pluralize(imageCount, "zdjęcie", "zdjęcia", "zdjęć")}</li>
          <li><Video size={15} /><strong>{videoCount}</strong> {pluralize(videoCount, "film", "filmy", "filmów")}</li>
          <li><FileText size={15} /><strong>{documents.length}</strong> {pluralize(documents.length, "dokument", "dokumenty", "dokumentów")}</li>
          <li><TriangleAlert size={15} /><strong>{proof.damageMarkers.length}</strong> {pluralize(proof.damageMarkers.length, "wada", "wady", "wad")}</li>
        </ul>
      </div>

      <div className="svc-builder">
        <nav className="svc-stage-nav" aria-label="Etapy dokumentacji">
          {stageList.map((item) => (
            <a key={item.stage} href={`#proof-stage-${item.index + 1}`} className={item.complete ? "is-done" : ""}>
              <span className="svc-stage-nav-num">{item.complete ? <Check size={13} /> : item.index + 1}</span>
              <span className="svc-stage-nav-copy">
                <strong>{item.stage}</strong>
                <small>{item.optional ? "opcjonalne" : `${item.progress.provided} z ${item.progress.required}`}</small>
              </span>
            </a>
          ))}
        </nav>

        <div className="svc-stages">
          {proof.media.length === 0 ? (
            <ServiceNotice tone="accent" icon={<Camera size={16} />}>
              <strong>Zacznij od nadwozia.</strong> Przód, tył, oba boki, dach, felgi i opony — resztę możesz dodać później.
            </ServiceNotice>
          ) : null}

          {stageList.map(({ stage, index, progress, optional, categories, complete }) => (
            <section className={`svc-stage${complete ? " is-done" : ""}`} key={stage} id={`proof-stage-${index + 1}`}>
              <div className="svc-stage-head">
                <span className="svc-stage-num">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h2>{stage}</h2>
                  <p>{stageGuide(stage)}</p>
                </div>
                <Badge tone={complete ? "mint" : "neutral"}>
                  {complete ? <Check size={11} /> : null}
                  {optional ? (complete ? "Dodano" : "Opcjonalne") : `${progress.provided} / ${progress.required} wymaganych`}
                </Badge>
              </div>

              <div className="svc-cat-grid">
                {categories.map(([key, definition]) => {
                  const items = mediaByCategory.get(key) || [];
                  const docItems = key === "service_docs" ? documents : [];
                  const has = items.length + docItems.length > 0;
                  return (
                    <div className={`svc-cat${has ? " is-done" : ""}${definition.required ? " is-required" : ""}`} key={key}>
                      <div className="svc-cat-head">
                        <span className="svc-cat-status" aria-hidden="true">
                          {has ? <Check size={12} /> : definition.kind === "video" ? <Video size={12} /> : definition.kind === "document" ? <FileText size={12} /> : <Camera size={12} />}
                        </span>
                        <div>
                          <strong>{definition.label}</strong>
                          <span>
                            {definition.required ? "Wymagane" : "Opcjonalne"} · {definition.kind === "image" ? "zdjęcie" : definition.kind === "video" ? "film" : "PDF"}
                          </span>
                        </div>
                        {has ? <span className="svc-cat-count">{items.length + docItems.length}</span> : null}
                      </div>

                      {items.length ? (
                        <div className="svc-media">
                          {items.map((item) => (
                            <figure className={`svc-media-item${item.visibility === "public" ? "" : " is-private"}`} key={item.id}>
                              <a href={item.url} target="_blank" rel="noopener noreferrer" className="svc-media-thumb" title={item.proof_title || definition.label}>
                                {item.kind === "video" ? (
                                  <>
                                    <video src={item.url} muted preload="metadata" />
                                    <span className="svc-media-play"><Play size={14} /></span>
                                  </>
                                ) : (
                                  <img src={item.url} alt={item.proof_title || definition.label} loading="lazy" />
                                )}
                              </a>
                              <figcaption>
                                <span className="svc-media-vis">
                                  {item.visibility === "public" ? <Eye size={12} /> : <EyeOff size={12} />}
                                  {item.visibility === "public" ? "Publiczne" : "Prywatne"}
                                </span>
                                <span className="svc-media-actions">
                                  <form action={toggleProofVisibilityAction}>
                                    <input type="hidden" name="listingId" value={listing.id} />
                                    <input type="hidden" name="mediaId" value={item.id} />
                                    <button
                                      type="submit"
                                      className="icon-button"
                                      title={item.visibility === "public" ? "Ukryj przed kupującymi" : "Pokaż kupującym"}
                                      aria-label={item.visibility === "public" ? "Ukryj przed kupującymi" : "Pokaż kupującym"}
                                    >
                                      {item.visibility === "public" ? <EyeOff size={13} /> : <Eye size={13} />}
                                    </button>
                                  </form>
                                  <form action={deleteProofMediaAction}>
                                    <input type="hidden" name="listingId" value={listing.id} />
                                    <input type="hidden" name="mediaId" value={item.id} />
                                    <ConfirmSubmitButton className="icon-button svc-danger" message="Czy usunąć ten materiał z dokumentacji?">
                                      <Trash2 size={13} />
                                    </ConfirmSubmitButton>
                                  </form>
                                </span>
                              </figcaption>
                            </figure>
                          ))}
                        </div>
                      ) : null}

                      {docItems.length ? (
                        <ul className="svc-docs">
                          {docItems.map((document) => (
                            <li key={document.id}>
                              <a href={document.url} target="_blank" rel="noopener noreferrer">
                                <FileText size={14} /> {document.title}
                              </a>
                              <span className="svc-media-vis">
                                {document.visibility === "public" ? <Eye size={12} /> : <EyeOff size={12} />}
                                {document.visibility === "public" ? "Publiczny" : "Prywatny"}
                              </span>
                              <span className="svc-media-actions">
                                <form action={toggleProofVisibilityAction}>
                                  <input type="hidden" name="listingId" value={listing.id} />
                                  <input type="hidden" name="mediaId" value={document.media_id} />
                                  <button type="submit" className="icon-button" aria-label="Zmień widoczność dokumentu" title="Zmień widoczność">
                                    {document.visibility === "public" ? <EyeOff size={13} /> : <Eye size={13} />}
                                  </button>
                                </form>
                                <form action={deleteProofMediaAction}>
                                  <input type="hidden" name="listingId" value={listing.id} />
                                  <input type="hidden" name="mediaId" value={document.media_id} />
                                  <ConfirmSubmitButton className="icon-button svc-danger" message="Czy usunąć ten dokument?">
                                    <Trash2 size={13} />
                                  </ConfirmSubmitButton>
                                </form>
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      <ProofUploadButton
                        listingId={listing.id}
                        category={key}
                        label={definition.label}
                        kind={definition.kind}
                        required={definition.required}
                      />
                      {key === "service_docs" ? (
                        <p className="svc-cat-hint">
                          <EyeOff size={12} /> Dokumenty są domyślnie prywatne. Zasłoń dane osobowe przed udostępnieniem.
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {stage === "Wady i uszkodzenia" ? (
                <div id="wady" className="svc-damage">
                  <DamageMarkerTool listingId={listing.id} markers={proof.damageMarkers.map((marker) => ({ ...marker }))} />
                </div>
              ) : null}
            </section>
          ))}

          <div className="svc-rules svc-rules-wide">
            <h3><ShieldCheck size={16} /> Zasady dokumentacji</h3>
            <ul>
              <li>Dodawaj tylko materiały tego pojazdu i nie usuwaj oznaczeń dat.</li>
              <li>Proof pokazuje materiał sprzedającego — to nie certyfikacja stanu technicznego.</li>
              <li>„Format zweryfikowany” oznacza sprawdzenie formy, nie stanu auta.</li>
            </ul>
            <Link href={isPublicProof ? `/samochody/${listing.slug}#proof` : `/panel/ogloszenia/${listing.id}/edytuj`}>
              {isPublicProof ? "Zobacz publiczny profil Proof →" : "Aktywuj ogłoszenie, aby pokazać Proof →"}
            </Link>
          </div>
        </div>
      </div>
    </ServicePage>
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
