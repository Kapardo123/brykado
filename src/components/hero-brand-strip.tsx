import Link from "next/link";

const brands = [
  { href: "/deal", name: "Deal", slug: "deal", image: "/brand/brykado-deal-logo.webp" },
  { href: "/proof", name: "Proof", slug: "proof", image: "/brand/brykado-proof-logo.webp" },
  { href: "/swap", name: "Swap", slug: "swap", image: "/brand/brykado-swap-logo.webp" },
];

function BrandTile({ brand, clone = false }: { brand: (typeof brands)[number]; clone?: boolean }) {
  return (
    <Link
      href={brand.href}
      className={`hero-brand-tile is-${brand.slug}`}
      aria-label={clone ? undefined : `Brykado ${brand.name}`}
      aria-hidden={clone || undefined}
      tabIndex={clone ? -1 : undefined}
      draggable={false}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.image}
        alt={clone ? "" : `Brykado ${brand.name}`}
        width={900}
        height={310}
        draggable={false}
      />
    </Link>
  );
}

export function HeroBrandStrip() {
  return (
    <>
      <div className="hero-brand-strip" aria-label="Systemy Brykado">
        {brands.map((brand) => (
          <BrandTile key={brand.href} brand={brand} />
        ))}
      </div>
      <div className="hero-brand-marquee" aria-label="Systemy Brykado">
        <div className="hero-brand-marquee-track">
          <div className="hero-brand-marquee-group">
            {brands.map((brand) => (
              <BrandTile key={brand.href} brand={brand} />
            ))}
          </div>
          <div className="hero-brand-marquee-group" aria-hidden="true">
            {brands.map((brand) => (
              <BrandTile key={`${brand.href}-clone`} brand={brand} clone />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
