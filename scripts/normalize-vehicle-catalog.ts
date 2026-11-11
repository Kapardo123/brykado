import { openDatabase, resolveDbPath } from "../src/lib/db";
import { normalizeCatalog } from "../src/lib/vehicle-catalog";

const db = openDatabase({ seed: false });
const result = normalizeCatalog(db);

const brands = db
  .prepare("SELECT COUNT(*) AS count FROM vehicle_catalog_brands")
  .get() as { count: number };
const models = db
  .prepare("SELECT COUNT(*) AS count FROM vehicle_catalog_models")
  .get() as { count: number };

console.log(`Baza: ${resolveDbPath()}`);
console.log(
  `Normalizacja: scalono ${result.mergedBrands} modeli marek, usunięto ${result.removedBrands} duplikatów marek, poprawiono ${result.renamedModels} nazw, usunięto ${result.removedDuplicates} duplikatów modeli, ${result.removedNonModels} wpisów ogólnych i dodano ${result.addedFallbackModels} modeli „Inny”.`,
);
console.log(`Katalog: ${brands.count} marek, ${models.count} modeli.`);
db.close();
