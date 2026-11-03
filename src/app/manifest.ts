import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BRYKADO — marketplace samochodowy",
    short_name: "BRYKADO",
    description: "Kupuj, sprzedawaj, negocjuj i zamieniaj samochody bez opłat za ogłoszenia.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F8F9",
    theme_color: "#14242C",
    lang: "pl-PL",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
