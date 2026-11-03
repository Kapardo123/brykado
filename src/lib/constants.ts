export const SITE = {
  name: "BRYKADO",
  domain: "brykado.pl",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  tagline: "Kupuj. Sprzedawaj. Negocjuj. Zamieniaj.",
  description:
    "BRYKADO to polski marketplace motoryzacyjny z darmowymi ogłoszeniami, negocjacjami ceny, dokumentacją stanu auta i systemem zamiany samochodów.",
};

export const MAX_LISTING_IMAGES = 16;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 12 * 1024 * 1024;
export const PAGE_SIZE = 12;

export const FUEL_TYPES = [
  { value: "benzyna", label: "Benzyna" },
  { value: "diesel", label: "Diesel" },
  { value: "hybryda", label: "Hybryda" },
  { value: "plug-in", label: "Hybryda plug-in" },
  { value: "elektryczny", label: "Elektryczny" },
  { value: "lpg", label: "Benzyna + LPG" },
] as const;

export const TRANSMISSIONS = [
  { value: "manualna", label: "Manualna" },
  { value: "automatyczna", label: "Automatyczna" },
  { value: "polautomatyczna", label: "Półautomatyczna" },
] as const;

export const BODY_TYPES = [
  { value: "suv", label: "SUV" },
  { value: "sedan", label: "Sedan" },
  { value: "kombi", label: "Kombi" },
  { value: "hatchback", label: "Hatchback" },
  { value: "coupe", label: "Coupé" },
  { value: "kabriolet", label: "Kabriolet" },
  { value: "pickup", label: "Pickup" },
  { value: "minivan", label: "Minivan" },
  { value: "van", label: "Van" },
] as const;

export const DRIVE_TYPES = [
  { value: "przedni", label: "Na przednie koła" },
  { value: "tylny", label: "Na tylne koła" },
  { value: "awd", label: "4x4 / AWD" },
] as const;

export const VEHICLE_CONDITIONS = [
  { value: "nowy", label: "Nowy" },
  { value: "bardzo-dobry", label: "Bardzo dobry" },
  { value: "dobry", label: "Dobry" },
  { value: "do-naprawy", label: "Wymaga napraw" },
  { value: "uszkodzony", label: "Uszkodzony" },
] as const;

export const SERVICE_HISTORY = [
  { value: "full", label: "Pełna, udokumentowana" },
  { value: "partial", label: "Częściowa" },
  { value: "none", label: "Brak" },
] as const;

export const SELLER_TYPES = [
  { value: "private", label: "Osoba prywatna" },
  { value: "professional", label: "Sprzedawca profesjonalny" },
] as const;

export const COLORS = [
  "Biały",
  "Czarny",
  "Szary",
  "Srebrny",
  "Granatowy",
  "Niebieski",
  "Czerwony",
  "Zielony",
  "Brązowy",
  "Beżowy",
  "Żółty",
  "Pomarańczowy",
  "Inny",
] as const;

export const COUNTRIES = [
  "Polska",
  "Niemcy",
  "Francja",
  "Włochy",
  "Belgia",
  "Holandia",
  "Hiszpania",
  "Szwecja",
  "Dania",
  "Norwegia",
  "USA",
  "Kanada",
  "Japonia",
  "Korea Południowa",
  "Inny",
] as const;

export const VEHICLE_FEATURES = [
  { group: "Bezpieczeństwo", items: ["ABS", "ESP", "Poduszki powietrzne", "Czujniki parkowania", "Kamera cofania", "Kamera 360°", "Asystent pasa ruchu", "Aktywny tempomat", "Monitoring martwego pola", "Alarm", "Immobilizer"] },
  { group: "Komfort", items: ["Klimatyzacja", "Klimatyzacja automatyczna", "Podgrzewane fotele", "Wentylowane fotele", "Elektryczne fotele", "Podgrzewana kierownica", "Keyless Go", "Czujnik deszczu", "Automatyczne światła", "Tempomat"] },
  { group: "Multimedia", items: ["Apple CarPlay", "Android Auto", "Nawigacja", "Bluetooth", "Radio DAB+", "System audio premium", "Ładowanie bezprzewodowe", "USB"] },
  { group: "Nadwozie i wnętrze", items: ["Reflektory LED", "Reflektory Matrix LED", "Aluminiowe felgi", "Hak holowniczy", "Szyberdach", "Dach panoramiczny", "Przyciemniane szyby", "Elektryczna klapa bagażnika"] },
  { group: "Mechanika", items: ["Napęd 4x4", "Zawieszenie pneumatyczne", "Sportowe zawieszenie", "Blokada mechanizmu różnicowego", "Instalacja LPG"] },
] as const;

export const ALL_FEATURES = VEHICLE_FEATURES.flatMap((group) => group.items);

