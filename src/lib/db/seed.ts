import type { DatabaseSync } from "node:sqlite";
import { hashPasswordSync } from "@/lib/security/password";
import { publicToken } from "@/lib/security/tokens";
import { slugify } from "@/lib/slug";
import { BRAND_CATALOG, POLISH_CITIES } from "@/lib/constants";
import { run } from "./helpers";

interface SeedListing {
  brand: string;
  model: string;
  generation?: string;
  version: string;
  year: number;
  mileage: number;
  fuel: string;
  transmission: string;
  engineCc: number | null;
  powerHp: number;
  bodyType: string;
  drive: string;
  doors: number;
  seats: number;
  color: string;
  countryOrigin: string;
  firstRegistration: string;
  condition: string;
  accidentFree: number | null;
  serviceHistory: string;
  registeredInPl: number;
  vatInvoice: string;
  financing: number;
  city: string;
  region: string;
  price: number;
  sellerEmail: string;
  businessSlug?: string;
  dealEnabled: number;
  dealMinPrice?: number | null;
  swapAvailable: number;
  proof?: boolean;
  featured?: number;
  description: string;
  equipment: string[];
  image: string;
  extraImages?: string[];
  daysAgo: number;
}

const DEMO_PASSWORD = process.env.BRYKADO_DEMO_PASSWORD || "BrykadoDemo2026!";
const ADMIN_PASSWORD = process.env.BRYKADO_ADMIN_PASSWORD || "BrykadoAdmin2026!";

function hoursAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function insertUser(
  db: DatabaseSync,
  input: {
    email: string;
    passwordHash: string;
    name: string;
    role: "private" | "professional" | "admin";
    city: string;
    phone: string;
    bio: string;
  },
): number {
  const result = run(
    db,
    `INSERT INTO users (email, password_hash, display_name, role, city, phone, is_demo, email_verified_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    [
      input.email,
      input.passwordHash,
      input.name,
      input.role,
      input.city,
      input.phone,
      hoursAgo(75),
      hoursAgo(75),
      hoursAgo(3),
    ],
  );
  run(db, "INSERT INTO user_profiles (user_id, bio) VALUES (?, ?)", [result.lastInsertRowid, input.bio]);
  return result.lastInsertRowid;
}

function insertBusiness(
  db: DatabaseSync,
  input: {
    ownerId: number;
    name: string;
    slug: string;
    description: string;
    city: string;
    region: string;
    address: string;
    postalCode: string;
    phone: string;
    email: string;
    hours: string;
  },
): number {
  const result = run(
    db,
    `INSERT INTO businesses
      (owner_id, name, slug, description, address, city, postal_code, region, phone, email, opening_hours, is_demo, verification_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'unverified', ?, ?)`,
    [
      input.ownerId,
      input.name,
      input.slug,
      input.description,
      input.address,
      input.city,
      input.postalCode,
      input.region,
      input.phone,
      input.email,
      input.hours,
      hoursAgo(70),
      hoursAgo(2),
    ],
  );
  run(db, "INSERT INTO business_members (business_id, user_id, role) VALUES (?, ?, 'owner')", [
    result.lastInsertRowid,
    input.ownerId,
  ]);
  return result.lastInsertRowid;
}

function insertListing(
  db: DatabaseSync,
  item: SeedListing,
  brandIds: Map<string, number>,
  modelIds: Map<string, number>,
  userIds: Map<string, number>,
  businessIds: Map<string, number>,
): number {
  const city = POLISH_CITIES[item.city] || { lat: null, lng: null };
  const ownerId = userIds.get(item.sellerEmail);
  if (!ownerId) throw new Error(`Brak użytkownika ${item.sellerEmail}`);
  const businessId = item.businessSlug ? businessIds.get(item.businessSlug) || null : null;
  const publicId = `BRK-${publicToken()}`;
  const slug = `${slugify(item.brand)}-${slugify(item.model)}-${slugify(item.version)}-${item.year}-${slugify(item.city)}-${publicToken()}`;
  const publishedAt = hoursAgo(item.daysAgo);
  const equipmentJson = JSON.stringify(item.equipment);
  const result = run(
    db,
    `INSERT INTO vehicle_listings
      (public_id, slug, seller_id, business_id, brand_id, model_id, brand, model, generation, version, year, mileage,
       fuel, transmission, engine_cc, power_hp, body_type, drive, doors, seats, color, country_origin, first_registration,
       condition, accident_free_declared, service_history, registered_in_pl, seller_type, vat_invoice, financing_available,
       location_city, location_region, latitude, longitude, price, deal_enabled, deal_min_price, swap_available,
       description, equipment_json, status, is_featured, is_demo, views, created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 1, 0, ?, ?, ?)`,
    [
      publicId,
      slug,
      ownerId,
      businessId,
      brandIds.get(item.brand) || null,
      modelIds.get(`${item.brand}|${item.model}`) || null,
      item.brand,
      item.model,
      item.generation || null,
      item.version,
      item.year,
      item.mileage,
      item.fuel,
      item.transmission,
      item.engineCc,
      item.powerHp,
      item.bodyType,
      item.drive,
      item.doors,
      item.seats,
      item.color,
      item.countryOrigin,
      item.firstRegistration,
      item.condition,
      item.accidentFree,
      item.serviceHistory,
      item.registeredInPl,
      item.businessSlug ? "professional" : "private",
      item.vatInvoice,
      item.financing,
      item.city,
      item.region,
      city.lat,
      city.lng,
      item.price,
      item.dealEnabled,
      item.dealMinPrice ?? null,
      item.swapAvailable,
      item.description,
      equipmentJson,
      item.featured || 0,
      publishedAt,
      publishedAt,
      publishedAt,
    ],
  );
  const listingId = result.lastInsertRowid;

  for (const feature of item.equipment) {
    run(db, "INSERT OR IGNORE INTO vehicle_features (listing_id, feature) VALUES (?, ?)", [
      listingId,
      feature,
    ]);
  }
  run(
    db,
    "INSERT INTO vehicle_specifications (listing_id, spec_key, spec_value) VALUES (?, 'VIN', ?)",
    [listingId, `DEMO-${publicId}`],
  );
  run(
    db,
    "INSERT INTO listing_status_history (listing_id, status, changed_by, reason, created_at) VALUES (?, 'active', ?, 'Publikacja demonstracyjna', ?)",
    [listingId, ownerId, publishedAt],
  );

  const images = [item.image, ...(item.extraImages || [])];
  images.forEach((image, index) => {
    run(
      db,
      `INSERT INTO vehicle_media (listing_id, owner_id, purpose, url, mime, size_bytes, kind, position, created_at)
       VALUES (?, ?, 'listing', ?, 'image/jpeg', 0, 'image', ?, ?)`,
      [listingId, ownerId, image, index, publishedAt],
    );
  });

  if (item.swapAvailable) {
    const any = item.brand === "Fiat" || item.bodyType === "coupe";
    run(
      db,
      `INSERT INTO swap_preferences
        (listing_id, interested_brands, interested_models, body_types, year_min, year_max, max_mileage,
         target_value_min, target_value_max, cash_add_max, cash_accept_max, city, max_distance_km, open_to_any, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        listingId,
        JSON.stringify(any ? [] : item.bodyType === "suv" ? ["Audi", "BMW", "Volvo"] : ["Volkswagen", "Skoda", "BMW"]),
        JSON.stringify([]),
        JSON.stringify(any ? [] : item.bodyType === "suv" ? ["suv", "kombi"] : ["sedan", "kombi", "coupe"]),
        item.year - 3,
        item.year + 4,
        Math.max(120000, item.mileage + 30000),
        Math.round(item.price * 0.75),
        Math.round(item.price * 1.25),
        30000,
        50000,
        item.city,
        500,
        any ? 1 : 0,
        publishedAt,
        publishedAt,
      ],
    );
  }

  if (item.proof) {
    const checklist = run(
      db,
      `INSERT INTO proof_checklists (listing_id, status, completeness, source, created_at, updated_at)
       VALUES (?, 'in_progress', 9, 'seller', ?, ?)`,
      [listingId, publishedAt, publishedAt],
    );
    const media = run(
      db,
      `INSERT INTO vehicle_media (listing_id, owner_id, purpose, url, mime, size_bytes, kind, position, created_at)
       VALUES (?, ?, 'proof', ?, 'image/jpeg', 0, 'image', 0, ?)`,
      [listingId, ownerId, item.image, publishedAt],
    );
    run(
      db,
      "INSERT INTO proof_media (checklist_id, media_id, category, title, created_at) VALUES (?, ?, 'front', 'Przód pojazdu', ?)",
      [checklist.lastInsertRowid, media.lastInsertRowid, publishedAt],
    );
    if (item.extraImages?.[0]) {
      const secondMedia = run(
        db,
        `INSERT INTO vehicle_media (listing_id, owner_id, purpose, url, mime, size_bytes, kind, position, created_at)
         VALUES (?, ?, 'proof', ?, 'image/jpeg', 0, 'image', 1, ?)`,
        [listingId, ownerId, item.extraImages[0], publishedAt],
      );
      run(
        db,
        "INSERT INTO proof_media (checklist_id, media_id, category, title, created_at) VALUES (?, ?, 'left', 'Lewy bok', ?)",
        [checklist.lastInsertRowid, secondMedia.lastInsertRowid, publishedAt],
      );
    }
  }

  return listingId;
}

