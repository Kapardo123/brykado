import { openDatabase, resolveDbPath } from "../src/lib/db";

const db = openDatabase({ seed: true });
const users = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
const listings = db.prepare("SELECT COUNT(*) AS count FROM vehicle_listings").get() as { count: number };

console.log(`Baza: ${resolveDbPath()}`);
console.log(`Użytkownicy: ${users.count}`);
console.log(`Ogłoszenia: ${listings.count}`);
console.log("Seed uruchamia się wyłącznie na pustej bazie.");
console.log("Konta demo (development):");
console.log("  marek@demo.brykado.pl / BrykadoDemo2026!");
console.log("  ola@demo.brykado.pl / BrykadoDemo2026!");
console.log("  pawel@autoprime.pl / BrykadoDemo2026!");
console.log("  salon@prestige.pl / BrykadoDemo2026!");
console.log("  admin@brykado.pl / BrykadoAdmin2026!");
