import { MESSAGES } from "@/lib/messages";
import { z } from "zod";
import {
  ALL_FEATURES,
  CABIN_TYPES,
  CATEGORY_BODY_TYPES,
  CATEGORY_FUEL_TYPES,
  CATEGORY_TRANSMISSIONS,
  COLORS,
  COUNTRIES,
  DRIVE_TYPES,
  EURO_STANDARDS,
  SERVICE_HISTORY,
  VEHICLE_CATEGORIES,
  VEHICLE_CONDITIONS,
  type VehicleCategory,
} from "@/lib/constants";

const currentYear = new Date().getFullYear() + 1;
const enumValues = <T extends readonly { value: string }[]>(items: T) =>
  items.map((item) => item.value) as [string, ...string[]];

const textOrEmpty = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((value) => value ?? "");

const optionalText = (max: number) =>
  z
    .union([z.string().trim().max(max), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value ? value : null));

/** Puste pole liczbowe zostaje NULL-em, a nie zerem. Zero to realna wartość, nie brak danych. */
const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int().min(min).max(max).nullable(),
  ).optional();

/**
 * Schemat bazowy jest celowo łagodny: wersja robocza musi dać się zapisać
 * z dowolnym podzbiorem pól. Wymagania publikacji egzekwuje superRefine poniżej.
 */
export const listingDraftSchema = z.object({
  category: z.enum(enumValues(VEHICLE_CATEGORIES)).default("car"),
  brand: textOrEmpty(60),
  model: textOrEmpty(80),
  generation: optionalText(80),
  version: optionalText(120),
  year: z.coerce.number().int().min(0).max(currentYear).default(0),
  mileage: z.coerce.number().int().min(0).max(2_000_000).default(0),
  fuel: textOrEmpty(40),
  transmission: textOrEmpty(40),
  engineCc: optionalInt(0, 12_000),
  powerHp: optionalInt(0, 2_500),
  bodyType: z
    .union([z.string().trim().max(40), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value ? value : null)),
  drive: textOrEmpty(40),
  doors: optionalInt(1, 7),
  seats: optionalInt(1, 200),
  standingPlaces: optionalInt(0, 300),
  grossWeightKg: optionalInt(0, 100_000),
  payloadKg: optionalInt(0, 100_000),
  axles: optionalInt(0, 20),
  euroStandard: optionalText(20),
  cabinType: optionalText(40),
  operatingHours: optionalInt(0, 200_000),
  lengthMm: optionalInt(0, 50_000),
  widthMm: optionalInt(0, 10_000),
  heightMm: optionalInt(0, 10_000),
  color: optionalText(40),
  countryOrigin: optionalText(60),
  firstRegistration: z
    .union([z.string().regex(/^\d{4}-\d{2}$/, "Format daty: RRRR-MM."), z.literal(""), z.null()])
    .optional()
    .transform((value) => value || null),
  vin: z
    .union([z.string().trim().max(32), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value ? value.toUpperCase() : null)),
  condition: textOrEmpty(40),
  accidentFreeDeclared: z.boolean().nullable().optional(),
  serviceHistory: textOrEmpty(60),
  registeredInPl: z.boolean().optional(),
  vatInvoice: optionalText(40),
  financingAvailable: z.boolean().optional(),
  city: textOrEmpty(80),
  region: optionalText(80),
  price: z.coerce.number().int().min(0).max(100_000_000).default(0),
  description: z.string().trim().max(12_000).default(""),
  equipment: z.array(z.string()).max(200).default([]),
  deal: z
    .object({
      enabled: z.boolean().default(false),
      minPrice: optionalInt(1, 100_000_000),
    })
    .default({ enabled: false }),
  swap: z
    .object({
      enabled: z.boolean().default(false),
      openToAny: z.boolean().default(false),
      brands: z.array(z.string().max(60)).max(30).default([]),
      models: z.array(z.string().max(80)).max(30).default([]),
      bodyTypes: z.array(z.string().max(40)).max(12).default([]),
      yearMin: optionalInt(1900, currentYear),
      yearMax: optionalInt(1900, currentYear),
      maxMileage: optionalInt(0, 2_000_000),
      targetValueMin: optionalInt(0, 100_000_000),
      targetValueMax: optionalInt(0, 100_000_000),
      cashAddMax: optionalInt(0, 10_000_000),
      cashAcceptMax: optionalInt(0, 10_000_000),
      city: optionalText(80),
      maxDistanceKm: optionalInt(0, 3000),
    })
    .default({ enabled: false, openToAny: false, brands: [], models: [], bodyTypes: [], city: null }),
  mediaIds: z.array(z.coerce.number().int().positive()).max(16, "Maksymalnie 16 zdjęć.").default([]),
  status: z.enum(["draft", "active"]).default("active"),
});

