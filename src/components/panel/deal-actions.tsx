"use client";

import { MESSAGES } from "@/lib/messages";
import { useActionState, useState } from "react";
import { Check, HandCoins, Loader2, RotateCcw, X } from "lucide-react";
import { dealAction } from "@/lib/actions/deal";
import { emptyActionState } from "@/lib/action-types";
import { formatPrice } from "@/lib/format";
import type { DealOffer } from "@/lib/types";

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

  return (
    <div className="deal-actions">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}

      {status === "accepted" ? (
        <form action={action} className="stack-sm">
          <input type="hidden" name="negotiationId" value={negotiationId} />
          <input type="hidden" name="action" value="close" />
          <p className="tiny muted">
            Porozumienie zostało osiągnięte. Możesz zamknąć negocjację, gdy ustalicie dalsze kroki.
            Zamknięcie nie jest umową sprzedaży.
          </p>
          <button type="submit" className="btn btn-outline" disabled={pending}>
            {pending ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Zamknij negocjację
          </button>
        </form>
      ) : canRespond ? (
        <>
          <div className="deal-response-buttons">
            <form action={action} className="deal-response-form">
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <button type="submit" name="action" value="accept" className="btn btn-primary" disabled={pending}>
                <Check size={16} /> Akceptuj {latestPending ? formatPrice(latestPending.amount) : ""}
              </button>
            </form>
            <form action={action} className="deal-response-form">
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <button type="submit" name="action" value="reject" className="btn btn-outline" disabled={pending}>
                <X size={16} /> Odrzuć
              </button>
            </form>
            <button type="button" className="btn btn-outline" onClick={() => setCounterOpen((value) => !value)} disabled={pending}>
              <RotateCcw size={16} /> Kontroferta
            </button>
          </div>
          {counterOpen ? (
            <form action={action} className="deal-counter-form">
              <input type="hidden" name="negotiationId" value={negotiationId} />
              <input type="hidden" name="action" value="counter" />
              <div className="deal-counter-grid">
                <div className="field">
                  <label htmlFor="deal-counter-amount">Twoja kontroferta</label>
                  <div className="input-group">
                    <input
                      id="deal-counter-amount"
                      name="amount"
                      type="number"
                      min={1}
                      step={1}
                      className="input"
                      value={counterAmount}
                      onChange={(event) => setCounterAmount(event.target.value)}
                      required
                    />
                    <span className="input-suffix">zł</span>
                  </div>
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
                <label htmlFor="deal-counter-message">Wiadomość (opcjonalnie)</label>
                <textarea id="deal-counter-message" name="message" className="textarea" rows={3} maxLength={1000} placeholder="Dodaj uzasadnienie lub warunki…" />
              </div>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? <Loader2 size={15} className="spin" /> : <HandCoins size={16} />} Wyślij kontrofertę
              </button>
            </form>
          ) : null}
          <form action={action}>
            <input type="hidden" name="negotiationId" value={negotiationId} />
            <input type="hidden" name="action" value="cancel" />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>
              Anuluj negocjację
            </button>
          </form>
        </>
      ) : waiting ? (
        <div className="deal-waiting">
          <span><Loader2 size={16} /> {MESSAGES.awaitingResponse}</span>
          <p>Twoja propozycja jest zapisana. Druga strona może ją zaakceptować, odrzucić lub odpowiedzieć kontrofertą.</p>
          <form action={action}>
            <input type="hidden" name="negotiationId" value={negotiationId} />
            <input type="hidden" name="action" value="cancel" />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>
              Anuluj propozycję
            </button>
          </form>
        </div>
      ) : (
        <div className="deal-waiting">
          <span>Brak aktywnej propozycji do odpowiedzi.</span>
          <p>Możesz napisać do drugiej strony w wiadomościach.</p>
          <form action={action}>
            <input type="hidden" name="negotiationId" value={negotiationId} />
            <input type="hidden" name="action" value="cancel" />
            <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Anuluj negocjację</button>
          </form>
        </div>
      )}
    </div>
  );
}
