"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Car,
  CarFront,
  Check,
  ChevronDown,
  Search,
  Wallet,
} from "lucide-react";
import { VehicleCategoryCarousel } from "@/components/vehicle-category-carousel";

interface Props {
  categories: Array<{ id: number; category: string; name: string }>;
  models: Record<string, string[]>;
}

interface ComboboxProps {
  name: string;
  label: string;
  placeholder: string;
  emptyLabel: string;
  value: string;
  options: string[];
  icon: React.ReactNode;
  onChange: (value: string) => void;
  showInitialOptions?: boolean;
  initialHint?: string;
  disabled?: boolean;
}

export function SearchCombobox({
  name,
  label,
  placeholder,
  emptyLabel,
  value,
  options,
  icon,
  onChange,
  showInitialOptions = true,
  initialHint,
  disabled = false,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  useEffect(() => {
    if (!open) return;

    filterRef.current?.focus();

    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePlacement = () => {
      const field = rootRef.current;
      const popover = popoverRef.current;
      if (!field || !popover) return;

      const rect = field.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const needed = popover.getBoundingClientRect().height + 16;
      setPlacement(spaceBelow < needed && spaceAbove > spaceBelow ? "top" : "bottom");
    };

    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);

    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pl");
    if (!normalized && !showInitialOptions) return [];
    const matched = normalized
      ? options.filter((option) => option.toLocaleLowerCase("pl").includes(normalized))
      : options;
    return matched.slice(0, 80);
  }, [options, query, showInitialOptions]);

  const close = () => {
    setOpen(false);
    setQuery("");
    buttonRef.current?.focus();
  };

  const choose = (next: string) => {
    onChange(next);
    close();
  };

  return (
    <div className="hero-search-field" ref={rootRef}>
      <span className="hero-search-label" id={`${baseId}-label`}>
        {icon}
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        className={`hero-search-control${value ? "" : " is-placeholder"}${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={`${baseId}-label`}
        disabled={disabled}
        onClick={() => {
          setOpen((current) => !current);
          setQuery("");
        }}
      >
        <span>{value || placeholder}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <input type="hidden" name={name} value={value} />
      {open ? (
        <div ref={popoverRef} className={`hero-search-popover${placement === "top" ? " is-top" : ""}`}>
          <input
            ref={filterRef}
            type="search"
            className="hero-search-filter"
            value={query}
            placeholder={`Szukaj: ${label.toLowerCase()}`}
            aria-label={`Szukaj: ${label.toLowerCase()}`}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const first = filtered[0];
                if (first) choose(first);
              } else if (event.key === "Escape") {
                event.stopPropagation();
                close();
              }
            }}
          />
          <div id={listboxId} className="hero-search-options" role="listbox" aria-labelledby={`${baseId}-label`}>
            <button
              type="button"
              role="option"
              aria-selected={!value}
              className="hero-search-option"
              onClick={() => choose("")}
            >
              <span>{emptyLabel}</span>
              {!value ? <Check size={14} aria-hidden="true" /> : null}
            </button>
            {filtered.map((option) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={value === option}
                className="hero-search-option"
                onClick={() => choose(option)}
              >
                <span>{option}</span>
                {value === option ? <Check size={14} aria-hidden="true" /> : null}
              </button>
            ))}
            {!filtered.length ? (
              <p className="hero-search-empty">
                {!query.trim() && !showInitialOptions && initialHint
                  ? initialHint
                  : "Brak wyników — wpisz inną nazwę."}
              </p>
            ) : null}
            {filtered.length > 0 && options.length > filtered.length ? (
              <p className="hero-search-hint">
                Pokazano {filtered.length} z {options.length}. Wpisz nazwę, aby zawęzić.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function HeroSearch({ categories, models }: Props) {
  const [category, setCategory] = useState<string>("car");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");

  const categoryBrands = useMemo(
    () => categories.filter((item) => item.category === category),
    [categories, category],
  );
  const selectedBrand = categoryBrands.find((item) => item.name === brand);
  const brandOptions = useMemo(() => categoryBrands.map((item) => item.name), [categoryBrands]);
  const modelOptions = useMemo(() => {
    const source = selectedBrand
      ? models[String(selectedBrand.id)] || []
      : categoryBrands.flatMap((item) => models[String(item.id)] || []);
    return selectedBrand ? source : Array.from(new Set(source));
  }, [categoryBrands, models, selectedBrand]);

  return (
    <form action="/samochody" method="get" className="hero-search-v2" role="search">
      <VehicleCategoryCarousel
        value={category}
        onChange={(next) => {
          if (next === category) return;
          setCategory(next);
          setBrand("");
          setModel("");
        }}
      />
      <input type="hidden" name="kategoria" value={category} />
      <div className="hero-search-v2-fields">
        <SearchCombobox
          name="marka"
          label="Marka"
          placeholder="Każda marka"
          emptyLabel="Wszystkie marki"
          value={brand}
          options={brandOptions}
          icon={<Car size={14} aria-hidden="true" />}
          onChange={(next) => {
            setBrand(next);
            setModel("");
          }}
        />
        <SearchCombobox
          name="model"
          label="Model"
          placeholder="Każdy model"
          emptyLabel="Wszystkie modele"
          value={model}
          options={modelOptions}
          icon={<CarFront size={14} aria-hidden="true" />}
          onChange={setModel}
          showInitialOptions={Boolean(selectedBrand)}
          initialHint="Wybierz markę lub wpisz model."
        />
        <label className="hero-search-field" htmlFor="hero-cena-do">
          <span className="hero-search-label">
            <Wallet size={14} aria-hidden="true" />
            Cena do
          </span>
          <span className="hero-search-number">
            <input
              id="hero-cena-do"
              name="cena_do"
              type="number"
              min="0"
              step="1000"
              inputMode="numeric"
              placeholder="np. 150 000"
            />
            <span>zł</span>
          </span>
        </label>
        <label className="hero-search-field" htmlFor="hero-rok">
          <span className="hero-search-label">
            <CalendarDays size={14} aria-hidden="true" />
            Rok od
          </span>
          <span className="hero-search-number">
            <input
              id="hero-rok"
              name="rok_od"
              type="number"
              min="1950"
              max={new Date().getFullYear() + 1}
              inputMode="numeric"
              placeholder="np. 2018"
            />
          </span>
        </label>
      </div>
      <button type="submit" className="hero-search-v2-submit">
        <Search size={17} aria-hidden="true" />
        <span>Szukaj</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </form>
  );
}
