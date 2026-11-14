"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeftRight, Check, Info, Loader2, Plus, Wallet } from "lucide-react";
import { createSwapProposalAction } from "@/lib/actions/swap";
import { emptyActionState } from "@/lib/action-types";
import { formatPrice } from "@/lib/format";

interface SwapOption {
  id: number;
  slug?: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  primary_image?: string | null;
}

export function SwapProposalForm({
  target,
  myListings,
  initialMyListingId,
}: {
  target: SwapOption;
  myListings: SwapOption[];
  initialMyListingId?: number;
}) {
  const [state, action, pending] = useActionState(createSwapProposalAction, emptyActionState);
  const [myId, setMyId] = useState(
    initialMyListingId && myListings.some((item) => item.id === initialMyListingId)
      ? String(initialMyListingId)
      : myListings[0]
        ? String(myListings[0].id)
        : "",
  );
  const mine = myListings.find((item) => String(item.id) === myId);
  const difference = mine ? target.price - mine.price : 0;
  const [direction, setDirection] = useState<"none" | "initiator_pays" | "receiver_pays">(
    difference > 0 ? "initiator_pays" : difference < 0 ? "receiver_pays" : "none",
  );
  const [amount, setAmount] = useState("");

  if (!myListings.length) {
    return (
      <div className="svc-empty">
        <span className="svc-empty-icon"><ArrowLeftRight size={22} /></span>
        <h3>Najpierw włącz zamianę w swoim ogłoszeniu</h3>
        <p>
          Aby zaproponować zamianę, potrzebujesz aktywnego ogłoszenia z włączoną opcją Brykado Swap.
          Włączysz ją w edycji ogłoszenia.
        </p>
        <div className="svc-empty-actions">
          <Link href="/panel/ogloszenia" className="btn btn-primary btn-sm">Przejdź do ogłoszeń</Link>
          <Link href="/wystaw" className="btn btn-ghost btn-sm"><Plus size={14} /> Dodaj auto</Link>
        </div>
      </div>
    );
  }

  const options: Array<{ value: typeof direction; label: string }> = [
    { value: "none", label: "Bez dopłaty" },
    { value: "initiator_pays", label: "Ja dopłacam" },
    { value: "receiver_pays", label: "Druga strona dopłaca" },
  ];

  return (
    <form action={action} className="svc-form">
      <input type="hidden" name="initiatorListingId" value={myId} />
      <input type="hidden" name="receiverListingId" value={target.id} />
      <input type="hidden" name="cashDirection" value={direction} />
      {state.error ? <div className="alert alert-error"><Info size={16} /> {state.error}</div> : null}

      <div className="svc-step">
        <span className="svc-step-num">1</span>
        <div className="svc-step-body">
          <h3>Wybierz auto, które oddajesz</h3>
          {myListings.length > 1 ? (
            <select
              className="select"
              value={myId}
              onChange={(event) => {
                setMyId(event.target.value);
                const nextMine = myListings.find((item) => String(item.id) === event.target.value);
                if (nextMine) {
                  const nextDifference = target.price - nextMine.price;
                  setDirection(nextDifference > 0 ? "initiator_pays" : nextDifference < 0 ? "receiver_pays" : "none");
                  setAmount("");
                }
              }}
              aria-label="Wybierz swój samochód"
            >
              {myListings.map((listing) => (
                <option key={listing.id} value={listing.id}>
                  {listing.brand} {listing.model} · {listing.year} · {formatPrice(listing.price)}
                </option>
              ))}
            </select>
          ) : null}
          <div className="svc-compare svc-compare-compact">
            {mine ? (
              <div className="svc-compare-car">
                {mine.primary_image ? <img src={mine.primary_image} alt="" className="svc-thumb" /> : <span className="svc-thumb svc-thumb-empty" />}
                <div>
                  <span>Oddajesz</span>
                  <strong>{mine.brand} {mine.model}</strong>
                  <small>{mine.year}</small>
                  <em>{formatPrice(mine.price)}</em>
                </div>
              </div>
            ) : null}
            <div className="svc-compare-mid"><span className="svc-compare-icon"><ArrowLeftRight size={18} /></span></div>
            <div className="svc-compare-car">
              {target.primary_image ? <img src={target.primary_image} alt="" className="svc-thumb" /> : <span className="svc-thumb svc-thumb-empty" />}
              <div>
                <span>Otrzymujesz</span>
                <strong>{target.brand} {target.model}</strong>
                <small>{target.year}</small>
                <em>{formatPrice(target.price)}</em>
              </div>
            </div>
          </div>
          <p className="svc-step-hint">
            <Wallet size={14} />
            {difference === 0
              ? "Ceny ofertowe obu aut są równe."
              : difference > 0
                ? `Auto drugiej strony jest droższe o ${formatPrice(difference)}.`
                : `Twoje auto jest droższe o ${formatPrice(Math.abs(difference))}.`}
          </p>
        </div>
      </div>

      <div className="svc-step">
        <span className="svc-step-num">2</span>
        <div className="svc-step-body">
          <h3>Ustal dopłatę</h3>
          <div className="svc-segmented" role="radiogroup" aria-label="Kto dopłaca">
            {options.map((option) => (
              <label key={option.value} className={direction === option.value ? "is-active" : ""}>
                <input
                  type="radio"
                  name="swap-direction-ui"
                  checked={direction === option.value}
                  onChange={() => {
                    setDirection(option.value);
                    if (option.value === "none") setAmount("");
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
          {direction !== "none" ? (
            <div className="field">
              <label htmlFor="swap-cash-amount">Kwota dopłaty</label>
              <div className="input-group">
                <input
                  id="swap-cash-amount"
                  name="cashAmount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  className="input"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="np. 15000"
                />
                <span className="input-suffix">zł</span>
              </div>
              {difference !== 0 ? (
                <div className="svc-presets">
                  <button type="button" onClick={() => setAmount(String(Math.max(1, Math.abs(difference))))}>
                    Różnica cen: {formatPrice(Math.abs(difference))}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <input type="hidden" name="cashAmount" value="0" />
          )}
        </div>
      </div>

      <div className="svc-step">
        <span className="svc-step-num">3</span>
        <div className="svc-step-body">
          <h3>Dodaj wiadomość <span className="svc-optional">opcjonalnie</span></h3>
          <textarea
            id="swap-message"
            name="message"
            className="textarea"
            rows={4}
            maxLength={1500}
            aria-label="Wiadomość do drugiej strony"
            placeholder="Opisz swoje auto, zaproponuj termin oględzin…"
          />
        </div>
      </div>

      <div className="svc-form-foot">
        <p>
          <Check size={13} /> Druga strona zobaczy dane obu ogłoszeń. Dopłata to propozycja, nie wycena — akceptacja nie przenosi własności.
        </p>
        <div className="svc-actions-row">
          <Link href={target.slug ? `/samochody/${target.slug}` : "/zamiana"} className="btn btn-ghost">Anuluj</Link>
          <button type="submit" className="btn btn-primary" disabled={pending || !myId}>
            {pending ? <Loader2 size={16} className="spin" /> : <ArrowLeftRight size={16} />} Wyślij propozycję
          </button>
        </div>
      </div>
    </form>
  );
}
