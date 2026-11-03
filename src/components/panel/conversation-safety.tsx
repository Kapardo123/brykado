"use client";

import { useActionState, useState } from "react";
import { Flag, ShieldAlert, UserX } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { reportListingAction } from "@/lib/actions/listings";
import { emptyActionState } from "@/lib/action-types";
import { REPORT_REASONS } from "@/lib/constants";
import { blockUserAction } from "@/lib/actions/messages";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

export function ConversationSafety({
  listingId,
  conversationId,
  otherUserId,
  otherName,
}: {
  listingId: number;
  conversationId: number;
  otherUserId: number;
  otherName: string;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const [state, action] = useActionState(reportListingAction, emptyActionState);

  return (
    <>
      <button type="button" className="icon-button" onClick={() => setReportOpen(true)} aria-label="Zgłoś nadużycie" title="Zgłoś nadużycie">
        <Flag size={16} />
      </button>
      <form action={blockUserAction}>
        <input type="hidden" name="userId" value={otherUserId} />
        <input type="hidden" name="conversationId" value={conversationId} />
        <ConfirmSubmitButton
          className="icon-button"
          message={`Czy zablokować ${otherName}? Nie będziecie mogli wysyłać do siebie wiadomości ani propozycji.`}
        >
          <UserX size={16} />
        </ConfirmSubmitButton>
      </form>
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Zgłoś nadużycie"
        description="Zgłoszenie trafi do moderacji. Rozmowa pozostaje prywatna."
      >
        {state.success ? (
          <div className="stack-md">
            <div className="alert alert-success">{state.success}</div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => setReportOpen(false)}>Zamknij</button>
          </div>
        ) : (
          <form action={action} className="stack-md">
            <input type="hidden" name="listingId" value={listingId} />
            <div className="field">
              <span className="field-label">Powód</span>
              <div className="report-reason-grid">
                {REPORT_REASONS.map((reason) => (
                  <label key={reason.value}>
                    <input type="radio" name="reason" value={reason.value} />
                    {reason.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="conversation-report-description">Opis</label>
              <textarea id="conversation-report-description" name="description" className="textarea" rows={4} minLength={10} maxLength={2000} required placeholder="Opisz, co się wydarzyło…" />
            </div>
            {state.error ? <div className="alert alert-error">{state.error}</div> : null}
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Anuluj</button>
              <button type="submit" className="btn btn-danger-ghost"><ShieldAlert size={15} /> Wyślij zgłoszenie</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
