import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, Check, CircleDashed, ShieldCheck } from "lucide-react";
import { PROOF_CATEGORIES, PROOF_STAGES, type ProofCategory } from "@/lib/constants";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getProofOverview } from "@/lib/queries/proof";
import { Badge } from "@/components/ui/badge";
import { ProofIcon } from "@/components/ui/service-icon";
import {
  ProgressBar,
  ServiceEmpty,
  ServiceHeader,
  ServiceNotice,
  ServicePage,
  ServiceStats,
  VehicleThumb,
} from "@/components/panel/service-ui";
import { LISTING_STATUS_META } from "@/lib/status";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Brykado Proof",
  robots: { index: false, follow: false },
};

const STAGE_HINT: Record<string, string> = {
  "Nadwozie": "Zdjęcia z czterech stron, dach, felgi i opony.",
  "Wnętrze": "Deska, fotele, kanapa, bagażnik, kierownica i licznik.",
  "Stan techniczny": "Komora silnika i krótkie filmy z uruchomienia.",
  "Wady i uszkodzenia": "Zaznacz rysy i ubytki na sylwetce auta.",
  "Filmy": "Krótki film auta z zewnątrz.",
};

type StageRow = {
  stage: string;
  index: number;
  required: number;
  provided: number;
  optional: boolean;
  complete: boolean;
  missing: string[];
};

function buildStages(proof: ReturnType<typeof getProofOverview>): StageRow[] {
  const provided = new Set(proof?.media.map((item) => item.proof_category) ?? []);
  return PROOF_STAGES.map((stage, index) => {
    const categories = (Object.entries(PROOF_CATEGORIES) as Array<[ProofCategory, (typeof PROOF_CATEGORIES)[ProofCategory]]>)
      .filter(([, category]) => category.stage === stage);
    const requiredCategories = categories.filter(([, category]) => category.required);
    const progress = proof?.stages[stage];
    const required = progress?.required ?? requiredCategories.length;
    const done = progress?.provided ?? 0;
    const optional = required === 0;
    return {
      stage,
      index,
      required,
      provided: optional ? categories.filter(([key]) => provided.has(key)).length : done,
      optional,
      complete: optional ? categories.some(([key]) => provided.has(key)) : done >= required,
      missing: requiredCategories.filter(([key]) => !provided.has(key)).map(([, category]) => category.label),
    };
  });
}

