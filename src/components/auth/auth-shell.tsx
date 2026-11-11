import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brykado-logo-dark.webp"
              alt="Brykado.pl"
              width={1200}
              height={320}
              className="auth-visual-logo"
            />
            <h2>
              Sprzedawaj bez opłat. <br />
              Negocjuj bez zgadywania.
            </h2>
            <p>
              Jedno konto, żeby kupować, sprzedawać, dokumentować stan auta
              i proponować zamiany.
            </p>
            <div className="auth-benefits">
              <div className="auth-benefit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/brykado-deal-logo.webp"
                  alt="Brykado Deal"
                  width={900}
                  height={310}
                  className="auth-benefit-logo"
                />
              </div>
              <div className="auth-benefit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/brykado-proof-logo.webp"
                  alt="Brykado Proof"
                  width={900}
                  height={310}
                  className="auth-benefit-logo"
                />
              </div>
              <div className="auth-benefit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/brykado-swap-logo.webp"
                  alt="Brykado Swap"
                  width={900}
                  height={310}
                  className="auth-benefit-logo"
                />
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
            <Logo />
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
