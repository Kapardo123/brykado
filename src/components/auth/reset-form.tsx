"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { resetPasswordAction } from "@/lib/actions/auth";
import { emptyActionState } from "@/lib/action-types";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, emptyActionState);
  const [visible, setVisible] = useState(false);
  return (
    <form action={action} className="auth-form">
      <input type="hidden" name="token" value={token} />
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      <div className="field">
        <label htmlFor="reset-password">Nowe hasło</label>
        <div className="password-field">
          <input
            id="reset-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            className={`input${state.fieldErrors?.password ? " input-error" : ""}`}
            required
            minLength={10}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
          >
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {state.fieldErrors?.password ? <span className="field-error">{state.fieldErrors.password}</span> : (
          <span className="field-hint">Minimum 10 znaków, litera i cyfra.</span>
        )}
      </div>
      <div className="field">
        <label htmlFor="reset-confirm">Powtórz nowe hasło</label>
        <input
          id="reset-confirm"
          name="confirmPassword"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          className={`input${state.fieldErrors?.confirmPassword ? " input-error" : ""}`}
          required
        />
        {state.fieldErrors?.confirmPassword ? <span className="field-error">{state.fieldErrors.confirmPassword}</span> : null}
      </div>
      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={pending}>
        {pending ? "Zapisywanie…" : <>Ustaw nowe hasło <KeyRound size={16} /></>}
      </button>
      <p className="auth-switch">
        <Link href="/logowanie">Wróć do logowania</Link>
      </p>
    </form>
  );
}
