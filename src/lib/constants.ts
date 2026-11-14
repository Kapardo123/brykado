export const SITE = {
  name: "BRYKADO",
  domain: "brykado.pl",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  tagline: "Kupuj. Sprzedawaj. Negocjuj. Zamieniaj.",
  description:
    "BRYKADO to polski marketplace motoryzacyjny z darmowymi ogłoszeniami samochodów, motocykli, maszyn i przyczep, negocjacjami ceny, dokumentacją stanu i systemem zamiany pojazdów.",
};

export const MAX_LISTING_IMAGES = 16;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const ACCEPTED_IMAGE_MIME = "image/jpeg,image/png,image/webp,image/avif";
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 12 * 1024 * 1024;
export const PAGE_SIZE = 12;

export const VEHICLE_CATEGORIES = [
  { value: "car", label: "Osobowe", singular: "samochód osobowy" },
  { value: "van", label: "Dostawcze", singular: "samochód dostawczy" },
  { value: "motorcycle", label: "Motocykle", singular: "motocykl" },
  { value: "truck", label: "Ciężarowe", singular: "pojazd ciężarowy" },
  { value: "bus", label: "Autobusy", singular: "autobus" },
  { value: "trailer", label: "Przyczepy", singular: "przyczepa" },
  { value: "agricultural", label: "Rolnicze", singular: "maszyna rolnicza" },
  { value: "construction", label: "Budowlane", singular: "maszyna budowlana" },
] as const;

export type VehicleCategory = (typeof VEHICLE_CATEGORIES)[number]["value"];

export const FUEL_TYPES = [
  { value: "benzyna", label: "Benzyna" },
  { value: "diesel", label: "Diesel" },
  { value: "hybryda", label: "Hybrydowy" },
  { value: "plug-in", label: "Hybryda Plug-in" },
  { value: "lpg", label: "LPG" },
  { value: "elektryczny", label: "Elektryczny" },
  { value: "hybryda-diesla", label: "Hybryda Diesla" },
  { value: "cng", label: "CNG" },
  { value: "wodor", label: "Wodór" },
  { value: "etanol", label: "Etanol" },
  { value: "inny", label: "Inny Typ Paliwa" },
] as const;

export const NO_FUEL = { value: "nie-dotyczy", label: "Nie dotyczy" } as const;

export const ALL_FUEL_TYPES = [...FUEL_TYPES, NO_FUEL] as const;

export const TRANSMISSIONS = [
  { value: "manualna", label: "Manualna" },
  { value: "automatyczna", label: "Automatyczna" },
  { value: "polautomatyczna", label: "Półautomatyczna" },
  { value: "bezstopniowa", label: "Bezstopniowa (CVT)" },
  { value: "hydrostatyczna", label: "Hydrostatyczna" },
] as const;

export const NO_TRANSMISSION = { value: "nie-dotyczy", label: "Nie dotyczy" } as const;

export const ALL_TRANSMISSIONS = [...TRANSMISSIONS, NO_TRANSMISSION] as const;

export const BODY_TYPES = [
  { value: "kabriolet", label: "Cabrio" },
  { value: "coupe", label: "Coupe" },
  { value: "crossover", label: "Crossover" },
  { value: "fastback", label: "Fastback" },
  { value: "hatchback", label: "Hatchback" },
  { value: "karawan", label: "Karawan" },
  { value: "kombi", label: "Kombi" },
  { value: "liftback", label: "Liftback" },
  { value: "minivan", label: "Minivan" },
  { value: "off-road", label: "Off-road" },
  { value: "pickup", label: "Pick-up" },
  { value: "suv", label: "SUV" },
  { value: "sedan", label: "Sedan" },
  { value: "sportowy", label: "Sportowy" },
  { value: "nieznany", label: "Nieznany" },
] as const;

