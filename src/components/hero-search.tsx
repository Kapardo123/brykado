"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { FUEL_TYPES } from "@/lib/constants";

interface Props {
  brands: Array<{ id: number; name: string; slug: string }>;
  models: Array<{ id: number; brand_id: number; name: string; slug: string }>;
}

export function HeroSearch({ brands, models }: Props) {
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");

  const selectedBrand = brands.find((item) => item.name === brand);
  const availableModels = useMemo(
    () => (selectedBrand ? models.filter((item) => item.brand_id === selectedBrand.id) : models),
    [models, selectedBrand],
  );

  return (
    <form action="/samochody" method="get" className="hero-search-card" role="search">
      <div className="hero-search-heading">
        <span>
          <Search size={16} /> Znajdź swoje następne auto
        </span>
        <Link href="/samochody" className="hero-search-all">
          Wszystkie filtry <SlidersHorizontal size={13} />
        </Link>
      </div>
      <div className="hero-search-grid">
        <div className="field">
          <label htmlFor="hero-marka">Marka</label>
          <select
            id="hero-marka"
            name="marka"
            className="select"
            value={brand}
            onChange={(event) => {
              setBrand(event.target.value);
              setModel("");
            }}
          >
            <option value="">Wszystkie marki</option>
            {brands.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="hero-model">Model</label>
          <select
            id="hero-model"
            name="model"
            className="select"
            value={model}
            onChange={(event) => setModel(event.target.value)}
          >
            <option value="">Wszystkie modele</option>
            {availableModels.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="hero-cena-od">Cena od</label>
          <div className="input-group">
            <input id="hero-cena-od" name="cena_od" type="number" min="0" step="1000" placeholder="0" className="input" />
            <span className="input-suffix">zł</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="hero-cena-do">Cena do</label>
          <div className="input-group">
            <input id="hero-cena-do" name="cena_do" type="number" min="0" step="1000" placeholder="np. 150 000" className="input" />
            <span className="input-suffix">zł</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="hero-rok">Rok od</label>
          <input id="hero-rok" name="rok_od" type="number" min="1950" max={new Date().getFullYear() + 1} placeholder="np. 2018" className="input" />
        </div>
        <div className="field">
          <label htmlFor="hero-paliwo">Paliwo</label>
          <select id="hero-paliwo" name="paliwo" className="select" defaultValue="">
            <option value="">Każde</option>
            {FUEL_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary hero-search-submit">
          Pokaż samochody <ArrowRight size={17} />
        </button>
      </div>
      <div className="hero-search-trust">
        <span>0 zł za ogłoszenie</span>
        <span>Bez prowizji</span>
        <span>Bez obowiązkowego abonamentu</span>
      </div>
    </form>
  );
}
