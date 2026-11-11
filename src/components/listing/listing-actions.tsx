"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  Check,
  Eye,
  Flag,
  HandCoins,
  MessageCircle,
  Pencil,
  Phone,
  Settings2,
  TriangleAlert,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/action-types";
import { createDealAction } from "@/lib/actions/deal";
import { reportListingAction, startConversationAction } from "@/lib/actions/listings";
import { REPORT_REASONS } from "@/lib/constants";
import { formatPrice } from "@/lib/format";

interface Props {
  listingId: number;
  title: string;
  price: number;
  dealEnabled: boolean;
  swapAvailable: boolean;
  sellerName: string;
  sellerPhone: string | null;
  sellerPhoneAvailable: boolean;
  isActive: boolean;
  isOwner: boolean;
  isLoggedIn: boolean;
}

export function ListingActions({
  listingId,
  title,
  price,
  dealEnabled,
  swapAvailable,
  sellerName,
  sellerPhone,
  sellerPhoneAvailable,
  isActive,
  isOwner,
  isLoggedIn,
}: Props) {
  const [contactOpen, setContactOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [amount, setAmount] = useState("");
  const router = useRouter();
  const pathname = usePathname();

  const [contactState, contactAction] = useActionState(startConversationAction, emptyActionState);
  const [offerState, offerAction] = useActionState(createDealAction, emptyActionState);
  const [reportState, reportAction] = useActionState(reportListingAction, emptyActionState);

  useEffect(() => {
    if (contactState.redirectTo) router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
  }, [contactState.redirectTo, pathname, router]);
  useEffect(() => {
    if (offerState.redirectTo) router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
  }, [offerState.redirectTo, pathname, router]);
  useEffect(() => {
    if (reportState.redirectTo) router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
  }, [reportState.redirectTo, pathname, router]);

  const amountNumber = Number(amount.replace(/\s/g, "").replace(",", "."));
  const difference = Number.isFinite(amountNumber) && amountNumber > 0 ? amountNumber - price : 0;
  const initials = sellerName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  function requireLogin(target: () => void) {
    if (!isLoggedIn) {
      router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
      return;
    }
    target();
  }

  const contactIsPrimary = !(isActive && dealEnabled);

  return (
    <>
      <div className="listing-buybox">
        <div className="listing-buybox-price">
          <span className="listing-buybox-label">Cena ofertowa</span>
          <strong>{formatPrice(price)}</strong>
          <span className="listing-buybox-note">
            {dealEnabled ? "Możliwa negocjacja przez Brykado Deal" : "Cena ustalona przez sprzedającego"}
          </span>
        </div>

        {!isActive && !isOwner ? (
          <div className="listing-buybox-alert">
            To ogłoszenie nie jest już aktywne. Sprawdź podobne samochody.
          </div>
        ) : null}

        {isOwner ? (
          <div className="listing-owner-actions">
            <span className="listing-owner-label">To Twoje ogłoszenie</span>
            <Link href={`/panel/ogloszenia/${listingId}/edytuj`} className="btn btn-primary btn-block">
              <Pencil size={17} /> Edytuj ogłoszenie
            </Link>
            <Link href="/panel/ogloszenia" className="btn btn-outline btn-block">
              <Settings2 size={17} /> Zarządzaj ogłoszeniem
            </Link>
            <a
              href={pathname}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-block"
            >
              <Eye size={17} /> Zobacz widok kupującego
            </a>
          </div>
        ) : (
          <div className="listing-buybox-actions">
            {isActive && dealEnabled ? (
              <button
                type="button"
                className="btn btn-primary btn-block listing-action-primary"
                onClick={() => requireLogin(() => setOfferOpen(true))}
              >
                <HandCoins size={18} /> Zaproponuj swoją cenę
              </button>
            ) : null}
            {isActive && swapAvailable ? (
              <Link
                href={
                  isLoggedIn
                    ? `/panel/swap/nowa?cel=${listingId}`
                    : `/logowanie?dalszy=${encodeURIComponent(`/panel/swap/nowa?cel=${listingId}`)}`
                }
                className="btn btn-swap btn-block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/icons/swap.svg" alt="" width={18} height={18} className="button-brand-icon" /> Zaproponuj zamianę
              </Link>
            ) : null}
            <button
              type="button"
              className={`btn ${contactIsPrimary ? "btn-primary" : "btn-contact"} btn-block`}
              onClick={() => requireLogin(() => setContactOpen(true))}
            >
              <MessageCircle size={17} /> Napisz do sprzedającego
            </button>
            {!isActive ? (
              <Link href="/samochody" className="btn btn-outline btn-block">
                Zobacz aktywne ogłoszenia
              </Link>
            ) : null}
            {sellerPhoneAvailable ? (
              phoneVisible && sellerPhone ? (
                <a
                  href={`tel:${sellerPhone.replace(/\s/g, "")}`}
                  className="btn btn-ghost btn-block listing-phone-action"
                >
                  <Phone size={16} /> {sellerPhone}
                </a>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-block listing-phone-action"
                  onClick={() => {
                    if (!isLoggedIn) {
                      router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
                      return;
                    }
                    setPhoneVisible(true);
                  }}
                >
                  <Phone size={16} /> Pokaż numer telefonu
                </button>
              )
            ) : null}
          </div>
        )}

        {isActive && dealEnabled && !isOwner ? (
          <p className="listing-buybox-hint">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/icons/deal.svg" alt="" width={14} height={14} className="listing-buybox-hint-icon" />
            Negocjuj cenę bezpośrednio na platformie — bez wychodzenia z Brykado.
          </p>
        ) : null}

        {!isOwner ? (
          <button
            type="button"
            className="listing-report-link"
            onClick={() => requireLogin(() => setReportOpen(true))}
          >
            <Flag size={13} /> Zgłoś to ogłoszenie
          </button>
        ) : null}
      </div>

      {isActive ? (
        <div className="mobile-contact-bar">
          <div className="mobile-contact-price">
            <span>Cena ofertowa</span>
            <strong>{formatPrice(price)}</strong>
          </div>
          {!isOwner ? (
            <>
              {dealEnabled ? (
                <button
                  type="button"
                  className="mobile-bar-icon"
                  onClick={() => requireLogin(() => setContactOpen(true))}
                  aria-label="Napisz do sprzedającego"
                >
                  <MessageCircle size={18} />
                </button>
              ) : null}
              {swapAvailable ? (
                <Link
                  href={
                    isLoggedIn
                      ? `/panel/swap/nowa?cel=${listingId}`
                      : `/logowanie?dalszy=${encodeURIComponent(`/panel/swap/nowa?cel=${listingId}`)}`
                  }
                  className="mobile-bar-icon"
                  aria-label="Zaproponuj zamianę"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/icons/swap.svg" alt="" width={18} height={18} />
                </Link>
              ) : null}
              {dealEnabled ? (
                <button
                  type="button"
                  className="btn btn-primary mobile-bar-primary"
                  onClick={() => requireLogin(() => setOfferOpen(true))}
                >
                  <HandCoins size={17} /> Zaproponuj cenę
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary mobile-bar-primary"
                  onClick={() => requireLogin(() => setContactOpen(true))}
                >
                  <MessageCircle size={17} /> Napisz
                </button>
              )}
            </>
          ) : (
            <Link href="/panel/ogloszenia" className="btn btn-primary mobile-bar-primary">
              <Settings2 size={17} /> Zarządzaj
            </Link>
          )}
        </div>
      ) : null}

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Napisz do sprzedającego"
        description={`Zapytaj o ${title}. Rozmowa będzie widoczna w panelu wiadomości.`}
      >
        <form action={contactAction} className="stack-md">
          <input type="hidden" name="listingId" value={listingId} />
          <div className="contact-form-head">
            <span className="contact-seller-avatar">{initials || "B"}</span>
            <div>
              <strong className="small">{sellerName}</strong>
              <p className="tiny muted">Wiadomości prywatne widoczne tylko dla uczestników.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="contact-message">Wiadomość</label>
            <textarea
              id="contact-message"
              name="message"
              className="textarea"
              rows={5}
              required
              maxLength={4000}
              placeholder="Dzień dobry, chciałbym zapytać o dostępność samochodu i możliwość oględzin…"
            />
          </div>
          {contactState.error ? <div className="alert alert-error">{contactState.error}</div> : null}
          <div className="notice">
            Nie wysyłaj zadatku bez sprawdzenia samochodu i dokumentów. Umów oględziny
            w bezpiecznym miejscu.
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setContactOpen(false)}>
              Anuluj
            </button>
            <SubmitButton pendingLabel="Wysyłanie…">
              <MessageCircle size={16} /> Wyślij wiadomość
            </SubmitButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        title="Zaproponuj cenę"
        description="Brykado Deal zapisuje historię propozycji dla Ciebie i sprzedającego."
      >
        <form action={offerAction} className="stack-md">
          <input type="hidden" name="listingId" value={listingId} />
          <div className="offer-summary">
            <span>Aktualna cena</span>
            <strong>{formatPrice(price)}</strong>
          </div>
          <div className="field">
            <label htmlFor="offer-amount">Twoja propozycja</label>
            <div className="input-group">
              <input
                id="offer-amount"
                name="amount"
                type="number"
                min={1}
                step={1}
                required
                className="input"
                placeholder="np. 82 000"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <span className="input-suffix">zł</span>
            </div>
          </div>
          {difference !== 0 ? (
            <div className="offer-difference">
              <span>Różnica względem ceny ofertowej</span>
              <strong className={difference < 0 ? "text-success" : ""}>
                {difference < 0 ? "−" : "+"}
                {formatPrice(Math.abs(difference))}
              </strong>
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="offer-expiry">Propozycja ważna przez</label>
            <select id="offer-expiry" name="expiresInHours" className="select" defaultValue="72">
              <option value="24">24 godziny</option>
              <option value="48">48 godzin</option>
              <option value="72">3 dni</option>
              <option value="168">7 dni</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="offer-message">Wiadomość (opcjonalnie)</label>
            <textarea
              id="offer-message"
              name="message"
              className="textarea"
              rows={3}
              maxLength={1000}
              placeholder="Np. propozycja po oględzinach, płatność od razu…"
            />
          </div>
          {offerState.error ? <div className="alert alert-error">{offerState.error}</div> : null}
          <div className="offer-note">
            Akceptacja propozycji nie oznacza zawarcia umowy sprzedaży ani przeniesienia
            własności. Warunki finalnej transakcji ustalacie bezpośrednio.
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setOfferOpen(false)}>
              Anuluj
            </button>
            <SubmitButton pendingLabel="Wysyłanie…">
              <HandCoins size={16} /> Wyślij propozycję
            </SubmitButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Zgłoś ogłoszenie"
        description="Zgłoszenie trafi do moderacji. Nie zostanie automatycznie pokazane sprzedającemu."
      >
        {reportState.success ? (
          <div className="stack-md">
            <div className="alert alert-success"><Check size={17} /> {reportState.success}</div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => setReportOpen(false)}>
              Zamknij
            </button>
          </div>
        ) : (
          <form action={reportAction} className="stack-md">
            <input type="hidden" name="listingId" value={listingId} />
            <div className="field">
              <span className="field-label">Powód zgłoszenia</span>
              <div className="report-reason-grid">
                {REPORT_REASONS.map((reason, index) => (
                  <label key={reason.value}>
                    <input
                      type="radio"
                      name="reason"
                      value={reason.value}
                      required
                      defaultChecked={index === 0}
                    />
                    {reason.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="report-description">Opisz problem</label>
              <textarea
                id="report-description"
                name="description"
                className="textarea"
                rows={4}
                minLength={10}
                maxLength={2000}
                required
                placeholder="Co jest niezgodne z ogłoszeniem lub budzi Twoje zastrzeżenia?"
              />
            </div>
            {reportState.error ? (
              <div className="alert alert-error"><TriangleAlert size={16} /> {reportState.error}</div>
            ) : null}
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>
                Anuluj
              </button>
              <SubmitButton className="btn btn-danger-ghost" pendingLabel="Wysyłanie…">
                <Flag size={15} /> Wyślij zgłoszenie
              </SubmitButton>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
