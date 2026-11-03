"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeftRight, ArrowRight, Check, HandCoins, Info, Loader2, Plus, Wallet } from "lucide-react";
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
      <div className="empty-state">
        <div className="empty-state-icon"><ArrowLeftRight size={22} /></div>
        <h3>Najpierw włącz zamianę w swoim ogłoszeniu</h3>
        <p>
          Aby zaproponować zamianę, potrzebujesz aktywnego ogłoszenia z włączoną
          opcją Brykado Swap. Możesz to zrobić w edycji ogłoszenia.
        </p>
        <div className="empty-state-actions">
          <Link href="/panel/ogloszenia" className="btn btn-primary">Przejdź do ogłoszeń</Link>
          <Link href="/panel/ogloszenia/dodaj" className="btn btn-outline"><Plus size={14} /> Dodaj auto</Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="swap-create-form">
      <input type="hidden" name="initiatorListingId" value={myId} />
      <input type="hidden" name="receiverListingId" value={target.id} />
      <input type="hidden" name="cashDirection" value={direction} />
      {state.error ? <div className="alert alert-error"><Info size={16} /> {state.error}</div> : null}

      <div className="swap-compare">
        <div className="swap-compare-car">
          <span className="swap-compare-label">Twój samochód</span>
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
                {listing.brand} {listing.model} · {formatPrice(listing.price)}
              </option>
            ))}
          </select>
          {mine ? (
            <div className="swap-compare-card">
              {mine.primary_image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mine.primary_image} alt="" />
              ) : null}
              <div>
                <strong>{mine.brand} {mine.model}</strong>
                <span>{mine.year}</span>
                <strong className="swap-compare-price">{formatPrice(mine.price)}</strong>
              </div>
            </div>
          ) : null}
        </div>
        <div className="swap-compare-arrow"><ArrowLeftRight size={20} /></div>
        <div className="swap-compare-car">
          <span className="swap-compare-label">Samochód drugiej strony</span>
          <div className="swap-compare-card">
            {target.primary_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={target.primary_image} alt="" />
            ) : null}
            <div>
              <strong>{target.brand} {target.model}</strong>
              <span>{target.year}</span>
              <strong className="swap-compare-price">{formatPrice(target.price)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="swap-difference">
        <Wallet size={17} />
        <div>
          <span>Różnica wartości deklarowanych</span>
          <strong>{difference === 0 ? "Brak różnicy" : formatPrice(Math.abs(difference))}</strong>
          <small>
            {difference > 0
              ? "Drugi samochód ma wyższą cenę ofertową."
              : difference < 0
                ? "Twój samochód ma wyższą cenę ofertową."
                : "Ceny ofertowe są równe."}
          </small>
        </div>
      </div>

      <div className="swap-cash-options">
        <span className="field-label">Propozycja dopłaty</span>
        <label className={`swap-cash-option${direction === "none" ? " active" : ""}`}>
          <input type="radio" checked={direction === "none"} onChange={() => { setDirection("none"); setAmount(""); }} />
          <span>Bez dopłaty</span>
        </label>
        <label className={`swap-cash-option${direction === "initiator_pays" ? " active" : ""}`}>
          <input type="radio" checked={direction === "initiator_pays"} onChange={() => setDirection("initiator_pays")} />
          <span>Ja dopłacam do zamiany</span>
        </label>
        <label className={`swap-cash-option${direction === "receiver_pays" ? " active" : ""}`}>
          <input type="radio" checked={direction === "receiver_pays"} onChange={() => setDirection("receiver_pays")} />
          <span>Druga strona dopłaca mnie</span>
        </label>
      </div>

      {direction !== "none" ? (
        <div className="field">
          <label htmlFor="swap-cash-amount">Proponowana dopłata</label>
          <div className="input-group">
            <input
              id="swap-cash-amount"
              name="cashAmount"
              type="number"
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
          <button
            type="button"
            className="link-arrow"
            style={{ marginTop: 4, width: "fit-content" }}
            onClick={() => setAmount(String(Math.max(1, Math.abs(difference))))}
          >
            Użyj różnicy cen: {formatPrice(Math.abs(difference))} <ArrowRight size={13} />
          </button>
        </div>
      ) : (
        <input type="hidden" name="cashAmount" value="0" />
      )}

      <div className="field">
        <label htmlFor="swap-message">Wiadomość do drugiej strony</label>
        <textarea
          id="swap-message"
          name="message"
          className="textarea"
          rows={4}
          maxLength={1500}
          placeholder="Opisz propozycję i zaproponuj termin obejrzenia samochodów…"
        />
      </div>

      <div className="swap-create-note">
        <Info size={16} />
        <p>
          Propozycja zostanie wysłana jako warunki wstępne. Dopłata jest propozycją stron,
          nie automatyczną wyceną rynkową. Akceptacja nie przenosi własności pojazdów.
        </p>
      </div>

      <div className="form-actions">
        <Link href={target.slug ? `/samochody/${target.slug}` : "/zamiana"} className="btn btn-ghost">Anuluj</Link>
        <button type="submit" className="btn btn-primary" disabled={pending || !myId}>
          {pending ? <Loader2 size={16} className="spin" /> : <HandCoins size={16} />} Wyślij propozycję zamiany
        </button>
      </div>
      <p className="tiny muted" style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <Check size={12} /> Zgadzasz się na udostępnienie danych obu ogłoszeń drugiej stronie w ramach tej propozycji.
      </p>
    </form>
  );
}
