"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { BriefcaseBusiness, Eye, EyeOff, UserRound } from "lucide-react";
import { registerAction } from "@/lib/actions/auth";
import { emptyActionState } from "@/lib/action-types";

export function RegisterForm({
  next,
  initialType,
}: {
  next: string;
  initialType: "private" | "professional";
}) {
  const [state, action, pending] = useActionState(registerAction, emptyActionState);
  const [type, setType] = useState<"private" | "professional">(initialType);
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="auth-form">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="accountType" value={type} />
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}

      <div className="account-type-grid">
        <button
          type="button"
          className={`account-type-card${type === "private" ? " active" : ""}`}
          onClick={() => setType("private")}
        >
          <span><UserRound size={19} /></span>
          <strong>Osoba prywatna</strong>
          <small>Kupuję lub sprzedaję własne auto</small>
        </button>
        <button
          type="button"
          className={`account-type-card${type === "professional" ? " active" : ""}`}
          onClick={() => setType("professional")}
        >
          <span><BriefcaseBusiness size={19} /></span>
          <strong>Firma / komis</strong>
          <small>Prowadzę sprzedaż samochodów</small>
        </button>
      </div>

      <div className="form-grid">
        <div className={`field form-span-2`}>
          <label htmlFor="register-name">Imię i nazwisko lub nazwa wyświetlana</label>
          <input
            id="register-name"
            name="displayName"
            className={`input${state.fieldErrors?.displayName ? " input-error" : ""}`}
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
            placeholder="np. Anna Nowak"
          />
          {state.fieldErrors?.displayName ? <span className="field-error">{state.fieldErrors.displayName}</span> : null}
        </div>
        <div className="field form-span-2">
          <label htmlFor="register-email">Adres e-mail</label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            className={`input${state.fieldErrors?.email ? " input-error" : ""}`}
            required
            placeholder="twoj@email.pl"
          />
          {state.fieldErrors?.email ? <span className="field-error">{state.fieldErrors.email}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="register-city">Miejscowość</label>
          <input
            id="register-city"
            name="city"
            className={`input${state.fieldErrors?.city ? " input-error" : ""}`}
            autoComplete="address-level2"
            required
            placeholder="np. Warszawa"
          />
          {state.fieldErrors?.city ? <span className="field-error">{state.fieldErrors.city}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="register-phone">Telefon (opcjonalnie)</label>
          <input
            id="register-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="input"
            placeholder="np. 600 000 000"
          />
        </div>
      </div>

      {type === "professional" ? (
        <div className="register-business-block">
          <span className="register-block-title">Dane firmy</span>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="register-business">Nazwa firmy</label>
              <input
                id="register-business"
                name="businessName"
                className={`input${state.fieldErrors?.businessName ? " input-error" : ""}`}
                placeholder="np. Auto Kowalski"
              />
              {state.fieldErrors?.businessName ? <span className="field-error">{state.fieldErrors.businessName}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="register-nip">NIP (opcjonalnie)</label>
              <input
                id="register-nip"
                name="nip"
                inputMode="numeric"
                className={`input${state.fieldErrors?.nip ? " input-error" : ""}`}
                placeholder="10 cyfr"
              />
              {state.fieldErrors?.nip ? <span className="field-error">{state.fieldErrors.nip}</span> : null}
            </div>
          </div>
          <p className="field-hint">
            Profil firmy można uzupełnić w panelu. Weryfikacja odbywa się po sprawdzeniu
            danych przez moderację.
          </p>
        </div>
      ) : null}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="register-password">Hasło</label>
          <div className="password-field">
            <input
              id="register-password"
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
          {state.fieldErrors?.password ? (
            <span className="field-error">{state.fieldErrors.password}</span>
          ) : (
            <span className="field-hint">Minimum 10 znaków, litera i cyfra.</span>
          )}
        </div>
        <div className="field">
          <label htmlFor="register-confirm">Powtórz hasło</label>
          <input
            id="register-confirm"
            name="confirmPassword"
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            className={`input${state.fieldErrors?.confirmPassword ? " input-error" : ""}`}
            required
          />
          {state.fieldErrors?.confirmPassword ? (
            <span className="field-error">{state.fieldErrors.confirmPassword}</span>
          ) : null}
        </div>
      </div>

      <label className="checkbox-label auth-consent">
        <input type="checkbox" name="terms" required />
        <span>
          Akceptuję <Link href="/regulamin" target="_blank">regulamin</Link> oraz{" "}
          <Link href="/polityka-prywatnosci" target="_blank">politykę prywatności</Link>.
          Rozumiem, że BRYKADO nie jest stroną transakcji.
        </span>
      </label>
      {state.fieldErrors?.terms ? <span className="field-error">{state.fieldErrors.terms}</span> : null}
      <label className="checkbox-label auth-consent">
        <input type="checkbox" name="marketing" />
        <span>
          Chcę otrzymywać informacje o nowościach i funkcjach BRYKADO. Zgodę mogę wycofać
          w każdej chwili.
        </span>
      </label>

      <button type="submit" className="btn btn-primary btn-block btn-lg auth-submit" disabled={pending}>
        {pending ? "Tworzenie konta…" : "Utwórz konto bezpłatnie"}
      </button>
      <p className="auth-switch">
        Masz już konto?{" "}
        <Link href={`/logowanie${next ? `?dalszy=${encodeURIComponent(next)}` : ""}`}>Zaloguj się</Link>
      </p>
      <p className="auth-zero-note">0 zł za dodanie ogłoszenia · bez prowizji od sprzedaży</p>
    </form>
  );
}
