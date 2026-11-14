import Link from "next/link";
import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  context,
  action,
  secondaryAction,
  compact = false,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  context?: ReactNode;
  action?: { href: string; label: string };
  secondaryAction?: { href: string; label: string };
  compact?: boolean;
}) {
  return (
    <div className={`empty-state${compact ? " empty-state-compact" : ""}`}>
      {icon ? <div className="empty-state-icon">{icon}</div> : null}
      <h3>{title}</h3>
      <p>{description}</p>
      {context ? <div className="empty-state-context">{context}</div> : null}
      {action || secondaryAction ? (
        <div className="empty-state-actions">
          {action ? (
            <Link href={action.href} className="btn btn-primary btn-sm">
              {action.label}
            </Link>
          ) : null}
          {secondaryAction ? (
            <Link href={secondaryAction.href} className="btn btn-ghost btn-sm">
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
