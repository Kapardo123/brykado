"use client";

import { type DragEvent, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  ImagePlus,
  Info,
  Loader2,
  MapPin,
  Save,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { SearchableSelect } from "@/components/creator/searchable-select";
import {
  CABIN_TYPES,
  CATEGORY_BODY_TYPES,
  CATEGORY_DRIVE_TYPES,
  CATEGORY_FEATURES,
  CATEGORY_FUEL_TYPES,
  CATEGORY_LABEL,
  CATEGORY_TRANSMISSIONS,
  COLORS,
  COUNTRIES,
  EURO_STANDARDS,
  POLISH_CITIES,
  SERVICE_HISTORY,
  VEHICLE_CATEGORIES,
  VEHICLE_CONDITIONS,
  type VehicleCategory,
} from "@/lib/constants";
import { CREATOR_CATEGORY_CONFIG } from "@/lib/creator-categories";
import { formatPrice } from "@/lib/format";
import { saveListingAction } from "@/lib/actions/listings";
import type { ActionState } from "@/lib/action-types";
import type { ListingMedia } from "@/lib/types";
import { DealIcon, SwapIcon } from "@/components/ui/service-icon";
import {
  CREATOR_STEPS,
  buildCreatorPayload,
  creatorQualityScore,
  creatorReadiness,
  creatorStepForFieldErrors,
  emptyCreatorValues,
  validateCreatorStep,
  type CreatorValues,
} from "@/lib/creator-data";

const steps = CREATOR_STEPS;

export type WizardValues = CreatorValues;

export interface EditingListing {
  listingId: number;
  values: WizardValues;
  media: Array<Pick<ListingMedia, "id" | "url" | "kind">>;
}

interface FilePreview {
  id: string;
  file: File;
  url: string;
}

function emptyValues(): WizardValues {
  return emptyCreatorValues();
}

export function ListingWizard({
  brands,
  models,
  initial,
  hasBusiness,
}: {
  brands: Array<{ id: number; category: string; name: string }>;
  models: Array<{ id: number; brand_id: number; name: string }>;
  initial?: EditingListing | null;
  hasBusiness: boolean;
}) {
  const [values, setValues] = useState<WizardValues>(initial?.values || emptyValues());
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);
  const [errors, setErrors] = useState<ActionState>({});
  const [stepError, setStepError] = useState("");
  const [existingMedia, setExistingMedia] = useState(initial?.media || []);
  const [newFiles, setNewFiles] = useState<FilePreview[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState("");
  const [pending, startTransition] = useTransition();
  const [localDraftFound, setLocalDraftFound] = useState<WizardValues | null>(null);
  const [localSavedAt, setLocalSavedAt] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydratedRef = useRef(false);

  const storageKey = `brykado-wizard-${initial?.listingId || "new"}`;
  const photoCount = existingMedia.length + newFiles.length;
  const score = creatorQualityScore(values, photoCount);
  const category = (values.category || "car") as VehicleCategory;
  const creatorConfig = CREATOR_CATEGORY_CONFIG[category];
  const categoryBodyTypes = CATEGORY_BODY_TYPES[category];
  const categoryFuelTypes = CATEGORY_FUEL_TYPES[category];
  const categoryTransmissions = CATEGORY_TRANSMISSIONS[category];
  const categoryDriveTypes = CATEGORY_DRIVE_TYPES[category];
  const categoryFeatures = CATEGORY_FEATURES[category];
  const selectedBrand = brands.find(
    (item) => item.category === category && item.name === values.brand,
  );
  const modelSuggestions = selectedBrand
    ? models.filter((item) => item.brand_id === selectedBrand.id)
    : [];

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    if (initial) return;
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) setLocalDraftFound(JSON.parse(raw) as WizardValues);
      } catch {
        // A broken local draft must not block the wizard.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initial, storageKey]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(values));
        setLocalSavedAt(
          new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
        );
      } catch {
        // Private browsing may make localStorage unavailable.
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [values, storageKey]);

  function update<K extends keyof WizardValues>(key: K, value: WizardValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setStepError("");
    setErrors({});
  }

  function updateCategory(nextCategory: VehicleCategory) {
    setValues((previous) => {
      const nextBrand = brands.find(
        (item) => item.category === nextCategory && item.name === previous.brand,
      );
      const nextFuel = CATEGORY_FUEL_TYPES[nextCategory].some(
        (item) => item.value === previous.fuel,
      )
        ? previous.fuel
        : nextCategory === "trailer"
          ? "nie-dotyczy"
          : "";
      const nextTransmission = CATEGORY_TRANSMISSIONS[nextCategory].some(
        (item) => item.value === previous.transmission,
      )
        ? previous.transmission
        : nextCategory === "trailer"
          ? "nie-dotyczy"
          : "";
      const nextBodyType = CATEGORY_BODY_TYPES[nextCategory].some(
        (item) => item.value === previous.bodyType,
      )
        ? previous.bodyType
        : "";
      const nextDrive = CATEGORY_DRIVE_TYPES[nextCategory].some(
        (item) => item.value === previous.drive,
      )
        ? previous.drive
        : nextCategory === "trailer"
          ? "nie-dotyczy"
          : "";
      const allowedFeatures = new Set(
        CATEGORY_FEATURES[nextCategory].flatMap((group) => group.items),
      );
      return {
        ...previous,
        category: nextCategory,
        brand: nextBrand ? previous.brand : "",
        model: nextBrand ? previous.model : "",
        fuel: nextFuel,
        transmission: nextTransmission,
        bodyType: nextBodyType,
        drive: nextDrive,
        doors: nextCategory === previous.category ? previous.doors : "",
        seats: nextCategory === previous.category ? previous.seats : "",
        equipment: previous.equipment.filter((item) => allowedFeatures.has(item)),
      };
    });
    setStepError("");
    setErrors({});
  }

  function toggleEquipment(item: string) {
    setValues((previous) => ({
      ...previous,
      equipment: previous.equipment.includes(item)
        ? previous.equipment.filter((feature) => feature !== item)
        : [...previous.equipment, item],
    }));
  }

  function restoreLocalDraft() {
    if (!localDraftFound) return;
    setValues({ ...emptyValues(), ...localDraftFound });
    setLocalDraftFound(null);
  }

  function discardLocalDraft() {
    window.localStorage.removeItem(storageKey);
    setLocalDraftFound(null);
  }

  function goNext() {
    const error = validateCreatorStep(values, step, photoCount);
    if (error) {
      setStepError(error);
      return;
    }
    const next = Math.min(step + 1, steps.length - 1);
    setStep(next);
    setMaxVisited((value) => Math.max(value, next));
    setStepError("");
  }

  function goBack() {
    setStep((value) => Math.max(0, value - 1));
    setStepError("");
  }

  function jumpTo(index: number) {
    if (index > maxVisited) return;
    setStep(index);
    setStepError("");
  }

  function addFiles(files: FileList | null) {
    if (!files) return;
    const available = 16 - existingMedia.length - newFiles.length;
    if (available <= 0) {
      setStepError("Możesz dodać maksymalnie 16 zdjęć.");
      return;
    }
    const accepted: FilePreview[] = [];
    for (const file of Array.from(files).slice(0, available)) {
      if (!file.type.startsWith("image/")) {
        setStepError("Dozwolone są tylko zdjęcia JPG, PNG, WebP lub AVIF.");
        continue;
      }
      if (file.size > 12 * 1024 * 1024) {
        setStepError("Pojedyncze zdjęcie może mieć maksymalnie 12 MB.");
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        url: previewUrl,
      });
    }
    setNewFiles((previous) => [...previous, ...accepted]);
    setStepError("");
  }

  function removeExistingMedia(id: number) {
    setExistingMedia((previous) => previous.filter((item) => item.id !== id));
  }

  function removeNewFile(id: string) {
    setNewFiles((previous) => {
      const item = previous.find((preview) => preview.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return previous.filter((preview) => preview.id !== id);
    });
  }

  function moveNewFile(index: number, direction: number) {
    setNewFiles((previous) => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function moveExistingMedia(index: number, direction: number) {
    setExistingMedia((previous) => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function setMainExisting(index: number) {
    setExistingMedia((previous) => {
      if (index <= 0) return previous;
      const next = [...previous];
      const [item] = next.splice(index, 1);
      return [item, ...next];
    });
  }

  function setMainNew(index: number) {
    setNewFiles((previous) => {
      if (index <= 0) return previous;
      const next = [...previous];
      const [item] = next.splice(index, 1);
      return [item, ...next];
    });
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  async function uploadFiles(): Promise<Array<{ id: number; url: string }>> {
    const uploaded: Array<{ id: number; url: string }> = [];
    for (let index = 0; index < newFiles.length; index += 1) {
      const preview = newFiles[index];
      setUploading(`Przesyłanie zdjęcia ${index + 1} z ${newFiles.length}…`);
      const formData = new FormData();
      formData.append("file", preview.file);
      formData.append("purpose", "listing");
      if (initial?.listingId) formData.append("listingId", String(initial.listingId));
      const response = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = (await response.json().catch(() => ({}))) as { id?: number; url?: string; error?: string };
      if (!response.ok || !data.id) {
        throw new Error(data.error || "Nie udało się przesłać zdjęcia.");
      }
      uploaded.push({ id: data.id, url: data.url || `/api/media/${data.id}` });
    }
    setUploading("");
    return uploaded;
  }

  function submit(status: "active" | "draft") {
    setErrors({});
    setStepError("");
    startTransition(async () => {
      try {
        let uploaded: Array<{ id: number; url: string }> = [];
        if (newFiles.length) {
          uploaded = await uploadFiles();
          setExistingMedia((previous) => [...previous, ...uploaded.map((item) => ({ id: item.id, url: item.url, kind: "image" as const }))]);
          for (const item of newFiles) URL.revokeObjectURL(item.url);
          setNewFiles([]);
        }
        const mediaIds = [
          ...existingMedia.map((item) => item.id),
          ...uploaded.map((item) => item.id),
        ];
        const payload = { ...buildCreatorPayload(values, mediaIds), status };
        const result = await saveListingAction({
          listingId: initial?.listingId,
          data: payload,
        });
        if (result?.error) {
          setErrors(result);
          setStepError(result.error);
          const target = creatorStepForFieldErrors(result.fieldErrors || {});
          if (target !== null) setStep(target);
        }
      } catch (error) {
        setUploading("");
        setErrors({ error: error instanceof Error ? error.message : "Nie udało się zapisać ogłoszenia." });
        setStepError(error instanceof Error ? error.message : "Nie udało się zapisać ogłoszenia.");
      }
    });
  }

  function generateDescription() {
    const pieces = [
      `${values.year || "Rocznik do uzupełnienia"} ${values.brand || "Marka"} ${values.model || "model"}${values.version ? `, wersja ${values.version}` : ""}.`,
      values.mileage ? `Przebieg: ${Number(values.mileage).toLocaleString("pl-PL")} km.` : "",
      values.fuel ? `Paliwo: ${categoryFuelTypes.find((item) => item.value === values.fuel)?.label || values.fuel}.` : "",
      values.transmission ? `Skrzynia biegów: ${categoryTransmissions.find((item) => item.value === values.transmission)?.label || values.transmission}.` : "",
      values.powerHp ? `Moc: ${values.powerHp} KM.` : "",
      values.condition ? `Stan pojazdu: ${VEHICLE_CONDITIONS.find((item) => item.value === values.condition)?.label || values.condition}.` : "",
      values.equipment.length ? `Wyposażenie: ${values.equipment.slice(0, 8).join(", ")}.` : "",
      "Zapraszam do kontaktu i oględzin. Opis został przygotowany na podstawie podanych danych — przed publikacją sprawdź jego treść.",
    ];
    update("description", pieces.filter(Boolean).join(" "));
  }

  const previewImage = existingMedia[0]?.url || newFiles[0]?.url || null;
  const isEditing = Boolean(initial?.listingId);
  const descriptionErrors = Object.entries(errors.fieldErrors || {}).filter(([key]) => key.startsWith("swap"));
  const progress = Math.round(((step + 1) / steps.length) * 100);
  const readiness = creatorReadiness(values, photoCount);
  const readinessCount = readiness.filter((item) => item.done).length;
  const isElectric = values.fuel === "elektryczny";

  return (
    <div className="wizard">
      {localDraftFound ? (
        <div className="wizard-recovery">
          <div>
            <strong>Znaleziono kopię roboczą z tej przeglądarki.</strong>
            <span>Czy chcesz przywrócić wcześniej wpisane dane?</span>
          </div>
          <div className="cluster">
            <button type="button" className="btn btn-outline btn-sm" onClick={discardLocalDraft}>Odrzuć</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={restoreLocalDraft}>Przywróć</button>
          </div>
        </div>
      ) : null}
      <div className="wizard-progress">
        <div className="wizard-progress-bar" style={{ width: `${progress}%` }} />
        <span>Krok {step + 1} z {steps.length}</span>
        <span>{steps[step].short}</span>
      </div>
      <div className="wizard-layout">
        <div className="wizard-main">
          <div className="wizard-stepper" aria-label="Etapy kreatora">
            {steps.map((item, index) => (
              <button
                key={item.short}
                type="button"
                className={`${index === step ? "active" : ""}${index < step ? " done" : ""}`}
                disabled={index > maxVisited}
                onClick={() => jumpTo(index)}
                aria-label={`Krok ${index + 1}: ${item.short}`}
                aria-current={index === step ? "step" : undefined}
              >
                <span className="wizard-stepper-index">{index < step ? <Check size={10} /> : index + 1}</span>
                <span>{item.short}</span>
              </button>
            ))}
          </div>
          <div className="wizard-card">
            <div className="wizard-card-head">
              <span className="section-index">Krok {step + 1}</span>
              <h2>{steps[step].title}</h2>
              <p>{steps[step].description}</p>
            </div>

            {stepError ? <div className="alert alert-error wizard-alert">{stepError}</div> : null}
            {Object.keys(errors.fieldErrors || {}).length && !stepError ? (
              <div className="alert alert-error wizard-alert">
                Uzupełnij wymagane pola: {Object.values(errors.fieldErrors || {}).slice(0, 3).join(" ")}
              </div>
            ) : null}

            {step === 0 ? (
              <div className="wizard-fields">
                <div className="wizard-category">
                  <div className="wizard-category-head">
                    <div>
                      <strong>Kategoria pojazdu</strong>
                      <span>Wybierz kategorię pojazdu. Katalog marek i modeli jest wspólny dla wszystkich kategorii.</span>
                    </div>
                  </div>
                  <div className="wizard-category-options">
                      {VEHICLE_CATEGORIES.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={category === item.value ? "active" : ""}
                          onClick={() => updateCategory(item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="wizard-brand">Marka *</label>
                    <input
                      id="wizard-brand"
                      list="wizard-brands"
                      className="input"
                      value={values.brand}
                      onChange={(event) => update("brand", event.target.value)}
                      placeholder="np. BMW"
                      autoComplete="off"
                    />
                    <datalist id="wizard-brands">
                      {brands.map((brand) => <option key={brand.id} value={brand.name} />)}
                    </datalist>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-model">Model *</label>
                    <input
                      id="wizard-model"
                      list="wizard-models"
                      className="input"
                      value={values.model}
                      onChange={(event) => update("model", event.target.value)}
                      placeholder="np. Seria 3"
                      autoComplete="off"
                    />
                    <datalist id="wizard-models">
                      {modelSuggestions.map((model) => <option key={model.id} value={model.name} />)}
                    </datalist>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-generation">Generacja</label>
                    <input id="wizard-generation" className="input" value={values.generation} onChange={(event) => update("generation", event.target.value)} placeholder="np. G20" />
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-version">Wersja</label>
                    <input id="wizard-version" className="input" value={values.version} onChange={(event) => update("version", event.target.value)} placeholder="np. 320d xDrive M Sport" />
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-year">Rok produkcji *</label>
                    <input id="wizard-year" type="number" min="1900" max={new Date().getFullYear() + 1} className="input" value={values.year} onChange={(event) => update("year", event.target.value)} placeholder="np. 2020" />
                  </div>
                </div>
                <div className="wizard-help">
                  <Info size={16} />
                  <p>
                    Podaj dokładne dane z dowodu rejestracyjnego. Kupujący porównują
                    ogłoszenia po marce, modelu, generacji i wersji.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">{creatorConfig.technicalTitle}</h3>
                <div className="form-grid">
                  {creatorConfig.showMileage ? (
                  <div className="field">
                    <label htmlFor="wizard-mileage">Przebieg (km) *</label>
                    <input id="wizard-mileage" type="number" min="0" className="input" value={values.mileage} onChange={(event) => update("mileage", event.target.value)} placeholder="np. 120000" />
                  </div>
                  ) : null}
                  {creatorConfig.showFuel ? (
                  <div className="field">
                    <label htmlFor="wizard-fuel">Paliwo *</label>
                    <select id="wizard-fuel" className="select" value={values.fuel} onChange={(event) => update("fuel", event.target.value)}>
                      <option value="">Wybierz</option>
                      {categoryFuelTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  ) : null}
                  {creatorConfig.showTransmission ? (
                  <div className="field">
                    <label htmlFor="wizard-transmission">Skrzynia biegów *</label>
                    <select id="wizard-transmission" className="select" value={values.transmission} onChange={(event) => update("transmission", event.target.value)}>
                      <option value="">Wybierz</option>
                      {categoryTransmissions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  ) : null}
                  <div className="field">
                    <label htmlFor="wizard-body">{creatorConfig.bodyLabel}</label>
                    <select id="wizard-body" className="select" value={values.bodyType} onChange={(event) => update("bodyType", event.target.value)}>
                      <option value="">Wybierz</option>
                      {categoryBodyTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  {creatorConfig.showEngine ? (
                  <div className="field">
                    <label htmlFor="wizard-engine">Pojemność (cm³)</label>
                    <input id="wizard-engine" type="number" min="0" className="input" value={values.engineCc} onChange={(event) => update("engineCc", event.target.value)} placeholder="np. 1998" />
                  </div>
                  ) : null}
                  {creatorConfig.showEngine ? (
                  <div className="field">
                    <label htmlFor="wizard-power">Moc (KM)</label>
                    <input id="wizard-power" type="number" min="0" className="input" value={values.powerHp} onChange={(event) => update("powerHp", event.target.value)} placeholder="np. 190" />
                  </div>
                  ) : null}
                  {creatorConfig.showDrive ? (
                  <div className="field">
                    <label htmlFor="wizard-drive">Typ napędu</label>
                    <select id="wizard-drive" className="select" value={values.drive} onChange={(event) => update("drive", event.target.value)}>
                      <option value="">Wybierz</option>
                      {categoryDriveTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  ) : null}
                  {creatorConfig.showDoors ? (
                  <div className="field">
                    <label htmlFor="wizard-doors">Liczba drzwi</label>
                    <select id="wizard-doors" className="select" value={values.doors} onChange={(event) => update("doors", event.target.value)}>
                      <option value="">Wybierz</option>
                      {[2, 3, 4, 5, 6].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </div>
                  ) : null}
                  {creatorConfig.showSeats ? (
                  <div className="field">
                    <label htmlFor="wizard-seats">Liczba miejsc siedzących</label>
                    <input id="wizard-seats" type="number" min="0" max="200" className="input" value={values.seats} onChange={(event) => update("seats", event.target.value)} placeholder="np. 5" />
                  </div>
                  ) : null}
                  {creatorConfig.showOperatingHours ? (
                    <div className="field">
                      <label htmlFor="wizard-hours">Motogodziny</label>
                      <input id="wizard-hours" type="number" min="0" className="input" value={values.operatingHours} onChange={(event) => update("operatingHours", event.target.value)} placeholder="np. 4500" />
                    </div>
                  ) : null}
                  {creatorConfig.showStandingPlaces ? (
                    <div className="field">
                      <label htmlFor="wizard-standing">Miejsca stojące</label>
                      <input id="wizard-standing" type="number" min="0" max="300" className="input" value={values.standingPlaces} onChange={(event) => update("standingPlaces", event.target.value)} placeholder="np. 40" />
                    </div>
                  ) : null}
                  {creatorConfig.showGrossWeight ? (
                    <div className="field">
                      <label htmlFor="wizard-gross-weight">{creatorConfig.grossWeightLabel}</label>
                      <input id="wizard-gross-weight" type="number" min="0" className="input" value={values.grossWeightKg} onChange={(event) => update("grossWeightKg", event.target.value)} placeholder="np. 18000" />
                    </div>
                  ) : null}
                  {creatorConfig.showPayload ? (
                    <div className="field">
                      <label htmlFor="wizard-payload">{creatorConfig.payloadLabel}</label>
                      <input id="wizard-payload" type="number" min="0" className="input" value={values.payloadKg} onChange={(event) => update("payloadKg", event.target.value)} placeholder="np. 12000" />
                    </div>
                  ) : null}
                  {creatorConfig.showAxles ? (
                    <div className="field">
                      <label htmlFor="wizard-axles">Liczba osi</label>
                      <input id="wizard-axles" type="number" min="0" max="20" className="input" value={values.axles} onChange={(event) => update("axles", event.target.value)} placeholder="np. 2" />
                    </div>
                  ) : null}
                  {creatorConfig.showEuroStandard ? (
                    <div className="field">
                      <label htmlFor="wizard-euro">Norma Euro</label>
                      <select id="wizard-euro" className="select" value={values.euroStandard} onChange={(event) => update("euroStandard", event.target.value)}>
                        <option value="">Wybierz</option>
                        {EURO_STANDARDS.map((value) => <option key={value} value={value}>{value}</option>)}
                      </select>
                    </div>
                  ) : null}
                  {creatorConfig.showCabinType ? (
                    <div className="field">
                      <label htmlFor="wizard-cabin">Kabina</label>
                      <select id="wizard-cabin" className="select" value={values.cabinType} onChange={(event) => update("cabinType", event.target.value)}>
                        <option value="">Wybierz</option>
                        {CABIN_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                      </select>
                    </div>
                  ) : null}
                  {creatorConfig.showDimensions ? (
                    <>
                      <div className="field">
                        <label htmlFor="wizard-length">Długość (mm)</label>
                        <input id="wizard-length" type="number" min="0" className="input" value={values.lengthMm} onChange={(event) => update("lengthMm", event.target.value)} placeholder="np. 7200" />
                      </div>
                      <div className="field">
                        <label htmlFor="wizard-width">Szerokość (mm)</label>
                        <input id="wizard-width" type="number" min="0" className="input" value={values.widthMm} onChange={(event) => update("widthMm", event.target.value)} placeholder="np. 2550" />
                      </div>
                      <div className="field">
                        <label htmlFor="wizard-height">Wysokość (mm)</label>
                        <input id="wizard-height" type="number" min="0" className="input" value={values.heightMm} onChange={(event) => update("heightMm", event.target.value)} placeholder="np. 3000" />
                      </div>
                    </>
                  ) : null}
                  <div className="field">
                    <label htmlFor="wizard-color">Kolor</label>
                    <select id="wizard-color" className="select" value={values.color} onChange={(event) => update("color", event.target.value)}>
                      <option value="">Wybierz</option>
                      {COLORS.map((color) => <option key={color} value={color}>{color}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Stan i historia</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="wizard-country">Kraj pochodzenia *</label>
                    <select id="wizard-country" className="select" value={values.countryOrigin} onChange={(event) => update("countryOrigin", event.target.value)}>
                      <option value="">Wybierz</option>
                      {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-registration">Pierwsza rejestracja</label>
                    <input id="wizard-registration" type="month" className="input" value={values.firstRegistration} onChange={(event) => update("firstRegistration", event.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-vin">VIN</label>
                    <input
                      id="wizard-vin"
                      className="input"
                      maxLength={17}
                      autoComplete="off"
                      spellCheck={false}
                      value={values.vin}
                      onChange={(event) => update("vin", event.target.value.toUpperCase())}
                      placeholder="np. WBA5E51020G123456"
                    />
                    <span className="field-hint">Nieobowiązkowy. 17 znaków, widoczny tylko w szczegółach ogłoszenia.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-condition">Stan pojazdu *</label>
                    <select id="wizard-condition" className="select" value={values.condition} onChange={(event) => update("condition", event.target.value)}>
                      <option value="">Wybierz</option>
                      {VEHICLE_CONDITIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-service">Historia serwisowa</label>
                    <select id="wizard-service" className="select" value={values.serviceHistory} onChange={(event) => update("serviceHistory", event.target.value)}>
                      <option value="">Wybierz</option>
                      {SERVICE_HISTORY.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="wizard-vat">Faktura VAT</label>
                    <select id="wizard-vat" className="select" value={values.vatInvoice} onChange={(event) => update("vatInvoice", event.target.value)}>
                      <option value="">Brak / nie dotyczy</option>
                      <option value="VAT 23%">VAT 23%</option>
                      <option value="VAT marża">VAT marża</option>
                      <option value="Brak">Brak</option>
                    </select>
                  </div>
                  <div className="field">
                    <span className="field-label">Bezwypadkowy według deklaracji</span>
                    <select className="select" value={values.accidentFreeDeclared} onChange={(event) => update("accidentFreeDeclared", event.target.value)} aria-label="Bezwypadkowy według deklaracji">
                      <option value="">Nie podano</option>
                      <option value="1">Tak, deklaruję</option>
                      <option value="0">Nie / pojazd po zdarzeniu</option>
                    </select>
                  </div>
                </div>
                <div className="wizard-checkbox-grid">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={values.registeredInPl} onChange={(event) => update("registeredInPl", event.target.checked)} />
                    <span>Zarejestrowany w Polsce</span>
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" checked={values.financingAvailable} onChange={(event) => update("financingAvailable", event.target.checked)} />
                    <span>Deklaruję możliwość finansowania zakupu</span>
                  </label>
                </div>
                <div className="wizard-checkbox-grid">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={hasBusiness} disabled />
                    <span>Konto sprzedawcy profesjonalnego</span>
                  </label>
                  <span className="tiny muted">Typ sprzedawcy ustalamy na podstawie profilu konta.</span>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Zdjęcia</h3>
                <div className="photo-uploader">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    hidden
                    onChange={(event) => {
                      addFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className={`photo-dropzone${dragging ? " is-dragging" : ""}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                  >
                    <span className="photo-dropzone-icon"><UploadCloud size={24} /></span>
                    <strong>{dragging ? "Upuść zdjęcia tutaj" : "Dodaj zdjęcia z telefonu lub komputera"}</strong>
                    <span>Przeciągnij i upuść lub wybierz pliki · JPG, PNG, WebP, AVIF · maks. 12 MB · do 16 zdjęć</span>
                    <span className="btn btn-outline btn-sm">Wybierz pliki</span>
                  </button>
                </div>
                <div className="photo-counter-row">
                  <span>{photoCount} z 16 zdjęć</span>
                  <span>Pierwsze zdjęcie będzie zdjęciem głównym.</span>
                </div>
                {photoCount ? (
                  <div className="photo-grid">
                    {existingMedia.map((item, index) => (
                      <div className="photo-item" key={`existing-${item.id}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.url} alt="" />
                        {index === 0 ? (
                          <span className="photo-main-badge"><Star size={10} /> Główne</span>
                        ) : (
                          <span className="photo-position">{index + 1}</span>
                        )}
                        <button type="button" className="photo-remove" onClick={() => removeExistingMedia(item.id)} aria-label="Usuń zdjęcie">
                          <Trash2 size={13} />
                        </button>
                        <div className="photo-move">
                          <button type="button" onClick={() => moveExistingMedia(index, -1)} aria-label="Przesuń wcześniej" disabled={index === 0}><ChevronLeft size={12} /></button>
                          {index > 0 ? (
                            <button type="button" onClick={() => setMainExisting(index)} aria-label="Ustaw jako główne" title="Ustaw jako główne"><Star size={12} /></button>
                          ) : null}
                          <button type="button" onClick={() => moveExistingMedia(index, 1)} aria-label="Przesuń później" disabled={index === existingMedia.length - 1}><ChevronRight size={12} /></button>
                        </div>
                      </div>
                    ))}
                    {newFiles.map((item, index) => (
                      <div className="photo-item" key={item.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.url} alt="" />
                        {existingMedia.length === 0 && index === 0 ? (
                          <span className="photo-main-badge"><Star size={10} /> Główne</span>
                        ) : (
                          <span className="photo-position">{existingMedia.length + index + 1}</span>
                        )}
                        <button type="button" className="photo-remove" onClick={() => removeNewFile(item.id)} aria-label="Usuń zdjęcie">
                          <Trash2 size={13} />
                        </button>
                        <div className="photo-move">
                          <button type="button" onClick={() => moveNewFile(index, -1)} aria-label="Przesuń wcześniej" disabled={index === 0}><ChevronLeft size={12} /></button>
                          {existingMedia.length === 0 && index > 0 ? (
                            <button type="button" onClick={() => setMainNew(index)} aria-label="Ustaw jako główne" title="Ustaw jako główne"><Star size={12} /></button>
                          ) : null}
                          <button type="button" onClick={() => moveNewFile(index, 1)} aria-label="Przesuń później" disabled={index === newFiles.length - 1}><ChevronRight size={12} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="wizard-photo-empty">
                    <ImagePlus size={25} />
                    <strong>Zdjęcia są wymagane do publikacji</strong>
                    <span>Możesz dodać je teraz lub zapisać wersję roboczą i wrócić później.</span>
                  </div>
                )}
                <div className="wizard-help">
                  <Info size={16} />
                  <p>
                    Zdjęcia są automatycznie optymalizowane i zapisywane bezpiecznie.
                    Nie dodawaj tablic rejestracyjnych ani danych, których nie chcesz upubliczniać.
                  </p>
                </div>
                <h3 className="wizard-section-title">Opis</h3>
                <div className="field">
                  <div className="field-label-row">
                    <label htmlFor="wizard-description">Opis ogłoszenia</label>
                    <button type="button" className="wizard-ai-button" onClick={generateDescription}>
                      <Sparkles size={13} /> Przygotuj szkic z danych
                    </button>
                  </div>
                  <textarea
                    id="wizard-description"
                    className="textarea"
                    rows={7}
                    value={values.description}
                    onChange={(event) => update("description", event.target.value)}
                    placeholder="Opisz pojazd, jego historię, stan i powód sprzedaży. Do publikacji potrzebne jest co najmniej 30 znaków."
                    maxLength={12000}
                  />
                  <span className="field-hint">
                    {values.description.length} znaków. Szkic asystenta wykorzystuje wyłącznie
                    informacje wpisane przez Ciebie — nie wymyśla historii ani wyposażenia.
                  </span>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="wizard-fields">
                <div className="wizard-equipment">
                  <div className="wizard-equipment-head">
                    <div>
                      <h3>Wyposażenie</h3>
                      <p>Rozwiń grupy i zaznacz tylko to, co naprawdę ma pojazd.</p>
                    </div>
                    <span className="wizard-equipment-count">Wybrano: {values.equipment.length}</span>
                  </div>
                  {categoryFeatures.map((group) => {
                    const selectedCount = group.items.filter((item) => values.equipment.includes(item)).length;
                    return (
                      <details key={group.group} className="equipment-editor-group">
                        <summary>
                          <span>{group.group}</span>
                          <small>{selectedCount ? `Wybrano: ${selectedCount}` : "Rozwiń"}</small>
                        </summary>
                        <div className="equipment-editor-items">
                          {group.items.map((item) => (
                            <label key={item} className="checkbox-label">
                              <input type="checkbox" checked={values.equipment.includes(item)} onChange={() => toggleEquipment(item)} />
                              <span>{item}</span>
                            </label>
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Cena i lokalizacja</h3>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="wizard-price">Cena ofertowa *</label>
                    <div className="input-group">
                      <input id="wizard-price" type="number" min="1" step="1" className="input" value={values.price} onChange={(event) => update("price", event.target.value)} placeholder="np. 89900" />
                      <span className="input-suffix">zł</span>
                    </div>
                    {values.price ? <span className="field-hint">{formatPrice(Number(values.price))}</span> : null}
                  </div>
                  <SearchableSelect
                    id="wizard-city"
                    label="Miejscowość *"
                    value={values.city}
                    onChange={(value) => update("city", value)}
                    options={Object.keys(POLISH_CITIES).map((city) => ({ value: city, label: city }))}
                    placeholder="Zacznij pisać nazwę miasta"
                  />
                  <div className="field">
                    <label htmlFor="wizard-region">Region / województwo</label>
                    <input id="wizard-region" className="input" value={values.region} onChange={(event) => update("region", event.target.value)} placeholder="np. mazowieckie" />
                  </div>
                </div>
                <div className="wizard-help">
                  <MapPin size={16} />
                  <p>
                    Dokładny adres nie jest publikowany. Lokalizacja pomaga kupującym
                    ocenić odległość i znaleźć oferty w wybranym promieniu.
                  </p>
                </div>
                <div className="wizard-free-note">
                  <CircleDollarSign size={18} />
                  <div>
                    <strong>Publikacja kosztuje 0 zł.</strong>
                    <span>Nie pobieramy prowizji ani nie wymagamy pakietu.</span>
                  </div>
                </div>
                <div className="wizard-contact-note">
                  <Info size={16} />
                  <div>
                    <strong>Kontakt ze sprzedającym</strong>
                    <span>Imię i numer telefonu pochodzą z Twojego profilu. Kupujący zobaczy je przy ogłoszeniu.</span>
                    <Link href="/panel/ustawienia?tab=profil">Zmień dane kontaktu</Link>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Brykado Deal</h3>
                <label className="wizard-toggle-card">
                  <input type="checkbox" checked={values.dealEnabled} onChange={(event) => update("dealEnabled", event.target.checked)} />
                  <span className="wizard-toggle-icon"><DealIcon size={22} /></span>
                  <span>
                    <strong>Akceptuję propozycje cenowe przez Brykado Deal</strong>
                    <small>Kupujący będzie mógł wysłać propozycję ceny. Ty decydujesz, czy ją zaakceptować, odrzucić lub odpowiedzieć kontrofertą.</small>
                  </span>
                  <span className="switch-track" />
                </label>
                {values.dealEnabled ? (
                  <div className="wizard-deal-options">
                    <div className="field">
                      <label htmlFor="wizard-deal-min">Minimalna kwota proponowana (opcjonalnie)</label>
                      <div className="input-group">
                        <input id="wizard-deal-min" type="number" min="1" className="input" value={values.dealMinPrice} onChange={(event) => update("dealMinPrice", event.target.value)} placeholder="np. 79900" />
                        <span className="input-suffix">zł</span>
                      </div>
                      <span className="field-hint">
                        Kwota nie jest widoczna publicznie. Propozycje poniżej progu nie będą
                        przyjmowane, ale kupujący nie zobaczy dokładnej wartości.
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="wizard-help">
                    <Info size={16} />
                    <p>Bez Deal kupujący nadal mogą napisać. Nie będą jednak mogli złożyć formalnej propozycji ceny.</p>
                  </div>
                )}
              </div>
            ) : null}

            {step === 5 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Brykado Swap</h3>
                <label className="wizard-toggle-card">
                  <input type="checkbox" checked={values.swapEnabled} onChange={(event) => update("swapEnabled", event.target.checked)} />
                  <span className="wizard-toggle-icon"><SwapIcon size={22} /></span>
                  <span>
                    <strong>Jestem otwarty na zamianę</strong>
                    <small>Określ, jakiego samochodu szukasz. Brykado może zaproponować dopasowania z innymi użytkownikami.</small>
                  </span>
                  <span className="switch-track" />
                </label>
                {values.swapEnabled ? (
                  <div className="swap-prefs">
                    <label className="checkbox-label">
                      <input type="checkbox" checked={values.swapOpenToAny} onChange={(event) => update("swapOpenToAny", event.target.checked)} />
                      <span>Rozważę każdą ciekawą propozycję</span>
                    </label>
                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="wizard-swap-brands">Interesujące marki</label>
                        <input id="wizard-swap-brands" className="input" value={values.swapBrands} onChange={(event) => update("swapBrands", event.target.value)} placeholder="np. Volvo, BMW, Audi" />
                        <span className="field-hint">Oddziel przecinkami.</span>
                      </div>
                      <div className="field">
                        <label htmlFor="wizard-swap-models">Interesujące modele</label>
                        <input id="wizard-swap-models" className="input" value={values.swapModels} onChange={(event) => update("swapModels", event.target.value)} placeholder="np. XC60, Tiguan" />
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">Preferowane nadwozia</span>
                      <div className="chip-checkboxes">
                        {categoryBodyTypes.map((body) => (
                          <label key={body.value} className="chip-checkbox">
                            <input
                              type="checkbox"
                              checked={values.swapBodyTypes.includes(body.value)}
                              onChange={(event) =>
                                update(
                                  "swapBodyTypes",
                                  event.target.checked
                                    ? [...values.swapBodyTypes, body.value]
                                    : values.swapBodyTypes.filter((type) => type !== body.value),
                                )
                              }
                            />
                            <span>{body.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="form-grid form-grid-3">
                      <div className="field">
                        <label>Rocznik od</label>
                        <input type="number" className="input" value={values.swapYearMin} onChange={(event) => update("swapYearMin", event.target.value)} placeholder="np. 2018" />
                      </div>
                      <div className="field">
                        <label>Rocznik do</label>
                        <input type="number" className="input" value={values.swapYearMax} onChange={(event) => update("swapYearMax", event.target.value)} placeholder="np. 2024" />
                      </div>
                      <div className="field">
                        <label>Maks. przebieg (km)</label>
                        <input type="number" className="input" value={values.swapMaxMileage} onChange={(event) => update("swapMaxMileage", event.target.value)} placeholder="np. 100000" />
                      </div>
                      <div className="field">
                        <label>Wartość od (zł)</label>
                        <input type="number" className="input" value={values.swapTargetMin} onChange={(event) => update("swapTargetMin", event.target.value)} />
                      </div>
                      <div className="field">
                        <label>Wartość do (zł)</label>
                        <input type="number" className="input" value={values.swapTargetMax} onChange={(event) => update("swapTargetMax", event.target.value)} />
                      </div>
                      <div className="field">
                        <label>Maks. odległość (km)</label>
                        <input type="number" className="input" value={values.swapDistance} onChange={(event) => update("swapDistance", event.target.value)} placeholder="np. 300" />
                      </div>
                      <div className="field">
                        <label>Dopłata, którą mogę zapłacić</label>
                        <input type="number" className="input" value={values.swapCashAddMax} onChange={(event) => update("swapCashAddMax", event.target.value)} />
                      </div>
                      <div className="field">
                        <label>Dopłata, którą mogę przyjąć</label>
                        <input type="number" className="input" value={values.swapCashAcceptMax} onChange={(event) => update("swapCashAcceptMax", event.target.value)} />
                      </div>
                      <div className="field">
                        <label>Miasto</label>
                        <input className="input" value={values.swapCity} onChange={(event) => update("swapCity", event.target.value)} placeholder="np. Warszawa" />
                      </div>
                    </div>
                    <div className="wizard-help">
                      <Info size={16} />
                      <p>
                        Akceptacja zamiany nie przenosi własności pojazdu. Dopłata jest
                        propozycją stron, a nie wartością ustaloną przez platformę.
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === 5 ? (
              <div className="wizard-fields">
                <h3 className="wizard-section-title">Brykado Proof</h3>
                <div className="proof-intro">
                  <span className="proof-intro-icon"><FileCheck2 size={25} /></span>
                  <div>
                    <h3>Brykado Proof jest opcjonalny</h3>
                    <p>
                      Po zapisaniu ogłoszenia przejdziesz do kreatora dokumentacji.
                      Możesz dodać zdjęcia zewnątrz i wnętrza, filmy, stan licznika,
                      komorę silnika i zgłoszone wady. Proof nie blokuje publikacji.
                    </p>
                  </div>
                </div>
                <div className="proof-stage-preview">
                  {[
                    ["Nadwozie", "7 ujęć z zewnątrz"],
                    ["Wnętrze", "Deska, fotele, licznik"],
                    ["Stan techniczny", "Silnik, wskaźniki, filmy"],
                    ["Wady", "Interaktywne oznaczenia"],
                    ["Filmy", "Krótkie prezentacje"],
                  ].map(([title, description], index) => (
                    <div key={title}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </div>
                  ))}
                </div>
                <div className="wizard-help">
                  <Info size={16} />
                  <p>
                    Dokumentacja nie jest certyfikacją techniczną ani niezależną inspekcją.
                    Publicznie oznaczamy, że materiały zostały dodane przez sprzedającego.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 6 ? (
              <div className="wizard-preview">
                <div className="wizard-preview-card">
                  <div className="wizard-preview-media">
                    {previewImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewImage} alt="" />
                    ) : (
                      <div className="wizard-preview-placeholder"><Camera size={25} /></div>
                    )}
                    <div className="car-card-badges">
                      {values.dealEnabled ? <span className="badge badge-deal"><DealIcon size={10} /> Deal</span> : null}
                      {values.swapEnabled ? <span className="badge badge-swap"><SwapIcon size={10} /> Swap</span> : null}
                    </div>
                  </div>
                  <div className="wizard-preview-copy">
                    <span className="tiny muted">Podgląd ogłoszenia</span>
                    <h3>{values.year} {values.brand} {values.model}</h3>
                    <p>{values.version || values.generation || "Bez podanej wersji"}</p>
                    <div className="cluster">
                      {values.mileage ? <span className="tiny muted">{Number(values.mileage).toLocaleString("pl-PL")} km</span> : null}
                      {values.fuel ? <span className="tiny muted">· {categoryFuelTypes.find((item) => item.value === values.fuel)?.label}</span> : null}
                      {values.city ? <span className="tiny muted">· {values.city}</span> : null}
                    </div>
                    <strong className="wizard-preview-price">{formatPrice(Number(values.price))}</strong>
                  </div>
                </div>
                <div className="wizard-preview-summary">
                  <h3>Gotowe do publikacji?</h3>
                  <p>
                    Publikacja jest bezpłatna. Po dodaniu ogłoszenie pojawi się w katalogu.
                    Możesz je później edytować bez opłat.
                  </p>
                  <ul className="wizard-summary-list">
                    <li><Check size={13} /> {photoCount} {photoCount === 1 ? "zdjęcie" : "zdjęć"}</li>
                    <li><Check size={13} /> {values.equipment.length} elementów wyposażenia</li>
                    <li><Check size={13} /> {values.dealEnabled ? "Negocjacje Deal włączone" : "Negocjacje Deal wyłączone"}</li>
                    <li><Check size={13} /> {values.swapEnabled ? "Możliwość zamiany włączona" : "Możliwość zamiany wyłączona"}</li>
                  </ul>
                  <div className="wizard-free-note">
                    <CircleDollarSign size={18} />
                    <div>
                      <strong>Publikacja za 0 zł — bez prowizji</strong>
                      <span>Bez pakietów i obowiązkowego abonamentu.</span>
                    </div>
                  </div>
                  {errors.error ? <div className="alert alert-error">{errors.error}</div> : null}
                  {descriptionErrors.length ? (
                    <div className="alert alert-error">
                      Popraw ustawienia zamiany: {descriptionErrors.map(([, message]) => message).join(" ")}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {pending ? (
              <div className="wizard-pending-overlay" aria-live="polite">
                <Loader2 size={22} className="spin" />
                <span>{uploading || "Zapisywanie ogłoszenia…"}</span>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="wizard-aside">
          <div className="wizard-quality">
            <div className="wizard-quality-head">
              <span>Jakość ogłoszenia</span>
              <strong>{score}%</strong>
            </div>
            <div className="wizard-quality-bar"><span style={{ width: `${score}%` }} /></div>
            <p>Im więcej rzetelnych informacji i zdjęć, tym łatwiej kupującemu podjąć decyzję.</p>
          </div>
          <div className="wizard-summary">
            {previewImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewImage} alt="" className="wizard-summary-media" />
            ) : (
              <div className="wizard-summary-media wizard-summary-media-empty"><Camera size={20} /></div>
            )}
            <span className="wizard-summary-label">Podgląd na żywo</span>
            <strong>{values.brand || values.model ? `${values.brand} ${values.model}` : "Nowy pojazd"}</strong>
            <span>{values.year || "Rocznik"} {values.version ? `· ${values.version}` : ""}</span>
            <div className="wizard-summary-price">{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</div>
            <div className="wizard-summary-tags">
              {isElectric ? <span><Sparkles size={10} /> Elektryczny</span> : <span>{CATEGORY_LABEL[category] || "Pojazd"}</span>}
              {values.dealEnabled ? <span><DealIcon size={11} /> Deal</span> : null}
              {values.swapEnabled ? <span><SwapIcon size={11} /> Swap</span> : null}
              {photoCount ? <span><Camera size={11} /> {photoCount}</span> : null}
            </div>
          </div>
          <div className="wizard-aside-checklist">
            <div className="wizard-aside-checklist-head">
              <strong>Gotowość</strong>
              <span>{readinessCount}/{readiness.length}</span>
            </div>
            {readiness.map((item) => (
              <span key={item.label} className={item.done ? "done" : ""}>
                {item.done ? <Check size={11} /> : <span className="wizard-check-dot" />}
                {item.label}
              </span>
            ))}
          </div>
          <div className="wizard-help-aside">
            <Info size={15} />
            <p>Wersja robocza zapisuje się w tej przeglądarce. Możesz też zapisać ją na koncie.</p>
          </div>
          <Link href="/panel/ogloszenia" className="wizard-exit-link">
            <ArrowLeft size={13} /> Wróć do ogłoszeń
          </Link>
        </aside>
      </div>

      <div className="wizard-floating-actions">
        <div className="wizard-floating-inner">
          <div className="wizard-floating-status" aria-live="polite">
            <span>Krok {step + 1} z {steps.length}</span>
            <strong>{steps[step].short}</strong>
            {localSavedAt ? <small>Kopia lokalna zapisana {localSavedAt}</small> : null}
          </div>
          <div className="wizard-floating-buttons">
            <button type="button" className="btn btn-ghost" onClick={goBack} disabled={step === 0 || pending}>
              <ArrowLeft size={16} /> Wstecz
            </button>
            <button type="button" className="btn btn-outline" onClick={() => submit("draft")} disabled={pending}>
              {pending ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
              <span className="wizard-save-label">Zapisz wersję roboczą</span>
              <span className="wizard-save-short">Zapisz</span>
            </button>
            {step < steps.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={goNext}>
                Dalej <ArrowRight size={16} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => submit("active")} disabled={pending}>
                {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                <span className="wizard-publish-label">{uploading || (pending ? "Zapisywanie…" : isEditing ? "Zapisz i publikuj" : "Opublikuj za 0 zł")}</span>
                <span className="wizard-publish-short">{uploading || pending ? "Zapisywanie…" : "Publikuj"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