export function seedDemoData(db: DatabaseSync): void {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
  if (existing.count > 0) return;

  const brandIds = new Map<string, number>();
  const modelIds = new Map<string, number>();

  for (const [brand, models] of Object.entries(BRAND_CATALOG)) {
    const brandResult = run(db, "INSERT INTO vehicle_brands (name, slug) VALUES (?, ?)", [
      brand,
      slugify(brand),
    ]);
    brandIds.set(brand, brandResult.lastInsertRowid);
    for (const model of models) {
      const modelResult = run(
        db,
        "INSERT INTO vehicle_models (brand_id, name, slug) VALUES (?, ?, ?)",
        [brandResult.lastInsertRowid, model, slugify(model)],
      );
      modelIds.set(`${brand}|${model}`, modelResult.lastInsertRowid);
    }
  }

  const passwordHash = hashPasswordSync(DEMO_PASSWORD);
  const adminHash = hashPasswordSync(ADMIN_PASSWORD);

  const marekId = insertUser(db, {
    email: "marek@demo.brykado.pl",
    passwordHash,
    name: "Marek Kowalski",
    role: "private",
    city: "Kraków",
    phone: "600 100 200",
    bio: "Sprzedaję zadbane samochody używane. Odpowiadam na wiadomości zwykle w ciągu dnia.",
  });
  const olaId = insertUser(db, {
    email: "ola@demo.brykado.pl",
    name: "Aleksandra Nowak",
    passwordHash,
    role: "private",
    city: "Wrocław",
    phone: "600 300 400",
    bio: "Pasjonatka motoryzacji. Auta serwisowane na bieżąco, wszystkie dokumenty do wglądu.",
  });
  const pawelId = insertUser(db, {
    email: "pawel@autoprime.pl",
    passwordHash,
    name: "Paweł Zieliński",
    role: "professional",
    city: "Poznań",
    phone: "601 800 900",
    bio: "Handluję sprawdzonymi samochodami z polskich salonów i importu.",
  });
  const prestigeId = insertUser(db, {
    email: "salon@prestige.pl",
    passwordHash,
    name: "Prestige Motors",
    role: "professional",
    city: "Warszawa",
    phone: "602 500 700",
    bio: "Auta premium, pełna historia i możliwość finansowania.",
  });
  insertUser(db, {
    email: "admin@brykado.pl",
    passwordHash: adminHash,
    name: "Administrator BRYKADO",
    role: "admin",
    city: "Warszawa",
    phone: "600 000 000",
    bio: "Konto administracyjne środowiska demonstracyjnego.",
  });

  const autoPrimeId = insertBusiness(db, {
    ownerId: pawelId,
    name: "Auto Prime",
    slug: "auto-prime",
    description:
      "Komis z Poznania. Starannie wyselekcjonowane samochody, możliwość sprawdzenia w dowolnym serwisie i finansowania zakupu.",
    city: "Poznań",
    region: "wielkopolskie",
    address: "ul. Serwisowa 12",
    postalCode: "60-001",
    phone: "61 200 30 40",
    email: "kontakt@autoprime.pl",
    hours: "Pon.–pt. 9:00–18:00, sob. 10:00–14:00",
  });
  const prestigeBusinessId = insertBusiness(db, {
    ownerId: prestigeId,
    name: "Prestige Motors",
    slug: "prestige-motors",
    description:
      "Salon samochodów premium w Warszawie. Auta grupy Volkswagen, BMW i Porsche z udokumentowaną historią.",
    city: "Warszawa",
    region: "mazowieckie",
    address: "al. Krakowska 88",
    postalCode: "02-100",
    phone: "22 300 40 50",
    email: "salon@prestige.pl",
    hours: "Pon.–sob. 9:00–19:00",
  });

  const userIds = new Map<string, number>([
    ["marek@demo.brykado.pl", marekId],
    ["ola@demo.brykado.pl", olaId],
    ["pawel@autoprime.pl", pawelId],
    ["salon@prestige.pl", prestigeId],
  ]);
  const businessIds = new Map<string, number>([
    ["auto-prime", autoPrimeId],
    ["prestige-motors", prestigeBusinessId],
  ]);

  const common = {
    contracted: ["Klimatyzacja automatyczna", "Podgrzewane fotele", "Czujniki parkowania", "Reflektory LED"],
  };

  const listings: SeedListing[] = [
    {
      brand: "BMW",
      model: "Seria 3",
      generation: "F34 Gran Turismo",
      version: "320d xDrive M Sport",
      year: 2018,
      mileage: 129000,
      fuel: "diesel",
      transmission: "automatyczna",
      engineCc: 1995,
      powerHp: 190,
      bodyType: "hatchback",
      drive: "awd",
      doors: 5,
      seats: 5,
      color: "Niebieski",
      countryOrigin: "Niemcy",
      firstRegistration: "2018-06",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Poznań",
      region: "wielkopolskie",
      price: 84900,
      sellerEmail: "pawel@autoprime.pl",
      businessSlug: "auto-prime",
      dealEnabled: 1,
      dealMinPrice: 76000,
      swapAvailable: 0,
      featured: 0,
      description:
        "BMW 320d xDrive Gran Turismo w atrakcyjnej konfiguracji M Sport. Samochód sprowadzony z Niemiec, regularnie serwisowany, do wglądu pełna dokumentacja. Wnętrze zadbane, opony w dobrym stanie. Możliwość sprawdzenia w dowolnym serwisie oraz finansowania.",
      equipment: [
        ...common.contracted,
        "Apple CarPlay",
        "Nawigacja",
        "Kamera cofania",
        "Asystent pasa ruchu",
        "Felgi aluminiowe",
      ],
      image: "/images/pexels-car-1.jpg",
      daysAgo: 2,
    },
    {
      brand: "Audi",
      model: "A5",
      generation: "F5 Sportback",
      version: "2.0 TDI quattro S line",
      year: 2019,
      mileage: 112000,
      fuel: "diesel",
      transmission: "automatyczna",
      engineCc: 1968,
      powerHp: 190,
      bodyType: "sedan",
      drive: "awd",
      doors: 5,
      seats: 5,
      color: "Niebieski",
      countryOrigin: "Niemcy",
      firstRegistration: "2019-04",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Poznań",
      region: "wielkopolskie",
      price: 109900,
      sellerEmail: "pawel@autoprime.pl",
      businessSlug: "auto-prime",
      dealEnabled: 1,
      dealMinPrice: 101000,
      swapAvailable: 0,
      description:
        "Audi A5 Sportback quattro z pakietem S line. Bezwypadkowy według deklaracji sprzedającego, serwisowany wyłącznie w ASO. Auto posiada virtual cockpit, Matrix LED i aktywnego asystenta pasa ruchu. Zapraszamy na oględziny do Poznania.",
      equipment: [
        ...common.contracted,
        "Virtual Cockpit",
        "Reflektory Matrix LED",
        "Napęd 4x4",
        "Aktywny tempomat",
        "Podgrzewana kierownica",
      ],
      image: "/images/pexels-car-4.jpg",
      daysAgo: 3,
    },
    {
      brand: "Toyota",
      model: "RAV4",
      version: "2.5 Hybrid AWD Prestige",
      generation: "XA50",
      year: 2021,
      mileage: 71000,
      fuel: "hybryda",
      transmission: "automatyczna",
      engineCc: 2487,
      powerHp: 222,
      bodyType: "suv",
      drive: "awd",
      doors: 5,
      seats: 5,
      color: "Srebrny",
      countryOrigin: "Polska",
      firstRegistration: "2021-05",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Poznań",
      region: "wielkopolskie",
      price: 124900,
      sellerEmail: "pawel@autoprime.pl",
      businessSlug: "auto-prime",
      dealEnabled: 1,
      dealMinPrice: 115000,
      swapAvailable: 1,
      featured: 1,
      description:
        "Toyota RAV4 Hybrid AWD w wersji Prestige, zakupiona w polskim salonie i serwisowana na bieżąco. Auto idealne dla rodziny: przestronne, oszczędne i wyposażone w panoramiczny dach. Możliwa zamiana z dopłatą.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera 360°",
        "Napęd 4x4",
        "Dach panoramiczny",
        "System audio premium",
        "Elektryczna klapa bagażnika",
      ],
      image: "/images/volvo.jpg",
      daysAgo: 1,
    },
    {
      brand: "BMW",
      model: "M5",
      generation: "F90 Competition",
      version: "4.4 V8 xDrive Competition",
      year: 2021,
      mileage: 34000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 4395,
      powerHp: 625,
      bodyType: "sedan",
      drive: "awd",
      doors: 4,
      seats: 5,
      color: "Biały",
      countryOrigin: "Niemcy",
      firstRegistration: "2021-08",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Warszawa",
      region: "mazowieckie",
      price: 379000,
      sellerEmail: "salon@prestige.pl",
      businessSlug: "prestige-motors",
      dealEnabled: 1,
      dealMinPrice: 350000,
      swapAvailable: 0,
      proof: true,
      featured: 1,
      description:
        "BMW M5 Competition F90 z pełną historią serwisową i niskim przebiegiem. Egzemplarz krajowy, serwisowany w ASO. Wnętrze z pakietem carbon, sportowe fotele M i system audio Bowers & Wilkins. Dostępna dokumentacja BRYKADO Proof dodana przez sprzedającego.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Wentylowane fotele",
        "Kamera 360°",
        "Aktywny tempomat",
        "Reflektory Laser",
        "Dach panoramiczny",
        "System audio premium",
        "Napęd 4x4",
      ],
      image: "/images/bmw-blue.jpg",
      daysAgo: 5,
    },
    {
      brand: "Porsche",
      model: "Panamera",
      generation: "971",
      version: "4S Executive",
      year: 2018,
      mileage: 89000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 2894,
      powerHp: 440,
      bodyType: "sedan",
      drive: "awd",
      doors: 5,
      seats: 4,
      color: "Czarny",
      countryOrigin: "Niemcy",
      firstRegistration: "2018-03",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Warszawa",
      region: "mazowieckie",
      price: 289000,
      sellerEmail: "salon@prestige.pl",
      businessSlug: "prestige-motors",
      dealEnabled: 1,
      dealMinPrice: 265000,
      swapAvailable: 1,
      featured: 1,
      description:
        "Porsche Panamera 4S Executive z bogatym wyposażeniem i udokumentowaną historią. Auto po serwisie, nowe opony. Możliwość zamiany na inne auto premium z dopłatą po obu stronach.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Wentylowane fotele",
        "Zawieszenie pneumatyczne",
        "Kamera 360°",
        "Dach panoramiczny",
        "System audio premium",
        "Napęd 4x4",
        "Reflektory Matrix LED",
      ],
      image: "/images/hero-porsche.jpg",
      daysAgo: 7,
    },
    {
      brand: "Mercedes-Benz",
      model: "AMG GT",
      version: "4.0 V8 Biturbo",
      generation: "C190",
      year: 2019,
      mileage: 31000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 3982,
      powerHp: 530,
      bodyType: "coupe",
      drive: "tylny",
      doors: 2,
      seats: 2,
      color: "Czerwony",
      countryOrigin: "Niemcy",
      firstRegistration: "2019-04",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Marża",
      financing: 0,
      city: "Wrocław",
      region: "dolnośląskie",
      price: 419000,
      sellerEmail: "ola@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 390000,
      swapAvailable: 0,
      proof: true,
      featured: 1,
      description:
        "Mercedes-AMG GT 4.0 V8 Biturbo w pięknym czerwonym lakierze. Auto kolekcjonerskie, garażowane, serwisowane profilaktycznie. Do wglądu historia serwisowa i dokumentacja stanu dodana przez właściciela.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Sportowe fotele",
        "Kamera cofania",
        "System audio premium",
        "Reflektory LED",
        "Zawieszenie sportowe",
      ],
      image: "/images/car-detroit.jpg",
      daysAgo: 8,
    },
    {
      brand: "Land Rover",
      model: "Range Rover Evoque",
      version: "D180 R-Dynamic SE",
      generation: "L551",
      year: 2020,
      mileage: 64000,
      fuel: "diesel",
      transmission: "automatyczna",
      engineCc: 1999,
      powerHp: 180,
      bodyType: "suv",
      drive: "awd",
      doors: 5,
      seats: 5,
      color: "Biały",
      countryOrigin: "Polska",
      firstRegistration: "2020-09",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Kraków",
      region: "małopolskie",
      price: 139000,
      sellerEmail: "marek@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 130000,
      swapAvailable: 1,
      proof: true,
      description:
        "Range Rover Evoque R-Dynamic w białym lakierze. Auto użytkowane prywatnie, garażowane, serwisowane w ASO. Zimowe i letnie opony, komplet kluczyków. Możliwa zamiana na SUV-a lub sedana z dopłatą.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera cofania",
        "Czujniki parkowania",
        "Napęd 4x4",
        "Elektryczna klapa bagażnika",
        "Reflektory LED",
      ],
      image: "/images/pexels-car-2.jpg",
      daysAgo: 4,
    },
    {
      brand: "Tesla",
      model: "Model 3",
      version: "Long Range AWD",
      year: 2021,
      mileage: 58000,
      fuel: "elektryczny",
      transmission: "automatyczna",
      engineCc: null,
      powerHp: 440,
      bodyType: "sedan",
      drive: "awd",
      doors: 4,
      seats: 5,
      color: "Biały",
      countryOrigin: "USA",
      firstRegistration: "2021-11",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Kraków",
      region: "małopolskie",
      price: 139900,
      sellerEmail: "marek@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 131000,
      swapAvailable: 1,
      description:
        "Tesla Model 3 Long Range AWD po wymianie opon i przeglądzie. Bateria w bardzo dobrym stanie, zasięg realny około 480 km. Auto posiada Apple CarPlay przez adapter, haków brak, bezwypadkowe według deklaracji.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera 360°",
        "Autopilot",
        "Dach panoramiczny",
        "System audio premium",
        "Napęd 4x4",
      ],
      image: "/images/tesla.jpg",
      daysAgo: 1,
    },
    {
      brand: "Fiat",
      model: "500",
      version: "1.2 Lounge",
      year: 2018,
      mileage: 63000,
      fuel: "benzyna",
      transmission: "manualna",
      engineCc: 1242,
      powerHp: 69,
      bodyType: "hatchback",
      drive: "przedni",
      doors: 3,
      seats: 4,
      color: "Niebieski",
      countryOrigin: "Polska",
      firstRegistration: "2018-05",
      condition: "dobry",
      accidentFree: null,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Kraków",
      region: "małopolskie",
      price: 32900,
      sellerEmail: "marek@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 30500,
      swapAvailable: 1,
      description:
        "Fiat 500 Lounge jako drugie auto w rodzinie. Sprawny, oszczędny, idealny do miasta. Kilka drobnych rys na zderzaku widocznych na zdjęciach. Rozważę każdą ciekawą propozycję zamiany.",
      equipment: [
        "Klimatyzacja",
        "Bluetooth",
        "Czujniki parkowania",
        "Elektryczne szyby",
      ],
      image: "/images/car-black.jpg",
      daysAgo: 6,
    },
    {
      brand: "Ford",
      model: "Mustang",
      version: "5.0 V8 GT",
      generation: "S550",
      year: 2019,
      mileage: 41000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 5038,
      powerHp: 450,
      bodyType: "coupe",
      drive: "tylny",
      doors: 2,
      seats: 4,
      color: "Szary",
      countryOrigin: "USA",
      firstRegistration: "2019-07",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Marża",
      financing: 0,
      city: "Poznań",
      region: "wielkopolskie",
      price: 159000,
      sellerEmail: "pawel@autoprime.pl",
      businessSlug: "auto-prime",
      dealEnabled: 1,
      dealMinPrice: 149000,
      swapAvailable: 0,
      description:
        "Ford Mustang GT 5.0 V8 z automatyczną skrzynią biegów. Auto sprowadzone z USA, bez śladów powypadkowych. Nowy układ wydechowy, zadbane wnętrze. Możliwość jazdy próbnej po umówieniu.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera cofania",
        "System audio premium",
        "Reflektory LED",
      ],
      image: "/images/mustang.jpg",
      daysAgo: 9,
    },
    {
      brand: "Alfa Romeo",
      model: "4C",
      version: "1.75 TBI",
      year: 2016,
      mileage: 25000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 1742,
      powerHp: 240,
      bodyType: "coupe",
      drive: "tylny",
      doors: 2,
      seats: 2,
      color: "Czerwony",
      countryOrigin: "Włochy",
      firstRegistration: "2016-06",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Wrocław",
      region: "dolnośląskie",
      price: 249000,
      sellerEmail: "ola@demo.brykado.pl",
      dealEnabled: 0,
      swapAvailable: 1,
      description:
        "Alfa Romeo 4C w klasycznym czerwonym lakierze. Auto kolekcjonerskie, rzadko używane, garażowane. Karbonowa rama, sucha skrzynia dwusprzęgłowa. Szczegóły po kontakcie telefonicznym.",
      equipment: [
        "Klimatyzacja",
        "Felgi aluminiowe",
        "Reflektory LED",
        "Sportowe fotele",
      ],
      image: "/images/pexels-car-3.jpg",
      daysAgo: 11,
    },
    {
      brand: "Audi",
      model: "R8",
      version: "V10 Performance quattro",
      generation: "4S",
      year: 2019,
      mileage: 18000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 5204,
      powerHp: 570,
      bodyType: "coupe",
      drive: "awd",
      doors: 2,
      seats: 2,
      color: "Szary",
      countryOrigin: "Niemcy",
      firstRegistration: "2019-03",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT 23%",
      financing: 1,
      city: "Warszawa",
      region: "mazowieckie",
      price: 639000,
      sellerEmail: "salon@prestige.pl",
      businessSlug: "prestige-motors",
      dealEnabled: 1,
      dealMinPrice: 610000,
      swapAvailable: 0,
      featured: 1,
      description:
        "Audi R8 V10 Performance quattro po pełnym serwisie w ASO. Egzemplarz kolekcjonerski z bardzo niskim przebiegiem. Lakier matowy, ceramiczne hamulce, wydech sportowy. Auto dostępne w Warszawie.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Sportowe fotele",
        "Kamera cofania",
        "System audio premium",
        "Zawieszenie sportowe",
        "Napęd 4x4",
        "Reflektory Laser",
      ],
      image: "/images/audi.jpg",
      daysAgo: 13,
    },
    {
      brand: "Chevrolet",
      model: "Camaro",
      version: "SS 6.2 V8",
      generation: "Gen 6",
      year: 2018,
      mileage: 49000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 6162,
      powerHp: 453,
      bodyType: "coupe",
      drive: "tylny",
      doors: 2,
      seats: 4,
      color: "Niebieski",
      countryOrigin: "USA",
      firstRegistration: "2018-09",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Wrocław",
      region: "dolnośląskie",
      price: 189000,
      sellerEmail: "ola@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 179000,
      swapAvailable: 1,
      description:
        "Chevrolet Camaro SS 6.2 V8 po wykonaniu pełnego przeglądu. Auto użytkowane weekendowo, garażowane. Sportowy wydech, zadbane wnętrze. Możliwa zamiana na auto sportowe lub SUV-a z dopłatą.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera cofania",
        "System audio premium",
        "Reflektory LED",
        "Sportowe zawieszenie",
      ],
      image: "/images/corvette.jpg",
      daysAgo: 10,
    },
    {
      brand: "BMW",
      model: "Seria 4",
      generation: "G22 Coupé",
      version: "420i xDrive M Sport",
      year: 2019,
      mileage: 72000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 1998,
      powerHp: 184,
      bodyType: "coupe",
      drive: "awd",
      doors: 2,
      seats: 4,
      color: "Niebieski",
      countryOrigin: "Niemcy",
      firstRegistration: "2019-10",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "partial",
      registeredInPl: 1,
      vatInvoice: "Brak",
      financing: 0,
      city: "Wrocław",
      region: "dolnośląskie",
      price: 129900,
      sellerEmail: "ola@demo.brykado.pl",
      dealEnabled: 1,
      dealMinPrice: 123000,
      swapAvailable: 1,
      description:
        "BMW Seria 4 Coupé 420i xDrive w pakiecie M Sport. Auto prywatne, serwisowane, z kompletnym zestawem opon. Rozważę ciekawą zamianę na auto z niemal identyczną wartością lub z dopłatą po ustaleniu szczegółów.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera cofania",
        "Nawigacja",
        "Reflektory LED",
        "Napęd 4x4",
        "Sportowe fotele",
      ],
      image: "/images/car-rear.jpg",
      daysAgo: 3,
    },
    {
      brand: "Ford",
      model: "Expedition",
      version: "Limited 3.5 V6 4x4",
      year: 2020,
      mileage: 54000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 3496,
      powerHp: 375,
      bodyType: "suv",
      drive: "awd",
      doors: 5,
      seats: 8,
      color: "Biały",
      countryOrigin: "USA",
      firstRegistration: "2020-02",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "VAT marża",
      financing: 1,
      city: "Warszawa",
      region: "mazowieckie",
      price: 259000,
      sellerEmail: "salon@prestige.pl",
      businessSlug: "prestige-motors",
      dealEnabled: 0,
      swapAvailable: 1,
      description:
        "Ford Expedition Limited 3.5 V6 4x4 — przestronny SUV rodzinny z ośmioma miejscami. Auto sprowadzone z USA, serwisowane w ASO, przygotowane do jazdy. Możliwość zamiany na inny SUV z dopłatą po ustaleniu warunków.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Podgrzewane fotele",
        "Kamera cofania",
        "Napęd 4x4",
        "Elektryczna klapa bagażnika",
        "Reflektory LED",
        "Relingi dachowe",
      ],
      image: "/images/car-city.jpg",
      daysAgo: 12,
    },
    {
      brand: "McLaren",
      model: "720S",
      version: "4.0 V8 SSG",
      year: 2019,
      mileage: 18000,
      fuel: "benzyna",
      transmission: "automatyczna",
      engineCc: 3994,
      powerHp: 720,
      bodyType: "coupe",
      drive: "tylny",
      doors: 2,
      seats: 2,
      color: "Srebrny",
      countryOrigin: "Wielka Brytania",
      firstRegistration: "2019-05",
      condition: "bardzo-dobry",
      accidentFree: 1,
      serviceHistory: "full",
      registeredInPl: 1,
      vatInvoice: "Marża",
      financing: 1,
      city: "Warszawa",
      region: "mazowieckie",
      price: 899000,
      sellerEmail: "salon@prestige.pl",
      businessSlug: "prestige-motors",
      dealEnabled: 1,
      dealMinPrice: 850000,
      swapAvailable: 0,
      featured: 1,
      description:
        "McLaren 720S w unikalnej specyfikacji, serwisowany przez autoryzowany serwis. Auto po pełnym przygotowaniu dealerskim. Możliwość leasingu oraz finansowania dla firm.",
      equipment: [
        "Klimatyzacja automatyczna",
        "Kamera cofania",
        "System audio premium",
        "Sportowe fotele",
        "Zawieszenie sportowe",
        "Reflektory LED",
      ],
      image: "/images/mercedes.jpg",
      daysAgo: 15,
    },
  ];

  const listingIds = new Map<string, number>();
  for (const listing of listings) {
    const id = insertListing(db, listing, brandIds, modelIds, userIds, businessIds);
    listingIds.set(`${listing.brand}|${listing.model}|${listing.version}`, id);
  }

  const bmwListingId = listings[0] ? listingIds.get("BMW|Seria 3|320d xDrive M Sport") : undefined;
  const bmwM5 = listings[3] ? listingIds.get("BMW|M5|4.4 V8 xDrive Competition") : undefined;

  if (bmwListingId) {
    const conversation = run(
      db,
      `INSERT INTO conversations (listing_id, buyer_id, seller_id, subject, created_at, updated_at)
       VALUES (?, ?, ?, 'Pytanie o BMW Seria 3', ?, ?)`,
      [bmwListingId, olaId, pawelId, hoursAgo(1.3), hoursAgo(1)],
    );
    run(
      db,
      `INSERT INTO messages (conversation_id, sender_id, body, created_at, read_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        conversation.lastInsertRowid,
        olaId,
        "Dzień dobry, czy cena jest jeszcze aktualna? Chętnie obejrzę auto w sobotę.",
        hoursAgo(1.3),
        hoursAgo(1.2),
      ],
    );
    run(
      db,
      `INSERT INTO messages (conversation_id, sender_id, body, created_at, read_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        conversation.lastInsertRowid,
        pawelId,
        "Dzień dobry, tak. Zapraszam — w sobotę jesteśmy od 10:00 do 14:00.",
        hoursAgo(1.1),
        null,
      ],
    );
    const negotiation = run(
      db,
      `INSERT INTO deal_negotiations
        (public_id, listing_id, buyer_id, seller_id, conversation_id, status, current_offer_amount, initial_offer,
         last_actor_id, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'countered', 82000, 78900, ?, ?, ?, ?)`,
      [
        `DEAL-${publicToken()}`,
        bmwListingId,
        olaId,
        pawelId,
        conversation.lastInsertRowid,
        pawelId,
        hoursFromNow(62),
        hoursAgo(1.3),
        hoursAgo(1),
      ],
    );
    run(
      db,
      `INSERT INTO deal_offers (negotiation_id, sender_id, amount, message, kind, status, expires_at, created_at)
       VALUES (?, ?, 78900, 'Proponuję 78 900 zł po oględzinach.', 'offer', 'superseded', ?, ?)`,
      [negotiation.lastInsertRowid, olaId, hoursFromNow(60), hoursAgo(1.3)],
    );
    run(
      db,
      `INSERT INTO deal_offers (negotiation_id, sender_id, amount, message, kind, status, expires_at, created_at)
       VALUES (?, ?, 82000, 'Dziękuję za propozycję. Jesteśmy w stanie zejść do 82 000 zł.', 'counter', 'pending', ?, ?)`,
      [negotiation.lastInsertRowid, pawelId, hoursFromNow(62), hoursAgo(1)],
    );
    run(
      db,
      `INSERT INTO notifications (user_id, type, title, body, link, created_at)
       VALUES (?, 'deal_counter', 'Kontroferta w Brykado Deal', 'Auto Prime zaproponował 82 000 zł za BMW Seria 3.', '/panel/deal', ?)`,
      [olaId, hoursAgo(1)],
    );
  }

  const tesla = listingIds.get("Tesla|Model 3|Long Range AWD");
  const camaro = listingIds.get("Chevrolet|Camaro|SS 6.2 V8");
  if (camaro && tesla) {
    run(
      db,
      `INSERT INTO swap_proposals
        (initiator_id, receiver_id, initiator_listing_id, receiver_listing_id, cash_amount, cash_direction, initial_cash_amount, initial_cash_direction, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 49100, 'initiator_pays', 49100, 'initiator_pays', 'Dzień dobry, proponuję Teslę Model 3 z dopłatą 49 100 zł za Chevrolet Camaro SS.', 'sent', ?, ?)`,
      [marekId, olaId, tesla, camaro, hoursAgo(0.8), hoursAgo(0.8)],
    );
    run(
      db,
      `INSERT INTO notifications (user_id, type, title, body, link, created_at)
       VALUES (?, 'swap_proposal', 'Nowa propozycja zamiany', 'Marek proponuje Teslę Model 3 z dopłatą 49 100 zł za Twoje Chevrolet Camaro SS.', '/panel/swap', ?)`,
      [olaId, hoursAgo(0.8)],
    );
  }

  if (bmwM5) {
    run(
      db,
      `INSERT INTO notifications (user_id, type, title, body, link, created_at)
       VALUES (?, 'proof', 'Dokumentacja Proof jest niekompletna', 'Uzupełnij kolejne etapy dokumentacji BMW M5, aby zwiększyć kompletność.', '/panel/proof', ?)`,
      [prestigeId, hoursAgo(4)],
    );
  }
}
