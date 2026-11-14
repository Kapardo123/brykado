import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

const db = new DatabaseSync("data/brykado.db");
const rows = db
  .prepare(
    "SELECT id, vehicle_category, brand, model, year, mileage, location_city FROM vehicle_listings WHERE fingerprint IS NULL",
  )
  .all() as Array<{
  id: number;
  vehicle_category: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  location_city: string;
}>;

const update = db.prepare("UPDATE vehicle_listings SET fingerprint = ? WHERE id = ?");
let filled = 0;
for (const row of rows) {
  const fingerprint = createHash("sha256")
    .update(
      [
        row.vehicle_category,
        row.brand.toLocaleLowerCase("pl"),
        row.model.toLocaleLowerCase("pl"),
        row.year,
        Math.round(row.mileage / 1000),
        row.location_city.toLocaleLowerCase("pl"),
      ].join("|"),
    )
    .digest("hex");
  update.run(fingerprint, row.id);
  filled += 1;
}

const remaining = db
  .prepare("SELECT COUNT(*) AS count FROM vehicle_listings WHERE fingerprint IS NULL")
  .get() as { count: number };
console.log(`Uzupełniono ${filled} odcisk(ów). Bez odcisku: ${remaining.count}.`);