export const CATEGORY_BODY_TYPES: Record<VehicleCategory, ReadonlyArray<{ value: string; label: string }>> = {
  car: BODY_TYPES,
  van: [
    { value: "furgon", label: "Furgon" },
    { value: "furgon-kombi", label: "Furgon kombi" },
    { value: "brygadowy", label: "Brygadowy" },
    { value: "podwozie", label: "Podwozie" },
    { value: "chlodnia", label: "Chłodnia" },
    { value: "wywrotka", label: "Wywrotka" },
    { value: "laweta", label: "Laweta" },
    { value: "kontener", label: "Kontener" },
    { value: "osobowy", label: "Osobowy" },
    { value: "inny", label: "Inny" },
  ],
  motorcycle: [
    { value: "motocykl", label: "Motocykl" },
    { value: "skuter", label: "Skuter" },
    { value: "motorower", label: "Motorower" },
    { value: "enduro", label: "Enduro" },
    { value: "cross", label: "Cross" },
    { value: "chopper", label: "Chopper" },
    { value: "sport", label: "Sport" },
    { value: "turystyczny", label: "Turystyczny" },
    { value: "quad", label: "Quad" },
    { value: "inny", label: "Inny" },
  ],
  truck: [
    { value: "ciagnik-siodlowy", label: "Ciągnik siodłowy" },
    { value: "skrzynia", label: "Skrzynia" },
    { value: "wywrotka", label: "Wywrotka" },
    { value: "chlodnia", label: "Chłodnia" },
    { value: "laweta", label: "Laweta" },
    { value: "betoniarka", label: "Betoniarka" },
    { value: "cysterna", label: "Cysterna" },
    { value: "podwozie", label: "Podwozie" },
    { value: "pomoc-drogowa", label: "Pomoc drogowa" },
    { value: "inny", label: "Inny" },
  ],
  bus: [
    { value: "autobus", label: "Autobus" },
    { value: "minibus", label: "Minibus" },
    { value: "turystyczny", label: "Turystyczny" },
    { value: "miejski", label: "Miejski" },
    { value: "szkolny", label: "Szkolny" },
    { value: "inny", label: "Inny" },
  ],
  trailer: [
    { value: "przyczepa", label: "Przyczepa" },
    { value: "laweta", label: "Laweta" },
    { value: "platforma", label: "Platforma" },
    { value: "chlodnia", label: "Chłodnia" },
    { value: "wywrotka", label: "Wywrotka" },
    { value: "camping", label: "Camping" },
    { value: "namiotowa", label: "Namiotowa" },
    { value: "podwozie", label: "Podwozie" },
    { value: "inny", label: "Inny" },
  ],
  agricultural: [
    { value: "ciagnik", label: "Ciągnik" },
    { value: "kombajn", label: "Kombajn" },
    { value: "przyczepa-rolnicza", label: "Przyczepa rolnicza" },
    { value: "ladowacz", label: "Ładowacz" },
    { value: "siewnik", label: "Siewnik" },
    { value: "opryskiwacz", label: "Opryskiwacz" },
    { value: "prasa", label: "Prasa" },
    { value: "rozsiewacz", label: "Rozsiewacz" },
    { value: "inny", label: "Inny" },
  ],
  construction: [
    { value: "koparka", label: "Koparka" },
    { value: "ladowarka", label: "Ładowarka" },
    { value: "minikoparka", label: "Minikoparka" },
    { value: "spycharka", label: "Spycharka" },
    { value: "walec", label: "Walec" },
    { value: "dzwig", label: "Dźwig" },
    { value: "podnosnik", label: "Podnośnik" },
    { value: "betoniarka", label: "Betoniarka" },
    { value: "kompresor", label: "Kompresor" },
    { value: "inny", label: "Inny" },
  ],
};

export const BODY_TYPES_ALL = Array.from(
  new Map(
    Object.values(CATEGORY_BODY_TYPES)
      .flat()
      .map((item) => [item.value, item]),
  ).values(),
);

export const EURO_STANDARDS = [
  "Euro 3",
  "Euro 4",
  "Euro 5",
  "Euro 6",
  "Euro 6d",
  "Euro 7",
] as const;