export default async function ProofCenterPage() {
  const user = await requireUser("/panel/proof");
  const listings = getUserListings(user.id).filter((listing) => listing.status !== "removed");
  const rows = listings.map((listing) => {
    const proof = getProofOverview(listing.id, { includePrivate: true });
    const stages = buildStages(proof);
    return { listing, proof, stages, completeness: proof?.completeness ?? 0 };
  });
  const incomplete = rows.filter((row) => row.completeness < 100);
  const complete = rows.filter((row) => row.completeness === 100);
  // Następny krok: najpierw aktywne ogłoszenia, potem te najbliżej ukończenia.
  const target = incomplete
    .slice()
    .sort((a, b) => Number(b.listing.status === "active") - Number(a.listing.status === "active") || b.completeness - a.completeness)[0];
  const nextStage = target?.stages.find((row) => !row.optional && !row.complete) ?? null;

  return (
    <ServicePage tone="proof">
      <ServiceHeader
        icon={<ProofIcon size={26} />}
        eyebrow="Brykado Proof"
        title="Dokumentacja stanu aut"
        description="Zdjęcia, filmy i zaznaczone wady uporządkowane w pięciu etapach. Kupujący widzą, co dokładnie pokazałeś — to nie jest certyfikacja techniczna."
        actions={
          <Link href="/proof" className="btn btn-outline">
            Jak działa Proof <ArrowRight size={14} />
          </Link>
        }
      />

      {listings.length ? (
        <ServiceStats
          items={[
            {
              icon: <Camera size={18} />,
              value: incomplete.length,
              label: pluralize(incomplete.length, "auto do uzupełnienia", "auta do uzupełnienia", "aut do uzupełnienia"),
              highlight: incomplete.length > 0,
            },
            {
              icon: <Check size={18} />,
              value: complete.length,
              label: pluralize(complete.length, "kompletna dokumentacja", "kompletne dokumentacje", "kompletnych dokumentacji"),
            },
            {
              icon: <ProofIcon size={18} />,
              value: listings.length,
              label: pluralize(listings.length, "pojazd w panelu", "pojazdy w panelu", "pojazdów w panelu"),
            },
          ]}
        />
      ) : null}

      {target && nextStage ? (
        <section className="svc-next" aria-labelledby="proof-next-title">
          <VehicleThumb src={target.listing.primary_image} fallback={<ProofIcon size={22} />} />
          <div className="svc-next-copy">
            <span className="svc-eyebrow">Następny krok · {target.listing.brand} {target.listing.model}</span>
            <h2 id="proof-next-title">
              Etap {nextStage.index + 1}: {nextStage.stage}
            </h2>
            <p>{STAGE_HINT[nextStage.stage]}</p>
            {nextStage.missing.length ? (
              <ul className="svc-chips" aria-label="Brakujące materiały">
                {nextStage.missing.map((label) => <li key={label}>{label}</li>)}
              </ul>
            ) : null}
          </div>
          <div className="svc-next-action">
            <div className="svc-next-progress">
              <strong>{target.completeness}%</strong>
              <ProgressBar value={target.completeness} label="Kompletność dokumentacji" />
            </div>
            <Link href={`/panel/proof/${target.listing.id}#proof-stage-${nextStage.index + 1}`} className="btn btn-primary">
              <Camera size={15} /> Dodaj materiały
            </Link>
          </div>
        </section>
      ) : null}

      {rows.length ? (
        <>
          <div className="svc-section-title">
            <h2>Twoje auta</h2>
            <span>{listings.length} {pluralize(listings.length, "pojazd", "pojazdy", "pojazdów")}</span>
          </div>
          <ul className="svc-proof-grid">
            {rows.map(({ listing, stages, completeness }) => {
              const done = completeness === 100;
              const todo = stages.filter((row) => !row.optional && !row.complete);
              return (
                <li key={listing.id} className={`svc-proof-card${done ? " is-done" : ""}`}>
                  <div className="svc-proof-card-head">
                    <VehicleThumb src={listing.primary_image} fallback={<ProofIcon size={20} />} />
                    <div>
                      <h3>
                        <Link href={`/panel/proof/${listing.id}`}>{listing.brand} {listing.model}</Link>
                      </h3>
                      <span>
                        {listing.year} · {listing.location_city}
                        {listing.status !== "active" ? ` · ${LISTING_STATUS_META[listing.status]?.label || listing.status}` : ""}
                      </span>
                    </div>
                    <Badge tone={done ? "mint" : completeness > 0 ? "proof" : "neutral"}>
                      {done ? "Kompletna" : completeness > 0 ? `${completeness}%` : "Nie rozpoczęto"}
                    </Badge>
                  </div>
                  <ProgressBar value={completeness} label={`Kompletność: ${listing.brand} ${listing.model}`} />
                  <ol className="svc-stage-pills">
                    {stages.map((row) => (
                      <li
                        key={row.stage}
                        className={row.complete ? "is-done" : row.optional ? "is-optional" : row.provided > 0 ? "is-partial" : ""}
                        title={row.optional ? `${row.stage}: opcjonalne` : `${row.stage}: ${row.provided}/${row.required}`}
                      >
                        <span className="svc-stage-pill-icon">
                          {row.complete ? <Check size={11} /> : <CircleDashed size={11} />}
                        </span>
                        <span className="svc-stage-pill-name">{row.stage}</span>
                        <small>{row.optional ? "opcj." : `${row.provided}/${row.required}`}</small>
                      </li>
                    ))}
                  </ol>
                  <div className="svc-proof-card-foot">
                    <span>
                      {todo.length
                        ? `Zostało: ${todo.map((row) => row.stage.toLowerCase()).join(", ")}`
                        : "Wszystkie wymagane materiały dodane"}
                    </span>
                    <Link href={`/panel/proof/${listing.id}`} className={`btn btn-sm ${done ? "btn-outline" : "btn-primary"}`}>
                      {done ? "Zarządzaj" : completeness > 0 ? "Uzupełnij" : "Rozpocznij"} <ArrowRight size={14} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <ServiceEmpty
          icon={<Camera size={24} />}
          title="Nie masz jeszcze auta do udokumentowania"
          description="Dodaj ogłoszenie, a potem wróć tutaj. Dokumentacja jest opcjonalna i nie blokuje publikacji."
          actions={<Link href="/wystaw" className="btn btn-primary btn-sm">Dodaj samochód</Link>}
        />
      )}

      <ServiceNotice icon={<ShieldCheck size={16} />}>
        Materiały są oznaczone jako dodane przez sprzedającego. Moderator sprawdza tylko format — Proof nie zastępuje oględzin ani ekspertyzy.
      </ServiceNotice>
    </ServicePage>
  );
}
