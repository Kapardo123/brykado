import type { DatabaseSync } from "node:sqlite";
import { slugify } from "@/lib/slug";
import { all, get, run, transaction } from "@/lib/db/helpers";
import catalogSnapshot from "@/lib/vehicle-catalog-snapshot.json";
import { BRAND_CATALOG, type VehicleCategory } from "@/lib/constants";

export interface CatalogBrand {
  id: number;
  category: VehicleCategory;
  name: string;
  slug: string;
}

export interface CatalogModel {
  id: number;
  brand_id: number;
  category: VehicleCategory;
  name: string;
  slug: string;
  body_type: string | null;
}

export const CATALOG_SOURCE_URL = "https://github.com/vehiclesdb/vehiclesdb";
export const CATALOG_LICENSE = "CC BY 4.0";
export const CATALOG_ATTRIBUTION = "Vehicle data by VehiclesDB";

export const SUPPLEMENT_SOURCE =
  "Katalog uzupełniający Brykado na podstawie publicznych katalogów producentów (przyczepy, maszyny rolnicze i budowlane).";

export const CATALOG_FALLBACK: Partial<Record<VehicleCategory, Record<string, string[]>>> = {
  van: {
    "Volkswagen": ["Transporter", "Caravelle", "Caddy", "Crafter", "Amarok"],
    "Ford": ["Transit", "Transit Custom", "Connect", "Ranger"],
    "Mercedes-Benz": ["Sprinter", "Vito", "Citan"],
    "Renault": ["Master", "Trafic", "Kangoo"],
    "Peugeot": ["Boxer", "Expert", "Partner"],
    "Citroën": ["Jumper", "Jumpy", "Berlingo"],
    "Fiat": ["Ducato", "Scudo", "Doblo"],
    "Iveco": ["Daily"],
    "Toyota": ["Proace", "Hilux"],
  },
  motorcycle: {
    "Honda": ["CBR", "CB", "Africa Twin", "NC", "PCX", "Forza"],
    "Yamaha": ["MT", "YZF-R", "Tracer", "Tenere", "XMAX", "NMAX"],
    "Suzuki": ["GSX-R", "GSX-S", "V-Strom", "Burgman", "SV"],
    "Kawasaki": ["Ninja", "Z", "Versys", "W", "Vulcan"],
    "BMW": ["S 1000 RR", "R 1250 GS", "F 900", "K 1600", "CE 04"],
    "KTM": ["Duke", "Adventure", "EXC", "RC"],
    "Ducati": ["Monster", "Multistrada", "Panigale", "Scrambler", "Diavel"],
    "Harley-Davidson": ["Sportster", "Softail", "Touring", "Street"],
    "Triumph": ["Bonneville", "Tiger", "Speed Triple", "Trident"],
    "Royal Enfield": ["Classic", "Himalayan", "Interceptor", "Meteor"],
    "Aprilia": ["RS", "Tuono", "Tuareg", "SR"],
    "Piaggio": ["Beverly", "MP3", "Liberty"],
    "Vespa": ["Primavera", "Sprint", "GTS", "Elettrica"],
  },
  truck: {
    "Volvo": ["FH", "FM", "FMX", "FE", "FL"],
    "Scania": ["R", "S", "G", "P", "L"],
    "MAN": ["TGX", "TGS", "TGM", "TGL"],
    "Mercedes-Benz": ["Actros", "Arocs", "Atego", "Antos"],
    "DAF": ["XF", "XG", "XG+", "CF", "LF"],
    "Iveco": ["S-Way", "X-Way", "T-Way", "Eurocargo", "Daily"],
    "Renault Trucks": ["T", "C", "K", "D"],
    "Ford Trucks": ["F-MAX", "F-LINE", "Cargo"],
    "Isuzu": ["D-Max", "NPR", "FVR"],
    "Fuso": ["Canter", "Fighter"],
  },
  bus: {
    "Mercedes-Benz": ["Citaro", "Tourismo", "Intouro", "Sprinter"],
    "MAN": ["Lion's City", "Lion's Coach", "Lion's Intercity", "TGE"],
    "Volvo": ["7900", "8900", "9700", "9900"],
    "Scania": ["Citywide", "Interlink", "Touring", "Irizar"],
    "Iveco": ["Crossway", "Evadys", "Daily"],
    "Solaris": ["Urbino", "InterUrbino", "Trollino"],
    "Setra": ["S 415", "S 416", "S 417", "S 515", "S 516", "S 517"],
    "Neoplan": ["Cityliner", "Tourliner", "Skyliner"],
    "Autosan": ["Sancity", "Eurolider", "Tramp"],
  },
};

