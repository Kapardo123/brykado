"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeftRight, Loader2, Search } from "lucide-react";
import { BODY_TYPES, SORT_OPTIONS } from "@/lib/constants";

export function SwapSearch({
  brands,
  cities,
  initial,
}: {
  brands: Array<{ id: number; name: string }>;
  cities: Array<{ city: string }>;
  initial: {
    q?: string;
    marka?: string;
    nadwozie?: string;
    cena_do?: string;
    rok_od?: string;
    lokalizacja?: string;
    sort?: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(initial);

  function update(key: keyof typeof form, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(form)) {
      if (value) params.set(key, value);
    }
    startTransition(() => router.push(`/zamiana${params.size ? `?${params.toString()}` : ""}`));
  }

  return (
    <form className="swap-search-card" onSubmit={submit}>
      <div className="swap-search-grid">
        <div className="field">
          <label htmlFor="swap-q">Czego szukasz?</label>
          <input
            id="swap-q"
            className="input"
            value={form.q}
            onChange={(event) => update("q", event.target.value)}
            placeholder="np. rodzinny SUV, automat"
          />
        </div>
        <div className="field">
          <label htmlFor="swap-brand">Marka</label>
          <select
            id="swap-brand"
            className="select"
            value={form.marka}
            onChange={(event) => update("marka", event.target.value)}
          >
            <option value="">Wszystkie</option>
            {brands.map((brand) => <option key={brand.id} value={brand.name}>{brand.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="swap-body">Nadwozie</label>
          <select
            id="swap-body"
            className="select"
            value={form.nadwozie}
            onChange={(event) => update("nadwozie", event.target.value)}
          >
            <option value="">Wszystkie</option>
            {BODY_TYPES.map((body) => <option key={body.value} value={body.value}>{body.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="swap-price">Cena do</label>
          <div className="input-group">
            <input
              id="swap-price"
              type="number"
              min="0"
              className="input"
              value={form.cena_do}
              onChange={(event) => update("cena_do", event.target.value)}
              placeholder="np. 150 000"
            />
            <span className="input-suffix">zł</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="swap-year">Rok od</label>
          <input
            id="swap-year"
            type="number"
            min="1950"
            className="input"
            value={form.rok_od}
            onChange={(event) => update("rok_od", event.target.value)}
            placeholder="np. 2018"
          />
        </div>
        <div className="field">
          <label htmlFor="swap-city">Lokalizacja</label>
          <select
            id="swap-city"
            className="select"
            value={form.lokalizacja}
            onChange={(event) => update("lokalizacja", event.target.value)}
          >
            <option value="">Cała Polska</option>
            {cities.map((item) => <option key={item.city} value={item.city}>{item.city}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="swap-sort">Sortuj</label>
          <select
            id="swap-sort"
            className="select"
            value={form.sort}
            onChange={(event) => update("sort", event.target.value)}
          >
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primary swap-search-submit" disabled={pending}>
          {pending ? <Loader2 size={16} className="spin" /> : <Search size={16} />} Szukaj zamian
        </button>
      </div>
      <span className="swap-search-hint">
        <ArrowLeftRight size={12} /> Pokazujemy tylko samochody, których właściciele są otwarci na zamianę.
      </span>
    </form>
  );
}
