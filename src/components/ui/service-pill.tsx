/*
 * Kapsuła z nazwą usługi (heksagon B + „Brykado Deal/Proof/Swap”).
 * Grafiki z zestawu loha/…/iko, przycięte do public/brand/services/*-pill.webp.
 */

export type ServicePillTone = "deal" | "proof" | "swap";

const PILLS: Record<ServicePillTone, { src: string; name: string; ratio: number }> = {
  deal: { src: "/brand/services/deal-pill.webp", name: "Brykado Deal", ratio: 519 / 144 },
  proof: { src: "/brand/services/proof-pill.webp", name: "Brykado Proof", ratio: 530 / 144 },
  swap: { src: "/brand/services/swap-pill.webp", name: "Brykado Swap", ratio: 518 / 144 },
};

export function ServicePill({
  service,
  height = 28,
  decorative = false,
  className = "",
}: {
  service: ServicePillTone;
  /** Wysokość w px; szerokość wynika z proporcji grafiki. */
  height?: number;
  /** true, gdy obok jest już tekst z nazwą usługi (np. w linku z opisem). */
  decorative?: boolean;
  className?: string;
}) {
  const pill = PILLS[service];
  return (
    <img
      src={pill.src}
      alt={decorative ? "" : pill.name}
      width={Math.round(height * pill.ratio)}
      height={height}
      className={`service-pill service-pill-${service}${className ? ` ${className}` : ""}`}
      loading="lazy"
      decoding="async"
    />
  );
}

export const SERVICE_PILL_NAME: Record<ServicePillTone, string> = {
  deal: PILLS.deal.name,
  proof: PILLS.proof.name,
  swap: PILLS.swap.name,
};