export const CATALOG_SUPPLEMENT: Record<
  Extract<VehicleCategory, "trailer" | "agricultural" | "construction">,
  Record<string, string[]>
> = {
  trailer: {
    "Wielton": ["Strong", "Master", "Kurier", "Firanka", "Wywrotka", "Podwozie"],
    "Krone": ["Profi Liner", "Mega Liner", "Cool Liner", "Box Liner", "Flat Liner"],
    "Schmitz Cargobull": ["SCS", "S.KO", "S.CS", "S.KO COOL", "S.PR"],
    "Kögel": ["Cargo", "Mega", "Cool", "Port", "Nova"],
    "Fliegl": ["SDS", "Varios", "Jumbo", "Sprint", "Dolly"],
    "Humbaur": ["HA", "HK", "HKT", "HBT", "Start"],
    "Ifor Williams": ["GD", "LM", "TT", "HB", "P"],
    "Niewiadów": ["N126", "N132", "N17", "Kargo", "Bystra"],
    "Tema": ["Terra", "Dom", "Kombi", "Camping", "Basic"],
    "Kässbohrer": ["XS", "S", "K.SCS", "K.SKS", "Maxima"],
    "Meusburger": ["MP", "MPS", "MPK", "MST"],
    "Hapert": ["Cobalt", "Azure", "Indigo", "Onyx"],
    "Saris": ["McAlu", "Tipi", "Cargo", "Kipper"],
    "Unsinn": ["UB", "UK", "UT", "UPT"],
    "Stema": ["Basic", "Premium", "Kipper", "Flat"],
    "Vezeko": ["Eco", "Start", "Prestige"],
    "Anssems": ["GT", "CT", "PS", "PT"],
    "Martz": ["Car", "Kipper", "Platform"],
    "Tanatech": ["Tano", "Kipper", "Platform"],
    "Blyss": ["Comfort", "Kipper"],
  },
  agricultural: {
    "John Deere": ["6M", "6R", "7R", "8R", "9R", "S7", "T5", "X9"],
    "Claas": ["Axion", "Arion", "Ares", "Tucano", "Lexion", "Jaguar", "Torion", "Scorpion"],
    "New Holland": ["T5", "T6", "T7", "T8", "CR", "CX", "FR", "TH"],
    "Case IH": ["Puma", "Maxxum", "Magnum", "Quadtrac", "Axial-Flow", "Farmall"],
    "Deutz-Fahr": ["5G", "6G", "7G", "8", "9", "TTV", "M"],
    "Fendt": ["200 Vario", "300 Vario", "500 Vario", "700 Vario", "900 Vario", "1000 Vario", "Rogator"],
    "Massey Ferguson": ["MF 5S", "MF 6S", "MF 7S", "MF 8S", "MF 9S", "Activa", "Beta"],
    "Kubota": ["M4", "M5", "M6", "M7", "L", "RTV"],
    "Valtra": ["A", "G", "N", "T", "S", "Q"],
    "Zetor": ["Major", "Proxima", "Forterra", "Crystal", "Utilis"],
    "Ursus": ["C-330", "C-360", "3512", "11024", "15014"],
    "Pronar": ["82SA", "82TA", "1025A", "1221A", "T285"],
    "JCB": ["Fastrac", "Loadall"],
    "Manitou": ["MLT", "MT", "MHT"],
    "Krone": ["Big M", "BiG Pack", "Comprima", "EasyCut", "Swadro", "Vendro"],
    "Pöttinger": ["Lion", "Terrasem", "Aerosem", "Novacat", "Top", "Impress"],
    "Lemken": ["Karat", "Rubin", "Solitaire", "Heliodor", "Zirkon", "Juwel"],
    "Horsch": ["Pronto", "Maestro", "Tiger", "Joker", "Leeb", "Avatar"],
    "Amazone": ["D9", "Citan", "Cirrus", "Primera", "ZA", "UX"],
    "Kuhn": ["Axis", "Venta", "Espro", "GMD", "FC", "LSB"],
    "Grimme": ["SE", "Varitron", "Tectron", "GL", "GT"],
    "Holmer": ["Terra Dos", "Terra Variant"],
    "Bednar": ["Omega", "Terraland", "Ferti", "Swifter"],
    "Kverneland": ["EG", "NG", "Qualidisc", "Turbo", "Taarup"],
    "Väderstad": ["Rapid", "Tempo", "Carrier", "Disc", "Topdown", "Spirit"],
    "Salford": ["Independent", "Hybrid", "520", "980"],
  },
  construction: {
    "Caterpillar": ["320", "323", "336", "349", "950", "966", "980", "D5", "D6", "CS", "CB"],
    "Komatsu": ["PC210", "PC290", "PC360", "WA320", "WA380", "D65", "D155", "GD655"],
    "Volvo CE": ["EC220", "EC300", "EC480", "L60", "L120", "L260", "A30", "A40"],
    "Liebherr": ["R926", "R936", "R946", "L550", "L566", "A918", "A934", "PR736"],
    "Hitachi": ["ZX210", "ZX300", "ZX490", "ZW220", "ZW310"],
    "JCB": ["3CX", "4CX", "JS220", "JS370", "457", "531", "535", "3STH", "6FT", "6ST", "6TFT", "6TST", "9FT", "9TFT"],
    "Case": ["CX210", "CX300", "CX490", "821", "921", "1121"],
    "New Holland": ["E215", "E305", "E485", "W110", "W170"],
    "Doosan": ["DX225", "DX300", "DX420", "DL250", "DL420"],
    "Bobcat": ["E35", "E50", "E85", "S450", "S570", "S770", "T590"],
    "Kubota": ["KX016", "KX027", "KX037", "KX057", "U17", "U27", "U48"],
    "Takeuchi": ["TB216", "TB230", "TB260", "TB370", "TL8", "TL10"],
    "Yanmar": ["SV08", "SV26", "SV40", "Vio20", "Vio50"],
    "Wacker Neuson": ["ET20", "ET35", "ET65", "EW65", "EZ17", "DV", "DPU"],
    "Bomag": ["BW", "BP", "BT", "BF"],
    "Hamm": ["HD", "H", "HP", "GR"],
    "Dynapac": ["CC", "CA", "CP", "D"],
    "Ammann": ["ARX", "ASC", "APF", "AVP"],
    "Atlas Copco": ["GA", "XA", "QAS", "QES"],
    "Sennebogen": ["613", "643", "723", "821", "825"],
    "Terex": ["TC", "RT", "AC"],
    "Tadano": ["GT", "ATF", "GR", "HK"],
    "Grove": ["GMK", "RT", "GRT"],
    "Potain": ["MD", "MC", "MR", "Igo"],
    "Merlo": ["P", "TF", "Roto"],
    "Manitou": ["MT", "MLT", "MHT"],
    "Genie": ["Z", "S", "GS", "GTH"],
    "JLG": ["260", "340", "450", "600", "800", "Toucan"],
    "Haulotte": ["Compact", "Optimum", "Star", "HA"],
    "Skyjack": ["SJ", "SC"],
  },
};

