import type { VehicleCategory } from "@/lib/constants";

export interface CreatorCategoryConfig {
  technicalTitle: string;
  technicalDescription: string;
  showMileage: boolean;
  mileageLabel: string;
  showGenerationVersion: boolean;
  generationPlaceholder: string;
  versionPlaceholder: string;
  identityHint: string;
  conditionLabel: string;
  vinLabel: string;
  vinPlaceholder: string;
  vinMaxLength: number;
  vinHint: string;
  enginePlaceholder: string;
  grossWeightPlaceholder: string;
  payloadPlaceholder: string;
  swapBrandsPlaceholder: string;
  swapModelsPlaceholder: string;
  showOperatingHours: boolean;
  showEngine: boolean;
  showFuel: boolean;
  showTransmission: boolean;
  showDrive: boolean;
  showDoors: boolean;
  showSeats: boolean;
  showStandingPlaces: boolean;
  showGrossWeight: boolean;
  grossWeightLabel: string;
  showPayload: boolean;
  payloadLabel: string;
  showAxles: boolean;
  showEuroStandard: boolean;
  showCabinType: boolean;
  showDimensions: boolean;
  bodyLabel: string;
  descriptionPlaceholder: string;
}

const defaultConfig: CreatorCategoryConfig = {
  technicalTitle: "Dane techniczne",
  technicalDescription: "Podaj wartości zgodne z dowodem rejestracyjnym.",
  showMileage: true,
  mileageLabel: "Przebieg (km) *",
  showGenerationVersion: true,
  generationPlaceholder: "np. G20",
  versionPlaceholder: "np. 320d xDrive M Sport",
  identityHint:
    "Markę, model i rok znajdziesz w dowodzie rejestracyjnym. Te dane pomagają kupującym filtrować ogłoszenia.",
  conditionLabel: "Stan pojazdu",
  vinLabel: "VIN",
  vinPlaceholder: "np. WBA5E51020G123456",
  vinMaxLength: 17,
  vinHint: "VIN będzie widoczny publicznie w sekcji „Historia i stan pojazdu”.",
  enginePlaceholder: "np. 1998",
  grossWeightPlaceholder: "np. 18000",
  payloadPlaceholder: "np. 12000",
  swapBrandsPlaceholder: "np. BMW, Audi",
  swapModelsPlaceholder: "np. 320d, A4",
  showOperatingHours: false,
  showEngine: true,
  showFuel: true,
  showTransmission: true,
  showDrive: true,
  showDoors: true,
  showSeats: true,
  showStandingPlaces: false,
  showGrossWeight: false,
  grossWeightLabel: "DMC (kg)",
  showPayload: false,
  payloadLabel: "Ładowność (kg)",
  showAxles: false,
  showEuroStandard: false,
  showCabinType: false,
  showDimensions: false,
  bodyLabel: "Typ nadwozia",
  descriptionPlaceholder:
    "np. Zadbane auto, serwisowane regularnie, druga ręka w kraju. Bezwypadkowe, opony całoroczne…",
};

