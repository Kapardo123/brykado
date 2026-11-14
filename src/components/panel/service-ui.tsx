import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/*
 * Wspólne klocki widoków Brykado Deal / Swap / Proof w panelu.
 * Jedna struktura, jeden arkusz (styles/services.css), kolor zależny od `tone`.
 */

export type ServiceTone = "deal" | "swap" | "proof";

/** Grafiki marki z zestawu loha (public/brand/services). */
export const SERVICE_ART: Record<ServiceTone, { name: string; logo: string; badge: string }> = {
  deal: { name: "Brykado Deal", logo: "/brand/services/deal-logo.webp", badge: "/brand/services/deal-badge.webp" },
  swap: { name: "Brykado Swap", logo: "/brand/services/swap-logo.webp", badge: "/brand/services/swap-badge.webp" },
  proof: { name: "Brykado Proof", logo: "/brand/services/proof-logo.webp", badge: "/brand/services/proof-badge.webp" },
};

export const BRAND_MARK = "/brand/services/brykado-mark.webp";

export function ServiceBadge({ tone, size = 48 }: { tone: ServiceTone; size?: number }) {
  return <img src={SERVICE_ART[tone].badge} alt="" width={size} height={size} className="svc-badge-img" />;
}

export function ServicePage({ tone, children }: { tone: ServiceTone | "panel"; children: ReactNode }) {
  return <div className={`svc svc-${tone}`}>{children}</div>;
}

export function ServiceHeader({
  brand,
  icon,
  eyebrow,
  title,
  description,
  meta,
  actions,
  back,
}: {
  /** Strona główna modułu: zamiast ikony i nadtytułu pokazuje logotyp usługi. */
  brand?: ServiceTone;
  icon?: ReactNode;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="svc-header">
      {back ? (
        <Link href={back.href} className="svc-back">
          <ArrowLeft size={14} /> {back.label}
        </Link>
      ) : null}
      <div className="svc-header-row">
        {icon && !brand ? <span className="svc-header-icon">{icon}</span> : null}
        <div className="svc-header-copy">
          {brand ? (
            <img
              src={SERVICE_ART[brand].logo}
              alt={SERVICE_ART[brand].name}
              className="svc-header-logo"
              width={177}
              height={56}
            />
          ) : eyebrow ? (
            <span className="svc-eyebrow">{eyebrow}</span>
          ) : null}
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
          {meta ? <div className="svc-header-meta">{meta}</div> : null}
        </div>
        {actions ? <div className="svc-header-actions">{actions}</div> : null}
      </div>
    </header>
  );
}

export function ServiceStats({
  items,
}: {
  items: Array<{ value: number | string; label: string; href?: string; highlight?: boolean }>;
}) {
  return (
    <div className="svc-stats">
      {items.map((item) => {
        const content = (
          <>
            <span className="svc-stat-copy">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </span>
          </>
        );
        const className = `svc-stat${item.highlight ? " is-highlight" : ""}`;
        return item.href ? (
          <Link key={item.label} href={item.href} className={className}>
            {content}
          </Link>
        ) : (
          <div key={item.label} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export function ServiceTabs({
  label,
  items,
}: {
  label: string;
  items: Array<{ href: string; label: string; count?: number; active?: boolean; attention?: number }>;
}) {
  return (
    <nav className="svc-tabs" aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`svc-tab${item.active ? " is-active" : ""}`}
          aria-current={item.active ? "page" : undefined}
        >
          {item.label}
          {typeof item.count === "number" ? <span className="svc-tab-count">{item.count}</span> : null}
          {item.attention ? (
            <span className="svc-tab-dot" aria-label={`${item.attention} do odpowiedzi`} />
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

export function ServiceSection({
  title,
  description,
  aside,
  children,
  flush = false,
  id,
  className = "",
}: {
  title?: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <section className={`svc-card${className ? ` ${className}` : ""}`} id={id}>
      {title ? (
        <div className="svc-card-head">
          <div>
            <h2>{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
          {aside ? <div className="svc-card-aside">{aside}</div> : null}
        </div>
      ) : null}
      <div className={flush ? "svc-card-flush" : "svc-card-body"}>{children}</div>
    </section>
  );
}

export function ServiceNotice({
  icon,
  children,
  action,
  tone = "neutral",
}: {
  icon: ReactNode;
  children: ReactNode;
  action?: { href: string; label: string };
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
}) {
  return (
    <div className={`svc-notice is-${tone}`} role={tone === "danger" ? "alert" : undefined}>
      <span className="svc-notice-icon">{icon}</span>
      <div className="svc-notice-copy">{children}</div>
      {action ? (
        <Link href={action.href} className="svc-notice-link">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function KeyValueList({ rows }: { rows: Array<{ label: string; value: ReactNode } | null | false> }) {
  return (
    <dl className="svc-kv">
      {rows.filter(Boolean).map((row) => {
        const item = row as { label: string; value: ReactNode };
        return (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function Timeline({ children }: { children: ReactNode }) {
  return <ol className="svc-timeline">{children}</ol>;
}

export function TimelineItem({
  marker,
  title,
  meta,
  value,
  message,
  footer,
  mine = false,
  state,
}: {
  marker: ReactNode;
  title: ReactNode;
  meta: ReactNode;
  value?: ReactNode;
  message?: string | null;
  footer?: ReactNode;
  mine?: boolean;
  state?: "accepted" | "pending" | "muted";
}) {
  return (
    <li className={`svc-tl-item${mine ? " is-mine" : ""}${state ? ` is-${state}` : ""}`}>
      <span className="svc-tl-marker">{marker}</span>
      <div className="svc-tl-body">
        <div className="svc-tl-head">
          <div>
            <strong>{title}</strong>
            <span>{meta}</span>
          </div>
          {value ? <strong className="svc-tl-value">{value}</strong> : null}
        </div>
        {message ? <p className="svc-tl-message">{message}</p> : null}
        {footer ? <div className="svc-tl-footer">{footer}</div> : null}
      </div>
    </li>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="svc-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
      aria-label={label}
    >
      <span style={{ width: `${safe}%` }} />
    </div>
  );
}

export function VehicleThumb({ src }: { src?: string | null }) {
  return src ? (
    <img src={src} alt="" className="svc-thumb" loading="lazy" />
  ) : (
    <span className="svc-thumb svc-thumb-empty" aria-hidden="true">
      <img src={BRAND_MARK} alt="" />
    </span>
  );
}

export function ServiceEmpty({
  tone,
  icon,
  title,
  description,
  actions,
  hint,
}: {
  /** Gdy podany, zamiast ikony pokazuje odznakę usługi. */
  tone?: ServiceTone;
  icon?: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="svc-empty">
      {tone ? (
        <img src={SERVICE_ART[tone].badge} alt="" width={88} height={88} className="svc-empty-badge" />
      ) : icon ? (
        <span className="svc-empty-icon">{icon}</span>
      ) : null}
      <h3>{title}</h3>
      <p>{description}</p>
      {actions ? <div className="svc-empty-actions">{actions}</div> : null}
      {hint ? <div className="svc-empty-hint">{hint}</div> : null}
    </div>
  );
}
