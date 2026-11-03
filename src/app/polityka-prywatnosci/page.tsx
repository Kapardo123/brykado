import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Polityka prywatności",
  description: "Zasady przetwarzania danych osobowych w platformie BRYKADO — wersja robocza.",
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Polityka prywatności"
      updated="2 listopada 2026"
      intro="Opisujemy, jakie dane przetwarzamy w serwisie BRYKADO, w jakim celu, na jakiej podstawie i jakie prawa przysługują użytkownikom. Dokument wymaga uzupełnienia danych administratora i weryfikacji prawnej."
    >
      <section>
        <h2>1. Administrator danych</h2>
        <p>
          Administratorem danych będzie operator platformy brykado.pl. Dane rejestrowe
          i adres administratora zostaną uzupełnione przed produkcyjnym uruchomieniem.
          Kontakt w sprawach danych osobowych: kontakt@brykado.pl.
        </p>
      </section>
      <section>
        <h2>2. Jakie dane przetwarzamy</h2>
        <ul>
          <li>Dane konta: adres e-mail, nazwa, hasło w formie skrótu, telefon, miejscowość, rola konta, zdjęcie profilowe.</li>
          <li>Dane ogłoszeń: informacje o pojeździe, cena, lokalizacja, zdjęcia, filmy, opis, wyposażenie.</li>
          <li>Dane firmy: nazwa, NIP, adres, dane kontaktowe, logo, status weryfikacji.</li>
          <li>Komunikacja: wiadomości, propozycje Deal, propozycje Swap, historia zmian.</li>
          <li>Dane techniczne: adres IP w postaci skrótu, informacje o urządzeniu, zdarzenia bezpieczeństwa, logi aktywności.</li>
          <li>Zgłoszenia i działania moderacyjne: treść zgłoszenia, powiązania, notatki administratora.</li>
        </ul>
      </section>
      <section>
        <h2>3. Cele i podstawy prawne</h2>
        <p>
          Przetwarzamy dane w celu świadczenia usług (art. 6 ust. 1 lit. b RODO), realizacji
          obowiązków prawnych (lit. c), zapobiegania nadużyciom i zapewnienia bezpieczeństwa
          (uzasadniony interes — lit. f), a w przypadku komunikacji marketingowej — na
          podstawie zgody (lit. a). Zgodę można wycofać w każdej chwili.
        </p>
      </section>
      <section>
        <h2>4. Odbiorcy danych</h2>
        <p>
          Dane mogą być przetwarzane przez dostawców hostingu, przechowywania plików,
          poczty e-mail, monitoringu i obsługi technicznej w zakresie niezbędnym do
          świadczenia usług. Dane ogłoszeń i profil publiczny są widoczne dla użytkowników
          platformy. Prywatnych rozmów nie udostępniamy innym użytkownikom.
        </p>
      </section>
      <section>
        <h2>5. Okres przechowywania</h2>
        <p>
          Dane konta przechowujemy przez czas korzystania z usług, a następnie przez okres
          wymagany do rozliczenia roszczeń, bezpieczeństwa i obowiązków prawnych. Po usunięciu
          ogłoszenia jego publiczna treść przestaje być dostępna, ale ślad transakcyjny,
          zgłoszenia i historia moderacji mogą być zachowane w wymaganym zakresie.
        </p>
      </section>
      <section>
        <h2>6. Prawa użytkownika</h2>
        <p>
          Przysługuje prawo dostępu do danych, sprostowania, usunięcia, ograniczenia
          przetwarzania, przenoszenia, sprzeciwu oraz wniesienia skargi do Prezesa Urzędu
          Ochrony Danych Osobowych. Żądania można kierować na kontakt@brykado.pl.
        </p>
      </section>
      <section>
        <h2>7. Bezpieczeństwo</h2>
        <p>
          Stosujemy techniczne i organizacyjne środki ochrony, w tym skróty haseł scrypt,
          bezpieczne ciasteczka sesji, limity żądań, walidację danych, kontrolę uprawnień
          i prywatne rozmowy. Żaden system nie jest całkowicie odporny na incydenty;
          użytkownik powinien chronić swoje hasła i zgłaszać podejrzane działania.
        </p>
      </section>
      <section>
        <h2>8. Pliki cookies i pamięć lokalna</h2>
        <p>
          Używamy niezbędnych plików cookies do utrzymania sesji oraz pamięci lokalnej
          do zapamiętania motywu i roboczej kopii kreatora ogłoszeń. Szczegóły znajdują się
          w dokumencie Cookies. Ewentualne narzędzia analityczne lub marketingowe wymagają
          wdrożenia mechanizmu zgody przed uruchomieniem produkcyjnym.
        </p>
      </section>
      <section>
        <h2>9. Profilowanie</h2>
        <p>
          Rekomendacje i dopasowania zamiany mogą być generowane na podstawie preferencji,
          zapisanych wyszukiwań i parametrów ogłoszeń. Nie podejmujemy decyzji wywołujących
          skutki prawne wyłącznie w sposób automatyczny. Zasady dopasowań są opisane
          w interfejsie.
        </p>
      </section>
    </LegalPage>
  );
}
