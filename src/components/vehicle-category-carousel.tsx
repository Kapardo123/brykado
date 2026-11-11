"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bike,
  Bus,
  Car,
  Caravan,
  ChevronLeft,
  ChevronRight,
  Forklift,
  LayoutGrid,
  Tractor,
  Truck,
  Van,
  type LucideIcon,
} from "lucide-react";
import { VEHICLE_CATEGORIES } from "@/lib/constants";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  car: Car,
  van: Van,
  motorcycle: Bike,
  truck: Truck,
  bus: Bus,
  trailer: Caravan,
  agricultural: Tractor,
  construction: Forklift,
};

export interface VehicleCategoryItem {
  value: string;
  label: string;
  href?: string;
  count?: number;
}

interface Props {
  value: string;
  onChange?: (value: string) => void;
  items?: VehicleCategoryItem[];
}

const DEFAULT_ITEMS: VehicleCategoryItem[] = VEHICLE_CATEGORIES.map((category) => ({
  value: category.value,
  label: category.label,
}));

export function VehicleCategoryCarousel({ value, onChange, items }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      setCanScrollLeft(track.scrollLeft > 4);
      setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
    };

    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scrollPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.75, behavior: "smooth" });
  };

  const tiles = items ?? DEFAULT_ITEMS;

  return (
    <div className="hero-category">
      <div className="hero-category-head">
        <span className="hero-category-label">
          <LayoutGrid size={14} aria-hidden="true" />
          Rodzaj pojazdu
        </span>
        <div className="hero-category-arrows">
          <button
            type="button"
            className="hero-category-arrow"
            aria-label="Poprzednie rodzaje pojazdu"
            disabled={!canScrollLeft}
            onClick={() => scrollPage(-1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="hero-category-arrow"
            aria-label="Następne rodzaje pojazdu"
            disabled={!canScrollRight}
            onClick={() => scrollPage(1)}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="hero-category-track" ref={trackRef} role="group" aria-label="Rodzaj pojazdu">
        {tiles.map((item) => {
          const Icon = item.value ? CATEGORY_ICONS[item.value] ?? Car : LayoutGrid;
          const active = value === item.value;
          const className = `hero-category-tile${active ? " is-active" : ""}`;
          const content = (
            <>
              <span className="hero-category-icon">
                <Icon size={22} aria-hidden="true" />
              </span>
              <span className="hero-category-name">
                {item.label}
                {item.count ? <small className="hero-category-count">{item.count}</small> : null}
              </span>
            </>
          );

          if (item.href) {
            return (
              <Link
                key={item.value || "all"}
                href={item.href}
                className={className}
                aria-current={active ? "page" : undefined}
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.value}
              type="button"
              className={className}
              aria-pressed={active}
              onClick={() => onChange?.(item.value)}
            >
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