const CATALOG_MODEL_EXCEPTIONS = new Set([
  "car|saab|93",
  "car|saab|95",
]);

const CATALOG_MODEL_PREFERRED: Record<string, string> = {
  "car|audi|r8": "R8",
  "car|bmw|z4": "Z4",
  "motorcycle|bmw|f900ra2": "F900R A2",
  "motorcycle|bmw|r1200gsadventure": "R1200GS Adventure",
  "car|carbodies|taxihirecar": "Taxi",
  "car|chery|tiggo9": "Tiggo 9",
  "car|chevrolet|corvettestingray": "Corvette Stingray",
  "car|chevrolet|sportvan": "Sport Van",
  "van|chevrolet|c1500": "C1500",
  "car|chrysler|newyorker": "New Yorker",
  "car|citroen|11bl": "11BL",
  "car|citroen|280l": "280L",
  "car|citroen|ami8": "Ami 8",
  "car|citroen|ds4": "DS4",
  "car|citroen|id19p": "ID 19 P",
  "car|datsun|260c": "260C",
  "van|dodge|d100": "D100",
  "van|dodge|srt10": "SRT10",
  "van|dodge|w200": "W200",
  "motorcycle|ducati|hypermotard950sp": "Hypermotard 950 SP",
  "car|ferrari|456gt": "456 GT",
  "car|fiat|230l": "230L",
  "car|fiat|290l": "290L",
  "car|fiat|a5881": "A5881",
  "car|fiat|euramobil": "Eura Mobil",
  "car|fiat|t615": "T615",
  "car|ford|ranchwagon": "Ranch Wagon",
  "van|ford|f1": "F-1",
  "van|ford|pickup": "Pickup",
  "motorcycle|gasgas|sm700": "SM700",
  "motorcycle|harleydavidson|flhxsstreetglide": "FLHXS Street Glide",
  "motorcycle|harleydavidson|xl2": "XL2",
  "motorcycle|honda|motocompo": "Motocompo",
  "motorcycle|honda|africatwin": "Africa Twin",
  "car|jaguar|x300": "X300",
  "motorcycle|kawasaki|zzr1200": "ZZR1200",
  "motorcycle|keeway|fact50": "F-ACT50",
  "motorcycle|ligier|xtoo": "X-Too",
  "motorcycle|malaguti|phantomf12": "Phantom F12",
  "car|mercedesbenz|123c": "123C",
  "car|mercedesbenz|220sebc": "220 SEb/C",
  "car|mercedesbenz|280sl8": "280SL/8",
  "car|mercury|parklane": "Park Lane",
  "car|nissan|100nx": "100NX",
  "car|nissan|300zx": "300ZX",
  "car|nissan|skylinegtr": "Skyline GT-R",
  "car|oldsmobile|f85": "F85",
  "car|peugeot|230l": "230L",
  "motorcycle|peugeot|jetforce": "Jet Force",
  "motorcycle|peugeot|vclic": "V Clic",
  "motorcycle|piaggio|ape50pickup": "APE50 Pickup",
  "van|saxasnutzfahrzeugewerdau|mkd43lu": "MKD43 L U",
  "car|suzuki|sj40": "SJ40",
  "motorcycle|suzuki|gsxr1100": "GSX-R1100",
  "car|triumph|spitfiremk3": "Spitfire Mk3",
  "car|volvo|b18": "B18",
  "car|willys|jeepcj5": "Jeep CJ5",
  "motorcycle|yamaha|xcity": "X City",
  "trailer|schmitzcargobull|scs": "S.CS",
};