export const CABIN_TYPES = [
  "Dzienna",
  "Sypialna",
  "Podsypialna",
  "Podwyższona",
  "Niskopodłogowa",
] as const;

export const DRIVE_TYPES = [
  { value: "awd", label: "4x4" },
  { value: "przedni", label: "Napęd na przednią oś" },
  { value: "tylny", label: "Napęd na tylną oś" },
  { value: "gasienicowy", label: "Gąsienicowy" },
  { value: "kolowy", label: "Kołowy" },
  { value: "nie-dotyczy", label: "Nie dotyczy" },
] as const;

export const CATEGORY_FUEL_TYPES: Record<VehicleCategory, ReadonlyArray<{ value: string; label: string }>> = {
  car: FUEL_TYPES,
  van: FUEL_TYPES,
  motorcycle: [
    { value: "benzyna", label: "Benzyna" },
    { value: "elektryczny", label: "Elektryczny" },
    { value: "hybryda", label: "Hybrydowy" },
    { value: "inny", label: "Inny Typ Paliwa" },
  ],
  truck: [
    { value: "diesel", label: "Diesel" },
    { value: "benzyna", label: "Benzyna" },
    { value: "cng", label: "CNG" },
    { value: "elektryczny", label: "Elektryczny" },
    { value: "hybryda", label: "Hybrydowy" },
    { value: "hybryda-diesla", label: "Hybryda Diesla" },
    { value: "inny", label: "Inny Typ Paliwa" },
  ],
  bus: [
    { value: "diesel", label: "Diesel" },
    { value: "benzyna", label: "Benzyna" },
    { value: "cng", label: "CNG" },
    { value: "elektryczny", label: "Elektryczny" },
    { value: "hybryda", label: "Hybrydowy" },
    { value: "hybryda-diesla", label: "Hybryda Diesla" },
    { value: "inny", label: "Inny Typ Paliwa" },
  ],
  trailer: [NO_FUEL],
  agricultural: [
    { value: "diesel", label: "Diesel" },
    { value: "benzyna", label: "Benzyna" },
    { value: "elektryczny", label: "Elektryczny" },
    { value: "inny", label: "Inny Typ Paliwa" },
  ],
  construction: [
    { value: "diesel", label: "Diesel" },
    { value: "benzyna", label: "Benzyna" },
    { value: "elektryczny", label: "Elektryczny" },
    { value: "inny", label: "Inny Typ Paliwa" },
  ],
};

export const CATEGORY_TRANSMISSIONS: Record<VehicleCategory, ReadonlyArray<{ value: string; label: string }>> = {
  car: TRANSMISSIONS,
  van: TRANSMISSIONS,
  motorcycle: [
    { value: "manualna", label: "Manualna" },
    { value: "automatyczna", label: "Automatyczna" },
    { value: "polautomatyczna", label: "Półautomatyczna" },
    { value: "bezstopniowa", label: "Bezstopniowa (CVT)" },
  ],
  truck: [
    { value: "manualna", label: "Manualna" },
    { value: "automatyczna", label: "Automatyczna" },
    { value: "polautomatyczna", label: "Półautomatyczna" },
  ],
  bus: [
    { value: "manualna", label: "Manualna" },
    { value: "automatyczna", label: "Automatyczna" },
    { value: "polautomatyczna", label: "Półautomatyczna" },
  ],
  trailer: [NO_TRANSMISSION],
  agricultural: [
    { value: "manualna", label: "Manualna" },
    { value: "automatyczna", label: "Automatyczna" },
    { value: "hydrostatyczna", label: "Hydrostatyczna" },
    { value: "bezstopniowa", label: "Bezstopniowa (CVT)" },
  ],
  construction: [
    { value: "manualna", label: "Manualna" },
    { value: "automatyczna", label: "Automatyczna" },
    { value: "hydrostatyczna", label: "Hydrostatyczna" },
  ],
};

