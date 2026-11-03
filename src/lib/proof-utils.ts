import { PROOF_CATEGORIES, PROOF_STAGES, type ProofCategory } from "@/lib/constants";

export interface ProofStageProgress {
  required: number;
  provided: number;
  complete: boolean;
}

export function calculateProofProgress(providedCategories: Iterable<string>): {
  completeness: number;
  stages: Record<string, ProofStageProgress>;
  providedRequired: number;
  totalRequired: number;
} {
  const provided = new Set(providedCategories);
  const stages: Record<string, ProofStageProgress> = {};
  let totalRequired = 0;
  let providedRequired = 0;

  for (const stage of PROOF_STAGES) {
    stages[stage] = { required: 0, provided: 0, complete: false };
  }

  for (const [key, category] of Object.entries(PROOF_CATEGORIES)) {
    if (!category.required) continue;
    totalRequired += 1;
    const stage = stages[category.stage];
    stage.required += 1;
    if (provided.has(key)) {
      providedRequired += 1;
      stage.provided += 1;
    }
  }

  for (const stage of Object.values(stages)) {
    stage.complete = stage.required > 0 && stage.provided >= stage.required;
  }

  return {
    completeness: totalRequired === 0 ? 0 : Math.round((providedRequired / totalRequired) * 100),
    stages,
    providedRequired,
    totalRequired,
  };
}

export function proofCategoryLabel(category: string): string {
  return PROOF_CATEGORIES[category as ProofCategory]?.label || category;
}
