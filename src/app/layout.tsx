import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BottomNav } from "@/components/bottom-nav";
import { SITE } from "@/lib/constants";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "BRYKADO — kupuj, sprzedawaj, negocjuj i zamieniaj samochody",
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
    title: "BRYKADO — nowy sposób na kupowanie i sprzedawanie samochodów",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F8F9" },
    { media: "(prefers-color-scheme: dark)", color: "#101A20" },
  ],
};

const themeScript = `
try {
  var theme = localStorage.getItem('brykado-theme');
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
} catch (_) {
  document.documentElement.dataset.theme = 'light';
}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pl"
      className={`${inter.variable} ${manrope.variable}`}
      suppressHydrationWarning
      data-theme="light"
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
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
