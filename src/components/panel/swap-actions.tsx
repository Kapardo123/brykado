"use client";

import { useActionState, useState } from "react";
import { ArrowLeftRight, Check, Hourglass, Loader2, RotateCcw, X } from "lucide-react";
import { swapAction } from "@/lib/actions/swap";
import { emptyActionState } from "@/lib/action-types";
import { formatPrice } from "@/lib/format";

type Direction = "none" | "initiator_pays" | "receiver_pays";

function confirmClick(message: string) {
  return (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm(message)) event.preventDefault();
  };
}

export function SwapActions({
  proposalId,
  status,
  userId,
  lastActorId,
  currentCash,
  currentDirection,
  iAmInitiator,
  otherName,
}: {
  proposalId: number;
  status: string;
  userId: number;
  lastActorId: number;
  currentCash: number;
  currentDirection: string;
  iAmInitiator: boolean;
  otherName: string;
}) {
  const [state, action, pending] = useActionState(swapAction, emptyActionState);
  const [counterOpen, setCounterOpen] = useState(false);
  const [direction, setDirection] = useState<Direction>(
    currentDirection === "initiator_pays" || currentDirection === "receiver_pays" ? currentDirection : "none",
  );
  const active = ["sent", "viewed", "countered"].includes(status);
  const waiting = active && lastActorId === userId;
  const iPay: Direction = iAmInitiator ? "initiator_pays" : "receiver_pays";
  const theyPay: Direction = iAmInitiator ? "receiver_pays" : "initiator_pays";

  if (!active && status !== "accepted") return null;

  const cancelForm = (label: string) => (
    <form action={action}>
      <input type="hidden" name="proposalId" value={proposalId} />
      <input type="hidden" name="action" value="cancel" />
      <button
        type="submit"
        className="svc-text-button"
        disabled={pending}
        onClick={confirmClick("Czy na pewno anulować tę propozycję zamiany?")}
      >
        {label}
      </button>
    </form>
  );

  const options: Array<{ value: Direction; label: string }> = [
    { value: "none", label: "Bez dopłaty" },
    { value: iPay, label: "Ja dopłacam" },
    { value: theyPay, label: `Dopłaca ${otherName}` },
  ];

  return (
    <div className="svc-actions">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}

      {status === "accepted" ? (
        <form action={action} className="svc-actions-row">
          <input type="hidden" name="proposalId" value={proposalId} />
          <input type="hidden" name="action" value="complete" />
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Oznacz zamianę jako zakończoną
          </button>
          <span className="svc-actions-hint">Zrób to po faktycznej zamianie aut. Platforma nie przenosi własności.</span>
        </form>
      ) : waiting ? (
        <div className="svc-waiting">
          <Hourglass size={18} />
          <div>
            <strong>Czekasz na odpowiedź: {otherName}</strong>
            <p>Druga strona może przyjąć warunki, odrzucić je albo zaproponować inną dopłatę.</p>
          </div>
          {cancelForm("Wycofaj propozycję")}
        </div>
      ) : (
        <>
          <div className="svc-choice">
            <form action={action}>
              <input type="hidden" name="proposalId" value={proposalId} />
              <button type="submit" name="action" value="accept" className="btn btn-primary svc-choice-main" disabled={pending}>
                {pending ? <Loader2 size={16} className="spin" /> : <Check size={16} />} Akceptuj warunki
              </button>
            </form>
            <button
              type="button"
              className={`btn btn-outline${counterOpen ? " is-pressed" : ""}`}
              onClick={() => setCounterOpen((value) => !value)}
              disabled={pending}
              aria-expanded={counterOpen}
              aria-controls="swap-counter"
            >
              <RotateCcw size={16} /> Zmień dopłatę
            </button>
            <form action={action}>
              <input type="hidden" name="proposalId" value={proposalId} />
              <button
                type="submit"
                name="action"
                value="reject"
                className="btn btn-outline svc-danger"
                disabled={pending}
                onClick={confirmClick("Odrzucić tę propozycję zamiany? Druga strona dostanie powiadomienie.")}
              >
                <X size={16} /> Odrzuć
              </button>
            </form>
          </div>

          {counterOpen ? (
            <form action={action} className="svc-subform" id="swap-counter">
              <input type="hidden" name="proposalId" value={proposalId} />
              <input type="hidden" name="action" value="counter" />
              <input type="hidden" name="cashDirection" value={direction} />
              <fieldset className="field">
                <legend className="field-label">Kto dopłaca?</legend>
                <div className="svc-segmented">
                  {options.map((option) => (
                    <label key={option.value} className={direction === option.value ? "is-active" : ""}>
                      <input
                        type="radio"
                        name="swap-direction-ui"
                        checked={direction === option.value}
                        onChange={() => setDirection(option.value)}
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {direction !== "none" ? (
                <div className="field">
                  <label htmlFor="swap-counter-amount">Kwota dopłaty</label>
                  <div className="input-group">
                    <input
                      id="swap-counter-amount"
                      name="cashAmount"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      required
                      className="input"
                      defaultValue={currentCash || ""}
                    />
                    <span className="input-suffix">zł</span>
                  </div>
                  {currentCash ? <span className="field-hint">Obecnie: {formatPrice(currentCash)}</span> : null}
                </div>
              ) : (
                <input type="hidden" name="cashAmount" value="0" />
              )}
              <div className="field">
                <label htmlFor="swap-counter-message">Wiadomość <span className="svc-optional">opcjonalnie</span></label>
                <textarea
                  id="swap-counter-message"
                  name="message"
                  className="textarea"
                  rows={3}
                  maxLength={1500}
                  placeholder="Wyjaśnij zmianę warunków albo zaproponuj termin oględzin…"
                />
              </div>
              <div className="svc-actions-row">
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  {pending ? <Loader2 size={15} className="spin" /> : <ArrowLeftRight size={16} />} Wyślij nowe warunki
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setCounterOpen(false)}>
                  Anuluj
                </button>
              </div>
            </form>
          ) : null}

          <div className="svc-actions-foot">{cancelForm("Zakończ bez porozumienia")}</div>
        </>
      )}
    </div>
  );
}