export const POLISH_CITIES: Record<string, { lat: number; lng: number }> = {
  Warszawa: { lat: 52.2297, lng: 21.0122 },
  Kraków: { lat: 50.0647, lng: 19.945 },
  Łódź: { lat: 51.7592, lng: 19.456 },
  Wrocław: { lat: 51.1079, lng: 17.0385 },
  Poznań: { lat: 52.4064, lng: 16.9252 },
  Gdańsk: { lat: 54.352, lng: 18.6466 },
  Szczecin: { lat: 53.4285, lng: 14.5528 },
  Bydgoszcz: { lat: 53.1235, lng: 18.0084 },
  Lublin: { lat: 51.2465, lng: 22.5684 },
  Katowice: { lat: 50.2649, lng: 19.0238 },
  Białystok: { lat: 53.1325, lng: 23.1688 },
  Gdynia: { lat: 54.5189, lng: 18.5305 },
  Toruń: { lat: 53.0138, lng: 18.5984 },
  Rzeszów: { lat: 50.0413, lng: 21.999 },
  Kielce: { lat: 50.8661, lng: 20.6286 },
  Olsztyn: { lat: 53.7784, lng: 20.4801 },
  Opole: { lat: 50.6751, lng: 17.9213 },
  "Zielona Góra": { lat: 51.9356, lng: 15.5062 },
};

export const PROOF_CATEGORIES = {
  front: { label: "Przód", stage: "Nadwozie", kind: "image", required: true },
  rear: { label: "Tył", stage: "Nadwozie", kind: "image", required: true },
  left: { label: "Lewy bok", stage: "Nadwozie", kind: "image", required: true },
  right: { label: "Prawy bok", stage: "Nadwozie", kind: "image", required: true },
  roof: { label: "Dach", stage: "Nadwozie", kind: "image", required: true },
  wheels: { label: "Felgi", stage: "Nadwozie", kind: "image", required: true },
  tires: { label: "Opony", stage: "Nadwozie", kind: "image", required: true },
  dashboard: { label: "Deska rozdzielcza", stage: "Wnętrze", kind: "image", required: true },
  seats: { label: "Fotele", stage: "Wnętrze", kind: "image", required: true },
  rear_bench: { label: "Tylna kanapa", stage: "Wnętrze", kind: "image", required: true },
  trunk: { label: "Bagażnik", stage: "Wnętrze", kind: "image", required: true },
  steering_wheel: { label: "Kierownica", stage: "Wnętrze", kind: "image", required: true },
  odometer: { label: "Stan licznika", stage: "Wnętrze", kind: "image", required: true },
  interior_equipment: { label: "Wyposażenie wnętrza", stage: "Wnętrze", kind: "image", required: false },
  engine_bay: { label: "Komora silnika", stage: "Stan techniczny", kind: "image", required: true },
  engine_start: { label: "Uruchomienie silnika", stage: "Stan techniczny", kind: "video", required: true },
  gauges: { label: "Wskaźniki po uruchomieniu", stage: "Stan techniczny", kind: "video", required: true },
  features_demo: { label: "Działanie wyposażenia", stage: "Stan techniczny", kind: "video", required: false },
  tires_brakes: { label: "Opony i hamulce", stage: "Stan techniczny", kind: "image", required: false },
  service_docs: { label: "Dokumenty serwisowe", stage: "Stan techniczny", kind: "document", required: false },
  damage: { label: "Udokumentowane wady", stage: "Wady i uszkodzenia", kind: "image", required: false },
  exterior_video: { label: "Samochód z zewnątrz", stage: "Filmy", kind: "video", required: true },
  interior_video: { label: "Wnętrze", stage: "Filmy", kind: "video", required: false },
} as const;

export type ProofCategory = keyof typeof PROOF_CATEGORIES;
export const PROOF_REQUIRED_CATEGORIES = Object.entries(PROOF_CATEGORIES)
  .filter(([, value]) => value.required)
  .map(([key]) => key as ProofCategory);

export const PROOF_STAGES = [
  "Nadwozie",
  "Wnętrze",
  "Stan techniczny",
  "Wady i uszkodzenia",
  "Filmy",
] as const;

export const DAMAGE_TYPES = [
  { value: "rysy", label: "Rysy" },
  { value: "wgniecenia", label: "Wgniecenia" },
  { value: "lakier", label: "Uszkodzenie lakieru" },
  { value: "szyby", label: "Uszkodzenie szyby" },
  { value: "wnetrze", label: "Uszkodzenie wnętrza" },
  { value: "mechaniczna", label: "Usterka mechaniczna" },
  { value: "inne", label: "Inne" },
] as const;

export const DAMAGE_SEVERITIES = [
  { value: "drobne", label: "Drobne" },
  { value: "srednie", label: "Średnie" },
  { value: "powazne", label: "Poważne" },
] as const;

export const BODY_VIEWS = [
  { value: "front", label: "Przód" },
  { value: "rear", label: "Tył" },
  { value: "left", label: "Lewy bok" },
  { value: "right", label: "Prawy bok" },
  { value: "top", label: "Dach" },
] as const;