export const CATEGORY_DRIVE_TYPES: Record<VehicleCategory, ReadonlyArray<{ value: string; label: string }>> = {
  car: DRIVE_TYPES.filter((item) => ["awd", "przedni", "tylny"].includes(item.value)),
  van: DRIVE_TYPES.filter((item) => ["awd", "przedni", "tylny"].includes(item.value)),
  motorcycle: [
    { value: "tylny", label: "Napęd tylny" },
    { value: "awd", label: "Napęd obu kół" },
  ],
  truck: DRIVE_TYPES.filter((item) => ["tylny", "awd", "kolowy"].includes(item.value)),
  bus: DRIVE_TYPES.filter((item) => ["awd", "przedni", "tylny"].includes(item.value)),
  trailer: [{ value: "nie-dotyczy", label: "Nie dotyczy" }],
  agricultural: DRIVE_TYPES.filter((item) => ["awd", "kolowy", "gasienicowy"].includes(item.value)),
  construction: DRIVE_TYPES.filter((item) => ["awd", "kolowy", "gasienicowy"].includes(item.value)),
};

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
  {
    group: "Bezpieczeństwo",
    items: [
      "ABS", "ESP", "ASR/TCS", "EBD", "Poduszki powietrzne", "Kurtyny powietrzne",
      "Czujniki parkowania przód", "Czujniki parkowania tył", "Kamera cofania",
      "Kamera 360°", "Asystent pasa ruchu", "Aktywny tempomat",
      "Monitoring martwego pola", "Ostrzeżenie o ruchu poprzecznym",
      "Asystent hamowania awaryjnego", "Rozpoznawanie znaków drogowych",
      "Asystent zjazdu", "Hill holder", "ISOFIX", "Alarm", "Immobilizer",
      "Zabezpieczenie antykradzieżowe",
    ],
  },
  {
    group: "Komfort",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Klimatyzacja 2-strefowa",
      "Klimatyzacja 4-strefowa", "Podgrzewane fotele przednie",
      "Podgrzewane fotele tylne", "Wentylowane fotele", "Masaż foteli",
      "Elektryczne fotele z pamięcią", "Podgrzewana kierownica", "Keyless Go",
      "Zdalne otwieranie", "Czujnik deszczu", "Automatyczne światła",
      "Elektrycznie składane lusterka", "Przyciemniane lusterko",
      "Roleta tylnej szyby", "Podłokietnik", "Uchwyty na kubki", "Bagażnik dachowy",
    ],
  },
  {
    group: "Multimedia",
    items: [
      "Apple CarPlay", "Android Auto", "Nawigacja", "Bluetooth", "Radio DAB+",
      "System audio premium", "Ładowanie bezprzewodowe", "USB-C",
      "Gniazdo 230V", "Head-up display", "Cyfrowy kokpit", "Komputer pokładowy",
      "Sterowanie głosowe", "Wi-Fi hotspot", "Aplikacja zdalna",
    ],
  },
  {
    group: "Nadwozie i wnętrze",
    items: [
      "Reflektory LED", "Reflektory Matrix LED", "Reflektory laserowe",
      "Światła przeciwmgielne LED", "Aluminiowe felgi", "Szyberdach",
      "Dach panoramiczny", "Przyciemniane szyby", "Elektryczna klapa bagażnika",
      "Klapa bagażnika hands-free", "Relingi dachowe", "Spojler",
      "Pakiet chrom", "Pakiet sportowy", "Hak holowniczy",
    ],
  },
  {
    group: "Mechanika i napęd",
    items: [
      "Napęd 4x4", "Zawieszenie pneumatyczne", "Adaptacyjne zawieszenie",
      "Sportowe zawieszenie", "Blokada mechanizmu różnicowego", "Instalacja LPG",
      "System start-stop", "Rekuperacja", "Pompa ciepła", "Ładowarka pokładowa",
      "Kabel Type 2", "Kabel CCS", "Gniazdo ładowania 11 kW",
      "Gniazdo ładowania 22 kW", "Gniazdo ładowania 150 kW",
    ],
  },
] as const;

