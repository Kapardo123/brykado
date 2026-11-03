"use client";

import { useActionState } from "react";
import { Bell, Check, Save, ShieldCheck } from "lucide-react";
import { emptyActionState } from "@/lib/action-types";
import {
  changePasswordAction,
  updateNotificationsAction,
  updateProfileAction,
} from "@/lib/actions/user";

export function ProfileSettingsForm({
  displayName,
  phone,
  city,
  bio,
}: {
  displayName: string;
  phone: string;
  city: string;
  bio: string;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, emptyActionState);
  return (
    <form action={action} className="settings-form">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="settings-name">Imię i nazwisko lub nazwa</label>
          <input id="settings-name" name="displayName" className="input" defaultValue={displayName} required maxLength={80} />
          {state.fieldErrors?.displayName ? <span className="field-error">{state.fieldErrors.displayName}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="settings-phone">Telefon</label>
          <input id="settings-phone" name="phone" type="tel" className="input" defaultValue={phone} maxLength={30} />
        </div>
        <div className="field">
          <label htmlFor="settings-city">Miejscowość</label>
          <input id="settings-city" name="city" className="input" defaultValue={city} maxLength={80} />
        </div>
        <div className="field">
          <label htmlFor="settings-bio">O mnie</label>
          <textarea id="settings-bio" name="bio" className="textarea" rows={3} defaultValue={bio} maxLength={1200} />
          {state.fieldErrors?.bio ? <span className="field-error">{state.fieldErrors.bio}</span> : null}
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        <Save size={14} /> {pending ? "Zapisywanie…" : "Zapisz profil"}
      </button>
    </form>
  );
}

export function PasswordSettingsForm() {
  const [state, action, pending] = useActionState(changePasswordAction, emptyActionState);
  return (
    <form action={action} className="settings-form">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      <div className="form-grid form-grid-3">
        <div className="field">
          <label htmlFor="current-password">Obecne hasło</label>
          <input id="current-password" name="currentPassword" type="password" autoComplete="current-password" className="input" required />
          {state.fieldErrors?.currentPassword ? <span className="field-error">{state.fieldErrors.currentPassword}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="new-password">Nowe hasło</label>
          <input id="new-password" name="password" type="password" autoComplete="new-password" className="input" required minLength={10} />
          {state.fieldErrors?.password ? <span className="field-error">{state.fieldErrors.password}</span> : <span className="field-hint">Min. 10 znaków z literą i cyfrą.</span>}
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Powtórz nowe hasło</label>
          <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" className="input" required />
          {state.fieldErrors?.confirmPassword ? <span className="field-error">{state.fieldErrors.confirmPassword}</span> : null}
        </div>
      </div>
      <button type="submit" className="btn btn-outline btn-sm" disabled={pending}>
        <ShieldCheck size={14} /> {pending ? "Zmienianie…" : "Zmień hasło"}
      </button>
    </form>
  );
}

export function NotificationSettingsForm({
  notifyMessages,
  notifyDeals,
  notifySwaps,
  notifySavedSearches,
  marketing,
}: {
  notifyMessages: boolean;
  notifyDeals: boolean;
  notifySwaps: boolean;
  notifySavedSearches: boolean;
  marketing: boolean;
}) {
  const [state, action, pending] = useActionState(updateNotificationsAction, emptyActionState);
  return (
    <form action={action} className="settings-form">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}
      <div className="notification-settings-grid">
        <label className="notification-setting">
          <span><Bell size={15} /> Wiadomości</span>
          <span className="switch">
            <input type="checkbox" name="notifyMessages" defaultChecked={notifyMessages} />
            <span className="switch-track" />
          </span>
        </label>
        <label className="notification-setting">
          <span><Bell size={15} /> Negocjacje Deal</span>
          <span className="switch">
            <input type="checkbox" name="notifyDeals" defaultChecked={notifyDeals} />
            <span className="switch-track" />
          </span>
        </label>
        <label className="notification-setting">
          <span><Bell size={15} /> Propozycje Swap</span>
          <span className="switch">
            <input type="checkbox" name="notifySwaps" defaultChecked={notifySwaps} />
            <span className="switch-track" />
          </span>
        </label>
        <label className="notification-setting">
          <span><Bell size={15} /> Nowe wyniki zapisanych wyszukiwań</span>
          <span className="switch">
            <input type="checkbox" name="notifySavedSearches" defaultChecked={notifySavedSearches} />
            <span className="switch-track" />
          </span>
        </label>
        <label className="notification-setting">
          <span><Bell size={15} /> Komunikacja marketingowa</span>
          <span className="switch">
            <input type="checkbox" name="marketingConsent" defaultChecked={marketing} />
            <span className="switch-track" />
          </span>
        </label>
      </div>
      <p className="field-hint">Powiadomienia w serwisie są zapisywane w panelu. E-mail wymaga skonfigurowanego dostawcy.</p>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        <Save size={14} /> {pending ? "Zapisywanie…" : "Zapisz ustawienia"}
      </button>
    </form>
  );
}
