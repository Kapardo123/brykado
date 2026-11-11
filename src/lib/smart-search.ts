import {
  BODY_LABEL,
  BRAND_CATALOG,
  DRIVE_LABEL,
  FUEL_LABEL,
  POLISH_CITIES,
  TRANSMISSION_LABEL,
} from "@/lib/constants";
import type { ListingFilters } from "@/lib/types";

function normalize(value: string): string {
  const map: Record<string, string> = {
    ą: "a",
    ć: "c",
    ę: "e",
    ł: "l",
    ń: "n",
    ó: "o",
    ś: "s",
    ź: "z",
    ż: "z",
  };
  return value
    .toLocaleLowerCase("pl")
    .replace(/[ąćęłńóśźż]/g, (letter) => map[letter] || letter)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parseAmount(raw: string, multiplier?: string): number | null {
  const cleaned = raw.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  let value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  const bigUnit = /tys|tysi|^k$/i.test(multiplier || "");
  if (bigUnit || (!multiplier && value < 1000)) value *= 1000;
  return Math.round(value);
}

export interface SmartSearchResult {
  filters: ListingFilters;
  recognized: string[];
  query: string;
}

export function parseSmartQuery(query: string): SmartSearchResult {
  const text = normalize(query);
  const filters: ListingFilters = {};
  const recognized: string[] = [];

  const bodyAliases: Array<[RegExp, string]> = [
    [/\b(suv)\b/, "suv"],
    [/\b(crossover|cross-over)\b/, "crossover"],
    [/\b(sedan|limuzyna)\b/, "sedan"],
    [/\b(kombi|avant|estate)\b/, "kombi"],
    [/\b(hatchback|hatch)\b/, "hatchback"],
    [/\b(coupe|coupé|kupe)\b/, "coupe"],
    [/\b(kabriolet|kabrio)\b/, "kabriolet"],
    [/\b(pickup|pick-up)\b/, "pickup"],
    [/\b(minivan|van)\b/, "minivan"],
    [/\b(fastback)\b/, "fastback"],
    [/\b(liftback)\b/, "liftback"],
    [/\b(off[- ]?road)\b/, "off-road"],
    [/\b(sportowy|sport)\b/, "sportowy"],
    [/\b(karawan)\b/, "karawan"],
  ];
  for (const [pattern, value] of bodyAliases) {
    if (pattern.test(text)) {
      filters.nadwozie = value;
      recognized.push(BODY_LABEL[value] || value);
      break;
    }
  }
  if (!filters.nadwozie && /\brodzinny\b/.test(text)) {
    filters.nadwozie = "suv";
    recognized.push("SUV rodzinny");
  }

  if (/\b(plug[- ]?in|phev)\b/.test(text)) {
    filters.paliwo = "plug-in";
    recognized.push(FUEL_LABEL["plug-in"]);
  } else if (/\b(elektryczn\w*|elektryk|bezemisyjn\w*|\bev\b)\b/.test(text)) {
    filters.paliwo = "elektryczny";
    recognized.push(FUEL_LABEL.elektryczny);
  } else if (/\b(hybryd\w*\s+diesla|diesel\s+hybrid)\b/.test(text)) {
    filters.paliwo = "hybryda-diesla";
    recognized.push(FUEL_LABEL["hybryda-diesla"]);
  } else if (/\b(hybryd\w*|hybrid)\b/.test(text)) {
    filters.paliwo = "hybryda";
    recognized.push(FUEL_LABEL.hybryda);
  } else if (/\b(diesel|ropniak|ropniak|na rope)\b/.test(text)) {
    filters.paliwo = "diesel";
    recognized.push(FUEL_LABEL.diesel);
  } else if (/\b(benzyn\w*|benzynowy)\b/.test(text)) {
    filters.paliwo = "benzyna";
    recognized.push(FUEL_LABEL.benzyna);
  } else if (/\bcng\b/.test(text)) {
    filters.paliwo = "cng";
    recognized.push(FUEL_LABEL.cng);
  } else if (/\b(wodor|wodór|hydrogen)\b/.test(text)) {
    filters.paliwo = "wodor";
    recognized.push(FUEL_LABEL.wodor);
  } else if (/\b(etanol|ethanol)\b/.test(text)) {
    filters.paliwo = "etanol";
    recognized.push(FUEL_LABEL.etanol);
  } else if (/\blpg\b|\bgaz\b/.test(text)) {
    filters.paliwo = "lpg";
    recognized.push(FUEL_LABEL.lpg);
  }

  if (/\bautomat\w*\b/.test(text)) {
    filters.skrzynia = "automatyczna";
    recognized.push(TRANSMISSION_LABEL.automatyczna);
  } else if (/\bmanual\w*\b/.test(text)) {
    filters.skrzynia = "manualna";
    recognized.push(TRANSMISSION_LABEL.manualna);
  }

  const mileage =
    text.match(/przebieg\w*(?:\s+(?:do|ponizej|max))?\s+(\d[\d\s.,]*)\s*(tys(?:\.|ace|iecy|iecy)?|tysiecy|km)?/) ||
    text.match(/(?:do|ponizej|max)\s+(\d[\d\s.,]*)\s*(tys(?:\.|ace|iecy|iecy)?|tysiecy)?\s*km\b/);
  let priceText = text;
  if (mileage) {
    const amount = parseAmount(mileage[1], mileage[2]);
    if (amount && amount >= 1000) {
      filters.przebieg_do = amount;
      recognized.push(`przebieg do ${amount.toLocaleString("pl-PL")} km`);
      priceText = text.replace(mileage[0], " ".repeat(mileage[0].length));
    }
  }

  const priceMax = priceText.match(
    /(?:do|ponizej|max(?:ymalnie)?|maks\.?)\s+(\d[\d\s.,]*)\s*(tys(?:\.|ace|iecy|iecy)?|tysiecy|k(?!m)|zl)?/,
  );
  if (priceMax) {
    const amount = parseAmount(priceMax[1], priceMax[2]);
    if (amount && amount >= 3000) {
      filters.cena_do = amount;
      recognized.push(`do ${amount.toLocaleString("pl-PL")} zł`);
    }
  } else {
    const priceWithCurrency = priceText.match(/(\d[\d\s.,]*)\s*(zl|pln)\b/);
    if (priceWithCurrency) {
      const amount = parseAmount(priceWithCurrency[1], priceWithCurrency[2]);
      if (amount) {
        filters.cena_do = amount;
        recognized.push(`do ${amount.toLocaleString("pl-PL")} zł`);
      }
    }
  }

  const yearFrom = text.match(/(?:od|po|powyzej|najlepiej od|rocznik)\s+(19\d{2}|20\d{2})/);
  if (yearFrom) {
    filters.rok_od = Number(yearFrom[1]);
    recognized.push(`od ${yearFrom[1]}`);
  } else {
    const yearStandalone = text.match(/\b(20(?:1[0-9]|2[0-6]))\b/);
    if (yearStandalone) {
      filters.rok_od = Number(yearStandalone[1]);
      recognized.push(`od ${yearStandalone[1]}`);
    }
  }

  const seats = text.match(/\b([4-9])\s*(?:miejsc|osob)\w*/);
  if (seats) {
    filters.miejsca = Number(seats[1]);
    recognized.push(`${seats[1]} miejsc`);
  }

  if (/\b(4x4|awd|quattro|naped na cztery)\b/.test(text)) {
    filters.naped = "awd";
    recognized.push(DRIVE_LABEL.awd);
  }

  if (/\bbezwypadkow\w*\b/.test(text)) {
    filters.bezwypadkowy = true;
    recognized.push("bezwypadkowy wg deklaracji");
  }
  if (/\b(deal|negocjacje|negocjowac)\b/.test(text)) {
    filters.deal = true;
    recognized.push("Brykado Deal");
  }
  if (/\b(proof|dokumentacja)\b/.test(text)) {
    filters.proof = true;
    recognized.push("Brykado Proof");
  }
  if (/\b(zamiana|zamieni\w*|swap)\b/.test(text)) {
    filters.swap = true;
    recognized.push("Brykado Swap");
  }

  for (const city of Object.keys(POLISH_CITIES)) {
    if (text.includes(normalize(city))) {
      filters.lokalizacja = city;
      recognized.push(city);
      break;
    }
  }

  const brandAliases: Record<string, string> = {
    vw: "Volkswagen",
    mercedes: "Mercedes-Benz",
    "alfa romeo": "Alfa Romeo",
    "range rover": "Land Rover",
  };
  const normalizedBrands = Object.keys(BRAND_CATALOG).map((brand) => ({
    brand,
    normalized: normalize(brand),
  }));
  let matchedBrand: string | undefined;
  let matchedBrandLength = 0;
  for (const item of normalizedBrands) {
    const escaped = item.normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = new RegExp(`(?:^|\\s|[,.])${escaped}(?=$|\\s|[,.])`).test(text);
    if (matches && item.normalized.length > matchedBrandLength) {
      matchedBrand = item.brand;
      matchedBrandLength = item.normalized.length;
    }
  }
  for (const [alias, brand] of Object.entries(brandAliases)) {
    if (new RegExp(`\\b${alias}\\b`).test(text)) {
      matchedBrand = brand;
      break;
    }
  }
  if (matchedBrand) {
    filters.marka = matchedBrand;
    recognized.push(matchedBrand);
    const models = BRAND_CATALOG[matchedBrand] || [];
    let matchedModel: string | undefined;
    let modelLength = 0;
    for (const model of models) {
      const normalizedModel = normalize(model);
      if (text.includes(normalizedModel) && normalizedModel.length > modelLength) {
        matchedModel = model;
        modelLength = normalizedModel.length;
      }
    }
    if (matchedModel) {
      filters.model = matchedModel;
      recognized.push(matchedModel);
    }
  } else {
    for (const [brand, models] of Object.entries(BRAND_CATALOG)) {
      const model = models.find((item) => {
        const normalizedModel = normalize(item);
        return normalizedModel.length >= 4 && text.includes(normalizedModel);
      });
      if (model) {
        filters.marka = brand;
        filters.model = model;
        recognized.push(`${brand} ${model}`);
        break;
      }
    }
  }

  if (!Object.keys(filters).length) {
    filters.q = query.trim();
  }

  return {
    filters,
    recognized: Array.from(new Set(recognized)),
    query,
  };
}

export function serializeFiltersToParams(filters: ListingFilters): URLSearchParams {
  const params = new URLSearchParams();
  const add = (key: string, value: string | number | boolean | undefined | null) => {
    if (value === undefined || value === null || value === "") return;
    if (typeof value === "boolean") {
      if (value) params.set(key, "1");
      return;
    }
    params.set(key, String(value));
  };
  add("marka", filters.marka);
  add("model", filters.model);
  add("generacja", filters.generacja);
  add("wersja", filters.wersja);
  add("cena_od", filters.cena_od);
  add("cena_do", filters.cena_do);
  add("rok_od", filters.rok_od);
  add("rok_do", filters.rok_do);
  add("przebieg_od", filters.przebieg_od);
  add("przebieg_do", filters.przebieg_do);
  add("lokalizacja", filters.lokalizacja);
  add("promien", filters.promien);
  add("nadwozie", filters.nadwozie);
  add("paliwo", filters.paliwo);
  add("skrzynia", filters.skrzynia);
  add("moc_od", filters.moc_od);
  add("moc_do", filters.moc_do);
  add("naped", filters.naped);
  add("pojemnosc_od", filters.pojemnosc_od);
  add("pojemnosc_do", filters.pojemnosc_do);
  add("drzwi", filters.drzwi);
  add("miejsca", filters.miejsca);
  add("kolor", filters.kolor);
  add("kraj", filters.kraj);
  add("rejestracja_od", filters.rejestracja_od);
  add("stan", filters.stan);
  add("serwis", filters.serwis);
  add("sprzedawca", filters.sprzedawca);
  add("q", filters.q);
  add("sort", filters.sort);
  add("bezwypadkowy", filters.bezwypadkowy);
  add("zarejestrowany", filters.zarejestrowany);
  add("finansowanie", filters.finansowanie);
  add("vat", filters.vat);
  add("deal", filters.deal);
  add("proof", filters.proof);
  add("swap", filters.swap);
  for (const feature of filters.wyposazenie || []) params.append("wyposazenie", feature);
  return params;
}
