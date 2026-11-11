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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/brykado-icon.webp"
          alt=""
          width={512}
          height={512}
          className="logo-mark-image"
        />
      </span>
      <span className="logo-word">
        Brykado<span className="logo-dot">.pl</span>
      </span>
      {!compact ? <span className="logo-market">PL</span> : null}
    </span>
  );
  if (!href) return content;
  return (
    <Link href={href} className="logo-link" aria-label="BRYKADO — strona główna">
      {content}
    </Link>
  );
}
