import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, Check, ShieldCheck } from "lucide-react";
import { PROOF_CATEGORIES, PROOF_REQUIRED_CATEGORIES, PROOF_STAGES, type ProofCategory } from "@/lib/constants";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getProofOverview } from "@/lib/queries/proof";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ProofIcon } from "@/components/ui/service-icon";
import { ServiceCenterHeader } from "@/components/panel/service-center-header";
import { ServiceStats } from "@/components/panel/service-stats";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Proof",
  robots: { index: false, follow: false },
};

const STAGE_HINT: Record<string, string> = {
  "Nadwozie": "Zdjęcia z czterech stron, dach, felgi i opony.",
  "Wnętrze": "Deska, fotele, kanapa, bagażnik, kierownica i stan licznika.",
  "Stan techniczny": "Komora silnika, uruchomienie silnika i wskaźniki na filmie.",
  "Wady i uszkodzenia": "Zaznacz rysy i ubytki na zdjęciu. Opcjonalne.",
  "Filmy": "Krótki film auta z zewnątrz.",
};

function requiredForStage(stage: string): number {
  return Object.values(PROOF_CATEGORIES).filter((category) => category.stage === stage && category.required).length;
}

export default async function ProofCenterPage() {
  const user = await requireUser("/panel/proof");
  const listings = getUserListings(user.id).filter((listing) => listing.status !== "removed");
  const rows = listings.map((listing) => ({ listing, proof: getProofOverview(listing.id, { includePrivate: true }) }));
  const firstProof = rows.find((row) => row.proof)?.proof ?? null;
  const providedSet = new Set(firstProof?.media.map((item) => item.proof_category) ?? []);
  const totalRequired = PROOF_REQUIRED_CATEGORIES.length;

  const stageRows = PROOF_STAGES.map((stage) => {
    const progress = firstProof?.stages[stage];
    const required = progress?.required ?? requiredForStage(stage);
    const provided = progress?.provided ?? 0;
    const optional = required === 0;
    const missing = Object.entries(PROOF_CATEGORIES)
      .filter(([key, category]) => category.stage === stage && category.required && !providedSet.has(key))
      .map(([key]) => PROOF_CATEGORIES[key as ProofCategory].label);
    return { stage, required, provided, optional, complete: optional ? provided > 0 : provided >= required, missing };
  });
  const nextStage = stageRows.find((row) => !row.complete && !row.optional) ?? null;
  const doneStages = stageRows.filter((row) => row.complete && !row.optional).length;
  const requiredStages = stageRows.filter((row) => !row.optional).length;
  const targetListing = rows.find((row) => row.proof && row.proof.completeness < 100)?.listing ?? rows[0]?.listing ?? null;
  const incompleteProofs = rows.filter(({ proof }) => !proof || proof.completeness < 100).length;
  const completeProofs = rows.filter(({ proof }) => proof?.completeness === 100).length;

  return (
    <div className="pv3-service-page tone-proof">
      <ServiceCenterHeader
        tone="proof"
        icon={<ProofIcon size={23} />}
        title="Brykado Proof"
        description="Zdjęcia, filmy i zaznaczone wady poukładane w pięciu etapach. Proof nie jest certyfikacją techniczną ani wyceną."
        actions={
          <>
            <Link href="/proof" className="btn btn-outline">
              Jak działa Proof <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      <ServiceStats
        tone="proof"
        items={[
          {
            icon: <ProofIcon size={17} />,
            value: listings.length,
            label: pluralize(listings.length, "pojazd", "pojazdy", "pojazdów"),
          },
          {
            icon: <Camera size={17} />,
            value: incompleteProofs,
            label: pluralize(incompleteProofs, "dokumentacja do uzupełnienia", "dokumentacje do uzupełnienia", "dokumentacji do uzupełnienia"),
          },
          {
            icon: <Check size={17} />,
            value: completeProofs,
            label: pluralize(completeProofs, "kompletna dokumentacja", "kompletne dokumentacje", "kompletnych dokumentacji"),
          },
        ]}
      />

      {listings.length ? (
        <section className="pv2-proof-next" aria-labelledby="pv2-proof-next-title">
          <div className="pv2-proof-next-head">
            <span className="pv2-eyebrow">Następny krok</span>
            <h2 id="pv2-proof-next-title">
              {nextStage ? `Uzupełnij: ${nextStage.stage.toLowerCase()}` : "Dokumentacja kompletna"}
            </h2>
            <p>
              {nextStage
                ? `${STAGE_HINT[nextStage.stage]} Zostało ${nextStage.missing.length} ${pluralize(nextStage.missing.length, "zdjęcie", "zdjęcia", "zdjęć")}.`
                : "Masz komplet wymaganych materiałów. Możesz dodać wady i dodatkowe filmy."}
            </p>
            {targetListing ? (
              <Link href={`/panel/proof/${targetListing.id}`} className="btn btn-primary btn-sm">
                <Camera size={15} /> Dodaj materiały <ArrowRight size={14} />
              </Link>
            ) : null}
          </div>
          <div className="pv2-proof-progress">
            <div className="pv2-proof-progress-head">
              <span>Wymagane etapy</span>
              <strong>{doneStages}/{requiredStages}</strong>
            </div>
            <div className="pv2-proof-bar" aria-hidden="true">
              <span style={{ width: `${requiredStages ? Math.round((doneStages / requiredStages) * 100) : 0}%` }} />
            </div>
            <ul className="pv2-proof-checklist">
              {stageRows.map((row) => (
                <li className={row.complete ? "done" : ""} key={row.stage}>
                  <span className="pv2-check">{row.complete ? <Check size={12} /> : null}</span>
                  <span className="pv2-proof-stage-name">{row.stage}</span>
                  <span className="pv2-proof-stage-count">{row.optional ? "opcjonalne" : `${row.provided}/${row.required}`}</span>
                </li>
              ))}
            </ul>
            <p className="pv2-proof-foot">Razem {totalRequired} materiałów wymaganych na jedno auto.</p>
          </div>
        </section>
      ) : null}

      <div className="pv2-proof-list-head">
        <h2>Twoje samochody</h2>
        <span>{listings.length} {pluralize(listings.length, "pojazd", "pojazdy", "pojazdów")}</span>
      </div>

      <div className="proof-vehicle-grid">
        {rows.map(({ listing, proof }) => {
          const stageList = PROOF_STAGES.map((stage) => {
            const progress = proof?.stages[stage];
            const required = progress?.required ?? requiredForStage(stage);
            const provided = progress?.provided ?? 0;
            const optional = required === 0;
            return { stage, required, provided, complete: optional ? provided > 0 : provided >= required };
          });
          const incomplete = stageList.filter((item) => !item.complete && item.required > 0);
          return (
            <article className="proof-vehicle-card" key={listing.id}>
              <div className="proof-vehicle-card-head">
                <span className="proof-vehicle-icon"><ProofIcon size={19} /></span>
                <div>
                  <strong>{listing.brand} {listing.model}</strong>
                  <span>{listing.year} · {listing.location_city}</span>
                </div>
                <Badge tone={proof?.completeness === 100 ? "mint" : "neutral"}>
                  {proof?.completeness === 100 ? "Kompletna" : `${proof?.completeness ?? 0}%`}
                </Badge>
              </div>
              <div className="pv2-card-checklist">
                {stageList.map((item) => (
                  <div className={item.complete ? "done" : ""} key={item.stage}>
                    <span className="pv2-check">{item.complete ? <Check size={11} /> : null}</span>
                    <span>{item.stage}</span>
                    <small>{item.required === 0 ? "opcjonalne" : `${item.provided}/${item.required}`}</small>
                  </div>
                ))}
              </div>
              <div className="pv2-card-next">
                {incomplete.length
                  ? <span>Do zrobienia: {incomplete.map((item) => item.stage.toLowerCase()).join(", ")}</span>
                  : <span>Wymagane materiały dodane.</span>}
              </div>
              <div className="proof-vehicle-card-actions">
                <Link href={`/panel/proof/${listing.id}`} className="btn btn-primary btn-sm">
                  {incomplete.length ? "Uzupełnij" : "Przejrzyj"} <ArrowRight size={13} />
                </Link>
                <Link href={`/samochody/${listing.slug}`} className="btn btn-ghost btn-sm">Karta auta</Link>
              </div>
            </article>
          );
        })}
      </div>

      {!listings.length ? (
        <EmptyState
          icon={<Camera size={25} />}
          title="Nie masz jeszcze samochodu do udokumentowania"
          description="Dodaj ogłoszenie, a potem wróć tutaj. Dokumentacja jest opcjonalna i nie blokuje publikacji."
          action={{ href: "/wystaw", label: "Dodaj samochód" }}
        />
      ) : null}

      <div className="pv2-note pv3-service-note">
        <ShieldCheck size={15} />
        <span>Materiały są podpisane jako dodane przez sprzedającego. Weryfikację formatu wykonuje moderator; Proof nie zastępuje oględzin ani ekspertyzy.</span>
      </div>
    </div>
  );
}
