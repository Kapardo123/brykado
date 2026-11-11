import { openDatabase, resolveDbPath } from "../src/lib/db";

const db = openDatabase({ seed: false });

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const brands = db
  .prepare("SELECT id, category, name FROM vehicle_catalog_brands")
  .all() as Array<{ id: number; category: string; name: string }>;
const models = db
  .prepare(
    `SELECT m.id, m.category, b.name AS brand, m.name AS model
     FROM vehicle_catalog_models m
     JOIN vehicle_catalog_brands b ON b.id = m.brand_id`,
  )
  .all() as Array<{ id: number; category: string; brand: string; model: string }>;

const brandGroups = new Map<string, typeof brands>();
for (const brand of brands) {
  const key = `${brand.category}|${normalize(brand.name)}`;
  const group = brandGroups.get(key) || [];
  group.push(brand);
  brandGroups.set(key, group);
}
const duplicateBrands = [...brandGroups.values()].filter((group) => group.length > 1);

const modelGroups = new Map<string, typeof models>();
for (const model of models) {
  const key = `${model.category}|${model.brand}|${normalize(model.model)}`;
  const group = modelGroups.get(key) || [];
  group.push(model);
  modelGroups.set(key, group);
}
const duplicateModels = [...modelGroups.values()].filter((group) => {
  if (group.length < 2) return false;
  const first = group[0];
  return !(
    first.category === "car" &&
    normalize(first.brand) === "saab" &&
    (normalize(first.model) === "93" || normalize(first.model) === "95")
  );
});

const placeholders = models.filter((model) =>
  /^(unknown|other|none|n\/a|test|demo|model|auto|vehicle|car|truck|van|bus|moped|motorcycle|inne|brak)$/i.test(
    model.model.trim(),
  ),
);

const emptyBrands = db
  .prepare(
    `SELECT b.name, b.category
     FROM vehicle_catalog_brands b
     WHERE NOT EXISTS (
       SELECT 1 FROM vehicle_catalog_models m WHERE m.brand_id = b.id
     )`,
  )
  .all() as Array<{ name: string; category: string }>;

const counts = db
  .prepare(
    "SELECT category, COUNT(*) AS count FROM vehicle_catalog_models GROUP BY category",
  )
  .all() as Array<{ category: string; count: number }>;

console.log(`Baza: ${resolveDbPath()}`);
console.log(`Marki: ${brands.length}, modele: ${models.length}`);
for (const row of counts) {
  console.log(`  ${row.category}: ${row.count} modeli`);
}
console.log(`Duplikaty marek: ${duplicateBrands.length}`);
for (const group of duplicateBrands) {
  console.log(`  ${group.map((brand) => `${brand.category}:${brand.name}`).join(" // ")}`);
}
console.log(`Duplikaty modeli: ${duplicateModels.length}`);
for (const group of duplicateModels) {
  console.log(
    `  ${group.map((model) => `${model.category}:${model.brand} ${model.model}`).join(" // ")}`,
  );
}
console.log(`Placeholdery: ${placeholders.length}`);
for (const model of placeholders) {
  console.log(`  ${model.category}:${model.brand} ${model.model}`);
}
console.log(`Marki bez modeli: ${emptyBrands.length}`);
for (const brand of emptyBrands) {
  console.log(`  ${brand.category}:${brand.name}`);
}

const issueCount =
  duplicateBrands.length +
  duplicateModels.length +
  placeholders.length +
  emptyBrands.length;
if (issueCount > 0) {
  process.exitCode = 1;
}
db.close();
