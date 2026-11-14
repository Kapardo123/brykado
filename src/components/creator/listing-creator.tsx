"use client";

import { MESSAGES } from "@/lib/messages";
import Link from "next/link";
import { type DragEvent, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Eye,
  ExternalLink,
  Gauge,
  Info,
  Loader2,
  MapPin,
  Save,
  Share2,
  PenLine,
  SlidersHorizontal,
  Zap,
  Star,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { VehicleTypeIcon } from "@/components/vehicle-type-icon";
import { SearchableSelect } from "@/components/creator/searchable-select";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";
import { CABIN_TYPES, CATEGORY_BODY_TYPES, CATEGORY_DRIVE_TYPES, CATEGORY_FEATURES, CATEGORY_FUEL_TYPES, CATEGORY_LABEL, CATEGORY_TRANSMISSIONS, COLORS, COUNTRIES, EURO_STANDARDS, POLISH_CITIES, SERVICE_HISTORY, VEHICLE_CATEGORIES, VEHICLE_CONDITIONS, type VehicleCategory, ACCEPTED_IMAGE_MIME } from "@/lib/constants";
import { CREATOR_CATEGORY_CONFIG } from "@/lib/creator-categories";
import { saveCreatorAction } from "@/lib/actions/listings";
import { formatPrice, pluralize } from "@/lib/format";
import type { ActionState } from "@/lib/action-types";
import {
  CREATOR_STEPS,
  buildCreatorPayload,
  creatorStepForFieldErrors,
  emptyCreatorValues,
  firstInvalidCreatorStep,
  validateCreatorStep,
  type CreatorValues,
} from "@/lib/creator-data";

interface InitialListing {
  id: number;
  values: CreatorValues;
  media: UploadedMedia[];
  status: string;
  slug?: string | null;
}

interface Props {
  brands: Array<{ id: number; category: string; name: string }>;
  models?: Array<{ id: number; brand_id: number; name: string; body_type?: string | null }>;
  hasBusiness: boolean;
  hasPhone: boolean;
  mode?: "create" | "edit";
  initial?: InitialListing;
  initialNotice?: string;
}

interface LocalDraft {
  values: CreatorValues;
  media: UploadedMedia[];
  listingId?: number;
  step?: number;
  maxVisited?: number;
  proofEnabled?: boolean;
  proofChoice?: "now" | "later";
}

interface UploadedMedia {
  id: number;
  url: string;
  kind: "image";
}

const STEP_ICONS = [CarFront, Gauge, Info, Camera, Tag, SlidersHorizontal, Check] as const;

const CATEGORY_HINTS: Record<VehicleCategory, string> = {
  car: "Osobowe, SUV, kombi",
  van: "Dostawcze i busy",
  motorcycle: "Motocykle i skutery",
  truck: "Ciężarowe i ciągniki",
  bus: "Autobusy i busy",
  trailer: "Przyczepy i lawety",
  agricultural: "Traktory i maszyny",
  construction: "Koparki i ładowarki",
};

function ChoiceChips({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <div className="creator-chips" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "active" : ""}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {value === option.value ? <Check size={12} /> : null}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ListingCreator({
  brands,
  hasBusiness,
  hasPhone,
  mode = "create",
  initial,
  initialNotice,
}: Props) {
  const editing = mode === "edit" && Boolean(initial);
  const [values, setValues] = useState<CreatorValues>(() => initial?.values ?? emptyCreatorValues());
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(() =>
    editing ? CREATOR_STEPS.length - 1 : 0,
  );
  const [errors, setErrors] = useState<ActionState>({});
  const [stepError, setStepError] = useState("");
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>(() => initial?.media ?? []);
  const [uploading, setUploading] = useState("");
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();
  const [localDraftFound, setLocalDraftFound] = useState<LocalDraft | null>(null);
  const [localSavedAt, setLocalSavedAt] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [proofEnabled, setProofEnabled] = useState(false);
  const [proofChoice, setProofChoice] = useState<"now" | "later">("later");
  const [equipmentQuery, setEquipmentQuery] = useState("");
  const [accountSavedAt, setAccountSavedAt] = useState<string | null>(null);
  const [autosaveState, setAutosaveState] = useState<"idle" | "saving" | "error">("idle");
  const [serverListingId, setServerListingId] = useState<number | undefined>(() => initial?.id);
  const [published, setPublished] = useState<{ listingId?: number; slug?: string; status?: string } | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [saveNotice, setSaveNotice] = useState(initialNotice ?? "");
  const [pendingCategory, setPendingCategory] = useState<VehicleCategory | null>(null);
  const [descriptionFromTemplate, setDescriptionFromTemplate] = useState(false);
  const [modelOptions, setModelOptions] = useState<NonNullable<Props["models"]>>([]);
  const [modelsLoadedFor, setModelsLoadedFor] = useState<number | null>(null);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const hydratedRef = useRef(false);
  const savingAccountRef = useRef(false);
  const previewTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const storageKey = "brykado-creator-v2";

  const photoCount = uploadedMedia.length;
  const category = (values.category || "car") as VehicleCategory;
  const categoryBodyTypes = CATEGORY_BODY_TYPES[category];
  const categoryFuelTypes = CATEGORY_FUEL_TYPES[category];
  const categoryTransmissions = CATEGORY_TRANSMISSIONS[category];
  const categoryDriveTypes = CATEGORY_DRIVE_TYPES[category];
  const categoryFeatures = CATEGORY_FEATURES[category];
  const creatorConfig = CREATOR_CATEGORY_CONFIG[category];
  const selectedBrand = brands.find(
    (item) => item.category === category && item.name === values.brand,
  );
  const selectedBrandId = selectedBrand?.id;
  const modelSuggestions = selectedBrandId ? modelOptions : [];
  const modelsLoading = Boolean(selectedBrandId && modelsLoadedFor !== selectedBrandId);
  const isElectric = values.fuel === "elektryczny";
  const canAccountSave = Boolean(values.brand.trim() && values.model.trim() && values.year);
  const previewImage = uploadedMedia[0]?.url || null;
  const title =
    values.brand || values.model
      ? `${values.brand} ${values.model}`.trim()
      : "Twój pojazd";
  const subtitle = [values.version, values.generation].filter(Boolean).join(" · ");
  const formattedMileage = values.mileage
    ? `${Number(values.mileage).toLocaleString("pl-PL")} km`
    : "Przebieg do uzupełnienia";
  const usageText = creatorConfig.showOperatingHours
    ? values.operatingHours
      ? `${Number(values.operatingHours).toLocaleString("pl-PL")} mth`
      : "Motogodziny do uzupełnienia"
    : creatorConfig.showMileage
      ? formattedMileage
      : values.grossWeightKg
        ? `DMC ${Number(values.grossWeightKg).toLocaleString("pl-PL")} kg`
        : "Dane techniczne";
  const conditionLabel = VEHICLE_CONDITIONS.find((item) => item.value === values.condition)?.label || "Do uzupełnienia";
  const serviceLabel = SERVICE_HISTORY.find((item) => item.value === values.serviceHistory)?.label || "Historia do uzupełnienia";
  const fuelLabel = categoryFuelTypes.find((item) => item.value === values.fuel)?.label || "Paliwo do uzupełnienia";
  const transmissionLabel =
    categoryTransmissions.find((item) => item.value === values.transmission)?.label || "Skrzynia do uzupełnienia";
  const photoWord = photoCount === 1 ? "zdjęcie" : photoCount < 5 ? "zdjęcia" : "zdjęć";
  const progress = Math.round(((step + 1) / CREATOR_STEPS.length) * 100);
  const filteredEquipmentGroups = categoryFeatures.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.toLocaleLowerCase("pl").includes(equipmentQuery.trim().toLocaleLowerCase("pl"))),
  })).filter((group) => group.items.length > 0);
  const saveLabel = uploading
    ? uploading
    : pending || autosaveState === "saving"
      ? "Zapisywanie…"
      : autosaveState === "error"
        ? "Błąd zapisu — kopia lokalna"
        : accountSavedAt
          ? `Zapisano na koncie ${accountSavedAt}`
          : localSavedAt
            ? `Zapisano lokalnie ${localSavedAt}`
            : "Autozapis włączony";
  const fieldError = (name: string) => errors.fieldErrors?.[name];
  const isStepComplete = (index: number) =>
    index < CREATOR_STEPS.length - 1 &&
    index !== step &&
    index <= maxVisited &&
    !validateCreatorStep(values, index, photoCount);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    if (editing) return;
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) setLocalDraftFound(JSON.parse(raw) as LocalDraft);
      } catch {
        // A broken local draft must not block the creator.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [editing]);

  useEffect(() => {
    if (!selectedBrandId) return;
    let cancelled = false;
    fetch(`/api/catalog/models?brandId=${selectedBrandId}`)
      .then((response) => (response.ok ? response.json() : { items: [] }))
      .then((data: { items?: NonNullable<Props["models"]> }) => {
        if (!cancelled) {
          setModelOptions(Array.isArray(data.items) ? data.items : []);
          setModelsLoadedFor(selectedBrandId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setModelOptions([]);
          setModelsLoadedFor(selectedBrandId);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedBrandId]);

  useEffect(() => {
    if (editing) return;
    if (!hydratedRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        const draft: LocalDraft = {
          values,
          media: uploadedMedia,
          listingId: serverListingId,
          step,
          maxVisited,
          proofEnabled,
          proofChoice,
        };
        window.localStorage.setItem(storageKey, JSON.stringify(draft));
        setLocalSavedAt(
          new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
        );
      } catch {
        // Private browsing may make localStorage unavailable.
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [values, uploadedMedia, serverListingId, step, maxVisited, proofEnabled, proofChoice, editing]);

  useEffect(() => {
    if (!previewOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const drawer = drawerRef.current;
    const focusables = () =>
      Array.from(
        drawer?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) || [],
      );
    const focusTimer = window.setTimeout(() => focusables()[0]?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreviewOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const trigger = previewTriggerRef.current;
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [previewOpen]);

  function update<K extends keyof CreatorValues>(key: K, value: CreatorValues[K]) {
    document
      .querySelectorAll<HTMLElement>(".creator-card [aria-invalid='true']")
      .forEach((element) => {
        element.removeAttribute("aria-invalid");
        element.removeAttribute("aria-describedby");
      });
    setValues((previous) => ({ ...previous, [key]: value }));
    setStepError("");
    setSaveNotice("");
    setErrors({});
    setAutosaveState("idle");
    setAccountSavedAt(null);
    if ((key as string) === "description") setDescriptionFromTemplate(false);
  }

  function updateBrand(brand: string) {
    setValues((previous) => {
      const keepModel = brand === previous.brand && Boolean(previous.model);
      return { ...previous, brand, model: keepModel ? previous.model : "" };
    });
    setStepError("");
    setSaveNotice("");
    setErrors({});
    setAccountSavedAt(null);
  }

  function updateModel(modelName: string) {
    setValues((previous) => {
      const selectedModel = modelSuggestions.find((item) => item.name === modelName);
      const suggestedBodyType =
        selectedModel?.body_type &&
        categoryBodyTypes.some((item) => item.value === selectedModel.body_type)
          ? selectedModel.body_type
          : "";
      return {
        ...previous,
        model: modelName,
        bodyType: previous.bodyType || suggestedBodyType,
      };
    });
    setStepError("");
    setSaveNotice("");
    setErrors({});
    setAccountSavedAt(null);
  }

  function categoryLosses(next: VehicleCategory): string[] {
    const losses: string[] = [];
    if (values.brand && !brands.some((brand) => brand.category === next && brand.name === values.brand)) {
      losses.push("marka");
    }
    if (values.model && losses.includes("marka")) losses.push("model");
    if (values.fuel && next !== "trailer" && !CATEGORY_FUEL_TYPES[next].some((item) => item.value === values.fuel)) {
      losses.push("paliwo");
    }
    if (values.transmission && next !== "trailer" && !CATEGORY_TRANSMISSIONS[next].some((item) => item.value === values.transmission)) {
      losses.push("skrzynia biegów");
    }
    if (values.bodyType && !CATEGORY_BODY_TYPES[next].some((item) => item.value === values.bodyType)) {
      losses.push("typ nadwozia");
    }
    if (values.drive && !CATEGORY_DRIVE_TYPES[next].some((item) => item.value === values.drive)) {
      losses.push("napęd");
    }
    if (values.mileage && !CREATOR_CATEGORY_CONFIG[next].showMileage) losses.push("przebieg");
    if (values.operatingHours && !CREATOR_CATEGORY_CONFIG[next].showOperatingHours) losses.push("motogodziny");
    if (values.equipment.length) losses.push("wyposażenie");
    return Array.from(new Set(losses));
  }

  function requestCategory(next: VehicleCategory) {
    if (next === category) return;
    if (!categoryLosses(next).length) {
      applyCategory(next);
      return;
    }
    setPendingCategory(next);
  }

  function applyCategory(nextCategory: VehicleCategory) {
    setValues((previous) => {
      const currentCategory = (previous.category || "car") as VehicleCategory;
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
        mileage: CREATOR_CATEGORY_CONFIG[nextCategory].showMileage ? previous.mileage : "",
        operatingHours: CREATOR_CATEGORY_CONFIG[nextCategory].showOperatingHours
          ? previous.operatingHours
          : "",
        doors: currentCategory === nextCategory ? previous.doors : "",
        seats: currentCategory === nextCategory ? previous.seats : "",
        standingPlaces: currentCategory === nextCategory ? previous.standingPlaces : "",
        grossWeightKg: currentCategory === nextCategory ? previous.grossWeightKg : "",
        payloadKg: currentCategory === nextCategory ? previous.payloadKg : "",
        axles: currentCategory === nextCategory ? previous.axles : "",
        euroStandard: currentCategory === nextCategory ? previous.euroStandard : "",
        cabinType: currentCategory === nextCategory ? previous.cabinType : "",
        lengthMm: currentCategory === nextCategory ? previous.lengthMm : "",
        widthMm: currentCategory === nextCategory ? previous.widthMm : "",
        heightMm: currentCategory === nextCategory ? previous.heightMm : "",
        engineCc: nextCategory === "trailer" ? "" : previous.engineCc,
        powerHp: nextCategory === "trailer" ? "" : previous.powerHp,
        generation: CREATOR_CATEGORY_CONFIG[nextCategory].showGenerationVersion
          ? previous.generation
          : "",
        version: CREATOR_CATEGORY_CONFIG[nextCategory].showGenerationVersion
          ? previous.version
          : "",
        equipment: previous.equipment.filter((item) => allowedFeatures.has(item)),
      };
    });
    setStepError("");
    setSaveNotice("");
    setErrors({});
    setAccountSavedAt(null);
  }

  function toggleEquipment(item: string) {
    setValues((previous) => ({
      ...previous,
      equipment: previous.equipment.includes(item)
        ? previous.equipment.filter((feature) => feature !== item)
        : [...previous.equipment, item],
    }));
    setSaveNotice("");
    setAccountSavedAt(null);
  }

  function restoreLocalDraft() {
    if (!localDraftFound) return;
    setValues({ ...emptyCreatorValues(), ...localDraftFound.values });
    setUploadedMedia(localDraftFound.media || []);
    setServerListingId(localDraftFound.listingId);
    setStep(localDraftFound.step || 0);
    setMaxVisited(localDraftFound.maxVisited || 0);
    setProofEnabled(Boolean(localDraftFound.proofEnabled));
    setProofChoice(localDraftFound.proofChoice || "later");
    setLocalDraftFound(null);
  }

  function discardLocalDraft() {
    window.localStorage.removeItem(storageKey);
    setLocalDraftFound(null);
  }

  async function addFiles(files: FileList | null) {
    if (!files || uploading) return;
    const available = 16 - uploadedMedia.length;
    if (available <= 0) {
      setStepError("Możesz dodać maksymalnie 16 zdjęć.");
      return;
    }
    const rejected: string[] = [];
    const accepted = Array.from(files).slice(0, available).filter((file) => {
      if (!file.type.startsWith("image/")) {
        rejected.push(`${file.name} — zły format`);
        return false;
      }
      if (file.size > 12 * 1024 * 1024) {
        rejected.push(`${file.name} — ponad 12 MB`);
        return false;
      }
      return true;
    });
    if (!accepted.length) {
      setStepError(
        `Nie dodano plików: ${rejected.slice(0, 3).join(", ")}${rejected.length > 3 ? "…" : ""}.`,
      );
      return;
    }
    setStepError("");
    setDragging(false);
    const uploaded: UploadedMedia[] = [];
    try {
      for (let index = 0; index < accepted.length; index += 1) {
        setUploading(`Przesyłanie zdjęcia ${index + 1} z ${accepted.length}…`);
        const formData = new FormData();
        formData.append("file", accepted[index]);
        formData.append("purpose", "listing");
        const response = await fetch("/api/uploads", { method: "POST", body: formData });
        const data = (await response.json().catch(() => ({}))) as { id?: number; url?: string; error?: string };
        if (!response.ok || !data.id) throw new Error(data.error || MESSAGES.photoUploadFailed);
        uploaded.push({ id: data.id, url: data.url || `/api/media/${data.id}`, kind: "image" });
      }
      setUploadedMedia((previous) => [...previous, ...uploaded]);
      setAccountSavedAt(null);
      setSaveNotice("");
    } catch (error) {
      if (uploaded.length) setUploadedMedia((previous) => [...previous, ...uploaded]);
      setStepError(error instanceof Error ? error.message : MESSAGES.photoUploadFailed);
    } finally {
      setUploading("");
      if (rejected.length) {
        setStepError(
          `Dodano ${uploaded.length} ${pluralize(uploaded.length, "zdjęcie", "zdjęcia", "zdjęć")}. Odrzucono ${rejected.length}: ${rejected.slice(0, 3).join(", ")}${rejected.length > 3 ? "…" : ""}.`,
        );
      }
    }
  }

  function removeMedia(id: number) {
    setUploadedMedia((previous) => previous.filter((item) => item.id !== id));
    setAccountSavedAt(null);
  }

  function moveMedia(index: number, direction: number) {
    setUploadedMedia((previous) => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setAccountSavedAt(null);
  }

  function setMainMedia(index: number) {
    setUploadedMedia((previous) => {
      if (index <= 0) return previous;
      const next = [...previous];
      const [item] = next.splice(index, 1);
      return [item, ...next];
    });
    setAccountSavedAt(null);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    void addFiles(event.dataTransfer.files);
  }

  const persistDraft = useCallback(async (manual: boolean) => {
    if (savingAccountRef.current) return false;
    if (!canAccountSave) {
      if (manual) {
        setSaveNotice("Uzupełnij markę, model i rok, aby zapisać wersję roboczą na koncie. Pozostałe dane zapisują się lokalnie w tej przeglądarce.");
      }
      return false;
    }
    savingAccountRef.current = true;
    setAutosaveState("saving");
    setSaveNotice("");
    try {
      const payload = buildCreatorPayload(values, uploadedMedia.map((item) => item.id));
      payload.status = "draft";
      const result = await saveCreatorAction({ listingId: serverListingId, data: payload });
      if (result.error) {
        setAutosaveState("error");
        if (manual) setSaveNotice(result.error);
        return false;
      }
      setServerListingId(result.listingId);
      setAccountSavedAt(new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }));
      setAutosaveState("idle");
      if (manual) setSaveNotice("Wersja robocza została zapisana na koncie.");
      return true;
    } catch (error) {
      setAutosaveState("error");
      if (manual) setSaveNotice(error instanceof Error ? error.message : "Nie udało się zapisać wersji roboczej.");
      return false;
    } finally {
      savingAccountRef.current = false;
    }
  }, [canAccountSave, serverListingId, uploadedMedia, values]);

  useEffect(() => {
    if (!canAccountSave || published || pending || uploading) return;
    const timer = window.setTimeout(() => {
      void persistDraft(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [canAccountSave, persistDraft, published, pending, uploading]);

  useEffect(() => {
    if (published?.listingId && proofChoice === "now") {
      router.push(`/panel/proof/${published.listingId}`);
    }
  }, [published, proofChoice, router]);

  function scrollToStep() {
    window.requestAnimationFrame(() => {
      const target = mainRef.current;
      if (!target) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stickyHeader = document.querySelector<HTMLElement>(".creator-topbar");
      const offset = (stickyHeader?.getBoundingClientRect().height ?? 88) + 12;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - offset,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    });
  }

  function errorFieldId(message: string): string {
    if (message.includes("mark") || message.includes("model")) return "creator-brand";
    if (message.includes("rocznik") || message.includes("rok")) return "creator-year";
    if (message.includes("przebieg")) return "creator-mileage";
    if (message.includes("motogodzin")) return "creator-hours";
    if (message.includes("kraj")) return "creator-country";
    if (message.includes("opis")) return "creator-description";
    if (message.includes("cen")) return "creator-price";
    if (message.includes("miejscowość")) return "creator-city";
    return "";
  }

  function focusError(message: string) {
    window.requestAnimationFrame(() => {
      const alert = document.querySelector<HTMLElement>(".creator-alert.alert-error");
      alert?.scrollIntoView({ behavior: "smooth", block: "center" });
      const id = errorFieldId(message);
      const byId = id ? document.getElementById(id) : null;
      const chips = message.includes("paliwa") || message.includes("skrzynię") || message.includes("nadwozia") || message.includes("pojazdu");
      const target =
        byId ??
        (chips
          ? document.querySelector<HTMLElement>(".creator-field-block .creator-chips button")
          : message.includes("zdjęcie")
            ? document.querySelector<HTMLElement>(".creator-dropzone")
            : document.querySelector<HTMLElement>("#creator-brand"));
      target?.focus({ preventScroll: true });
      target?.setAttribute("aria-invalid", "true");
      target?.setAttribute("aria-describedby", "creator-step-error");
    });
  }

  function goNext() {
    const error = validateCreatorStep(values, step, photoCount);
    if (error) {
      setStepError(error);
      focusError(error);
      return;
    }
    const next = Math.min(step + 1, CREATOR_STEPS.length - 1);
    setStep(next);
    setMaxVisited((value) => Math.max(value, next));
    setStepError("");
    scrollToStep();
  }

  function goBack() {
    setStep((value) => Math.max(0, value - 1));
    setStepError("");
    scrollToStep();
  }

  function jumpTo(index: number) {
    if (index > maxVisited) return;
    setStep(index);
    setStepError("");
    scrollToStep();
  }

  function submit(status: "active" | "draft") {
    if (status === "draft") {
      void persistDraft(true);
      return;
    }
    if (savingAccountRef.current) {
      setSaveNotice("Trwa zapisywanie wersji roboczej. Spróbuj ponownie za chwilę.");
      return;
    }
    const invalid = firstInvalidCreatorStep(values, photoCount);
    if (invalid !== null) {
      const message = validateCreatorStep(values, invalid, photoCount);
      setStep(invalid);
      setStepError(message);
      focusError(message);
      return;
    }
    setErrors({});
    setStepError("");
    setSaveNotice("");
    startTransition(async () => {
      try {
        const payload = buildCreatorPayload(values, uploadedMedia.map((item) => item.id));
        payload.status = status;
        const result = await saveCreatorAction({ listingId: serverListingId, data: payload });
        if (result.error) {
          setErrors(result);
          setStepError(result.error);
          const target = creatorStepForFieldErrors(result.fieldErrors || {});
          if (target !== null) setStep(target);
          focusError(result.error);
        } else {
          window.localStorage.removeItem(storageKey);
          if (editing) {
            router.push("/panel/ogloszenia?zapisano=1");
            router.refresh();
            return;
          }
          setPublished({ listingId: result.listingId, slug: result.slug, status: result.status });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : MESSAGES.listingSaveFailed;
        setErrors({ error: message });
        setStepError(message);
      }
    });
  }

  function generateDescription() {
    if (!values.brand.trim() || !values.model.trim() || !values.year) {
      setStepError("Uzupełnij markę, model i rok, żeby przygotować szkic.");
      return;
    }
    if (values.description.trim() && !window.confirm("Zastąpić obecny opis nowym szkicem z danych?")) {
      return;
    }
    const pieces = [
      `${values.year} ${values.brand} ${values.model}${values.version ? `, wersja ${values.version}` : ""}.`,
      creatorConfig.showMileage && values.mileage
        ? `Przebieg: ${Number(values.mileage).toLocaleString("pl-PL")} km.`
        : "",
      creatorConfig.showOperatingHours && values.operatingHours
        ? `Motogodziny: ${Number(values.operatingHours).toLocaleString("pl-PL")} mth.`
        : "",
      creatorConfig.showFuel && values.fuel
        ? `Paliwo: ${categoryFuelTypes.find((item) => item.value === values.fuel)?.label || values.fuel}.`
        : "",
      creatorConfig.showTransmission && values.transmission
        ? `Skrzynia biegów: ${categoryTransmissions.find((item) => item.value === values.transmission)?.label || values.transmission}.`
        : "",
      creatorConfig.showEngine && values.powerHp ? `Moc: ${values.powerHp} KM.` : "",
      values.grossWeightKg ? `${creatorConfig.grossWeightLabel}: ${values.grossWeightKg} kg.` : "",
      values.payloadKg ? `${creatorConfig.payloadLabel}: ${values.payloadKg} kg.` : "",
      values.axles ? `Liczba osi: ${values.axles}.` : "",
      values.euroStandard ? `Norma Euro: ${values.euroStandard}.` : "",
      values.condition ? `${creatorConfig.conditionLabel}: ${VEHICLE_CONDITIONS.find((item) => item.value === values.condition)?.label || values.condition}.` : "",
      values.equipment.length ? `Wyposażenie: ${values.equipment.slice(0, 8).join(", ")}.` : "",
      "Zapraszam do kontaktu i oględzin.",
    ];
    update("description", pieces.filter(Boolean).join(" ").slice(0, 12_000));
    setDescriptionFromTemplate(true);
  }

  async function sharePublished() {
    if (!published?.slug) return;
    const url = `${window.location.origin}/samochody/${published.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${values.brand} ${values.model} — Brykado`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareNote("Link do ogłoszenia został skopiowany.");
    } catch {
      setShareNote("Nie udało się udostępnić. Możesz skopiować adres z paska przeglądarki.");
    }
  }

  if (published) {
    return (
      <div className="creator creator-v4 creator-success-page">
        <div className="creator-success-top">
          <Logo href="/" />
          <Link href="/panel/ogloszenia" className="creator-topbar-back">
            Moje ogłoszenia <ArrowRight size={13} />
          </Link>
        </div>
        <div className="creator-success-card">
          <span className="creator-success-icon"><Check size={23} /></span>
          <span className="creator-success-eyebrow">Publikacja zakończona</span>
          <h1>Twoje ogłoszenie jest już w Brykado.</h1>
          <p>Pojazd został opublikowany za 0 zł. Nie pobieramy prowizji od sprzedaży.</p>
          <div className="creator-success-listing">
            {previewImage ? (
              <img src={previewImage} alt={title} />
            ) : (
              <span className="creator-success-placeholder"><Camera size={24} /></span>
            )}
            <div>
              <span className="creator-success-status"><span /> {published.status === "active" ? "Aktywne" : "Opublikowane"}</span>
              <h2>{values.year} {values.brand} {values.model}</h2>
              <p>{[usageText, creatorConfig.showFuel ? fuelLabel : null, values.city].filter(Boolean).join(" · ")}</p>
              <strong>{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</strong>
              <div className="creator-preview-tags">
                {values.dealEnabled ? <span className="deal"><DealIcon size={10} /> Deal</span> : null}
                {proofEnabled ? <span className="proof"><ProofIcon size={10} /> Proof</span> : null}
                {values.swapEnabled ? <span className="swap"><SwapIcon size={10} /> Swap</span> : null}
              </div>
            </div>
          </div>
          <div className="creator-success-actions">
            <Link href={`/samochody/${published.slug}`} className="btn btn-primary">
              Zobacz ogłoszenie <ArrowRight size={15} />
            </Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline">Moje ogłoszenia</Link>
            <button type="button" className="btn btn-ghost" onClick={sharePublished}>
              <Share2 size={15} /> Udostępnij
            </button>
          </div>
          {shareNote ? <div className="creator-success-note">{shareNote}</div> : null}
          <div className="creator-success-proof">
            <img src="/brand/brykado-proof-logo.webp" alt="Brykado Proof" width={900} height={310} />
            <div>
              <strong>{proofChoice === "now" ? "Dokończ Brykado Proof" : "Dodaj Brykado Proof"}</strong>
              <p>Pokaż kupującym zdjęcia, filmy, dokumenty i znane wady. Dokumentacja jest opcjonalna.</p>
            </div>
            <Link href={`/panel/proof/${published.listingId}`} className="btn btn-outline">Uzupełnij Proof</Link>
          </div>
          <div className="creator-success-foot">
            <Link href="/panel">Wróć do panelu</Link>
            <a href="/wystaw">Dodaj kolejny pojazd</a>
          </div>
        </div>
      </div>
    );
  }

  const CurrentIcon = STEP_ICONS[step] ?? CarFront;
  const currentStep = editing
    ? {
        ...CREATOR_STEPS[step],
        ...(step === 0
          ? {
              title: "Dane pojazdu",
              description: "Zmień kategorię, markę lub model. Pozostałe dane są już zapisane.",
            }
          : {}),
        ...(step === CREATOR_STEPS.length - 1
          ? {
              rail: "Sprawdź i zapisz",
              title: "Sprawdź zmiany przed zapisem",
              description:
                "Zapis zachowa obecny status ogłoszenia. Publikacja i edycja są bezpłatne.",
            }
          : {}),
      }
    : CREATOR_STEPS[step];

  const previewCard = (
    <div className="creator-preview-card">
      <div className="creator-preview-head">
        <span>Podgląd na żywo</span>
        <span>{photoCount ? `${photoCount} ${photoWord}` : "Bez zdjęć"}</span>
      </div>
      <div className="creator-preview-media">
        {previewImage ? (
          <img src={previewImage} alt={title} />
        ) : (
          <span className="creator-preview-placeholder"><Camera size={24} /></span>
        )}
      </div>
      <div className="creator-preview-copy">
        <span className="creator-preview-kicker">{CATEGORY_LABEL[category]} · {values.year || "Rocznik"}{values.bodyType ? ` · ${categoryBodyTypes.find((item) => item.value === values.bodyType)?.label}` : ""}</span>
        <h3>{title}</h3>
        <p>{subtitle || (creatorConfig.showGenerationVersion ? "Wersja i szczegóły pojawią się tutaj" : "Dane techniczne pojazdu")}</p>
        <div className="creator-preview-meta">
          <span>{usageText}</span>
          {creatorConfig.showFuel && values.fuel ? <span>{fuelLabel}</span> : null}
          <span>{values.city || "Lokalizacja"}</span>
        </div>
        <strong className="creator-preview-price">{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</strong>
        <div className="creator-preview-tags">
          {isElectric ? <span className="electric"><Zap size={10} /> Elektryczny</span> : null}
          {values.dealEnabled ? <span className="deal"><DealIcon size={10} /> Deal</span> : null}
          {proofEnabled ? <span className="proof"><ProofIcon size={10} /> Proof</span> : null}
          {values.swapEnabled ? <span className="swap"><SwapIcon size={10} /> Swap</span> : null}
          {photoCount ? <span><Camera size={10} /> {photoCount}</span> : null}
        </div>
      </div>
      <div className="creator-preview-brand">
        <img src="/brand/brykado-logo-dark.webp" alt="Brykado.pl" width={900} height={310} />
        <span>Publikacja 0 zł</span>
      </div>
    </div>
  );

  return (
    <div className="creator creator-v4">
      <header className="creator-topbar">
        <div className="creator-topbar-inner">
          <div className="creator-topbar-left">
            <Logo href="/" />
            <Link href="/panel/ogloszenia" className="creator-topbar-back" aria-label="Wróć do panelu">
              <ArrowLeft size={15} /> <span>Panel</span>
            </Link>
          </div>
          <div className="creator-topbar-center">
            <span>{editing ? `Edycja · krok ${step + 1} z ${CREATOR_STEPS.length}` : `Krok ${step + 1} z ${CREATOR_STEPS.length} · ${progress}%`}</span>
            <strong>{currentStep.short}</strong>
          </div>
          <div className="creator-topbar-right">
            {editing && initial?.slug && initial.status === "active" ? (
              <a
                className="creator-preview-button creator-topbar-public"
                href={`/samochody/${initial.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={15} /> <span>Ogłoszenie</span>
              </a>
            ) : null}
            <span className="creator-save-state"><span className="creator-save-dot" />{saveLabel}</span>
            <button
              ref={previewTriggerRef}
              type="button"
              className="creator-preview-button"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={16} /> <span>Podgląd</span>
            </button>
            <Link href="/panel" className="creator-close" aria-label="Zamknij kreator" title="Zamknij kreator">
              <X size={19} />
            </Link>
          </div>
        </div>
        <nav className="creator-progress" aria-label="Etapy kreatora">
          {CREATOR_STEPS.map((item, index) => {
            const StepIcon = STEP_ICONS[index] ?? CarFront;
            const done = isStepComplete(index);
            return (
              <button
                key={item.short}
                type="button"
                className={`${index === step ? "active" : ""}${done ? " done" : ""}`}
                disabled={index > maxVisited}
                onClick={() => jumpTo(index)}
                aria-current={index === step ? "step" : undefined}
                aria-label={`${item.short} — ${item.rail}`}
                title={item.rail}
              >
                <span className="creator-progress-bar"><span /></span>
                <span className="creator-progress-icon"><StepIcon size={16} /></span>
                <span className="creator-progress-label"><strong>{done ? <Check size={11} /> : index + 1}</strong>{item.short}</span>
              </button>
            );
          })}
        </nav>
        <span className="creator-progress-more" aria-hidden="true">przewiń kroki →</span>
      </header>

      {localDraftFound ? (
        <div className="creator-recovery">
          <div>
            <strong>Znaleziono zapisaną wersję roboczą.</strong>
            <span>Możesz ją przywrócić i kontynuować od miejsca, w którym przerwałeś.</span>
          </div>
          <div className="creator-recovery-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={discardLocalDraft}>Odrzuć</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={restoreLocalDraft}>Przywróć</button>
          </div>
        </div>
      ) : null}

      <div className="creator-layout">
        <section className="creator-main" ref={mainRef}>
          <div className="creator-card">
            <div className="creator-card-head">
              <span className="creator-card-icon"><CurrentIcon size={19} /></span>
              <div>
                <span className="creator-step-label">Krok {step + 1} z {CREATOR_STEPS.length}</span>
                <h2>{currentStep.title}</h2>
                <p>{currentStep.description}</p>
              </div>
            </div>

            <div className="pv2-mobile-summary">
              {previewImage ? (
                <img src={previewImage} alt={title} />
              ) : (
                <span className="pv2-mobile-summary-ph"><Camera size={18} /></span>
              )}
              <div>
                <strong>{title}</strong>
                <span>{[usageText, values.city || "Lokalizacja"].filter(Boolean).join(" · ")}</span>
                <small>{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</small>
              </div>
            </div>

            {saveNotice ? <div className="alert alert-success creator-alert">{saveNotice}</div> : null}
            {stepError ? <div id="creator-step-error" className="alert alert-error creator-alert" role="alert" aria-live="assertive">{stepError}</div> : null}
            {errors.error && errors.error !== stepError ? <div className="alert alert-error creator-alert">{errors.error}</div> : null}

            <div className="creator-card-body">
              {step === 0 ? (
                <div className="creator-step">
                  <div className="creator-category">
                    <div className="creator-category-head">
                      <div>
                        <strong>Kategoria pojazdu</strong>
                        <span>Wybierz kategorię. Katalog obejmuje osobowe, dostawcze, motocykle, ciężarowe, autobusy, przyczepy, maszyny rolnicze i budowlane.</span>
                      </div>
                    </div>
                    <div className="creator-category-options">
                      {VEHICLE_CATEGORIES.map((item) => {
                        return (
                          <button
                            key={item.value}
                            type="button"
                            className={category === item.value ? "active" : ""}
                            aria-pressed={category === item.value}
                            onClick={() => requestCategory(item.value)}
                          >
                            <span className="creator-category-icon"><VehicleTypeIcon category={item.value as VehicleCategory} /></span>
                            <span className="creator-category-copy">
                              <strong>{item.label}</strong>
                              <small>{CATEGORY_HINTS[item.value as VehicleCategory]}</small>
                            </span>
                            {category === item.value ? <span className="creator-category-check"><Check size={13} /></span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="creator-form-grid">
                    <SearchableSelect
                      id="creator-brand"
                      label="Marka *"
                      value={values.brand}
                      onChange={updateBrand}
                      required
                      options={brands
                        .filter((brand) => brand.category === category)
                        .map((brand) => ({ value: brand.name, label: brand.name }))}
                      placeholder="Zacznij pisać nazwę marki"
                      error={fieldError("brand")}
                    />
                    <SearchableSelect
                      id="creator-model"
                      label="Model *"
                      value={values.model}
                      onChange={updateModel}
                      loading={modelsLoading}
                      required
                      options={modelSuggestions.map((model) => ({ value: model.name, label: model.name }))}
                      placeholder={values.brand ? "Wybierz model" : "Najpierw wybierz markę"}
                      disabled={!values.brand}
                      error={fieldError("model")}
                    />
                    {creatorConfig.showGenerationVersion ? (
                      <>
                        <div className="field">
                          <label htmlFor="creator-generation">Generacja</label>
                          <input
                            id="creator-generation"
                            className="input"
                            value={values.generation}
                            onChange={(event) => update("generation", event.target.value)}
                            placeholder={creatorConfig.generationPlaceholder}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="creator-version">Wersja</label>
                          <input
                            id="creator-version"
                            className="input"
                            value={values.version}
                            onChange={(event) => update("version", event.target.value)}
                            placeholder={creatorConfig.versionPlaceholder}
                          />
                        </div>
                      </>
                    ) : null}
                    <div className="field">
                      <label htmlFor="creator-year">Rok produkcji *</label>
                      <input
                        id="creator-year"
                        type="number"
                        required
                        min="1900"
                        max={new Date().getFullYear() + 1}
                        className="input"
                        value={values.year}
                        onChange={(event) => update("year", event.target.value)}
                        placeholder="np. 2020"
                        aria-invalid={Boolean(fieldError("year"))}
                        aria-describedby={fieldError("year") ? "creator-year-error" : undefined}
                      />
                      {fieldError("year") ? <span className="creator-field-error" id="creator-year-error">{fieldError("year")}</span> : null}
                    </div>
                  </div>
                  <div className="creator-tip">
                    <Info size={16} />
                    <span>{creatorConfig.identityHint}</span>
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="creator-step">
                  <div className="creator-section-head">
                    <h2>{creatorConfig.technicalTitle}</h2>
                    <p>{creatorConfig.technicalDescription}</p>
                  </div>
                  <div className="creator-form-grid">
                    {creatorConfig.showMileage ? (
                      <div className="field">
                        <label htmlFor="creator-mileage">{creatorConfig.mileageLabel}</label>
                        <input id="creator-mileage" type="number" min="0" required className="input" value={values.mileage} onChange={(event) => update("mileage", event.target.value)} placeholder="np. 120000" />
                        <span className="field-hint">{formattedMileage}</span>
                      </div>
                    ) : null}
                    {creatorConfig.showOperatingHours ? (
                      <div className="field">
                        <label htmlFor="creator-hours">Motogodziny *</label>
                        <input id="creator-hours" type="number" min="0" className="input" value={values.operatingHours} onChange={(event) => update("operatingHours", event.target.value)} placeholder="np. 4500" />
                        <span className="field-hint">{usageText}</span>
                      </div>
                    ) : null}
                    {creatorConfig.showEngine ? (
                      <>
                        <div className="field">
                          <label htmlFor="creator-power">Moc (KM)</label>
                          <input id="creator-power" type="number" min="0" className="input" value={values.powerHp} onChange={(event) => update("powerHp", event.target.value)} placeholder="np. 190" />
                        </div>
                        <div className="field">
                          <label htmlFor="creator-engine">Pojemność (cm³)</label>
                          <input id="creator-engine" type="number" min="0" className="input" value={values.engineCc} onChange={(event) => update("engineCc", event.target.value)} placeholder={creatorConfig.enginePlaceholder} />
                        </div>
                      </>
                    ) : null}
                    <div className="field">
                      <label htmlFor="creator-color">Kolor</label>
                      <select id="creator-color" className="select" value={values.color} onChange={(event) => update("color", event.target.value)}>
                        <option value="">Wybierz kolor</option>
                        {COLORS.map((color) => <option key={color} value={color}>{color}</option>)}
                      </select>
                    </div>
                  </div>
                  {creatorConfig.showGrossWeight || creatorConfig.showPayload || creatorConfig.showAxles || creatorConfig.showEuroStandard || creatorConfig.showCabinType || creatorConfig.showStandingPlaces || creatorConfig.showDimensions ? (
                    <div className="creator-form-grid">
                      {creatorConfig.showGrossWeight ? (
                        <div className="field">
                          <label htmlFor="creator-gross-weight">{creatorConfig.grossWeightLabel}</label>
                          <input id="creator-gross-weight" type="number" min="0" className="input" value={values.grossWeightKg} onChange={(event) => update("grossWeightKg", event.target.value)} placeholder={creatorConfig.grossWeightPlaceholder} />
                        </div>
                      ) : null}
                      {creatorConfig.showPayload ? (
                        <div className="field">
                          <label htmlFor="creator-payload">{creatorConfig.payloadLabel}</label>
                          <input id="creator-payload" type="number" min="0" className="input" value={values.payloadKg} onChange={(event) => update("payloadKg", event.target.value)} placeholder={creatorConfig.payloadPlaceholder} />
                        </div>
                      ) : null}
                      {creatorConfig.showAxles ? (
                        <div className="field">
                          <label htmlFor="creator-axles">Liczba osi</label>
                          <input id="creator-axles" type="number" min="0" max="20" className="input" value={values.axles} onChange={(event) => update("axles", event.target.value)} placeholder="np. 2" />
                        </div>
                      ) : null}
                      {creatorConfig.showEuroStandard ? (
                        <div className="field">
                          <label htmlFor="creator-euro">Norma Euro</label>
                          <select id="creator-euro" className="select" value={values.euroStandard} onChange={(event) => update("euroStandard", event.target.value)}>
                            <option value="">Wybierz</option>
                            {EURO_STANDARDS.map((value) => <option key={value} value={value}>{value}</option>)}
                          </select>
                        </div>
                      ) : null}
                      {creatorConfig.showCabinType ? (
                        <div className="field">
                          <label htmlFor="creator-cabin">Kabina</label>
                          <select id="creator-cabin" className="select" value={values.cabinType} onChange={(event) => update("cabinType", event.target.value)}>
                            <option value="">Wybierz</option>
                            {CABIN_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                          </select>
                        </div>
                      ) : null}
                      {creatorConfig.showStandingPlaces ? (
                        <div className="field">
                          <label htmlFor="creator-standing">Miejsca stojące</label>
                          <input id="creator-standing" type="number" min="0" max="300" className="input" value={values.standingPlaces} onChange={(event) => update("standingPlaces", event.target.value)} placeholder="np. 40" />
                        </div>
                      ) : null}
                      {creatorConfig.showDimensions ? (
                        <>
                          <div className="field">
                            <label htmlFor="creator-length">Długość (mm)</label>
                            <input id="creator-length" type="number" min="0" className="input" value={values.lengthMm} onChange={(event) => update("lengthMm", event.target.value)} placeholder="np. 7200" />
                          </div>
                          <div className="field">
                            <label htmlFor="creator-width">Szerokość (mm)</label>
                            <input id="creator-width" type="number" min="0" className="input" value={values.widthMm} onChange={(event) => update("widthMm", event.target.value)} placeholder="np. 2550" />
                          </div>
                          <div className="field">
                            <label htmlFor="creator-height">Wysokość (mm)</label>
                            <input id="creator-height" type="number" min="0" className="input" value={values.heightMm} onChange={(event) => update("heightMm", event.target.value)} placeholder="np. 3000" />
                          </div>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                  {creatorConfig.showFuel || creatorConfig.showTransmission ? (
                    <>
                      {creatorConfig.showFuel ? (
                        <div className="creator-field-block">
                          <label>Paliwo *</label>
                          <ChoiceChips options={categoryFuelTypes} value={values.fuel} onChange={(value) => update("fuel", value)} label="Paliwo" />
                        </div>
                      ) : null}
                      {creatorConfig.showTransmission ? (
                        <div className="creator-field-block">
                          <label>Skrzynia biegów *</label>
                          <ChoiceChips options={categoryTransmissions} value={values.transmission} onChange={(value) => update("transmission", value)} label="Skrzynia biegów" />
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="creator-tip">
                      <Info size={16} />
                      <span>Przyczepy nie mają silnika ani skrzyni biegów, więc paliwo i napęd nie są wymagane.</span>
                    </div>
                  )}
                  <div className="creator-field-block">
                    <label>{creatorConfig.bodyLabel} *</label>
                    <ChoiceChips options={categoryBodyTypes} value={values.bodyType} onChange={(value) => update("bodyType", value)} label={creatorConfig.bodyLabel} />
                  </div>
                  {creatorConfig.showDrive ? (
                    <div className="creator-field-block">
                      <label>Typ napędu</label>
                      <ChoiceChips options={categoryDriveTypes} value={values.drive} onChange={(value) => update("drive", value)} label="Typ napędu" />
                    </div>
                  ) : null}
                  {creatorConfig.showDoors || creatorConfig.showSeats ? (
                    <div className="creator-form-grid creator-form-grid-3">
                      {creatorConfig.showDoors ? (
                        <div className="field">
                          <label htmlFor="creator-doors">Liczba drzwi</label>
                          <select id="creator-doors" className="select" value={values.doors} onChange={(event) => update("doors", event.target.value)}>
                            <option value="">Wybierz</option>
                            {[2, 3, 4, 5, 6].map((value) => <option key={value} value={value}>{value}</option>)}
                          </select>
                        </div>
                      ) : null}
                      {creatorConfig.showSeats ? (
                        <div className="field">
                          <label htmlFor="creator-seats">Liczba miejsc siedzących</label>
                          <input id="creator-seats" type="number" min="0" max="200" className="input" value={values.seats} onChange={(event) => update("seats", event.target.value)} placeholder="np. 5" />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="creator-tip"><Info size={16} /><span>Dane techniczne podaj zgodnie z dokumentami. Dzięki nim pojazd trafi do właściwych filtrów.</span></div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="creator-step">
                  <div className="creator-section-head">
                    <h2>Stan i historia</h2>
                    <p>Powiedz kupującemu to, co wiesz. Nie musisz deklarować niepewnych informacji.</p>
                  </div>
                  <div className="creator-form-grid">
                    <div className="field">
                      <label htmlFor="creator-country">Kraj pochodzenia *</label>
                      <select id="creator-country" className="select" value={values.countryOrigin} onChange={(event) => update("countryOrigin", event.target.value)}>
                        <option value="">Wybierz</option>
                        {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="creator-registration">Pierwsza rejestracja</label>
                      <input id="creator-registration" type="month" className="input" value={values.firstRegistration} onChange={(event) => update("firstRegistration", event.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="creator-vin">{creatorConfig.vinLabel}</label>
                      <input
                        id="creator-vin"
                        className="input"
                        maxLength={creatorConfig.vinMaxLength}
                        autoComplete="off"
                        spellCheck={false}
                        value={values.vin}
                        onChange={(event) => update("vin", event.target.value.toUpperCase())}
                        placeholder={creatorConfig.vinPlaceholder}
                        aria-invalid={Boolean(fieldError("vin"))}
                        aria-describedby={fieldError("vin") ? "creator-vin-error" : undefined}
                      />
                      {fieldError("vin") ? (
                        <span className="creator-field-error" id="creator-vin-error">{fieldError("vin")}</span>
                      ) : (
                        <span className="field-hint">
                          {values.vin.length}/{creatorConfig.vinMaxLength} znaków. {creatorConfig.vinHint}
                        </span>
                      )}
                    </div>
                    <div className="field">
                      <label htmlFor="creator-vat">Faktura VAT</label>
                      <select id="creator-vat" className="select" value={values.vatInvoice} onChange={(event) => update("vatInvoice", event.target.value)}>
                        <option value="">Brak / nie dotyczy</option>
                        <option value="VAT 23%">VAT 23%</option>
                        <option value="VAT marża">VAT marża</option>
                        <option value="Brak">Brak</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="creator-accident">Bezwypadkowy według deklaracji</label>
                      <select id="creator-accident" className="select" value={values.accidentFreeDeclared} onChange={(event) => update("accidentFreeDeclared", event.target.value)}>
                        <option value="">Nie podano</option>
                        <option value="1">Tak, deklaruję</option>
                        <option value="0">Nie / pojazd po zdarzeniu</option>
                      </select>
                    </div>
                  </div>
                  <div className="creator-field-block">
                    <label>{creatorConfig.conditionLabel} *</label>
                    <ChoiceChips options={VEHICLE_CONDITIONS} value={values.condition} onChange={(value) => update("condition", value)} label="Stan pojazdu" />
                  </div>
                  <div className="creator-field-block">
                    <label>Historia serwisowa</label>
                    <ChoiceChips options={SERVICE_HISTORY} value={values.serviceHistory} onChange={(value) => update("serviceHistory", value)} label="Historia serwisowa" />
                  </div>
                  <div className="creator-check-row">
                    <label className="checkbox-label"><input type="checkbox" checked={values.registeredInPl} onChange={(event) => update("registeredInPl", event.target.checked)} /><span>Zarejestrowany w Polsce</span></label>
                    <label className="checkbox-label"><input type="checkbox" checked={values.financingAvailable} onChange={(event) => update("financingAvailable", event.target.checked)} /><span>Możliwość finansowania</span></label>
                    <span className="creator-business-note">{hasBusiness ? "Konto sprzedawcy profesjonalnego" : "Konto prywatne"}</span>
                  </div>
                  <div className="creator-equipment">
                    <div className="creator-equipment-head">
                      <div><strong>Wyposażenie</strong><span>Zaznacz tylko to, co naprawdę ma pojazd.</span></div>
                      <span className="creator-count">Wybrano: {values.equipment.length}</span>
                    </div>
                    <input
                      className="input creator-equipment-search"
                      value={equipmentQuery}
                      onChange={(event) => setEquipmentQuery(event.target.value)}
                      placeholder="Szukaj wyposażenia, np. kamera, LED, hak"
                      aria-label="Szukaj wyposażenia"
                    />
                    {filteredEquipmentGroups.length ? filteredEquipmentGroups.map((group) => {
                      const selectedCount = group.items.filter((item) => values.equipment.includes(item)).length;
                      return (
                        <details key={group.group} className="creator-equipment-group">
                          <summary><span>{group.group}</span><small>{selectedCount ? `Wybrano: ${selectedCount}` : "Rozwiń"}</small></summary>
                          <div className="creator-equipment-items">
                            {group.items.map((item) => (
                              <label key={item} className="checkbox-label"><input type="checkbox" checked={values.equipment.includes(item)} onChange={() => toggleEquipment(item)} /><span>{item}</span></label>
                            ))}
                          </div>
                        </details>
                      );
                    }) : (
                      <div className="creator-empty-inline">Brak elementów pasujących do „{equipmentQuery}”.</div>
                    )}
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="creator-step">
                  <div className="creator-photo-head">
                    <div><strong>Zdjęcia</strong><span>Pierwsze zdjęcie będzie głównym w katalogu.</span></div>
                    <span className="creator-count">{photoCount} / 16</span>
                  </div>
                  <input ref={fileInputRef} type="file" accept={ACCEPTED_IMAGE_MIME} multiple hidden onChange={(event) => { void addFiles(event.target.files); event.target.value = ""; }} />
                  <button type="button" className={`creator-dropzone${dragging ? " is-dragging" : ""}`} disabled={Boolean(uploading)} onClick={() => fileInputRef.current?.click()} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
                    {uploading ? <Loader2 size={22} className="spin" /> : <span className="creator-dropzone-icon"><UploadCloud size={22} /></span>}
                    <strong>{uploading || (dragging ? "Upuść zdjęcia tutaj" : "Przeciągnij zdjęcia lub wybierz z dysku")}</strong>
                    <span>JPG, PNG, WebP, AVIF · maks. 12 MB · do 16 zdjęć</span>
                    {!uploading ? <span className="btn btn-outline btn-sm">Wybierz pliki</span> : null}
                  </button>
                  {photoCount ? (
                    <div className="creator-photo-grid">
                      {uploadedMedia.map((item, index) => (
                        <div className="creator-photo" key={item.id}>
                          <img src={item.url} alt={`${title} — zdjęcie ${index + 1}`} />
                          {index === 0 ? <span className="creator-photo-main"><Star size={10} /> Główne</span> : <span className="creator-photo-index">{index + 1}</span>}
                          <button type="button" className="creator-photo-remove" onClick={() => removeMedia(item.id)} aria-label="Usuń zdjęcie"><Trash2 size={13} /></button>
                          <div className="creator-photo-move">
                            <button type="button" onClick={() => moveMedia(index, -1)} disabled={index === 0} aria-label="Przesuń wcześniej"><ChevronLeft size={12} /></button>
                            <button type="button" onClick={() => setMainMedia(index)} disabled={index === 0} aria-label="Ustaw jako główne" title="Ustaw jako główne"><Star size={12} /></button>
                            <button type="button" onClick={() => moveMedia(index, 1)} disabled={index === uploadedMedia.length - 1} aria-label="Przesuń później"><ChevronRight size={12} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className="creator-divider" />
                  <div className="creator-description">
                    <div className="creator-description-head">
                      <div>
                        <strong>Opis ogłoszenia *</strong>
                        <span>Napisz, co warto wiedzieć o pojeździe. Minimum 30 znaków.</span>
                      </div>
                      <button type="button" className="creator-ai-button" onClick={generateDescription}>
                        <PenLine size={13} /> Przygotuj szkic z danych
                      </button>
                    </div>
                    <textarea
                      id="creator-description"
                      className="input creator-textarea"
                      value={values.description}
                      onChange={(event) => update("description", event.target.value)}
                      maxLength={12000}
                      required
                      placeholder={creatorConfig.descriptionPlaceholder}
                      aria-invalid={Boolean(fieldError("description"))}
                      aria-describedby={fieldError("description") ? "creator-description-error" : "creator-description-hint"}
                    />
                    {fieldError("description") ? <span className="creator-field-error" id="creator-description-error">{fieldError("description")}</span> : null}
                    <div className="creator-description-foot" id="creator-description-hint">
                      <span>
                        {values.description.length} znaków
                        {values.description.length < 30 ? ` · jeszcze ${30 - values.description.length} do minimum` : ""}
                      </span>
                      <span>
                        {descriptionFromTemplate
                          ? "Szkic z podanych danych — sprawdź i popraw przed publikacją."
                          : "Opis widzą kupujący. Minimum 30 znaków."}
                      </span>
                    </div>
                  </div>
                  <div className="creator-tip">
                    <Info size={16} />
                    <span>Dobre zdjęcia w ciągu dnia i rzeczowy opis zwiększają szansę na kontakt kupującego.</span>
                  </div>
                </div>
              ) : null}

              {step === 4 ? (
                <div className="creator-step">
                  <div className="creator-form-grid">
                    <div className="field">
                      <label htmlFor="creator-price">Cena ofertowa *</label>
                      <div className="input-group">
                        <input
                          id="creator-price"
                          type="number"
                          required
                          min="0"
                          className="input"
                          value={values.price}
                          onChange={(event) => update("price", event.target.value)}
                          placeholder="np. 89000"
                          aria-invalid={Boolean(fieldError("price"))}
                          aria-describedby={fieldError("price") ? "creator-price-error" : undefined}
                        />
                        <span className="input-suffix">zł</span>
                      </div>
                      {fieldError("price") ? <span className="creator-field-error" id="creator-price-error">{fieldError("price")}</span> : null}
                      {values.price ? <span className="field-hint">{formatPrice(Number(values.price))}</span> : null}
                    </div>
                    <SearchableSelect
                      id="creator-city"
                      label="Miejscowość *"
                      value={values.city}
                      onChange={(value) => update("city", value)}
                      required
                      options={Object.keys(POLISH_CITIES).map((city) => ({ value: city, label: city }))}
                      placeholder="Zacznij pisać nazwę miasta"
                      error={fieldError("city")}
                    />
                  </div>
                  <div className="creator-tip">
                    <MapPin size={16} />
                    <span>Miejscowość widzą kupujący w katalogu i filtrach. Dokładny adres nie jest publikowany.</span>
                  </div>
                  <div className="creator-free-note">
                    <CircleDollarSign size={16} />
                    <div>
                      <strong>Publikacja kosztuje 0 zł.</strong>
                      <span>Brykado nie pobiera prowizji od sprzedaży ani opłat za dodanie ogłoszenia.</span>
                    </div>
                  </div>
                  <div className="creator-contact-note">
                    <Info size={16} />
                    <div>
                      <strong>Kontakt ze sprzedającym</strong>
                      <span>{hasPhone ? "Kupujący zobaczą numer telefonu z Twojego profilu." : "Nie masz jeszcze numeru telefonu w profilu — dodaj go, aby kupujący mogli zadzwonić."}</span>
                      <Link href="/panel/ustawienia?tab=profil">Zmień dane kontaktu</Link>
                    </div>
                  </div>
                </div>
              ) : null}

              {step === 5 ? (
                <div className="creator-step creator-step-features">
                  <div className="creator-feature creator-feature-deal">
                    <div className="creator-feature-head">
                      <div className="creator-feature-brand">
                        <span className="creator-feature-icon"><DealIcon size={17} /></span>
                        <div>
                          <h3>Brykado Deal</h3>
                          <span className="creator-optional">Opcjonalne</span>
                        </div>
                      </div>
                      <label className="creator-switch">
                        <input type="checkbox" checked={values.dealEnabled} onChange={(event) => update("dealEnabled", event.target.checked)} aria-label="Włącz Brykado Deal" />
                        <span className="switch-track" />
                      </label>
                    </div>
                    <p>Kupujący może zaproponować cenę, a Ty decydujesz, czy ją przyjąć. Bez zobowiązań.</p>
                    {values.dealEnabled ? (
                      <div className="creator-feature-settings">
                        <div className="field">
                          <label htmlFor="creator-deal-min">Minimalna propozycja (zł)</label>
                          <input id="creator-deal-min" type="number" min="0" className="input" value={values.dealMinPrice} onChange={(event) => update("dealMinPrice", event.target.value)} placeholder="np. 82000" />
                          <span className="field-hint">Propozycje poniżej tej kwoty nie będą przyjmowane.</span>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="creator-feature creator-feature-swap">
                    <div className="creator-feature-head">
                      <div className="creator-feature-brand">
                        <span className="creator-feature-icon"><SwapIcon size={17} /></span>
                        <div>
                          <h3>Brykado Swap</h3>
                          <span className="creator-optional">Opcjonalne</span>
                        </div>
                      </div>
                      <label className="creator-switch">
                        <input type="checkbox" checked={values.swapEnabled} onChange={(event) => update("swapEnabled", event.target.checked)} aria-label="Włącz Brykado Swap" />
                        <span className="switch-track" />
                      </label>
                    </div>
                    <p>Przyjmij inny pojazd w rozliczeniu. Możesz określić, co Cię interesuje i jaka dopłata wchodzi w grę.</p>
                    {values.swapEnabled ? (
                      <div className="creator-swap-options">
                        <label className="checkbox-label">
                          <input type="checkbox" checked={values.swapOpenToAny} onChange={(event) => update("swapOpenToAny", event.target.checked)} />
                          <span>Rozważę każdą ciekawą propozycję</span>
                        </label>
                        <div className="creator-form-grid">
                          <div className="field">
                            <label htmlFor="creator-swap-brands">Interesujące marki</label>
                            <input id="creator-swap-brands" className="input" value={values.swapBrands} onChange={(event) => update("swapBrands", event.target.value)} placeholder={creatorConfig.swapBrandsPlaceholder} />
                            <span className="field-hint">Oddziel przecinkami.</span>
                          </div>
                          <div className="field">
                            <label htmlFor="creator-swap-models">Interesujące modele</label>
                            <input id="creator-swap-models" className="input" value={values.swapModels} onChange={(event) => update("swapModels", event.target.value)} placeholder={creatorConfig.swapModelsPlaceholder} />
                            <span className="field-hint">Oddziel przecinkami.</span>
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
                        <details className="creator-advanced">
                          <summary>Szczegóły wymiany i dopłaty</summary>
                          <div className="creator-form-grid creator-form-grid-3">
                            <div className="field">
                              <label htmlFor="creator-swap-year-min">Rok od</label>
                              <input id="creator-swap-year-min" type="number" min="1900" className="input" value={values.swapYearMin} onChange={(event) => update("swapYearMin", event.target.value)} placeholder="np. 2015" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-year-max">Rok do</label>
                              <input id="creator-swap-year-max" type="number" min="1900" className="input" value={values.swapYearMax} onChange={(event) => update("swapYearMax", event.target.value)} placeholder="np. 2022" />
                            </div>
                            {creatorConfig.showMileage ? (
                              <div className="field">
                                <label htmlFor="creator-swap-mileage">Maks. przebieg (km)</label>
                                <input id="creator-swap-mileage" type="number" min="0" className="input" value={values.swapMaxMileage} onChange={(event) => update("swapMaxMileage", event.target.value)} placeholder="np. 180000" />
                              </div>
                            ) : null}
                            <div className="field">
                              <label htmlFor="creator-swap-target-min">Wartość od (zł)</label>
                              <input id="creator-swap-target-min" type="number" min="0" className="input" value={values.swapTargetMin} onChange={(event) => update("swapTargetMin", event.target.value)} placeholder="np. 60000" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-target-max">Wartość do (zł)</label>
                              <input id="creator-swap-target-max" type="number" min="0" className="input" value={values.swapTargetMax} onChange={(event) => update("swapTargetMax", event.target.value)} placeholder="np. 110000" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-city">Miejscowość wymiany</label>
                              <input id="creator-swap-city" className="input" value={values.swapCity} onChange={(event) => update("swapCity", event.target.value)} placeholder="np. Warszawa" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-distance">Maks. odległość (km)</label>
                              <input id="creator-swap-distance" type="number" min="0" max="3000" className="input" value={values.swapDistance} onChange={(event) => update("swapDistance", event.target.value)} placeholder="np. 200" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-cash-add">Dopłata ode mnie (zł)</label>
                              <input id="creator-swap-cash-add" type="number" min="0" className="input" value={values.swapCashAddMax} onChange={(event) => update("swapCashAddMax", event.target.value)} placeholder="np. 10000" />
                            </div>
                            <div className="field">
                              <label htmlFor="creator-swap-cash-accept">Dopłata od kupującego (zł)</label>
                              <input id="creator-swap-cash-accept" type="number" min="0" className="input" value={values.swapCashAcceptMax} onChange={(event) => update("swapCashAcceptMax", event.target.value)} placeholder="np. 15000" />
                            </div>
                          </div>
                        </details>
                        <span className="creator-feature-hint">Wszystkie warunki wymiany są opcjonalne — możesz je uzupełnić później.</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="creator-feature creator-feature-proof">
                    <div className="creator-feature-head">
                      <div className="creator-feature-brand">
                        <span className="creator-feature-icon"><ProofIcon size={17} /></span>
                        <div>
                          <h3>Brykado Proof</h3>
                          <span className="creator-optional">Opcjonalne</span>
                        </div>
                      </div>
                      <label className="creator-switch">
                        <input type="checkbox" checked={proofEnabled} onChange={(event) => setProofEnabled(event.target.checked)} aria-label="Włącz Brykado Proof" />
                        <span className="switch-track" />
                      </label>
                    </div>
                    <p>Dokumentacja pojazdu: zdjęcia, filmy, dokumenty i znane wady. Buduje zaufanie kupujących.</p>
                    {proofEnabled ? (
                      <div className="creator-proof-choices">
                        <label className={proofChoice === "now" ? "active" : ""}>
                          <input type="radio" name="creator-proof-choice" checked={proofChoice === "now"} onChange={() => setProofChoice("now")} />
                          <span>
                            <strong>Uzupełnię Proof teraz</strong>
                            <small>Po publikacji przejdziesz od razu do dodawania dokumentacji.</small>
                          </span>
                        </label>
                        <label className={proofChoice === "later" ? "active" : ""}>
                          <input type="radio" name="creator-proof-choice" checked={proofChoice === "later"} onChange={() => setProofChoice("later")} />
                          <span>
                            <strong>Zrobię to później</strong>
                            <small>Ogłoszenie opublikuje się teraz, a Proof uzupełnisz z panelu.</small>
                          </span>
                        </label>
                      </div>
                    ) : null}
                  </div>

                  <div className="creator-tip">
                    <Info size={16} />
                    <span>Funkcje Brykado są darmowe i opcjonalne. Możesz je wyłączyć w każdej chwili z panelu.</span>
                  </div>
                </div>
              ) : null}

              {step === 6 ? (
                <div className="creator-summary-step">
                  <div className="creator-summary-hero">
                    {previewImage ? (
                      <img src={previewImage} alt={title} />
                    ) : (
                      <span className="creator-summary-placeholder"><Camera size={22} /></span>
                    )}
                    <div>
                      <span className="creator-preview-kicker">
                        {CATEGORY_LABEL[category]} · {values.year || "Rocznik"}
                        {values.bodyType ? ` · ${categoryBodyTypes.find((item) => item.value === values.bodyType)?.label}` : ""}
                      </span>
                      <h3>{title}</h3>
                      <p>{[usageText, creatorConfig.showFuel ? fuelLabel : null, values.city || "Lokalizacja"].filter(Boolean).join(" · ")}</p>
                      <strong>{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</strong>
                    </div>
                  </div>
                  <div className="creator-summary-grid">
                    <div>
                      <span>Pojazd</span>
                      <strong>{values.brand} {values.model}</strong>
                      <small>{[values.year, values.generation, values.version].filter(Boolean).join(" · ") || "Uzupełnij szczegóły"}</small>
                      <button type="button" onClick={() => jumpTo(0)}>Popraw</button>
                    </div>
                    <div>
                      <span>Dane techniczne</span>
                      <strong>{[creatorConfig.showFuel ? fuelLabel : null, creatorConfig.showTransmission ? transmissionLabel : null].filter(Boolean).join(" · ") || "Uzupełnij dane"}</strong>
                      <small>{[values.powerHp ? `${values.powerHp} KM` : null, values.engineCc ? `${values.engineCc} cm³` : null, values.color].filter(Boolean).join(" · ") || "Moc, pojemność i kolor"}</small>
                      <button type="button" onClick={() => jumpTo(1)}>Popraw</button>
                    </div>
                    <div>
                      <span>Stan i historia</span>
                      <strong>{conditionLabel}</strong>
                      <small>{[serviceLabel, values.countryOrigin].filter(Boolean).join(" · ")}</small>
                      <button type="button" onClick={() => jumpTo(2)}>Popraw</button>
                    </div>
                    <div>
                      <span>Zdjęcia i opis</span>
                      <strong>{photoCount} {photoWord}</strong>
                      <small>{values.description.trim().length ? `${values.description.trim().length} znaków opisu` : "Opis do uzupełnienia"}</small>
                      <button type="button" onClick={() => jumpTo(3)}>Popraw</button>
                    </div>
                    <div>
                      <span>Cena i lokalizacja</span>
                      <strong>{values.price ? formatPrice(Number(values.price)) : "Cena do uzupełnienia"}</strong>
                      <small>{values.city || "Miejscowość do uzupełnienia"}</small>
                      <button type="button" onClick={() => jumpTo(4)}>Popraw</button>
                    </div>
                    <div>
                      <span>Funkcje Brykado</span>
                      <strong>{[values.dealEnabled ? "Deal" : null, values.swapEnabled ? "Swap" : null, proofEnabled ? "Proof" : null].filter(Boolean).join(" · ") || "Wyłączone"}</strong>
                      <small>Opcjonalne funkcje sprzedaży</small>
                      <button type="button" onClick={() => jumpTo(5)}>Popraw</button>
                    </div>
                  </div>
                  <div className="creator-tip">
                    <Check size={16} />
                    <span>Publikacja jest darmowa. Ogłoszenie możesz edytować lub wyłączyć w każdej chwili z panelu.</span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      <div className="creator-mini-footer">
        <span>© {new Date().getFullYear()} Brykado.pl — publikacja ogłoszeń 0 zł</span>
        <div>
          <Link href="/panel/ogloszenia">Moje ogłoszenia</Link>
          <Link href="/panel/ustawienia?tab=profil">Dane kontaktu</Link>
          <a href="/marki">Dane marek: VehiclesDB</a>
        </div>
      </div>

      <div className="creator-actions">
        <div className="creator-actions-inner">
          <div className="creator-actions-status">
            <span>Krok {step + 1} z {CREATOR_STEPS.length}</span>
            <strong>{currentStep.short}</strong>
            <small>{saveLabel}</small>
          </div>
          <div className="creator-actions-buttons">
            <button type="button" className="btn btn-ghost" onClick={goBack} disabled={step === 0 || pending}>
              <ArrowLeft size={15} /> Wstecz
            </button>
            <button type="button" className="btn btn-outline" onClick={() => submit("draft")} disabled={pending || Boolean(uploading)}>
              <Save size={15} />
              <span className="creator-save-label">{editing ? "Zapisz teraz" : "Zapisz wersję roboczą"}</span>
              <span className="creator-save-short">Zapisz</span>
            </button>
            {step === CREATOR_STEPS.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => submit("active")} disabled={pending || Boolean(uploading)}>
                {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                <span className="creator-publish-label">{editing ? "Zapisz zmiany" : "Opublikuj ogłoszenie"}</span>
                <span className="creator-publish-short">{editing ? "Zapisz" : "Opublikuj"}</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={goNext} disabled={pending || Boolean(uploading)}>
                Dalej <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {pendingCategory ? (
        <div className="pv2-confirm-backdrop" role="presentation" onClick={() => setPendingCategory(null)}>
          <div
            className="pv2-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pv2-category-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="pv2-category-confirm-title">Zmienić kategorię na „{CATEGORY_LABEL[pendingCategory]}”?</h2>
            <p>
              Te dane nie pasują do nowej kategorii i zostaną usunięte: {categoryLosses(pendingCategory).join(", ")}.
            </p>
            <div className="pv2-confirm-actions">
              <button type="button" className="btn btn-outline" onClick={() => setPendingCategory(null)}>
                Zostaw obecną
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  applyCategory(pendingCategory);
                  setPendingCategory(null);
                }}
              >
                Zmień kategorię
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewOpen ? (
        <div className="creator-preview-overlay" onClick={() => setPreviewOpen(false)} role="presentation">
          <aside
            ref={drawerRef}
            className="creator-preview-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Podgląd ogłoszenia"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="creator-preview-drawer-head">
              <div>
                <span>Podgląd ogłoszenia</span>
                <strong>{title}</strong>
              </div>
              <button type="button" className="creator-close" onClick={() => setPreviewOpen(false)} aria-label="Zamknij podgląd">
                <X size={18} />
              </button>
            </div>
            {previewCard}
            <p className="creator-preview-note">Podgląd odświeża się na bieżąco wraz z uzupełnianiem kreatora.</p>
          </aside>
        </div>
      ) : null}

      {pending ? (
        <div className="creator-pending" role="status" aria-live="polite">
          <div>
            <Loader2 size={26} className="spin" />
            <span>Publikujemy ogłoszenie…</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}