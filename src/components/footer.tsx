import Link from "next/link";
import { SITE } from "@/lib/constants";

const columns: Array<{
  title: string;
  links: Array<{ label: string; href: string; icon?: string }>;
}> = [
  {
    title: "Kupowanie",
    links: [
      { label: "Wszystkie pojazdy", href: "/samochody" },
      { label: "Motocykle", href: "/samochody?kategoria=motorcycle" },
      { label: "Dostawcze", href: "/samochody?kategoria=van" },
      { label: "Brykado Deal", href: "/samochody?deal=1" },
      { label: "Auta z Proof", href: "/samochody?proof=1" },
      { label: "Auta na zamianę", href: "/zamiana" },
    ],
  },
  {
    title: "Sprzedawanie",
    links: [
      { label: "Wystaw za darmo", href: "/wystaw" },
      { label: "Jak działa Brykado", href: "/jak-to-dziala" },
      { label: "Dla komisów i dealerów", href: "/dla-dealerow" },
      { label: "Bezpieczeństwo", href: "/bezpieczenstwo" },
    ],
  },
  {
    title: "Systemy Brykado",
    links: [
      { label: "Brykado Deal", href: "/deal", icon: "/brand/icons/deal.svg" },
      { label: "Brykado Proof", href: "/proof", icon: "/brand/icons/proof.svg" },
      { label: "Brykado Swap", href: "/swap", icon: "/brand/icons/swap.svg" },
      { label: "Pomoc i FAQ", href: "/pomoc" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Link href="/" className="footer-brand-logo" aria-label="Brykado.pl — strona główna">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brykado-logo-dark.webp"
              alt="Brykado.pl"
              width={1200}
              height={320}
            />
          </Link>
          <p>
            Kupuj. Sprzedawaj. Negocjuj. Zamieniaj. Marketplace samochodowy, który daje
            więcej możliwości bez opłat za ogłoszenia.
          </p>
        </div>
        <div className="footer-columns">
          {columns.map((column) => (
            <div key={column.title} className="footer-column">
              <h3>{column.title}</h3>
              {column.links.map((link) => (
                <Link
                  key={link.href + link.label}
                  href={link.href}
                  className={link.icon ? "footer-link-with-icon" : undefined}
                >
                  {link.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={link.icon} alt="" width={14} height={14} />
                  ) : null}
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
          <div className="footer-column">
            <h3>Kontakt</h3>
            <a href="mailto:kontakt@brykado.pl">kontakt@brykado.pl</a>
            <span>Pon.–pt. 9:00–17:00</span>
            <Link href="/bezpieczenstwo">Zasady bezpieczeństwa</Link>
            <Link href="/pomoc">Centrum pomocy</Link>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} BRYKADO</span>
          <Link href="/regulamin">Regulamin</Link>
          <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
        <p className="footer-note">
          {SITE.domain} — Ogłoszenia wystawia się bezpłatnie. Nie pobieramy prowizji od
          sprzedaży. Platforma nie jest stroną transakcji.{" "}
          <a
            href="https://vehiclesdb.com"
            target="_blank"
            rel="noreferrer"
            className="footer-data-credit"
          >
            Dane katalogowe: VehiclesDB (CC BY 4.0)
          </a>
        </p>
      </div>
    </footer>
  );
}