const CATALOG_REMOVED_MODELS: Array<{
  category: VehicleCategory;
  brand: string;
  model: string;
}> = [
  { category: "agricultural", brand: "JCB", model: "Telehandler" },
  { category: "agricultural", brand: "Pronar", model: "Przyczepa" },
  { category: "agricultural", brand: "Ursus", model: "Kombajn" },
  { category: "construction", brand: "Terex", model: "Finlay" },
  { category: "car", brand: "Chevrolet", model: "Truck" },
  { category: "car", brand: "Chevrolet", model: "Van" },
  { category: "truck", brand: "Chevrolet", model: "Truck" },
  { category: "truck", brand: "Chevrolet", model: "Van" },
  { category: "car", brand: "Ford", model: "Model" },
  { category: "truck", brand: "GMC", model: "Truck" },
  { category: "motorcycle", brand: "Harley-Davidson", model: "Motorcycle" },
  { category: "motorcycle", brand: "Honda", model: "Moped" },
  { category: "bus", brand: "Mercedes-Benz", model: "Bus" },
  { category: "car", brand: "Mitsubishi", model: "Van" },
  { category: "car", brand: "Nissan", model: "Truck" },
  { category: "motorcycle", brand: "Stint", model: "Bus" },
  { category: "car", brand: "Toyota", model: "Truck" },
  { category: "trailer", brand: "Martz", model: "Car" },
  { category: "truck", brand: "JCB", model: "3STH" },
  { category: "truck", brand: "JCB", model: "6FT" },
  { category: "truck", brand: "JCB", model: "6ST" },
  { category: "truck", brand: "JCB", model: "6TFT" },
  { category: "truck", brand: "JCB", model: "6TST" },
  { category: "truck", brand: "JCB", model: "9FT" },
  { category: "truck", brand: "JCB", model: "9TFT" },
  { category: "van", brand: "JCB", model: "3STH" },
];