export const VAN_FEATURES = [
  {
    group: "Bezpieczeństwo",
    items: [
      "ABS", "ESP", "ASR/TCS", "EBD", "Poduszki powietrzne", "Kamera cofania",
      "Kamera 360°", "Czujniki parkowania przód", "Czujniki parkowania tył",
      "Asystent pasa ruchu", "Aktywny tempomat", "Monitoring martwego pola",
      "Alarm", "Immobilizer", "ISOFIX", "Gaśnica", "Apteczka", "Trójkąt ostrzegawczy",
    ],
  },
  {
    group: "Komfort",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Klimatyzacja 2-strefowa",
      "Webasto", "Podgrzewane fotele", "Podgrzewana kierownica", "Tempomat",
      "Keyless Go", "Czujnik deszczu", "Automatyczne światła", "Elektryczne szyby",
      "Elektrycznie składane lusterka", "Fotel pneumatyczny", "Podłokietnik",
      "Oświetlenie kabiny", "Uchwyty na kubki",
    ],
  },
  {
    group: "Zabudowa i ładunek",
    items: [
      "Zabudowa chłodnicza", "Zabudowa izotermiczna", "Zabudowa kontenerowa",
      "Furgon", "Wywrotka", "Laweta", "Regały", "Mocowanie ładunku",
      "Pasy transportowe", "Maty antypoślizgowe", "Drzwi boczne",
      "Drzwi przesuwne", "Tylne drzwi dwuskrzydłowe", "Podłoga aluminiowa",
      "Podłoga drewniana", "Oświetlenie ładowni", "Hak holowniczy",
      "Winda załadunkowa", "Rampa", "Burty", "Plandeka", "Rolety",
    ],
  },
  {
    group: "Multimedia",
    items: [
      "Apple CarPlay", "Android Auto", "Nawigacja", "Bluetooth", "Radio DAB+",
      "USB", "Wi-Fi hotspot", "System audio",
    ],
  },
  {
    group: "Flota i telematyka",
    items: [
      "GPS", "Telematyka", "Monitoring pojazdu", "Limiter prędkości",
      "Tachograf", "Rejestrator jazdy", "Zdalna diagnostyka",
    ],
  },
] as const;

export const MOTORCYCLE_FEATURES = [
  {
    group: "Bezpieczeństwo",
    items: [
      "ABS", "CBS", "Kontrola trakcji", "Wheelie control", "Launch control",
      "Quickshifter", "Tempomat", "Tryby jazdy", "Hamulce radialne", "Alarm",
      "Immobilizer", "Czujnik ciśnienia w oponach",
    ],
  },
  {
    group: "Komfort",
    items: [
      "Podgrzewane manetki", "Podgrzewane siedzenie", "Szyba turystyczna",
      "Owiewka", "Centralna stopka", "Regulowana kanapa", "Niskie siedzenie",
      "Zawieszenie regulowane", "Amortyzator kierownicy", "Osłona dłoni",
      "Crash pady", "Gmole",
    ],
  },
  {
    group: "Bagaż",
    items: [
      "Kufry boczne", "Top case", "Stelaż", "Torba na zbiornik", "Sakwy",
      "Bagażnik tylny", "Uchwyt na telefon", "Uchwyt nawigacji",
    ],
  },
  {
    group: "Elektronika i multimedia",
    items: [
      "Wyświetlacz TFT", "Nawigacja", "Bluetooth", "Apple CarPlay",
      "Android Auto", "USB", "Gniazdo 12V", "TPMS", "Zdalna diagnostyka",
    ],
  },
  {
    group: "Teren i zawieszenie",
    items: [
      "Opony kostka", "Felgi szprychowe", "Osłona silnika",
      "Zawieszenie długiego skoku", "Blokada koła", "Osłona chłodnicy",
    ],
  },
] as const;

