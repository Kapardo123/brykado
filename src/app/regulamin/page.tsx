import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Regulamin",
  description: "Regulamin korzystania z platformy BRYKADO — wersja robocza do weryfikacji prawnej.",
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Regulamin platformy BRYKADO"
      updated="2 listopada 2026"
      intro="Niniejszy regulamin określa zasady korzystania z platformy ogłoszeń motoryzacyjnych BRYKADO, w tym publikowania ogłoszeń, negocjacji Deal, dokumentacji Proof i zamian Swap."
    >
      <section>
        <h2>1. Informacje o operatorze</h2>
        <p>
          Operatorem platformy BRYKADO jest podmiot prowadzący serwis pod domeną brykado.pl.
          Dane rejestrowe, adres siedziby, NIP i adres do doręczeń zostaną uzupełnione
          przed produkcyjnym uruchomieniem serwisu. Kontakt: kontakt@brykado.pl.
        </p>
      </section>
      <section>
        <h2>2. Zakres usług</h2>
        <p>
          BRYKADO umożliwia przeglądanie ogłoszeń samochodów, tworzenie kont, publikowanie
          ofert, komunikację wewnętrzną, prowadzenie negocjacji cenowych (Brykado Deal),
          prezentowanie dokumentacji stanu (Brykado Proof) oraz proponowanie zamian
          (Brykado Swap). Platforma nie jest stroną umowy sprzedaży, zamiany ani finansowania.
        </p>
      </section>
      <section>
        <h2>3. Darmowe ogłoszenia</h2>
        <p>
          Podstawowe dodanie, publikacja i edycja ogłoszenia są bezpłatne. BRYKADO nie pobiera
          prowizji od sprzedaży ani nie wymaga obowiązkowego abonamentu. Przyszłe funkcje
          opcjonalne, takie jak dobrowolne wyróżnienia, będą oznaczone i nie będą warunkiem
          koniecznym do publikacji lub sprzedaży pojazdu.
        </p>
      </section>
      <section>
        <h2>4. Konto użytkownika</h2>
        <p>
          Użytkownik podaje prawdziwe dane, chroni hasło i nie udostępnia konta osobom trzecim.
          Do zawarcia umowy wymagane jest ukończenie 18 lat i pełna zdolność do czynności
          prawnych. Konto może zostać ograniczone lub zablokowane w przypadku naruszenia zasad,
          zagrożenia bezpieczeństwa lub uzasadnionego podejrzenia oszustwa.
        </p>
      </section>
      <section>
        <h2>5. Treści i ogłoszenia</h2>
        <p>
          Sprzedający odpowiada za prawdziwość, kompletność i legalność treści, zdjęć, filmów,
          dokumentów oraz za prawo do ich publikacji. Zabronione jest publikowanie ogłoszeń
          fikcyjnych, duplikatów, treści wprowadzających w błąd, materiałów z innych pojazdów
          bez zgody, danych osobowych osób trzecich oraz treści bezprawnych.
        </p>
        <p>
          BRYKADO może moderować treści, ukrywać, usuwać lub oznaczać ogłoszenia i materiały
          wymagające sprawdzenia. Działania moderacyjne są zapisywane.
        </p>
      </section>
      <section>
        <h2>6. Brykado Deal</h2>
        <p>
          Deal służy do składania propozycji, kontrofert, akceptacji i odrzucania warunków
          cenowych. Zaakceptowanie propozycji oznacza porozumienie cenowe między stronami,
          ale nie stanowi umowy sprzedaży ani przeniesienia własności. Strony samodzielnie
          ustalają oględziny, dokumenty, płatność i finalizację.
        </p>
      </section>
      <section>
        <h2>7. Brykado Proof</h2>
        <p>
          Proof jest dokumentacją materiałów dodanych przez sprzedającego i nie stanowi
          certyfikacji technicznej, niezależnej inspekcji ani potwierdzenia bezwypadkowości.
          Procent kompletności dotyczy obecności wymaganych materiałów, a nie stanu pojazdu.
          Oznaczenie weryfikacji formatu nie potwierdza jakości ani stanu technicznego.
        </p>
      </section>
      <section>
        <h2>8. Brykado Swap</h2>
        <p>
          Swap ułatwia kontakt i porównanie preferencji stron. Dopłata jest wyłącznie
          propozycją stron. Akceptacja propozycji zamiany nie jest umową zamiany ani
          przeniesieniem własności. BRYKADO nie rozlicza dopłat i nie pośredniczy
          w przenoszeniu pojazdów.
        </p>
      </section>
      <section>
        <h2>9. Odpowiedzialność</h2>
        <p>
          BRYKADO udostępnia narzędzia techniczne i nie gwarantuje zawarcia transakcji ani
          stanu pojazdu. W zakresie dozwolonym przez prawo operator nie odpowiada za
          decyzje stron, treść ogłoszeń, ustalenia poza platformą ani szkody wynikające
          z braku należytej weryfikacji pojazdu. Postanowienia te nie wyłączają
          odpowiedzialności, której nie można wyłączyć ustawowo.
        </p>
      </section>
      <section>
        <h2>10. Reklamacje i zgłoszenia</h2>
        <p>
          Zgłoszenia dotyczące ogłoszeń można wysłać z poziomu ogłoszenia lub na
          kontakt@brykado.pl. Reklamacje usług platformy należy kierować na ten sam adres.
          Operator rozpatrzy zgłoszenie w terminie wynikającym z obowiązujących przepisów.
        </p>
      </section>
      <section>
        <h2>11. Ochrona konsumentów i prawo właściwe</h2>
        <p>
          Prawa konsumentów wynikające z bezwzględnie obowiązujących przepisów pozostają
          nienaruszone. Do regulaminu stosuje się prawo polskie. Postanowienia dotyczące
          właściwości sądów wymagają weryfikacji prawnej i uzupełnienia przed publikacją
          produkcyjną.
        </p>
      </section>
    </LegalPage>
  );
}