const CATALOG_MODEL_RENAMES: Array<{
  category: VehicleCategory;
  brand: string;
  from: string;
  to: string;
}> = [
  { category: "car", brand: "Chevrolet", from: "Corvette String Ray", to: "Corvette Stingray" },
  { category: "car", brand: "Chevrolet", from: "Corvette Stringray", to: "Corvette Stingray" },
  { category: "car", brand: "Carbodies", from: "Taxi/Hire Car", to: "Taxi" },
  { category: "car", brand: "Carbodies", from: "Taxi/ Hirecar", to: "Taxi" },
  { category: "motorcycle", brand: "Ducati", from: "Hypermotard 950 / Sp", to: "Hypermotard 950 SP" },
  { category: "car", brand: "Citroën", from: "Id 19 P", to: "ID 19 P" },
  { category: "car", brand: "Citroën", from: "Id-19P", to: "ID 19 P" },
  { category: "car", brand: "Mercedes-Benz", from: "220 SE B/c", to: "220 SEb/C" },
  { category: "car", brand: "Mercedes-Benz", from: "220 Seb/C", to: "220 SEb/C" },
];

function normalizeCatalogToken(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function catalogNameScore(name: string): number {
  const lowercase = (name.match(/[a-z]/g) || []).length;
  const spaces = (name.match(/ /g) || []).length;
  const allCaps = name === name.toUpperCase();
  return lowercase * 3 + spaces - (allCaps && name.length > 4 ? 1 : 0) - name.length * 0.01;
}

function catalogBrandScore(name: string): number {
  const punctuation = (name.match(/[^a-z0-9 ]/gi) || []).length;
  return -punctuation * 2 - name.length * 0.01 + (/[a-z]/.test(name) ? 0.5 : 0);
}

export interface CatalogNormalizationResult {
  mergedBrands: number;
  removedBrands: number;
  renamedModels: number;
  removedDuplicates: number;
  removedNonModels: number;
  addedFallbackModels: number;
}

export function normalizeCatalog(db: DatabaseSync): CatalogNormalizationResult {
  const result: CatalogNormalizationResult = {
    mergedBrands: 0,
    removedBrands: 0,
    renamedModels: 0,
    removedDuplicates: 0,
    removedNonModels: 0,
    addedFallbackModels: 0,
  };

  transaction(db, () => {
    for (const removed of CATALOG_REMOVED_MODELS) {
      const rows = all<{ id: number }>(
        db,
        `SELECT m.id
         FROM vehicle_catalog_models m
         JOIN vehicle_catalog_brands b ON b.id = m.brand_id
         WHERE m.category = ?
           AND lower(b.name) = lower(?)
           AND lower(m.name) = lower(?)`,
        [removed.category, removed.brand, removed.model],
      );
      for (const row of rows) {
        run(db, "DELETE FROM vehicle_catalog_models WHERE id = ?", [row.id]);
        result.removedNonModels += 1;
      }
    }

    for (const rename of CATALOG_MODEL_RENAMES) {
      const rows = all<{ id: number }>(
        db,
        `SELECT m.id
         FROM vehicle_catalog_models m
         JOIN vehicle_catalog_brands b ON b.id = m.brand_id
         WHERE m.category = ?
           AND lower(b.name) = lower(?)
           AND lower(m.name) = lower(?)
           AND m.name <> ?`,
        [rename.category, rename.brand, rename.from, rename.to],
      );
      for (const row of rows) {
        run(db, "UPDATE vehicle_catalog_models SET name = ? WHERE id = ?", [
          rename.to,
          row.id,
        ]);
        result.renamedModels += 1;
      }
    }

    const brands = all<{
      id: number;
      category: string;
      name: string;
    }>(db, "SELECT id, category, name FROM vehicle_catalog_brands");

    const brandGroups = new Map<string, Array<{ id: number; category: string; name: string }>>();
    for (const brand of brands) {
      const key = `${brand.category}|${normalizeCatalogToken(brand.name)}`;
      const group = brandGroups.get(key) || [];
      group.push(brand);
      brandGroups.set(key, group);
    }

    for (const group of brandGroups.values()) {
      if (group.length < 2) continue;
      const sorted = [...group].sort(
        (left, right) => catalogBrandScore(right.name) - catalogBrandScore(left.name),
      );
      const keep = sorted[0];
      for (const duplicate of sorted.slice(1)) {
        const models = all<{ id: number; slug: string }>(
          db,
          "SELECT id, slug FROM vehicle_catalog_models WHERE brand_id = ?",
          [duplicate.id],
        );
        for (const model of models) {
          const conflict = get<{ id: number }>(
            db,
            "SELECT id FROM vehicle_catalog_models WHERE brand_id = ? AND slug = ?",
            [keep.id, model.slug],
          );
          if (conflict) {
            run(db, "DELETE FROM vehicle_catalog_models WHERE id = ?", [model.id]);
            result.removedDuplicates += 1;
          } else {
            run(db, "UPDATE vehicle_catalog_models SET brand_id = ? WHERE id = ?", [
              keep.id,
              model.id,
            ]);
            result.mergedBrands += 1;
          }
        }
        run(db, "DELETE FROM vehicle_catalog_brands WHERE id = ?", [duplicate.id]);
        result.removedBrands += 1;
      }
    }

    const models = all<{
      id: number;
      brand_id: number;
      category: string;
      brand: string;
      model: string;
    }>(
      db,
      `SELECT m.id, m.brand_id, m.category, b.name AS brand, m.name AS model
       FROM vehicle_catalog_models m
       JOIN vehicle_catalog_brands b ON b.id = m.brand_id`,
    );

    const modelGroups = new Map<string, typeof models>();
    for (const model of models) {
      const key = `${model.category}|${model.brand_id}|${normalizeCatalogToken(model.model)}`;
      const group = modelGroups.get(key) || [];
      group.push(model);
      modelGroups.set(key, group);
    }

    for (const group of modelGroups.values()) {
      if (group.length < 2) continue;
      const first = group[0];
      const exceptionKey = `${first.category}|${normalizeCatalogToken(first.brand)}|${normalizeCatalogToken(first.model)}`;
      if (CATALOG_MODEL_EXCEPTIONS.has(exceptionKey)) continue;

      const preferred = CATALOG_MODEL_PREFERRED[exceptionKey];
      const preferredRow = preferred
        ? group.find((model) => model.model === preferred)
        : undefined;
      const keep =
        preferredRow ||
        [...group].sort(
          (left, right) => catalogNameScore(right.model) - catalogNameScore(left.model),
        )[0];

      for (const model of group) {
        if (model.id === keep.id) continue;
        run(db, "DELETE FROM vehicle_catalog_models WHERE id = ?", [model.id]);
        result.removedDuplicates += 1;
      }
    }

    const emptyBrands = all<{ id: number }>(
      db,
      `SELECT b.id
       FROM vehicle_catalog_brands b
       WHERE NOT EXISTS (
         SELECT 1 FROM vehicle_catalog_models m WHERE m.brand_id = b.id
       )`,
    );
    for (const brand of emptyBrands) {
      run(db, "DELETE FROM vehicle_catalog_brands WHERE id = ?", [brand.id]);
      result.removedBrands += 1;
    }

    const brandsForFallback = all<{
      id: number;
      category: VehicleCategory;
      source: string | null;
    }>(db, "SELECT id, category, source FROM vehicle_catalog_brands");
    for (const brand of brandsForFallback) {
      const exists = get<{ found: number }>(
        db,
        `SELECT 1 AS found
         FROM vehicle_catalog_models
         WHERE brand_id = ?
           AND (lower(name) = 'inny' OR slug = 'inny')
         LIMIT 1`,
        [brand.id],
      );
      if (exists) continue;
      run(
        db,
        "INSERT INTO vehicle_catalog_models (brand_id, category, name, slug, source) VALUES (?, ?, 'Inny', 'inny', ?)",
        [brand.id, brand.category, brand.source || "Brykado fallback"],
      );
      result.addedFallbackModels += 1;
    }
  });

  return result;
}

export function insertCatalogBrand(
  db: DatabaseSync,
  category: VehicleCategory,
  name: string,
  source: string,
): number {
  const result = run(
    db,
    "INSERT INTO vehicle_catalog_brands (category, name, slug, source) VALUES (?, ?, ?, ?)",
    [category, name, slugify(name), source],
  );
  return Number(result.lastInsertRowid);
}

export function insertCatalogModel(
  db: DatabaseSync,
  brandId: number,
  category: VehicleCategory,
  name: string,
  source: string,
  bodyType: string | null = null,
): void {
  run(
    db,
    "INSERT OR IGNORE INTO vehicle_catalog_models (brand_id, category, name, slug, body_type, source) VALUES (?, ?, ?, ?, ?, ?)",
    [brandId, category, name, slugify(name), bodyType, source],
  );
}

export function seedSupplementCatalog(db: DatabaseSync): void {
  const existing = db
    .prepare("SELECT COUNT(*) AS count FROM vehicle_catalog_brands")
    .get() as { count: number };
  if (existing.count > 0) return;

  if ((process.env.VERCEL || process.env.BRYKADO_CATALOG_SNAPSHOT === "1") && catalogSnapshot.brands?.length) {
    for (const brand of catalogSnapshot.brands) {
      const category = brand.category as VehicleCategory;
      const brandId = insertCatalogBrand(db, category, brand.name, "Brykado catalog snapshot");
      for (const model of brand.models) {
        insertCatalogModel(
          db,
          brandId,
          category,
          model.name,
          "Brykado catalog snapshot",
          model.body_type,
        );
      }
    }
    normalizeCatalog(db);
    return;
  }

  for (const [brand, models] of Object.entries(BRAND_CATALOG)) {
    const brandId = insertCatalogBrand(db, "car", brand, "Brykado fallback");
    for (const model of models) {
      insertCatalogModel(db, brandId, "car", model, "Brykado fallback");
    }
  }

  for (const [category, brands] of Object.entries(CATALOG_FALLBACK) as Array<
    [VehicleCategory, Record<string, string[]>]
  >) {
    for (const [brand, models] of Object.entries(brands)) {
      const brandId = insertCatalogBrand(db, category, brand, "Brykado fallback");
      for (const model of models) {
        insertCatalogModel(db, brandId, category, model, "Brykado fallback");
      }
    }
  }

  const categories = Object.keys(CATALOG_SUPPLEMENT) as Array<
    keyof typeof CATALOG_SUPPLEMENT
  >;
  for (const category of categories) {
    const brands = CATALOG_SUPPLEMENT[category];
    for (const [brand, models] of Object.entries(brands)) {
      const brandId = insertCatalogBrand(db, category, brand, SUPPLEMENT_SOURCE);
      for (const model of models) {
        insertCatalogModel(db, brandId, category, model, SUPPLEMENT_SOURCE);
      }
    }
  }

  normalizeCatalog(db);
}

export function getCatalogMeta(db: DatabaseSync): Record<string, string> {
  const rows = db
    .prepare("SELECT key, value FROM vehicle_catalog_meta ORDER BY key")
    .all() as Array<{ key: string; value: string }>;
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}
