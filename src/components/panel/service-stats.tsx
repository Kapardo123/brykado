import type { ReactNode } from "react";
import Link from "next/link";

export function ServiceStats({
  tone,
  items,
}: {
  tone: "deal" | "swap" | "proof";
  items: Array<{
    icon: ReactNode;
    value: number;
    label: string;
    href?: string;
  }>;
}) {
  return (
    <div className={`pv3-service-stats tone-${tone}`}>
      {items.map((item) => {
        const content = (
          <>
            <span className="pv3-service-stat-icon">{item.icon}</span>
            <span className="pv3-service-stat-copy">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </span>
          </>
        );

        return item.href ? (
          <Link key={item.label} href={item.href} className="pv3-service-stat">
            {content}
          </Link>
        ) : (
          <div key={item.label} className="pv3-service-stat">
            {content}
          </div>
        );
      })}
    </div>
  );
}
