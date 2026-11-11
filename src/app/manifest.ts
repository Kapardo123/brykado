import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BRYKADO — marketplace samochodowy",
    short_name: "BRYKADO",
    description: "Kupuj, sprzedawaj, negocjuj i zamieniaj samochody bez opłat za ogłoszenia.",
    start_url: "/",
    display: "standalone",
    background_color: "#050A07",
    theme_color: "#050A07",
    lang: "pl-PL",
    icons: [
      {
        src: "/brand/brykado-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/brykado-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
