import { openDatabase, resolveDbPath } from "../src/lib/db";
import {
  CATALOG_ATTRIBUTION,
  CATALOG_LICENSE,
  CATALOG_SOURCE_URL,
  CATALOG_SUPPLEMENT,
  SUPPLEMENT_SOURCE,
  insertCatalogBrand,
  insertCatalogModel,
  normalizeCatalog,
} from "../src/lib/vehicle-catalog";
import { nowIso, transaction } from "../src/lib/db/helpers";
import type { VehicleCategory } from "../src/lib/constants";

const DEFAULT_URL =
  process.env.VEHICLESDB_URL ||
  "https://raw.githubusercontent.com/vehiclesdb/vehiclesdb/main/dist/vehicles.json";

interface VehiclesDbModel {
  name: string;
  slug: string;
  kind: string;
  body_type?: string;
}

interface VehiclesDbMake {
  name: string;
  slug: string;
  kinds: string[];
  models: VehiclesDbModel[];
}

interface VehiclesDbPayload {
  version: string;
  makes: VehiclesDbMake[];
  license?: string;
  built_at?: string;
}

const KIND_TO_CATEGORY: Record<string, VehicleCategory> = {
  car: "car",
  van: "van",
  motorcycle: "motorcycle",
  moped: "motorcycle",
  truck: "truck",
  bus: "bus",
};

const CAR_BODY_TYPES = new Set([
  "hatchback",
  "sedan",
  "convertible",
  "coupe",
  "suv",
  "mpv",
  "pickup",
  "roadster",
  "wagon",
  "van",
]);

function mapBodyType(model: VehiclesDbModel, category: VehicleCategory): string | null {
  if (category !== "car" || !model.body_type) return null;
  if (!CAR_BODY_TYPES.has(model.body_type)) return null;
  if (model.body_type === "convertible") return "kabriolet";
  if (model.body_type === "wagon") return "kombi";
  if (model.body_type === "mpv") return "minivan";
  if (model.body_type === "roadster") return "kabriolet";
  if (model.body_type === "van") return "minivan";
  return model.body_type;
}

async function downloadCatalog(): Promise<VehiclesDbPayload> {
  console.log(`Pobieram katalog: ${DEFAULT_URL}`);
  const response = await fetch(DEFAULT_URL, {
    headers: { "user-agent": "Brykado catalog sync (https://brykado.pl)" },
  });
  if (!response.ok) {
    throw new Error(`Nie udaĹ‚o siÄ™ pobraÄ‡ katalogu: HTTP ${response.status}`);
  }
  return (await response.json()) as VehiclesDbPayload;
}

async function main(): Promise<void> {
  const db = openDatabase({ seed: false });
  const payload = await downloadCatalog();
  if (!payload.makes?.length) {
    throw new Error("Pobrany katalog nie zawiera marek.");
  }

  const source = `VehiclesDB ${payload.version}`;
  const importedAt = nowIso();
  const counts = new Map<string, { brands: number; models: number }>();

  transaction(db, () => {
    db.exec("DELETE FROM vehicle_catalog_models;");
    db.exec("DELETE FROM vehicle_catalog_brands;");

    for (const make of payload.makes) {
      const byCategory = new Map<VehicleCategory, VehiclesDbModel[]>();
      for (const model of make.models || []) {
        const category = KIND_TO_CATEGORY[model.kind];
        if (!category) continue;
        const list = byCategory.get(category) || [];
        list.push(model);
        byCategory.set(category, list);
      }

      for (const [category, models] of byCategory) {
        const brandId = insertCatalogBrand(db, category, make.name, source);
        const stats = counts.get(category) || { brands: 0, models: 0 };
        stats.brands += 1;
        for (const model of models) {
          insertCatalogModel(
            db,
            brandId,
            category,
            model.name,
            source,
            mapBodyType(model, category),
          );
          stats.models += 1;
        }
        counts.set(category, stats);
      }
    }

    const supplementCategories = Object.keys(CATALOG_SUPPLEMENT) as Array<
      keyof typeof CATALOG_SUPPLEMENT
    >;
    for (const category of supplementCategories) {
      const stats = counts.get(category) || { brands: 0, models: 0 };
      for (const [brand, models] of Object.entries(CATALOG_SUPPLEMENT[category])) {
        const brandId = insertCatalogBrand(db, category, brand, SUPPLEMENT_SOURCE);
        stats.brands += 1;
        for (const model of models) {
          insertCatalogModel(db, brandId, category, model, SUPPLEMENT_SOURCE);
          stats.models += 1;
        }
      }
      counts.set(category, stats);
    }

    const meta = [
      ["version", payload.version],
      ["source", source],
      ["source_url", DEFAULT_URL],
      ["license", payload.license || CATALOG_LICENSE],
      ["attribution", CATALOG_ATTRIBUTION],
      ["source_homepage", CATALOG_SOURCE_URL],
      ["imported_at", importedAt],
      ["counts", JSON.stringify(Object.fromEntries(counts))],
    ] as const;
    for (const [key, value] of meta) {
      db.prepare(
        "INSERT INTO vehicle_catalog_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ).run(key, value);
    }
  });

  const normalization = normalizeCatalog(db);
  const actualCounts: Record<string, { brands: number; models: number }> = {};
  const brandRows = db
    .prepare(
      "SELECT category, COUNT(*) AS count FROM vehicle_catalog_brands GROUP BY category",
    )
    .all() as Array<{ category: string; count: number }>;
  const modelRows = db
    .prepare(
      "SELECT category, COUNT(*) AS count FROM vehicle_catalog_models GROUP BY category",
    )
    .all() as Array<{ category: string; count: number }>;
  for (const row of brandRows) {
    actualCounts[row.category] = { brands: row.count, models: 0 };
  }
  for (const row of modelRows) {
    actualCounts[row.category] ||= { brands: 0, models: 0 };
    actualCounts[row.category].models = row.count;
  }
  db.prepare(
    "INSERT INTO vehicle_catalog_meta (key, value) VALUES ('counts', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(actualCounts));

  console.log(`Baza: ${resolveDbPath()}`);
  console.log(`Wersja danych: ${payload.version}`);
  console.log(`Źródło: ${source} (${CATALOG_LICENSE})`);
  console.log(
    `Normalizacja: scalono ${normalization.mergedBrands} modeli marek, usunięto ${normalization.removedBrands} duplikatów marek, poprawiono ${normalization.renamedModels} nazw, usunięto ${normalization.removedDuplicates} duplikatów modeli, ${normalization.removedNonModels} wpisów ogólnych i dodano ${normalization.addedFallbackModels} modeli „Inny”.`,
  );
  for (const [category, stats] of Object.entries(actualCounts)) {
    console.log(`  ${category}: ${stats.brands} marek, ${stats.models} modeli`);
  }
  console.log("Gotowe. Kolejna aktualizacja: npm run catalog:sync");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