export const DEAL_STATUS_LABELS: Record<string, string> = {
  sent: "Wysłana",
  viewed: "Oczekuje na odpowiedź",
  countered: "Kontroferta",
  accepted: "Zaakceptowana",
  rejected: "Odrzucona",
  cancelled: "Anulowana",
  expired: "Wygasła",
  closed: "Zamknięta",
};

export const SWAP_STATUS_LABELS: Record<string, string> = {
  sent: "Wysłana",
  viewed: "Do rozważenia",
  countered: "Nowa propozycja dopłaty",
  accepted: "Zaakceptowana do rozmów",
  rejected: "Odrzucona",
  cancelled: "Anulowana",
  completed: "Zakończona",
  expired: "Wygasła",
};

export const REPORT_REASONS = [
  { value: "podejrzenie-oszustwa", label: "Podejrzenie oszustwa" },
  { value: "niezgodne-informacje", label: "Informacje niezgodne ze stanem" },
  { value: "duplikat", label: "Duplikat ogłoszenia" },
  { value: "spam", label: "Spam lub reklama" },
  { value: "naruszenie-zasad", label: "Naruszenie regulaminu" },
  { value: "inne", label: "Inne" },
] as const;

export const FUEL_LABEL = Object.fromEntries(FUEL_TYPES.map((x) => [x.value, x.label]));
export const TRANSMISSION_LABEL = Object.fromEntries(TRANSMISSIONS.map((x) => [x.value, x.label]));
export const BODY_LABEL = Object.fromEntries(BODY_TYPES.map((x) => [x.value, x.label]));
export const DRIVE_LABEL = Object.fromEntries(DRIVE_TYPES.map((x) => [x.value, x.label]));
export const CONDITION_LABEL = Object.fromEntries(VEHICLE_CONDITIONS.map((x) => [x.value, x.label]));
export const SERVICE_LABEL = Object.fromEntries(SERVICE_HISTORY.map((x) => [x.value, x.label]));
export const DAMAGE_TYPE_LABEL = Object.fromEntries(DAMAGE_TYPES.map((x) => [x.value, x.label]));
export const DAMAGE_SEVERITY_LABEL = Object.fromEntries(DAMAGE_SEVERITIES.map((x) => [x.value, x.label]));
export const BODY_VIEW_LABEL = Object.fromEntries(BODY_VIEWS.map((x) => [x.value, x.label]));

export const BRAND_CATALOG: Record<string, string[]> = {
  "Alfa Romeo": ["Giulia", "Stelvio", "4C"],
  Audi: ["A3", "A4", "A5", "A6", "Q3", "Q5", "Q7", "R8"],
  BMW: ["Seria 1", "Seria 3", "Seria 4", "Seria 5", "X1", "X3", "X5", "M5"],
  Chevrolet: ["Camaro", "Corvette"],
  Dacia: ["Duster", "Sandero"],
  Fiat: ["500", "Panda"],
  Ford: ["Expedition", "Focus", "Kuga", "Mustang", "Ranger", "Mondeo"],
  Honda: ["Civic", "CR-V"],
  Hyundai: ["i30", "Kona", "Tucson"],
  Jeep: ["Grand Cherokee", "Wrangler"],
  Kia: ["Ceed", "Sorento", "Sportage"],
  "Land Rover": ["Discovery", "Range Rover Evoque", "Range Rover Sport"],
  Lexus: ["IS", "NX", "RX"],
  Mazda: ["3", "6", "CX-5"],
  McLaren: ["720S"],
  "Mercedes-Benz": ["Klasa A", "Klasa C", "Klasa E", "GLC", "GLE", "AMG GT"],
  MINI: ["Cooper"],
  Nissan: ["Leaf", "Qashqai", "X-Trail"],
  Opel: ["Astra", "Insignia", "Mokka"],
  Peugeot: ["208", "308", "3008", "5008"],
  Porsche: ["911", "Cayenne", "Macan", "Panamera"],
  Renault: ["Arkana", "Clio", "Megane"],
  Seat: ["Ateca", "Leon"],
  Skoda: ["Fabia", "Karoq", "Kodiaq", "Octavia", "Superb"],
  Tesla: ["Model 3", "Model S", "Model Y"],
  Toyota: ["C-HR", "Corolla", "RAV4", "Yaris"],
  Volkswagen: ["Arteon", "Golf", "ID.4", "Passat", "T-Roc", "Tiguan"],
  Volvo: ["V60", "XC40", "XC60", "XC90"],
};

export const SORT_OPTIONS = [
  { value: "trafnosc", label: "Trafność" },
  { value: "najnowsze", label: "Najnowsze" },
  { value: "cena-rosnaco", label: "Cena rosnąco" },
  { value: "cena-malejaco", label: "Cena malejąco" },
  { value: "przebieg-rosnaco", label: "Przebieg rosnąco" },
  { value: "rocznik-malejaco", label: "Najnowszy rocznik" },
] as const;

export const PLACEHOLDER_IMAGE = "/images/hero-porsche.jpg";
