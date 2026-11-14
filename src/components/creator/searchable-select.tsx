"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export function SearchableSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
  loading = false,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
  loading?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value)?.label || value;
  const filtered = options.filter((option) =>
    option.label.toLocaleLowerCase("pl").includes(query.trim().toLocaleLowerCase("pl")),
  );
  const visible = filtered.slice(0, 80);

  function choose(option: { value: string; label: string }) {
    onChange(option.value);
    setQuery(option.label);
    setOpen(false);
  }

  return (
    <div className="field creator-searchable" ref={rootRef}>
      <label htmlFor={id}>{label}</label>
      <div className="creator-searchable-control">
        <input
          id={id}
          className="input"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-activedescendant={open && visible[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          autoComplete="off"
          disabled={disabled}
          required={required}
          aria-required={required || undefined}
          value={open ? query : selected}
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setActiveIndex(0);
          }}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => Math.min(visible.length - 1, index + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => Math.max(0, index - 1));
            } else if (event.key === "Enter" && open && visible[activeIndex]) {
              event.preventDefault();
              choose(visible[activeIndex]);
            } else if (event.key === "Escape") {
              setOpen(false);
              setQuery("");
            }
          }}
          onBlur={(event) => {
            if (!rootRef.current?.contains(event.relatedTarget as Node)) {
              setOpen(false);
              setQuery("");
            }
          }}
        />
        <ChevronDown size={15} className={`creator-searchable-chevron${open ? " open" : ""}`} aria-hidden="true" />
        {open ? (
          <div className="creator-searchable-list" id={`${id}-options`} role="listbox">
            {visible.length ? visible.map((option, index) => (
              <button
                key={option.value}
                type="button"
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={`creator-searchable-option${index === activeIndex ? " active" : ""}${option.value === value ? " selected" : ""}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(option);
                }}
              >
                <span>{option.label}</span>
                {option.value === value ? <Check size={12} /> : null}
              </button>
            )) : (
              <div className="creator-searchable-empty">
                {loading ? "Ładowanie listy…" : `Brak wyników dla „${query}”.`}
              </div>
            )}
            {filtered.length > visible.length ? (
              <div className="creator-searchable-empty">
                Zawęź wyszukiwanie — {filtered.length} wyników.
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      {error ? <span className="creator-field-error" id={`${id}-error`}>{error}</span> : null}
    </div>
  );
}