export const CREATOR_CATEGORY_CONFIG: Record<VehicleCategory, CreatorCategoryConfig> = {
  car: defaultConfig,
  van: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne dostawczego",
    technicalDescription: "Uzupełnij parametry pojazdu i zabudowy.",
    generationPlaceholder: "np. W907",
    versionPlaceholder: "np. 315 CDI",
    grossWeightPlaceholder: "np. 3500",
    payloadPlaceholder: "np. 1200",
    swapBrandsPlaceholder: "np. Mercedes-Benz, Volkswagen",
    swapModelsPlaceholder: "np. Sprinter, Transporter",
    showGrossWeight: true,
    showPayload: true,
    showAxles: true,
    bodyLabel: "Typ zabudowy",
    descriptionPlaceholder:
      "np. Furgon z pojedynczą kabiną, ładowność 1200 kg, zabudowa chłodnicza, serwis w ASO…",
  },
  motorcycle: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne motocykla",
    technicalDescription: "Podaj pojemność, moc i pozostałe dane techniczne.",
    generationPlaceholder: "np. MT-07",
    versionPlaceholder: "np. ABS",
    enginePlaceholder: "np. 689",
    swapBrandsPlaceholder: "np. Yamaha, Honda",
    swapModelsPlaceholder: "np. MT-07, CB500",
    showDoors: false,
    showSeats: false,
    bodyLabel: "Typ motocykla",
    descriptionPlaceholder:
      "np. Motocykl po pełnym serwisie, opony z 2025, dodatki: kufer, gmole, wydech…",
  },
  truck: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne ciężarowego",
    technicalDescription:
      "Uzupełnij parametry pojazdu, zabudowy i dane eksploatacyjne.",
    generationPlaceholder: "np. Actros",
    versionPlaceholder: "np. 1845 LS",
    swapBrandsPlaceholder: "np. Mercedes-Benz, Scania",
    swapModelsPlaceholder: "np. Actros, R450",
    showDoors: false,
    showSeats: true,
    showGrossWeight: true,
    showPayload: true,
    showAxles: true,
    showEuroStandard: true,
    showCabinType: true,
    bodyLabel: "Zabudowa / typ",
    descriptionPlaceholder:
      "np. Ciągnik siodłowy, pełna historia serwisowa, nowe opony, gotowy do pracy…",
  },
  bus: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne autobusu",
    technicalDescription:
      "Uzupełnij dane pasażerskie, parametry techniczne i wyposażenie.",
    generationPlaceholder: "np. Tourismo",
    versionPlaceholder: "np. 16 RHD",
    swapBrandsPlaceholder: "np. Mercedes-Benz, Setra",
    swapModelsPlaceholder: "np. Tourismo, S 515",
    showDoors: false,
    showStandingPlaces: true,
    showGrossWeight: true,
    showAxles: true,
    showEuroStandard: true,
    showDimensions: true,
    bodyLabel: "Typ autobusu",
    descriptionPlaceholder:
      "np. Autobus turystyczny, 49 miejsc, klimatyzacja, nowe opony, serwisowany…",
  },
  trailer: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne przyczepy",
    technicalDescription:
      "Podaj DMC, ładowność, liczbę osi i wymiary przyczepy.",
    showGenerationVersion: false,
    identityHint:
      "Markę, model i rok znajdziesz w dowodzie rejestracyjnym lub na tabliczce znamionowej przyczepy.",
    conditionLabel: "Stan techniczny",
    vinLabel: "Numer VIN / ramy",
    vinPlaceholder: "np. XYZ12345678901234",
    vinHint:
      "Numer z tabliczki znamionowej przyczepy. Będzie widoczny publicznie w sekcji „Historia i stan pojazdu”.",
    grossWeightPlaceholder: "np. 3500",
    payloadPlaceholder: "np. 2500",
    swapBrandsPlaceholder: "np. Wielton, Schmitz",
    swapModelsPlaceholder: "np. Curtainsider, S.KO",
    showMileage: false,
    showEngine: false,
    showFuel: false,
    showTransmission: false,
    showDrive: false,
    showDoors: false,
    showSeats: false,
    showGrossWeight: true,
    showPayload: true,
    showAxles: true,
    showDimensions: true,
    bodyLabel: "Typ przyczepy",
    descriptionPlaceholder:
      "np. Przyczepa pod kontener, DMC 3500 kg, najazd hamulcowy, podłoga z blachy…",
  },
  agricultural: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne maszyny rolniczej",
    technicalDescription:
      "Podaj motogodziny, moc, napęd i dane techniczne maszyny.",
    showGenerationVersion: false,
    identityHint:
      "Markę, model i rok produkcji znajdziesz na tabliczce znamionowej lub w dowodzie rejestracyjnym.",
    conditionLabel: "Stan maszyny",
    vinLabel: "Numer seryjny / VIN",
    vinPlaceholder: "np. 12345678",
    vinMaxLength: 32,
    vinHint:
      "Numer z tabliczki znamionowej. Jeśli go podasz, będzie widoczny publicznie w sekcji „Historia i stan pojazdu”.",
    enginePlaceholder: "np. 3600",
    grossWeightPlaceholder: "np. 6000",
    swapBrandsPlaceholder: "np. John Deere, New Holland",
    swapModelsPlaceholder: "np. 6155M, T7",
    showMileage: false,
    showOperatingHours: true,
    showDoors: false,
    showSeats: false,
    showGrossWeight: true,
    grossWeightLabel: "Masa (kg)",
    showAxles: true,
    bodyLabel: "Typ maszyny",
    descriptionPlaceholder:
      "np. Ciągnik po przeglądzie, 4200 motogodzin, nowe opony, komplet obciążników…",
  },
  construction: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne maszyny budowlanej",
    technicalDescription:
      "Podaj motogodziny, moc, napęd, masę i osprzęt maszyny.",
    showGenerationVersion: false,
    identityHint:
      "Markę, model i rok produkcji znajdziesz na tabliczce znamionowej lub w dowodzie rejestracyjnym.",
    conditionLabel: "Stan maszyny",
    vinLabel: "Numer seryjny / VIN",
    vinPlaceholder: "np. 12345678",
    vinMaxLength: 32,
    vinHint:
      "Numer z tabliczki znamionowej. Jeśli go podasz, będzie widoczny publicznie w sekcji „Historia i stan pojazdu”.",
    enginePlaceholder: "np. 3600",
    grossWeightPlaceholder: "np. 8000",
    payloadPlaceholder: "np. 3000",
    swapBrandsPlaceholder: "np. CAT, Komatsu",
    swapModelsPlaceholder: "np. 320, PC210",
    showMileage: false,
    showOperatingHours: true,
    showDoors: false,
    showSeats: false,
    showGrossWeight: true,
    grossWeightLabel: "Masa (kg)",
    showPayload: true,
    payloadLabel: "Udźwig (kg)",
    showAxles: true,
    bodyLabel: "Typ maszyny",
    descriptionPlaceholder:
      "np. Minikoparka, 2800 motogodzin, trzy łyżki w zestawie, serwisowana…",
  },
};
