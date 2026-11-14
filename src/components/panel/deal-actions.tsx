"use client";

import { useActionState, useState } from "react";
import { Check, HandCoins, Hourglass, Loader2, RotateCcw, X } from "lucide-react";
import { dealAction } from "@/lib/actions/deal";
import { emptyActionState } from "@/lib/action-types";
import { formatPrice } from "@/lib/format";
import type { DealOffer } from "@/lib/types";

function confirmClick(message: string) {
  return (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm(message)) event.preventDefault();
  };
}

export function DealActions({
  negotiationId,
  status,
  userId,
  latestPending,
  listingPrice,
}: {
  negotiationId: number;
  status: string;
  userId: number;
  latestPending: DealOffer | null;
  listingPrice: number;
}) {
  const [state, action, pending] = useActionState(dealAction, emptyActionState);
  const [counterOpen, setCounterOpen] = useState(false);
  const active = ["sent", "viewed", "countered"].includes(status);
  const canRespond = Boolean(latestPending && latestPending.sender_id !== userId);
  const waiting = Boolean(latestPending && latestPending.sender_id === userId);
  const initialCounter = latestPending ? String(latestPending.amount) : String(listingPrice);
  const [counterAmount, setCounterAmount] = useState(initialCounter);

  if (!active && status !== "accepted") return null;

  const presets = latestPending
    ? Array.from(
        new Map(
          [
            { label: "W połowie drogi", value: Math.round((latestPending.amount + listingPrice) / 2 / 100) * 100 },
            { label: "Cena z ogłoszenia", value: listingPrice },
          ]
            .filter((item) => item.value > 0 && item.value !== latestPending.amount)
            .map((item) => [item.value, item]),
        ).values(),
      )
    : [];

  const cancelForm = (label: string) => (
    <form action={action}>
      <input type="hidden" name="negotiationId" value={negotiationId} />
      <input type="hidden" name="action" value="cancel" />
      <button
        type="submit"
        className="svc-text-button"
        disabled={pending}
        onClick={confirmClick("Czy na pewno anulować tę negocjację? Tej operacji nie można cofnąć.")}
      >
        {label}
      </button>
    </form>
  );

  return (
    <div className="svc-actions">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}

      {status === "accepted" ? (
        <form action={action} className="svc-actions-row">
          <input type="hidden" name="negotiationId" value={negotiationId} />
          <input type="hidden" name="action" value="close" />
          <button type="submit" className="btn btn-outline" disabled={pending}>
            {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Zamknij negocjację
          </button>
          <span className="svc-actions-hint">Zamknięcie archiwizuje rozmowę o cenie. Nie jest umową sprzedaży.</span>
        </form>
      ) : canRespond ? (
        <>
          <div className="svc-choice">
            <form action={action}>
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <button type="submit" name="action" value="accept" className="btn btn-primary svc-choice-main" disabled={pending}>
                {pending ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                Akceptuj {latestPending ? formatPrice(latestPending.amount) : ""}
              </button>
            </form>
            <button
              type="button"
              className={`btn btn-outline${counterOpen ? " is-pressed" : ""}`}
              onClick={() => setCounterOpen((value) => !value)}
              disabled={pending}
              aria-expanded={counterOpen}
              aria-controls="deal-counter"
            >
              <RotateCcw size={16} /> Kontroferta
            </button>
            <form action={action}>
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <button
                type="submit"
                name="action"
                value="reject"
                className="btn btn-outline svc-danger"
                disabled={pending}
                onClick={confirmClick("Odrzucić tę propozycję? Druga strona dostanie powiadomienie.")}
              >
                <X size={16} /> Odrzuć
              </button>
            </form>
          </div>

          {counterOpen ? (
            <form action={action} className="svc-subform" id="deal-counter">
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <input type="hidden" name="action" value="counter" />
              <div className="svc-form-grid">
                <div className="field">
                  <label htmlFor="deal-counter-amount">Twoja kwota</label>
                  <div className="input-group">
                    <input
                      id="deal-counter-amount"
                      name="amount"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      className="input"
                      value={counterAmount}
                      onChange={(event) => setCounterAmount(event.target.value)}
                      required
                    />
                    <span className="input-suffix">zł</span>
                  </div>
                  {presets.length ? (
                    <div className="svc-presets">
                      {presets.map((preset) => (
                        <button key={preset.label} type="button" onClick={() => setCounterAmount(String(preset.value))}>
                          {preset.label}: {formatPrice(preset.value)}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="field">
                  <label htmlFor="deal-counter-expiry">Ważna przez</label>
                  <select id="deal-counter-expiry" name="expiresInHours" className="select" defaultValue="72">
                    <option value="24">24 godziny</option>
                    <option value="48">48 godzin</option>
                    <option value="72">3 dni</option>
                    <option value="168">7 dni</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="deal-counter-message">Wiadomość <span className="svc-optional">opcjonalnie</span></label>
                <textarea
                  id="deal-counter-message"
                  name="message"
                  className="textarea"
                  rows={3}
                  maxLength={1000}
                  placeholder="Np. uzasadnienie kwoty, termin oględzin, warunki odbioru…"
                />
              </div>
              <div className="svc-actions-row">
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  {pending ? <Loader2 size={15} className="spin" /> : <HandCoins size={16} />} Wyślij kontrofertę
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setCounterOpen(false)}>
                  Anuluj
                </button>
              </div>
            </form>
          ) : null}

          <div className="svc-actions-foot">{cancelForm("Zakończ negocjację bez porozumienia")}</div>
        </>
      ) : waiting ? (
        <div className="svc-waiting">
          <Hourglass size={18} />
          <div>
            <strong>Twoja propozycja {latestPending ? formatPrice(latestPending.amount) : ""} czeka na odpowiedź</strong>
            <p>Druga strona może ją zaakceptować, odrzucić lub odpowiedzieć kontrofertą.</p>
          </div>
          {cancelForm("Wycofaj propozycję")}
        </div>
      ) : (
        <div className="svc-waiting">
          <Hourglass size={18} />
          <div>
            <strong>Brak propozycji do odpowiedzi</strong>
            <p>Możesz napisać do drugiej strony w wiadomościach.</p>
          </div>
          {cancelForm("Anuluj negocjację")}
        </div>
      )}
    </div>
  );
}
