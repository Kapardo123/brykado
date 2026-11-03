"use client";

import { useActionState } from "react";
import { Building2, Check, Save } from "lucide-react";
import { emptyActionState } from "@/lib/action-types";
import { createBusinessAction, updateBusinessAction } from "@/lib/actions/user";

export function BusinessProfileForm({
  business,
}: {
  business: {
    name: string;
    nip: string;
    description: string;
    address: string;
    city: string;
    postalCode: string;
    region: string;
    phone: string;
    email: string;
    website: string;
    openingHours: string;
  };
}) {
  const [state, action, pending] = useActionState(updateBusinessAction, emptyActionState);
  return (
    <form action={action} className="settings-form">
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      {state.success ? <div className="alert alert-success"><Check size={16} /> {state.success}</div> : null}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="business-name">Nazwa firmy *</label>
          <input id="business-name" name="name" className="input" defaultValue={business.name} required maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="business-nip">NIP</label>
          <input id="business-nip" name="nip" className="input" defaultValue={business.nip} inputMode="numeric" maxLength={10} />
        </div>
        <div className="field form-span-2">
          <label htmlFor="business-description">Opis firmy</label>
          <textarea id="business-description" name="description" className="textarea" rows={4} defaultValue={business.description} maxLength={3000} placeholder="Czym się zajmujecie, skąd pochodzą auta, czy oferujecie finansowanie?" />
        </div>
        <div className="field">
          <label htmlFor="business-city">Miejscowość</label>
          <input id="business-city" name="city" className="input" defaultValue={business.city} />
        </div>
        <div className="field">
          <label htmlFor="business-region">Województwo / region</label>
          <input id="business-region" name="region" className="input" defaultValue={business.region} />
        </div>
        <div className="field">
          <label htmlFor="business-address">Adres</label>
          <input id="business-address" name="address" className="input" defaultValue={business.address} />
        </div>
        <div className="field">
          <label htmlFor="business-postal">Kod pocztowy</label>
          <input id="business-postal" name="postalCode" className="input" defaultValue={business.postalCode} />
        </div>
        <div className="field">
          <label htmlFor="business-phone">Telefon</label>
          <input id="business-phone" name="phone" type="tel" className="input" defaultValue={business.phone} />
        </div>
        <div className="field">
          <label htmlFor="business-email">E-mail</label>
          <input id="business-email" name="email" type="email" className="input" defaultValue={business.email} />
        </div>
        <div className="field">
          <label htmlFor="business-website">Strona internetowa</label>
          <input id="business-website" name="website" type="url" className="input" defaultValue={business.website} placeholder="https://" />
        </div>
        <div className="field">
          <label htmlFor="business-hours">Godziny pracy</label>
          <input id="business-hours" name="openingHours" className="input" defaultValue={business.openingHours} placeholder="np. Pon.–pt. 9:00–18:00" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        <Save size={14} /> {pending ? "Zapisywanie…" : "Zapisz profil firmy"}
      </button>
    </form>
  );
}

export function CreateBusinessForm({ defaultEmail, defaultCity }: { defaultEmail: string; defaultCity: string }) {
  const [state, action, pending] = useActionState(createBusinessAction, emptyActionState);
  return (
    <form action={action} className="business-create-form">
      <span className="proof-intro-icon"><Building2 size={24} /></span>
      <h2>Załóż profil firmy</h2>
      <p>
        Profil firmy pozwala pokazać nazwę, dane kontaktowe i logo przy ogłoszeniach.
        Wystawianie pojazdów pozostaje bezpłatne. Weryfikacja odbywa się po sprawdzeniu danych.
      </p>
      {state.error ? <div className="alert alert-error">{state.error}</div> : null}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="create-business-name">Nazwa firmy *</label>
          <input id="create-business-name" name="name" className="input" required />
        </div>
        <div className="field">
          <label htmlFor="create-business-nip">NIP</label>
          <input id="create-business-nip" name="nip" className="input" inputMode="numeric" maxLength={10} />
        </div>
        <div className="field">
          <label htmlFor="create-business-city">Miejscowość</label>
          <input id="create-business-city" name="city" className="input" defaultValue={defaultCity} />
        </div>
        <div className="field">
          <label htmlFor="create-business-email">E-mail</label>
          <input id="create-business-email" name="email" type="email" className="input" defaultValue={defaultEmail} />
        </div>
        <div className="field">
          <label htmlFor="create-business-phone">Telefon</label>
          <input id="create-business-phone" name="phone" type="tel" className="input" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Tworzenie…" : "Utwórz profil firmy"}
      </button>
    </form>
  );
}
