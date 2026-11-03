const sharp = require("sharp");

(async () => {
  const bg = await sharp("public/images/hero-porsche.jpg")
    .resize(1200, 630, { fit: "cover", position: "centre" })
    .modulate({ brightness: 0.55 })
    .toBuffer();
  const overlay = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#071015" stop-opacity=".97"/>
        <stop offset=".55" stop-color="#071015" stop-opacity=".82"/>
        <stop offset="1" stop-color="#071015" stop-opacity=".25"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <rect x="72" y="78" width="44" height="44" rx="13" fill="#50DEAA"/>
    <path d="M82 94h23l-6-6M106 108H83l6 6" fill="none" stroke="#14242C" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="130" y="112" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="800" fill="#fff" letter-spacing="-2">brykado<tspan fill="#50DEAA">.</tspan></text>
    <text x="72" y="245" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="800" fill="#ffffff" letter-spacing="-3.5">Nowy sposób na kupowanie</text>
    <text x="72" y="315" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="800" fill="#ffffff" letter-spacing="-3.5">i sprzedawanie samochodów.</text>
    <text x="74" y="374" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#a9c0c7">Kupuj. Sprzedawaj. Negocjuj. Zamieniaj.</text>
    <rect x="72" y="438" width="324" height="57" rx="11" fill="#50DEAA"/>
    <text x="234" y="475" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="700" fill="#0b241b">Wystaw auto za 0 zł</text>
    <text x="430" y="475" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#d6e5e8">Bez prowizji · Bez abonamentu</text>
    <text x="72" y="570" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="700" fill="#50DEAA" letter-spacing="1.8">BRYKADO DEAL · BRYKADO PROOF · BRYKADO SWAP</text>
  </svg>`);
  await sharp(bg)
    .composite([{ input: overlay, top: 0, left: 0 }])
    .jpeg({ quality: 88 })
    .toFile("public/images/og-brykado.jpg");
  console.log("og generated");
})();
