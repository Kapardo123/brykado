"use client";

import { useState } from "react";
import { CircleAlert, MapPin, Trash2 } from "lucide-react";
import { DAMAGE_SEVERITIES, DAMAGE_TYPES } from "@/lib/constants";
import { addDamageMarkerAction, deleteDamageMarkerAction } from "@/lib/actions/proof";
import type { DamageMarker } from "@/lib/types";

const views = [
  { value: "top", label: "Z góry" },
  { value: "front", label: "Przód" },
  { value: "rear", label: "Tył" },
  { value: "left", label: "Lewy bok" },
  { value: "right", label: "Prawy bok" },
] as const;

export function DamageMarkerTool({
  listingId,
  markers,
}: {
  listingId: number;
  markers: DamageMarker[];
}) {
  const [view, setView] = useState<(typeof views)[number]["value"]>("top");
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [damageType, setDamageType] = useState("rysy");
  const [severity, setSeverity] = useState("drobne");
  const visibleMarkers = markers.filter((marker) => marker.body_view === view);

  function handleClick(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(0.98, Math.max(0.02, (event.clientX - rect.left) / rect.width));
    const y = Math.min(0.98, Math.max(0.02, (event.clientY - rect.top) / rect.height));
    setPoint({ x, y });
  }

  return (
    <div className="damage-tool">
      <div className="damage-tool-head">
        <div>
          <h3>Interaktywna sylwetka</h3>
          <p>Wybierz widok i kliknij miejsce, w którym chcesz zgłosić wadę.</p>
        </div>
        <div className="damage-view-tabs">
          {views.map((item) => (
            <button
              key={item.value}
              type="button"
              className={view === item.value ? "active" : ""}
              onClick={() => {
                setView(item.value);
                setPoint(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div
        className="damage-canvas"
        onClick={handleClick}
        role="button"
        tabIndex={0}
        aria-label="Sylwetka samochodu. Kliknij, aby wskazać miejsce uszkodzenia."
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            setPoint({ x: 0.5, y: 0.5 });
          }
        }}
      >
        <svg viewBox="0 0 600 310" className="damage-car-svg" aria-hidden="true">
          <path
            d="M158 54 C171 27 207 17 287 17 C381 17 424 34 441 63 C455 87 463 124 463 155 C463 186 455 223 441 247 C424 276 381 293 287 293 C207 293 171 283 158 256 C145 230 137 186 137 155 C137 124 145 80 158 54Z"
            className="damage-car-body"
          />
          <path d="M175 74 C194 58 218 52 287 52 C356 52 382 58 402 74 C420 89 426 111 426 128 L287 128 L148 128 C148 111 156 89 175 74Z" className="damage-car-glass" />
          <path d="M166 195 L287 195 L287 237 C234 237 195 231 177 216 C170 210 168 203 166 195Z" className="damage-car-glass" />
          <path d="M408 195 L287 195 L287 237 C340 237 379 231 397 216 C404 210 406 203 408 195Z" className="damage-car-glass" />
          <path d="M124 101 L113 128 L113 169 L125 188" className="damage-car-wheel" />
          <path d="M476 101 L487 128 L487 169 L475 188" className="damage-car-wheel" />
          <path d="M129 214 L118 232 L118 255 L130 266" className="damage-car-wheel" />
          <path d="M471 214 L482 232 L482 255 L470 266" className="damage-car-wheel" />
          <path d="M287 17V52M287 237V293" className="damage-car-line" />
          <text x="287" y="11" textAnchor="middle" className="damage-car-label">PRZÓD</text>
        </svg>
        {visibleMarkers.map((marker) => (
          <span
            key={marker.id}
            className={`damage-pin severity-${marker.severity}`}
            style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%` }}
            title={`${DAMAGE_TYPES.find((item) => item.value === marker.damage_type)?.label || marker.damage_type}: ${marker.description || ""}`}
          >
            <CircleAlert size={13} />
          </span>
        ))}
        {point ? (
          <span
            className="damage-pin damage-pin-new"
            style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
          >
            <MapPin size={16} />
          </span>
        ) : null}
      </div>
      <div className="damage-instruction">
        {point ? (
          <span><MapPin size={12} /> Wskazano: {(point.x * 100).toFixed(0)}% szerokości, {(point.y * 100).toFixed(0)}% wysokości.</span>
        ) : (
          <span>Kliknij sylwetkę, aby dodać punkt. Możesz też użyć klawisza Enter, aby wskazać środek.</span>
        )}
      </div>
      <form action={addDamageMarkerAction} className="damage-form">
        <input type="hidden" name="listingId" value={listingId} />
        <input type="hidden" name="bodyView" value={view} />
        <input type="hidden" name="x" value={point?.x ?? ""} />
        <input type="hidden" name="y" value={point?.y ?? ""} />
        <div className="damage-form-grid">
          <div className="field">
            <label htmlFor="damage-type">Rodzaj</label>
            <select id="damage-type" name="damageType" className="select" value={damageType} onChange={(event) => setDamageType(event.target.value)}>
              {DAMAGE_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="damage-severity">Waga</label>
            <select id="damage-severity" name="severity" className="select" value={severity} onChange={(event) => setSeverity(event.target.value)}>
              {DAMAGE_SEVERITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="field damage-form-desc">
            <label htmlFor="damage-description">Opis (opcjonalnie)</label>
            <input id="damage-description" name="description" className="input" maxLength={500} placeholder="np. rysa na przednich drzwiach, ok. 10 cm" />
          </div>
          <button type="submit" className="btn btn-dark btn-sm" disabled={!point}>
            Dodaj wskazanie
          </button>
        </div>
        {!point ? <span className="field-hint">Najpierw kliknij miejsce na sylwetce.</span> : null}
      </form>
      {markers.length ? (
        <div className="damage-list-admin">
          <h4>Zgłoszone punkty ({markers.length})</h4>
          {markers.map((marker) => (
            <div key={marker.id} className="damage-list-admin-row">
              <span className={`damage-severity-dot severity-${marker.severity}`} />
              <div>
                <strong>{DAMAGE_TYPES.find((item) => item.value === marker.damage_type)?.label || marker.damage_type}</strong>
                <span>
                  {views.find((item) => item.value === marker.body_view)?.label || marker.body_view}
                  {marker.description ? ` — ${marker.description}` : ""}
                </span>
              </div>
              <form action={deleteDamageMarkerAction}>
                <input type="hidden" name="markerId" value={marker.id} />
                <input type="hidden" name="listingId" value={listingId} />
                <button type="submit" className="icon-button" aria-label="Usuń wskazanie"><Trash2 size={13} /></button>
              </form>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
