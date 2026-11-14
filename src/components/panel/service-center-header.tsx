import type { ReactNode } from "react";

export function ServiceCenterHeader({
  tone,
  icon,
  title,
  description,
  actions,
}: {
  tone: "deal" | "swap" | "proof";
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className={`pv3-service-hero tone-${tone}`}>
      <span className="pv3-service-hero-icon">{icon}</span>
      <div className="pv3-service-hero-copy">
        <span>Systemy Brykado</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions ? <div className="pv3-service-hero-actions">{actions}</div> : null}
    </header>
  );
}