export const TRUCK_FEATURES = [
  {
    group: "Kabina",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Klimatyzacja postojowa",
      "Ogrzewanie postojowe", "Webasto", "Lodówka", "Łóżko", "Dwa łóżka",
      "Podgrzewane fotele", "Wentylowane fotele", "Podgrzewana kierownica",
      "Fotel pneumatyczny", "Zawieszenie kabiny", "Podłokietnik",
      "Rolety kabiny", "Szuflady", "Dach podnoszony",
    ],
  },
  {
    group: "Bezpieczeństwo",
    items: [
      "ABS", "ESP", "ASR", "EBS", "Retarder", "Intarder", "Asystent pasa ruchu",
      "Aktywny tempomat", "Kamera cofania", "Kamera 360°", "Czujniki parkowania",
      "Monitoring martwego pola", "Ostrzeżenie o kolizji", "Asystent hamowania",
      "Rozpoznawanie znaków", "Immobilizer", "Alarm", "Gaśnica", "Kliny",
      "Trójkąt ostrzegawczy",
    ],
  },
  {
    group: "Zabudowa i nadwozie",
    items: [
      "Wywrotka", "Chłodnia", "Kontener", "Laweta", "Cysterna", "Firanka",
      "Plandeka", "Burty", "Podłoga aluminiowa", "Podłoga drewniana", "Rolety",
      "Winda załadunkowa", "Hak holowniczy", "Agregat chłodniczy",
      "Drzwi boczne", "Zabudowa warsztatowa", "HDS", "Żuraw", "Wciągarka",
    ],
  },
  {
    group: "Napęd i podwozie",
    items: [
      "Napęd 4x2", "Napęd 6x2", "Napęd 6x4", "Napęd 8x4",
      "Zawieszenie pneumatyczne", "Podnoszona oś", "Blokada mostu", "PTO",
      "WOM", "Zaczep", "Sprzęg", "Stabilizator",
    ],
  },
  {
    group: "Telematyka i multimedia",
    items: [
      "Nawigacja", "Bluetooth", "Radio DAB+", "USB", "Telematyka", "GPS",
      "Tachograf cyfrowy", "Rejestrator jazdy", "Monitoring paliwa",
      "Wi-Fi hotspot", "Monitorowanie ciśnienia",
    ],
  },
] as const;

export const BUS_FEATURES = [
  {
    group: "Komfort pasażerów",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Klimatyzacja 2-strefowa",
      "Klimatyzacja 3-strefowa", "Ogrzewanie", "Webasto", "Fotele rozkładane",
      "Podgrzewane fotele", "Fotele skórzane", "Stoliki", "Uchwyty", "Rolety",
      "WC", "Lodówka", "Barek", "Kuchenka",
    ],
  },
  {
    group: "Bezpieczeństwo",
    items: [
      "ABS", "ESP", "ASR", "EBS", "Retarder", "Kamera cofania", "Kamera 360°",
      "Czujniki parkowania", "Alarm", "Monitoring", "Gaśnica",
      "Młotki bezpieczeństwa", "Apteczka", "Pasy bezpieczeństwa", "Czujnik dymu",
    ],
  },
  {
    group: "Dostępność",
    items: [
      "Niska podłoga", "Rampa dla wózków", "Winda", "Miejsce na wózek",
      "Pasy dla wózka", "Przycisk przywołania", "Automatyczne drzwi",
      "Oświetlenie progów", "Regulowana kolumna kierownicy",
    ],
  },
  {
    group: "Multimedia",
    items: [
      "Wi-Fi", "USB", "Monitory", "System nagłośnienia", "Mikrofon",
      "Radio DAB+", "Nawigacja", "Bluetooth", "Gniazdo 230V",
    ],
  },
  {
    group: "Telematyka",
    items: [
      "GPS", "Telematyka", "Tachograf cyfrowy", "Rejestrator jazdy",
      "Monitoring pojazdu", "Zdalna diagnostyka",
    ],
  },
] as const;

