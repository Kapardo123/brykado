import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Manrope } from "next/font/google";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BottomNav } from "@/components/bottom-nav";
import { SITE } from "@/lib/constants";
import "./globals.css";
import "./styles/home.css";
import "./styles/catalog.css";
import "./styles/account.css";
import "./styles/features.css";
import "./styles/panels-extended.css";
import "./styles/readability.css";
import "./styles/editorial.css";
import "./styles/listing-detail.css";
import "./styles/catalog-v2.css";
import "./styles/brand-assets.css";
import "./styles/panel-app.css";
import "./styles/creator-v4.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  weight: "variable",
});

const display = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  weight: "variable",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "BRYKADO — kupuj, sprzedawaj, negocjuj i zamieniaj pojazdy",
    template: "%s | BRYKADO",
  },
  description: SITE.description,
  applicationName: "BRYKADO",
  authors: [{ name: "BRYKADO" }],
  creator: "BRYKADO",
  publisher: "BRYKADO",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: "BRYKADO",
    title: "BRYKADO — nowy sposób na kupowanie i sprzedawanie pojazdów",
    description: SITE.description,
    url: "/",
    images: [
      {
        url: "/images/og-brykado.jpg",
        width: 1200,
        height: 630,
        alt: "BRYKADO — marketplace samochodowy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BRYKADO — kupuj. Sprzedawaj. Negocjuj. Zamieniaj.",
    description: SITE.description,
    images: ["/images/og-brykado.jpg"],
  },
  alternates: {
    canonical: "/",
  },
  category: "motoryzacja",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050A07",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pl"
      className={`${instrument.variable} ${display.variable}`}
      data-theme="dark"
      data-scroll-behavior="smooth"
    >
      <body>
        <a href="#main-content" className="skip-link">
          Przejdź do treści
        </a>
        <Header />
        <main id="main-content" className="site-main">
          {children}
        </main>
        <Footer />
        <BottomNav />
      </body>
    </html>
  );
}
