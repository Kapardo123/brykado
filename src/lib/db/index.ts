import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA_SQL } from "./schema";
import { seedDemoData } from "./seed";
import { seedSupplementCatalog } from "@/lib/vehicle-catalog";

type GlobalDb = {
  db?: DatabaseSync;
  path?: string;
};

const globalForDb = globalThis as typeof globalThis & { __brykadoDb?: GlobalDb };

export function resolveDbPath(): string {
  return process.env.BRYKADO_DB_PATH || path.join(process.cwd(), "data", "brykado.db");
}

function ensureSchemaMigrations(db: DatabaseSync): void {
  const listingColumns = db
    .prepare("PRAGMA table_info(vehicle_listings)")
    .all() as Array<{ name: string }>;
  if (!listingColumns.some((column) => column.name === "vehicle_category")) {
    db.exec("ALTER TABLE vehicle_listings ADD COLUMN vehicle_category TEXT NOT NULL DEFAULT 'car'");
  }
  const columns: Array<[string, string]> = [
    ["standing_places", "INTEGER"],
    ["gross_weight_kg", "INTEGER"],
    ["payload_kg", "INTEGER"],
    ["axles", "INTEGER"],
    ["euro_standard", "TEXT"],
    ["cabin_type", "TEXT"],
    ["operating_hours", "INTEGER"],
    ["length_mm", "INTEGER"],
    ["width_mm", "INTEGER"],
    ["height_mm", "INTEGER"],
    ["vin", "TEXT"],
  ];
  for (const [name, type] of columns) {
    if (!listingColumns.some((column) => column.name === name)) {
      db.exec(`ALTER TABLE vehicle_listings ADD COLUMN ${name} ${type}`);
    }
  }
  db.exec("PRAGMA user_version = 3;");
}

export function openDatabase(options?: { filename?: string; seed?: boolean }): DatabaseSync {
  const filename = options?.filename || resolveDbPath();
  if (filename !== ":memory:") {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  if (filename !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA synchronous = NORMAL;");
  }

  db.exec(SCHEMA_SQL);
  ensureSchemaMigrations(db);
  seedSupplementCatalog(db);

  if (options?.seed === true) {
    const count = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
    if (!count.count) {
      seedDemoData(db);
    }
  }

  return db;
}

function shouldAutoSeed(): boolean {
  if (process.env.BRYKADO_SEED_DEMO === "0") return false;
  if (process.env.BRYKADO_SEED_DEMO === "1") return true;
  return process.env.NODE_ENV !== "production";
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__brykadoDb) {
    globalForDb.__brykadoDb = {};
  }
  const state = globalForDb.__brykadoDb;
  const filename = resolveDbPath();
  if (!state.db || state.path !== filename) {
    state.db = openDatabase({ filename, seed: shouldAutoSeed() });
    state.path = filename;
  }
  return state.db;
}
