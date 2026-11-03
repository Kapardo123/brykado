import { z } from "zod";
import {
  ALL_FEATURES,
  BODY_TYPES,
  COLORS,
  COUNTRIES,
  DRIVE_TYPES,
  FUEL_TYPES,
  SERVICE_HISTORY,
  TRANSMISSIONS,
  VEHICLE_CONDITIONS,
} from "@/lib/constants";

const currentYear = new Date().getFullYear() + 1;
const enumValues = <T extends readonly { value: string }[]>(items: T) =>
  items.map((item) => item.value) as [string, ...string[]];

const optionalText = (max: number) =>
  z
    .union([z.string().trim().max(max), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value ? value : null));

export const listingInputSchema = z
  .object({
    brand: z.string().trim().min(1, "Podaj markę.").max(60),
    model: z.string().trim().min(1, "Podaj model.").max(80),
    generation: optionalText(80),
    version: optionalText(120),
    year: z.coerce.number().int().min(1900, "Podaj poprawny rocznik.").max(currentYear),
    mileage: z.coerce.number().int().min(0, "Przebieg nie może być ujemny.").max(2_000_000),
    fuel: z.enum(enumValues(FUEL_TYPES), { message: "Wybierz rodzaj paliwa." }),
    transmission: z.enum(enumValues(TRANSMISSIONS), { message: "Wybierz skrzynię biegów." }),
    engineCc: z.coerce.number().int().min(0).max(12_000).nullable().optional(),
    powerHp: z.coerce.number().int().min(0).max(2_500).nullable().optional(),
    bodyType: z.enum(enumValues(BODY_TYPES)).nullable().optional(),
    drive: z.enum(enumValues(DRIVE_TYPES)).nullable().optional(),
    doors: z.coerce.number().int().min(1).max(7).nullable().optional(),
    seats: z.coerce.number().int().min(1).max(9).nullable().optional(),
    color: z.enum([...COLORS] as [string, ...string[]]).nullable().optional(),
    countryOrigin: z.enum([...COUNTRIES] as [string, ...string[]]).nullable().optional(),
    firstRegistration: z
      .union([z.string().regex(/^\d{4}-\d{2}$/, "Format daty: RRRR-MM."), z.literal(""), z.null()])
      .optional()
      .transform((value) => value || null),
    condition: z.enum(enumValues(VEHICLE_CONDITIONS)).nullable().optional(),
    accidentFreeDeclared: z.boolean().nullable().optional(),
    serviceHistory: z.enum(enumValues(SERVICE_HISTORY)).nullable().optional(),
    registeredInPl: z.boolean().optional(),
    vatInvoice: z.union([z.string().trim().max(40), z.literal(""), z.null()]).optional(),
    financingAvailable: z.boolean().optional(),
    city: z.string().trim().min(2, "Podaj miejscowość.").max(80),
    region: optionalText(80),
    price: z.coerce.number().int().min(0, "Cena nie może być ujemna.").max(100_000_000),
    description: z.string().trim().max(12_000).default(""),
    equipment: z.array(z.string()).max(80).default([]),
    deal: z
      .object({
        enabled: z.boolean().default(false),
        minPrice: z.coerce.number().int().positive().nullable().optional(),
      })
      .default({ enabled: false }),
    swap: z
      .object({
        enabled: z.boolean().default(false),
        openToAny: z.boolean().default(false),
        brands: z.array(z.string().max(60)).max(30).default([]),
        models: z.array(z.string().max(80)).max(30).default([]),
        bodyTypes: z.array(z.string().max(40)).max(12).default([]),
        yearMin: z.coerce.number().int().min(1900).max(currentYear).nullable().optional(),
        yearMax: z.coerce.number().int().min(1900).max(currentYear).nullable().optional(),
        maxMileage: z.coerce.number().int().min(0).max(2_000_000).nullable().optional(),
        targetValueMin: z.coerce.number().int().min(0).max(100_000_000).nullable().optional(),
        targetValueMax: z.coerce.number().int().min(0).max(100_000_000).nullable().optional(),
        cashAddMax: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
        cashAcceptMax: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
        city: optionalText(80),
        maxDistanceKm: z.coerce.number().int().min(0).max(3000).nullable().optional(),
      })
      .default({ enabled: false, openToAny: false, brands: [], models: [], bodyTypes: [], city: null }),
    mediaIds: z.array(z.coerce.number().int().positive()).max(16, "Maksymalnie 16 zdjęć.").default([]),
    status: z.enum(["draft", "active"]).default("active"),
  })
  .superRefine((value, ctx) => {
    const isActive = value.status === "active";
    if (value.year < 1900 || value.year > currentYear) {
      ctx.addIssue({ code: "custom", path: ["year"], message: "Wybierz prawidłowy rocznik." });
    }
    if (isActive) {
      if (!value.bodyType) {
        ctx.addIssue({ code: "custom", path: ["bodyType"], message: "Wybierz typ nadwozia." });
      }
      if (!value.condition) {
        ctx.addIssue({ code: "custom", path: ["condition"], message: "Wybierz stan pojazdu." });
      }
      if (!value.countryOrigin) {
        ctx.addIssue({ code: "custom", path: ["countryOrigin"], message: "Wybierz kraj pochodzenia." });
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
      if (value.mediaIds.length < 1) {
        ctx.addIssue({ code: "custom", path: ["mediaIds"], message: "Dodaj co najmniej jedno zdjęcie." });
      }
    }
    value.equipment = value.equipment.filter((feature) => ALL_FEATURES.includes(feature as (typeof ALL_FEATURES)[number]));
    if (value.deal.enabled && value.deal.minPrice) {
      if (value.deal.minPrice > value.price) {
        ctx.addIssue({
          code: "custom",
          path: ["deal", "minPrice"],
          message: "Minimalna kwota nie może być wyższa niż cena ofertowa.",
        });
      }
    }
    if (value.swap.enabled) {
      if (
        value.swap.yearMin &&
        value.swap.yearMax &&
        value.swap.yearMin > value.swap.yearMax
      ) {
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
