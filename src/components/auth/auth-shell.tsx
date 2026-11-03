import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, HandCoins, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="auth-page">
      <div className="container auth-shell">
        <section className="auth-visual">
          <div className="auth-visual-photo" aria-hidden="true" />
          <div className="auth-visual-overlay" aria-hidden="true" />
          <div className="auth-visual-content">
            <span className="auth-visual-kicker">BRYKADO.PL</span>
            <h2>
              Sprzedawaj bez opłat. <br />
              Negocjuj bez zgadywania.
            </h2>
            <p>
              Jedno konto, żeby kupować, sprzedawać, dokumentować stan auta
              i proponować zamiany.
            </p>
            <div className="auth-benefits">
              <div>
                <span><HandCoins size={17} /></span>
                <div>
                  <strong>Brykado Deal</strong>
                  <small>Propozycje i kontroferty w jednym miejscu.</small>
                </div>
              </div>
              <div>
                <span><ShieldCheck size={17} /></span>
                <div>
                  <strong>Brykado Proof</strong>
                  <small>Uporządkowana dokumentacja stanu pojazdu.</small>
                </div>
              </div>
              <div>
                <span><ArrowLeftRight size={17} /></span>
                <div>
                  <strong>Brykado Swap</strong>
                  <small>Zamień auto bez konieczności sprzedaży.</small>
                </div>
              </div>
            </div>
            <div className="auth-zero">0 zł za ogłoszenie · bez prowizji</div>
          </div>
        </section>
        <section className="auth-form-pane">
          <Link href="/" className="auth-back">
            <ArrowLeft size={14} /> Wróć na stronę główną
          </Link>
          <div className="auth-brand">
            <Logo href={null} />
          </div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          {footer ? <div className="auth-footer">{footer}</div> : null}
        </section>
      </div>
    </div>
  );
}
