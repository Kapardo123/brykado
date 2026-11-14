import { MESSAGES } from "@/lib/messages";
import { ALL_FEATURES, CITY_REGIONS, type VehicleCategory } from "@/lib/constants";
import { CREATOR_CATEGORY_CONFIG } from "@/lib/creator-categories";

export interface CreatorValues {
  category: string;
  brand: string;
  model: string;
  generation: string;
  version: string;
  year: string;
  mileage: string;
  fuel: string;
  transmission: string;
  engineCc: string;
  powerHp: string;
  bodyType: string;
  drive: string;
  doors: string;
  seats: string;
  standingPlaces: string;
  grossWeightKg: string;
  payloadKg: string;
  axles: string;
  euroStandard: string;
  cabinType: string;
  operatingHours: string;
  lengthMm: string;
  widthMm: string;
  heightMm: string;
  color: string;
  countryOrigin: string;
  firstRegistration: string;
  vin: string;
  condition: string;
  accidentFreeDeclared: string;
  serviceHistory: string;
  registeredInPl: boolean;
  vatInvoice: string;
  financingAvailable: boolean;
  city: string;
  region: string;
  price: string;
  description: string;
  equipment: string[];
  dealEnabled: boolean;
  dealMinPrice: string;
  swapEnabled: boolean;
  swapOpenToAny: boolean;
  swapBrands: string;
  swapModels: string;
  swapBodyTypes: string[];
  swapYearMin: string;
  swapYearMax: string;
  swapMaxMileage: string;
  swapTargetMin: string;
  swapTargetMax: string;
  swapCashAddMax: string;
  swapCashAcceptMax: string;
  swapCity: string;
  swapDistance: string;
}

export interface CreatorStepMeta {
  short: string;
  rail: string;
  title: string;
  description: string;
}

/** Jedno źródło prawdy dla etykiet kroków kreatora (tworzenie i edycja). */
export const CREATOR_STEPS: readonly CreatorStepMeta[] = [
  {
    short: "Pojazd",
    rail: "Kategoria, marka i model",
    title: "Jaki pojazd chcesz wystawić?",
    description: "Wybierz kategorię, markę i model. Reszta danych poczeka na kolejne kroki.",
  },
  {
    short: "Dane techniczne",
    rail: "Silnik, napęd, wymiary",
    title: "Uzupełnij dane techniczne",
    description: "Dzięki nim kupujący łatwiej znajdą pojazd w filtrach katalogu.",
  },
  {
    short: "Stan i historia",
    rail: "Stan, historia, wyposażenie",
    title: "Opowiedz o stanie technicznym",
    description: "Wpisz tylko to, czego jesteś pewien. Niepewne informacje możesz pominąć.",
  },
  {
    short: "Zdjęcia i opis",
    rail: "Galeria i opis",
    title: "Pokaż pojazd z najlepszej strony",
    description: "Dodaj wyraźne zdjęcia i opisz pojazd. Pierwsze zdjęcie będzie głównym w katalogu.",
  },
  {
    short: "Cena i lokalizacja",
    rail: "Cena i kontakt",
    title: "Ustal cenę i miejsce sprzedaży",
    description: "Podaj cenę ofertową i miejscowość. Kontakt pochodzi z Twojego profilu Brykado.",
  },
  {
    short: "Funkcje Brykado",
    rail: "Deal, Proof i Swap",
    title: "Włącz funkcje Brykado",
    description: "Deal, Proof i Swap są opcjonalne. Włącz tylko te, które chcesz oferować.",
  },
  {
    short: "Publikacja",
    rail: "Sprawdź i publikuj",
    title: "Twoje ogłoszenie jest prawie gotowe!",
    description: "Sprawdź informacje i opublikuj pojazd całkowicie za darmo.",
  },
] as const;

export function emptyCreatorValues(): CreatorValues {
  return {
    category: "car",
    brand: "",
    model: "",
    generation: "",
    version: "",
    year: "",
    mileage: "",
    fuel: "",
    transmission: "",
    engineCc: "",
    powerHp: "",
    bodyType: "",
    drive: "",
    doors: "",
    seats: "",
    standingPlaces: "",
    grossWeightKg: "",
    payloadKg: "",
    axles: "",
    euroStandard: "",
    cabinType: "",
    operatingHours: "",
    lengthMm: "",
    widthMm: "",
    heightMm: "",
    color: "",
    countryOrigin: "",
    firstRegistration: "",
    vin: "",
    condition: "",
    accidentFreeDeclared: "",
    serviceHistory: "",
    registeredInPl: false,
    vatInvoice: "",
    financingAvailable: false,
    city: "",
    region: "",
    price: "",
    description: "",
    equipment: [],
    dealEnabled: false,
    dealMinPrice: "",
    swapEnabled: false,
    swapOpenToAny: false,
    swapBrands: "",
    swapModels: "",
    swapBodyTypes: [],
    swapYearMin: "",
    swapYearMax: "",
    swapMaxMileage: "",
    swapTargetMin: "",
    swapTargetMax: "",
    swapCashAddMax: "",
    swapCashAcceptMax: "",
    swapCity: "",
    swapDistance: "",
  };
}

