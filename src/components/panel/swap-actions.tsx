"use client";

import { MESSAGES } from "@/lib/messages";
import { useActionState, useState } from "react";
import { ArrowLeftRight, Check, Loader2, RotateCcw, X } from "lucide-react";
import { swapAction } from "@/lib/actions/swap";
import { emptyActionState } from "@/lib/action-types";

export function SwapActions({
  proposalId,
  status,
  userId,
  lastActorId,
  currentCash,
  currentDirection,
}: {
  proposalId: number;
  status: string;
  userId: number;
  lastActorId: number;
  currentCash: number;
  currentDirection: string;
}) {
  const [state, action, pending] = useActionState(swapAction, emptyActionState);
  const [counterOpen, setCounterOpen] = useState(false);
  const [direction, setDirection] = useState<"none" | "initiator_pays" | "receiver_pays">(
    currentDirection === "initiator_pays" || currentDirection === "receiver_pays"
      ? currentDirection
      : "none",
  );
  const active = ["sent", "viewed", "countered"].includes(status);
  const waiting = active && lastActorId === userId;

  if (!active && status !== "accepted") return null;

  return (
    <div className="deal-actions">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}

      {status === "accepted" ? (
        <form action={action} className="stack-sm">
          <input type="hidden" name="proposalId" value={proposalId} />
          <input type="hidden" name="action" value="complete" />
          <p className="tiny muted">
            Propozycja została zaakceptowana do dalszych rozmów. Po ustaleniu szczegółów
            możesz oznaczyć proces jako zakończony. Platforma nie przenosi własności.
          </p>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Oznacz zamianę jako zakończoną
          </button>
        </form>
      ) : waiting ? (
        <div className="deal-waiting">
          <span><Loader2 size={16} /> {MESSAGES.awaitingResponse}</span>
          <p>Możesz wycofać propozycję lub poczekać na nowe warunki.</p>
          <form action={action}>
            <input type="hidden" name="proposalId" value={proposalId} />
            <input type="hidden" name="action" value="cancel" />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Anuluj propozycję</button>
          </form>
        </div>
      ) : active ? (
        <>
          <div className="deal-response-buttons">
            <form action={action} className="deal-response-form">
              <input type="hidden" name="proposalId" value={proposalId} />
              <button type="submit" name="action" value="accept" className="btn btn-primary" disabled={pending}>
                <Check size={16} /> Akceptuj do rozmów
              </button>
            </form>
            <form action={action} className="deal-response-form">
              <input type="hidden" name="proposalId" value={proposalId} />
              <button type="submit" name="action" value="reject" className="btn btn-outline" disabled={pending}>
                <X size={16} /> Odrzuć
              </button>
            </form>
            <button type="button" className="btn btn-outline" onClick={() => setCounterOpen((value) => !value)} disabled={pending}>
              <RotateCcw size={16} /> Zmień dopłatę
            </button>
          </div>
          {counterOpen ? (
            <form action={action} className="deal-counter-form">
              <input type="hidden" name="proposalId" value={proposalId} />
              <input type="hidden" name="action" value="counter" />
              <div className="form-grid">
                <div className="field">
                  <span className="field-label">Kierunek dopłaty</span>
                  <select
                    className="select"
                    value={direction}
                    onChange={(event) =>
                      setDirection(event.target.value as "none" | "initiator_pays" | "receiver_pays")
                    }
                  >
                    <option value="none">Bez dopłaty</option>
                    <option value="initiator_pays">Inicjator dopłaca</option>
                    <option value="receiver_pays">Odbiorca dopłaca</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="swap-counter-amount">Kwota dopłaty</label>
                  <div className="input-group">
                    <input
                      id="swap-counter-amount"
                      name="cashAmount"
                      type="number"
                      min={direction === "none" ? 0 : 1}
                      step={1}
                      required
                      className="input"
                      defaultValue={direction === "none" ? 0 : currentCash}
                      key={direction}
                    />
                    <span className="input-suffix">zł</span>
                  </div>
                </div>
              </div>
              <input type="hidden" name="cashDirection" value={direction} />
              <div className="field">
                <label htmlFor="swap-counter-message">Wiadomość</label>
                <textarea id="swap-counter-message" name="message" className="textarea" rows={3} maxLength={1500} placeholder="Zaproponuj nowe warunki lub wyjaśnij zmianę…" />
              </div>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? <Loader2 size={15} className="spin" /> : <ArrowLeftRight size={16} />} Wyślij nowe warunki
              </button>
            </form>
          ) : null}
          <form action={action}>
            <input type="hidden" name="proposalId" value={proposalId} />
            <input type="hidden" name="action" value="cancel" />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Anuluj propozycję</button>
          </form>
        </>
      ) : (
        <div className="deal-waiting">
          <span>Brak akcji dostępnych dla tego statusu.</span>
        </div>
      )}
    </div>
  );
}
