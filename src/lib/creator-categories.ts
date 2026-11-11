import type { VehicleCategory } from "@/lib/constants";

export interface CreatorCategoryConfig {
  technicalTitle: string;
  technicalDescription: string;
  showMileage: boolean;
  mileageLabel: string;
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
    "Opisz pojazd, jego historię, stan i powód sprzedaży. Do publikacji potrzebne jest co najmniej 30 znaków.",
};

export const CREATOR_CATEGORY_CONFIG: Record<VehicleCategory, CreatorCategoryConfig> = {
  car: defaultConfig,
  van: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne dostawczego",
    technicalDescription: "Uzupełnij parametry pojazdu i zabudowy.",
    showGrossWeight: true,
    showPayload: true,
    showAxles: true,
    bodyLabel: "Typ zabudowy",
    descriptionPlaceholder:
      "Opisz pojazd, zabudowę, ładowność, historię serwisową i powód sprzedaży.",
  },
  motorcycle: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne motocykla",
    technicalDescription: "Podaj pojemność, moc i pozostałe dane techniczne.",
    showDoors: false,
    showSeats: false,
    bodyLabel: "Typ motocykla",
    descriptionPlaceholder:
      "Opisz motocykl, jego historię, stan techniczny, dodatki i powód sprzedaży.",
  },
  truck: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne ciężarowego",
    technicalDescription:
      "Uzupełnij parametry pojazdu, zabudowy i dane eksploatacyjne.",
    showDoors: false,
    showSeats: true,
    showGrossWeight: true,
    showPayload: true,
    showAxles: true,
    showEuroStandard: true,
    showCabinType: true,
    bodyLabel: "Zabudowa / typ",
    descriptionPlaceholder:
      "Opisz ciężarówkę, zabudowę, historię serwisową, stan techniczny i powód sprzedaży.",
  },
  bus: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne autobusu",
    technicalDescription:
      "Uzupełnij dane pasażerskie, parametry techniczne i wyposażenie.",
    showDoors: false,
    showStandingPlaces: true,
    showGrossWeight: true,
    showAxles: true,
    showEuroStandard: true,
    showDimensions: true,
    bodyLabel: "Typ autobusu",
    descriptionPlaceholder:
      "Opisz autobus, jego wyposażenie, historię serwisową i powód sprzedaży.",
  },
  trailer: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne przyczepy",
    technicalDescription:
      "Podaj DMC, ładowność, liczbę osi i wymiary przyczepy.",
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
      "Opisz przyczepę, jej zabudowę, stan techniczny i powód sprzedaży.",
  },
  agricultural: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne maszyny rolniczej",
    technicalDescription:
      "Podaj motogodziny, moc, napęd i dane techniczne maszyny.",
    showMileage: false,
    showOperatingHours: true,
    showDoors: false,
    showSeats: false,
    showGrossWeight: true,
    grossWeightLabel: "Masa (kg)",
    showAxles: true,
    bodyLabel: "Typ maszyny",
    descriptionPlaceholder:
      "Opisz maszynę rolniczą, jej stan, przebieg prac, serwis i powód sprzedaży.",
  },
  construction: {
    ...defaultConfig,
    technicalTitle: "Dane techniczne maszyny budowlanej",
    technicalDescription:
      "Podaj motogodziny, moc, napęd, masę i osprzęt maszyny.",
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
      "Opisz maszynę budowlaną, jej stan, motogodziny, osprzęt i powód sprzedaży.",
  },
};
