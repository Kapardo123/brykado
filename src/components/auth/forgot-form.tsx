"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { requestPasswordResetAction } from "@/lib/actions/auth";
import { emptyActionState } from "@/lib/action-types";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, emptyActionState);
  return (
    <form action={action} className="auth-form">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? (
        <div className="alert alert-success">
          <Mail size={17} />
          <span>{state.success}</span>
        </div>
      ) : null}
      {state.resetUrl ? (
        <div className="alert alert-info">
          <span>
            <strong>Środowisko deweloperskie:</strong> e-mail nie jest skonfigurowany.
            Otwórz link resetowania bezpośrednio:
          </span>
          <Link href={state.resetUrl}>Ustaw nowe hasło</Link>
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="forgot-email">Adres e-mail powiązany z kontem</label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          className="input"
          required
          placeholder="twoj@email.pl"
        />
      </div>
      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={pending}>
        {pending ? "Wysyłanie…" : "Wyślij link do zmiany hasła"} <ArrowRight size={16} />
      </button>
      <p className="auth-switch">
        Pamiętasz hasło? <Link href="/logowanie">Wróć do logowania</Link>
      </p>
    </form>
  );
}
