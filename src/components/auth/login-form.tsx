"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, LockKeyhole, LogIn } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { emptyActionState } from "@/lib/action-types";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, emptyActionState);
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="auth-form">
      <input type="hidden" name="next" value={next} />
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      <div className="field">
        <label htmlFor="login-email">Adres e-mail</label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          className={`input${state.fieldErrors?.email ? " input-error" : ""}`}
          required
          placeholder="twoj@email.pl"
        />
      </div>
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="login-password">Hasło</label>
          <Link href="/odzyskaj-haslo">Nie pamiętasz hasła?</Link>
        </div>
        <div className="password-field">
          <input
            id="login-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            className="input"
            required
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
      </div>
      <button type="submit" className="btn btn-primary btn-block btn-lg auth-submit" disabled={pending}>
        {pending ? "Logowanie…" : "Zaloguj się"}
        {!pending ? <LogIn size={17} /> : <LockKeyhole size={17} />}
      </button>
      <p className="auth-switch">
        Nie masz konta?{" "}
        <Link href={`/rejestracja${next ? `?dalszy=${encodeURIComponent(next)}` : ""}`}>
          Zarejestruj się bezpłatnie
        </Link>
      </p>
    </form>
  );
}