export const listingInputSchema = listingDraftSchema.superRefine((value, ctx) => {
  value.equipment = value.equipment.filter((feature) =>
    ALL_FEATURES.includes(feature as (typeof ALL_FEATURES)[number]),
  );

  if (value.status !== "active") return;

  const category = value.category as VehicleCategory;
  const allowedBodies = CATEGORY_BODY_TYPES[category].map((item) => item.value);
  const allowedFuels = CATEGORY_FUEL_TYPES[category].map((item) => item.value);
  const allowedTransmissions = CATEGORY_TRANSMISSIONS[category].map((item) => item.value);

  if (!value.brand) {
    ctx.addIssue({ code: "custom", path: ["brand"], message: "Podaj markę." });
  }
  if (!value.model) {
    ctx.addIssue({ code: "custom", path: ["model"], message: "Podaj model." });
  }
  if (!value.year || value.year < 1900) {
    ctx.addIssue({ code: "custom", path: ["year"], message: "Wybierz prawidłowy rocznik." });
  }
  if (!value.fuel || !allowedFuels.includes(value.fuel)) {
    ctx.addIssue({
      code: "custom",
      path: ["fuel"],
      message: value.fuel ? "Wybrany rodzaj paliwa nie pasuje do kategorii pojazdu." : "Wybierz rodzaj paliwa.",
    });
  }
  if (!value.transmission || !allowedTransmissions.includes(value.transmission)) {
    ctx.addIssue({
      code: "custom",
      path: ["transmission"],
      message: value.transmission
        ? "Wybrana skrzynia biegów nie pasuje do kategorii pojazdu."
        : "Wybierz skrzynię biegów.",
    });
  }
  if (!value.bodyType) {
    ctx.addIssue({ code: "custom", path: ["bodyType"], message: "Wybierz typ nadwozia." });
  } else if (!allowedBodies.includes(value.bodyType)) {
    ctx.addIssue({
      code: "custom",
      path: ["bodyType"],
      message: "Wybrany typ nadwozia nie pasuje do kategorii pojazdu.",
    });
  }
  if (!value.condition) {
    ctx.addIssue({ code: "custom", path: ["condition"], message: "Wybierz stan pojazdu." });
  } else if (!VEHICLE_CONDITIONS.some((item) => item.value === value.condition)) {
    ctx.addIssue({ code: "custom", path: ["condition"], message: "Wybierz stan z listy." });
  }
  if (!value.countryOrigin) {
    ctx.addIssue({ code: "custom", path: ["countryOrigin"], message: "Wybierz kraj pochodzenia." });
  } else if (!(COUNTRIES as readonly string[]).includes(value.countryOrigin)) {
    ctx.addIssue({ code: "custom", path: ["countryOrigin"], message: "Wybierz kraj z listy." });
  }
  if (value.serviceHistory && !SERVICE_HISTORY.some((item) => item.value === value.serviceHistory)) {
    ctx.addIssue({ code: "custom", path: ["serviceHistory"], message: "Wybierz historię serwisową z listy." });
  }
  if (value.color && !(COLORS as readonly string[]).includes(value.color)) {
    ctx.addIssue({ code: "custom", path: ["color"], message: "Wybierz kolor z listy." });
  }
  if (value.euroStandard && !(EURO_STANDARDS as readonly string[]).includes(value.euroStandard)) {
    ctx.addIssue({ code: "custom", path: ["euroStandard"], message: "Wybierz normę Euro z listy." });
  }
  if (value.cabinType && !(CABIN_TYPES as readonly string[]).includes(value.cabinType)) {
    ctx.addIssue({ code: "custom", path: ["cabinType"], message: "Wybierz typ kabiny z listy." });
  }
  if (value.drive && !DRIVE_TYPES.some((item) => item.value === value.drive)) {
    ctx.addIssue({ code: "custom", path: ["drive"], message: "Wybierz typ napędu z listy." });
  }
  if (value.description.length < 30) {
    ctx.addIssue({
      code: "custom",
      path: ["description"],
      message: "Opis musi mieć co najmniej 30 znaków.",
    });
  }
  if (value.price <= 0) {
    ctx.addIssue({ code: "custom", path: ["price"], message: "Podaj cenę większą od zera." });
  }
  if (!value.city || value.city.length < 2) {
    ctx.addIssue({ code: "custom", path: ["city"], message: "Podaj miejscowość." });
  }
  if (value.mediaIds.length < 1) {
    ctx.addIssue({ code: "custom", path: ["mediaIds"], message: MESSAGES.photoRequired });
  }
  if (value.vin) {
    const isMachine = category === "agricultural" || category === "construction";
    if (isMachine && !/^[A-Z0-9-]{4,32}$/.test(value.vin)) {
      ctx.addIssue({
        code: "custom",
        path: ["vin"],
        message: "Numer seryjny może mieć 4–32 znaków (litery, cyfry, myślnik).",
      });
    } else if (!isMachine && !/^[A-HJ-NPR-Z0-9]{17}$/.test(value.vin)) {
      ctx.addIssue({
        code: "custom",
        path: ["vin"],
        message: "VIN ma 17 znaków (bez I, O, Q).",
      });
    }
  }
  if (category === "trailer") {
    if (!value.grossWeightKg) {
      ctx.addIssue({ code: "custom", path: ["grossWeightKg"], message: "Podaj DMC przyczepy." });
    }
    if (value.axles == null) {
      ctx.addIssue({ code: "custom", path: ["axles"], message: "Podaj liczbę osi przyczepy." });
    }
  }
  if (category === "agricultural" || category === "construction") {
    if (value.operatingHours == null) {
      ctx.addIssue({ code: "custom", path: ["operatingHours"], message: "Podaj liczbę motogodzin." });
    }
  }
  if (category === "bus" && !value.seats) {
    ctx.addIssue({ code: "custom", path: ["seats"], message: "Podaj liczbę miejsc siedzących." });
  }
  if (value.deal.enabled && value.deal.minPrice && value.deal.minPrice > value.price) {
    ctx.addIssue({
      code: "custom",
      path: ["deal", "minPrice"],
      message: "Minimalna kwota nie może być wyższa niż cena ofertowa.",
    });
  }
  if (value.swap.enabled) {
    if (value.swap.yearMin && value.swap.yearMax && value.swap.yearMin > value.swap.yearMax) {
      ctx.addIssue({
        code: "custom",
        path: ["swap", "yearMin"],
        message: "Rok od nie może być późniejszy niż rok do.",
      });
    }
    if (
      value.swap.targetValueMin &&
      value.swap.targetValueMax &&
      value.swap.targetValueMin > value.swap.targetValueMax
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["swap", "targetValueMin"],
        message: "Wartość od nie może być większa niż wartość do.",
      });
    }
  }
});

export type ListingInput = z.infer<typeof listingInputSchema>;
export type ListingDraftInput = z.infer<typeof listingDraftSchema>;

/** Wybiera schemat po docelowym statusie: draft jest łagodny, publikacja rygorystyczna. */
export function schemaForStatus(status: string | undefined) {
  return status === "draft" ? listingDraftSchema : listingInputSchema;
}