export const TRAILER_FEATURES = [
  {
    group: "Zabudowa",
    items: [
      "Wywrotka", "Chłodnia", "Izoterma", "Platforma", "Firanka", "Plandeka",
      "Burty", "Rolety", "Kontener", "Cysterna", "Laweta", "Niskopodwoziowa",
      "Camping", "Namiotowa", "Podłoga aluminiowa", "Podłoga drewniana",
      "Oświetlenie wnętrza",
    ],
  },
  {
    group: "Bezpieczeństwo",
    items: [
      "Hamulec najazdowy", "Hamulec elektryczny", "Hamulec postojowy", "ABS",
      "EBS", "Światła LED", "Światła obrysowe", "Kliny", "Gaśnica",
      "Trójkąt ostrzegawczy", "Zabezpieczenie antykradzieżowe",
      "Czujnik cofania", "Kamera cofania",
    ],
  },
  {
    group: "Załadunek",
    items: [
      "Najazdy", "Wciągarka", "Winda", "Rampa", "Podpory", "Koło zapasowe",
      "Skrzynka narzędziowa", "Mocowania ładunku", "Pasy transportowe",
      "Maty antypoślizgowe", "HDS", "Żuraw",
    ],
  },
  {
    group: "Technika",
    items: [
      "1 oś", "2 osie", "3 osie", "Oś podnoszona", "Zawieszenie pneumatyczne",
      "Resory", "Stabilizator", "Zaczep", "Dyszel", "Sprzęg", "Wózek",
    ],
  },
] as const;

export const AGRICULTURAL_FEATURES = [
  {
    group: "Kabina",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Ogrzewanie",
      "Fotel pneumatyczny", "Podgrzewane siedzenie", "Radio",
      "Elektryczne lusterka", "Wycieraczki", "Oświetlenie kabiny",
      "Kamera cofania", "Monitor", "Joystick", "Podłokietnik", "Lodówka",
      "Uchwyt na kubki",
    ],
  },
  {
    group: "Precyzja i elektronika",
    items: [
      "GPS", "Autoprowadzenie", "ISOBUS", "Terminal", "Sterowanie sekcjami",
      "Mapowanie pola", "Telematyka", "Czujniki plonów",
      "Monitor wydajności", "Zdalna diagnostyka",
    ],
  },
  {
    group: "Hydraulika i WOM",
    items: [
      "WOM przedni", "WOM tylny", "WOM 540", "WOM 1000", "TUZ przedni",
      "TUZ tylny", "Hydraulika zewnętrzna", "2 sekcje", "4 sekcje", "6 sekcji",
      "Powrót darmowy", "Load Sensing", "CCLS", "Wydajna pompa",
      "Zaczep transportowy",
    ],
  },
  {
    group: "Oświetlenie",
    items: [
      "Reflektory robocze", "Reflektory LED", "Beacon", "Oświetlenie pola",
      "Światła tylne",
    ],
  },
  {
    group: "Ogumienie i zawieszenie",
    items: [
      "Szerokie ogumienie", "Bliźniaki", "Felgi stalowe", "Felgi aluminiowe",
      "Zawieszenie osi", "Amortyzacja", "Balast", "Obciążniki", "Gąsienice",
    ],
  },
] as const;

export const CONSTRUCTION_FEATURES = [
  {
    group: "Kabina",
    items: [
      "Klimatyzacja", "Klimatyzacja automatyczna", "Ogrzewanie",
      "Fotel pneumatyczny", "Joystick", "Kamera cofania", "Kamera 360°",
      "Monitor", "Radio", "Oświetlenie kabiny", "Wycieraczka", "Roleta",
    ],
  },
  {
    group: "Hydraulika i osprzęt",
    items: [
      "Szybkozłącze", "Młot hydrauliczny", "Wiertnica", "Łyżka", "Chwytak",
      "Nożyce", "Kruszarka", "Sitownik", "Hydraulika dodatkowa", "2 sekcje",
      "4 sekcje", "Load Sensing", "Pływające łyżki", "Auto-poziomowanie",
      "Obrót", "Wysuw",
    ],
  },
  {
    group: "Bezpieczeństwo",
    items: [
      "Alarm", "Monitoring", "Gaśnica", "Światła ostrzegawcze", "Klakson",
      "Immobilizer", "Czujniki parkowania", "ROPS/FOPS", "Pasy bezpieczeństwa",
    ],
  },
  {
    group: "Napęd i podwozie",
    items: [
      "Gąsienice", "Koła", "Napęd 4x4", "Blokada mechanizmu różnicowego",
      "Zawieszenie", "Stabilizatory", "Podpory", "Obciążniki",
    ],
  },
  {
    group: "Telematyka",
    items: [
      "GPS", "Telematyka", "Monitoring pojazdu", "Rejestrator jazdy",
      "Zdalna diagnostyka",
    ],
  },
  {
    group: "Osprzęt dodatkowy",
    items: [
      "Zamiatarka", "Pług", "Widły", "Dźwig", "Kosiarka", "Mieszalnik",
    ],
  },
] as const;