export function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : null;
}

export function listFromText(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Reguły przejścia do kolejnego kroku. Ten sam helper obsługuje przycisk „Dalej”
 * oraz mapowanie błędów serwera na właściwy krok.
 */
export function validateCreatorStep(
  values: CreatorValues,
  index: number,
  photoCount: number,
): string {
  const category = (values.category || "car") as VehicleCategory;
  const config = CREATOR_CATEGORY_CONFIG[category] ?? CREATOR_CATEGORY_CONFIG.car;

  if (index === 0) {
    if (!values.brand.trim() || !values.model.trim()) return "Wybierz markę i model.";
    if (!values.year || Number(values.year) < 1900) return "Podaj prawidłowy rok produkcji.";
  }
  if (index === 1) {
    if (config.showMileage && !values.mileage.trim()) return "Podaj przebieg.";
    if (config.showOperatingHours && !values.operatingHours.trim()) return "Podaj liczbę motogodzin.";
    if (config.showFuel && !values.fuel) return "Wybierz rodzaj paliwa.";
    if (config.showTransmission && !values.transmission) return "Wybierz skrzynię biegów.";
    if (!values.bodyType) return "Wybierz typ pojazdu.";
    if (category === "trailer") {
      if (!values.grossWeightKg.trim()) return "Podaj DMC przyczepy.";
      if (!values.axles.trim()) return "Podaj liczbę osi przyczepy.";
    }
    if (category === "bus" && !values.seats.trim()) return "Podaj liczbę miejsc siedzących.";
  }
  if (index === 2) {
    if (!values.condition) return "Wybierz stan pojazdu.";
    if (!values.countryOrigin) return "Wybierz kraj pochodzenia.";
  }
  if (index === 3) {
    if (!photoCount) return MESSAGES.photoRequired;
    if (values.description.trim().length < 30) return "Dodaj co najmniej 30 znaków opisu.";
  }
  if (index === 4) {
    if (!values.price || Number(values.price) <= 0) return "Podaj cenę ofertową.";
    if (!values.city) return "Wybierz miejscowość.";
  }
  if (index === 5) {
    if (values.dealEnabled && values.dealMinPrice && Number(values.dealMinPrice) > Number(values.price)) {
      return "Minimalna propozycja Deal nie może być wyższa niż cena ofertowa.";
    }
    if (
      values.swapEnabled &&
      values.swapYearMin &&
      values.swapYearMax &&
      Number(values.swapYearMin) > Number(values.swapYearMax)
    ) {
      return "Rok od nie może być późniejszy niż rok do.";
    }
  }
  return "";
}

export function firstInvalidCreatorStep(values: CreatorValues, photoCount: number): number | null {
  for (let index = 0; index < CREATOR_STEPS.length - 1; index += 1) {
    if (validateCreatorStep(values, index, photoCount)) return index;
  }
  return null;
}

const STEP_FIELDS: readonly (readonly string[])[] = [
  ["brand", "model", "generation", "version", "year", "category"],
  [
    "mileage",
    "operatingHours",
    "fuel",
    "transmission",
    "bodyType",
    "grossWeightKg",
    "payloadKg",
    "axles",
    "seats",
    "standingPlaces",
    "engineCc",
    "powerHp",
    "drive",
    "doors",
    "euroStandard",
    "cabinType",
    "lengthMm",
    "widthMm",
    "heightMm",
    "color",
  ],
  [
    "condition",
    "countryOrigin",
    "firstRegistration",
    "vin",
    "accidentFreeDeclared",
    "serviceHistory",
    "vatInvoice",
    "registeredInPl",
    "financingAvailable",
    "equipment",
  ],
  ["mediaIds", "description"],
  ["price", "city", "region"],
  ["deal", "swap"],
];

/** Mapuje błędy pól zwrócone przez serwer na numer kroku kreatora. */
export function creatorStepForFieldErrors(fieldErrors: Record<string, string>): number | null {
  for (let index = 0; index < STEP_FIELDS.length; index += 1) {
    if (STEP_FIELDS[index].some((field) => Boolean(fieldErrors[field]))) return index;
  }
  const extra = Object.keys(fieldErrors).find((key) => key.startsWith("deal") || key.startsWith("swap"));
  return extra ? 5 : null;
}

export function creatorQualityScore(values: CreatorValues, photoCount: number): number {
  const usage = values.mileage || values.operatingHours;
  const checks = [
    values.brand,
    values.model,
    values.year,
    usage,
    values.fuel,
    values.transmission,
    values.bodyType,
    values.condition,
    values.countryOrigin,
    values.city,
    values.price,
    values.description.length >= 30,
    values.equipment.length > 0,
    photoCount > 0,
    photoCount >= 4,
    values.description.length >= 120,
    values.accidentFreeDeclared !== "",
    values.serviceHistory !== "",
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function creatorReadiness(values: CreatorValues, photoCount: number) {
  return [
    { label: "Podstawowe dane pojazdu", done: Boolean(values.brand.trim() && values.model.trim() && values.year) },
    { label: "Dane techniczne", done: !validateCreatorStep(values, 1, photoCount) },
    { label: "Stan i historia", done: !validateCreatorStep(values, 2, photoCount) },
    { label: "Zdjęcia", done: photoCount > 0 },
    { label: "Opis (min. 30 znaków)", done: values.description.trim().length >= 30 },
    { label: "Cena i lokalizacja", done: Boolean(values.price && Number(values.price) > 0 && values.city) },
  ];
}

export function buildCreatorPayload(values: CreatorValues, mediaIds: number[]) {
  const category = values.category || "car";
  const isTrailer = category === "trailer";
  return {
    category,
    brand: values.brand.trim(),
    model: values.model.trim(),
    generation: values.generation || null,
    version: values.version || null,
    year: numberOrNull(values.year) || 0,
    mileage: numberOrNull(values.mileage) || 0,
    fuel: isTrailer ? "nie-dotyczy" : values.fuel,
    transmission: isTrailer ? "nie-dotyczy" : values.transmission,
    engineCc: numberOrNull(values.engineCc),
    powerHp: numberOrNull(values.powerHp),
    bodyType: values.bodyType || null,
    drive: values.drive || null,
    doors: numberOrNull(values.doors),
    seats: numberOrNull(values.seats),
    standingPlaces: numberOrNull(values.standingPlaces),
    grossWeightKg: numberOrNull(values.grossWeightKg),
    payloadKg: numberOrNull(values.payloadKg),
    axles: numberOrNull(values.axles),
    euroStandard: values.euroStandard || null,
    cabinType: values.cabinType || null,
    operatingHours: numberOrNull(values.operatingHours),
    lengthMm: numberOrNull(values.lengthMm),
    widthMm: numberOrNull(values.widthMm),
    heightMm: numberOrNull(values.heightMm),
    color: values.color || null,
    countryOrigin: values.countryOrigin || null,
    firstRegistration: values.firstRegistration || null,
    vin: values.vin.trim().toUpperCase() || null,
    condition: values.condition || null,
    accidentFreeDeclared:
      values.accidentFreeDeclared === "1" ? true : values.accidentFreeDeclared === "0" ? false : null,
    serviceHistory: values.serviceHistory || null,
    registeredInPl: values.registeredInPl,
    vatInvoice: values.vatInvoice || null,
    financingAvailable: values.financingAvailable,
    city: values.city.trim(),
    region: CITY_REGIONS[values.city] ?? (values.region || null),
    price: numberOrNull(values.price) || 0,
    description: values.description.trim(),
    equipment: values.equipment.filter((item) =>
      ALL_FEATURES.includes(item as (typeof ALL_FEATURES)[number]),
    ),
    deal: {
      enabled: values.dealEnabled,
      minPrice: values.dealEnabled ? numberOrNull(values.dealMinPrice) : null,
    },
    swap: {
      enabled: values.swapEnabled,
      openToAny: values.swapOpenToAny,
      brands: listFromText(values.swapBrands),
      models: listFromText(values.swapModels),
      bodyTypes: values.swapBodyTypes,
      yearMin: numberOrNull(values.swapYearMin),
      yearMax: numberOrNull(values.swapYearMax),
      maxMileage: numberOrNull(values.swapMaxMileage),
      targetValueMin: numberOrNull(values.swapTargetMin),
      targetValueMax: numberOrNull(values.swapTargetMax),
      cashAddMax: numberOrNull(values.swapCashAddMax),
      cashAcceptMax: numberOrNull(values.swapCashAcceptMax),
      city: values.swapCity || null,
      maxDistanceKm: numberOrNull(values.swapDistance),
    },
    mediaIds,
    status: "active" as "active" | "draft",
  };
}
