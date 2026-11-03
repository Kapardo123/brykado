import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Cookies",
  description: "Informacje o plikach cookies i pamięci lokalnej w BRYKADO.",
  robots: { index: false, follow: true },
};

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies i pamięć lokalna"
      updated="2 listopada 2026"
      intro="Wyjaśniamy, jakich technologii przechowywania informacji używa BRYKADO i jak można nimi zarządzać."
    >
      <section>
        <h2>1. Niezbędne cookies</h2>
        <p>
          Cookie sesyjne (HttpOnly, SameSite=Lax) jest używane do utrzymania zalogowania.
          Bez niego nie da się korzystać z panelu, zapisywać ogłoszeń ani prowadzić
          negocjacji. Sesję można zakończyć przez wylogowanie.
        </p>
      </section>
      <section>
        <h2>2. Pamięć lokalna</h2>
        <p>
          W pamięci lokalnej przeglądarki zapisujemy wybrany motyw (jasny/ciemny) oraz
          tymczasową kopię danych kreatora ogłoszenia, aby ograniczyć ryzyko utraty
          wprowadzonych informacji. Kopię można usunąć przyciskiem w kreatorze lub
          czyszcząc dane witryny w przeglądarce.
        </p>
      </section>
      <section>
        <h2>3. Cookies analityczne i marketingowe</h2>
        <p>
          W obecnej wersji nie wdrażamy zewnętrznych narzędzi reklamowych. Przed dodaniem
          analityki lub reklam wdrożymy mechanizm zgody zgodny z wymaganiami prawnymi
          i zaktualizujemy ten dokument.
        </p>
      </section>
      <section>
        <h2>4. Zarządzanie</h2>
        <p>
          Ustawienia cookies można zmienić w przeglądarce. Zablokowanie niezbędnych cookies
          uniemożliwi logowanie i korzystanie z części funkcji. Więcej informacji o danych
          osobowych znajduje się w Polityce prywatności.
        </p>
      </section>
    </LegalPage>
  );
}