export const CATEGORY_FEATURES: Record<VehicleCategory, ReadonlyArray<{ group: string; items: readonly string[] }>> = {
  car: VEHICLE_FEATURES,
  van: VAN_FEATURES,
  motorcycle: MOTORCYCLE_FEATURES,
  truck: TRUCK_FEATURES,
  bus: BUS_FEATURES,
  trailer: TRAILER_FEATURES,
  agricultural: AGRICULTURAL_FEATURES,
  construction: CONSTRUCTION_FEATURES,
};

export const ALL_FEATURES = Array.from(
  new Set(
    Object.values(CATEGORY_FEATURES)
      .flat()
      .flatMap((group) => [...group.items]),
  ),
);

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

/** Województwo dla każdego miasta z listy — region wyliczamy, nie pytamy o niego. */
export const CITY_REGIONS: Record<string, string> = {
  Warszawa: "mazowieckie",
  Kraków: "małopolskie",
  Łódź: "łódzkie",
  Wrocław: "dolnośląskie",
  Poznań: "wielkopolskie",
  Gdańsk: "pomorskie",
  Szczecin: "zachodniopomorskie",
  Bydgoszcz: "kujawsko-pomorskie",
  Lublin: "lubelskie",
  Katowice: "śląskie",
  Białystok: "podlaskie",
  Gdynia: "pomorskie",
  Toruń: "kujawsko-pomorskie",
  Rzeszów: "podkarpackie",
  Kielce: "świętokrzyskie",
  Olsztyn: "warmińsko-mazurskie",
  Opole: "opolskie",
  "Zielona Góra": "lubuskie",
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

export const FUEL_LABEL = Object.fromEntries(ALL_FUEL_TYPES.map((x) => [x.value, x.label]));
export const TRANSMISSION_LABEL = Object.fromEntries(ALL_TRANSMISSIONS.map((x) => [x.value, x.label]));
export const BODY_LABEL = Object.fromEntries(BODY_TYPES_ALL.map((x) => [x.value, x.label]));
export const DRIVE_LABEL = Object.fromEntries(DRIVE_TYPES.map((x) => [x.value, x.label]));
export const CONDITION_LABEL = Object.fromEntries(VEHICLE_CONDITIONS.map((x) => [x.value, x.label]));
export const SERVICE_LABEL = Object.fromEntries(SERVICE_HISTORY.map((x) => [x.value, x.label]));
export const DAMAGE_TYPE_LABEL = Object.fromEntries(DAMAGE_TYPES.map((x) => [x.value, x.label]));
export const DAMAGE_SEVERITY_LABEL = Object.fromEntries(DAMAGE_SEVERITIES.map((x) => [x.value, x.label]));
export const BODY_VIEW_LABEL = Object.fromEntries(BODY_VIEWS.map((x) => [x.value, x.label]));

export const CATEGORY_LABEL = Object.fromEntries(
  VEHICLE_CATEGORIES.map((item) => [item.value, item.label]),
) as Record<VehicleCategory, string>;

export function categoryLabel(category: string | null | undefined): string {
  return CATEGORY_LABEL[(category || "car") as VehicleCategory] || "Osobowe";
}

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
