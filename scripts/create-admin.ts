import { openDatabase } from "../src/lib/db";
import { get, nowIso, run } from "../src/lib/db/helpers";
import { hashPasswordSync, validatePasswordStrength } from "../src/lib/security/password";

const email = (process.argv[2] || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.argv[3] || process.env.ADMIN_PASSWORD || "";
const name = process.argv[4] || process.env.ADMIN_NAME || "Administrator BRYKADO";

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Użycie: npm run admin:create -- adres@email.pl HasłoImięNazwisko \"Imię Nazwisko\"");
  console.error("Adres e-mail jest nieprawidłowy.");
  process.exit(1);
}
const passwordError = validatePasswordStrength(password);
if (passwordError) {
  console.error(passwordError);
  process.exit(1);
}

const db = openDatabase({ seed: false });
const existing = get<{ id: number }>(db, "SELECT id FROM users WHERE email = ?", [email]);
if (existing) {
  console.error("Konto z tym adresem e-mail już istnieje. Nie zmieniono żadnych danych.");
  process.exit(1);
}

const result = run(
  db,
  `INSERT INTO users (email, password_hash, display_name, role, status, is_demo, email_verified_at, created_at, updated_at)
   VALUES (?, ?, ?, 'admin', 'active', 0, ?, ?, ?)`,
  [email, hashPasswordSync(password), name, nowIso(), nowIso(), nowIso()],
);
run(db, "INSERT INTO user_profiles (user_id) VALUES (?)", [result.lastInsertRowid]);
run(
  db,
  "INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, 'security', 'Utworzono konto administratora', 'Zaloguj się i sprawdź ustawienia bezpieczeństwa.', '/panel/admin')",
  [result.lastInsertRowid],
);
console.log(`Utworzono administratora: ${email} (${name}).`);
