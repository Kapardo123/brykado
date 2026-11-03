import Link from "next/link";

export function Logo({
  tone = "dark",
  href = "/",
  compact = false,
}: {
  tone?: "dark" | "light";
  href?: string | null;
  compact?: boolean;
}) {
  const content = (
    <span className={`logo logo-${tone}${compact ? " logo-compact" : ""}`}>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none">
          <rect x="1" y="1" width="46" height="46" rx="14" className="logo-tile" />
          <path d="M13 19h17l-5-5" className="logo-arrow" />
          <path d="M35 29H18l5 5" className="logo-arrow" />
          <path d="M28 11h8v8" className="logo-corner" />
          <path d="M20 37h-8v-8" className="logo-corner" />
        </svg>
      </span>
      <span className="logo-word">
        brykado<span className="logo-dot">.</span>
      </span>
    </span>
  );
  if (!href) return content;
  return (
    <Link href={href} className="logo-link" aria-label="BRYKADO — strona główna">
      {content}
    </Link>
  );
}
