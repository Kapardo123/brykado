import assert from "node:assert/strict";
import test from "node:test";
import { calculateProofProgress } from "../src/lib/proof-utils";
import { PROOF_REQUIRED_CATEGORIES } from "../src/lib/constants";

test("kompletność Proof liczy wymagane materiały, a nie stan techniczny", () => {
  const empty = calculateProofProgress([]);
  assert.equal(empty.completeness, 0);
  assert.equal(empty.totalRequired, PROOF_REQUIRED_CATEGORIES.length);

  const full = calculateProofProgress(PROOF_REQUIRED_CATEGORIES);
  assert.equal(full.completeness, 100);
  assert.equal(full.providedRequired, PROOF_REQUIRED_CATEGORIES.length);

  const partial = calculateProofProgress(["front", "rear", "seats"]);
  assert.ok(partial.completeness > 0 && partial.completeness < 100);
  assert.equal(partial.stages.Nadwozie.provided, 2);
  assert.equal(partial.stages.Wnętrze.provided, 1);
});
