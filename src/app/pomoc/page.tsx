import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  Mail,
  MessageCircle,
} from "lucide-react";
import { DealIcon, ProofIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Centrum pomocy",
  description:
    "Pomoc BRYKADO: ogłoszenia, konto, Brykado Deal, Proof, Swap, bezpieczeństwo i zgłoszenia.",
  alternates: { canonical: "/pomoc" },
};

const sections: Array<{ title: string; icon: React.ComponentType<{ size?: number }>; questions: Array<[string, string]> }> = [
  {
    title: "Konto i ogłoszenia",
    icon: CarFront,
    questions: [
      ["Czy dodanie ogłoszenia jest darmowe?", "Tak. Dodanie, publikacja i edycja samochodu są bezpłatne. Nie pobieramy prowizji od sprzedaży. Nie ma obowiązkowego abonamentu. Wystawienie auta nie wymaga wykupienia pakietu."],
      ["Jak zapisać wersję roboczą?", "W kreatorze ogłoszenia możesz użyć przycisku „Zapisz wersję roboczą”. Dane są zapisywane na koncie po wypełnieniu podstawowych informacji. Kreator robi też lokalną kopię w przeglądarce."],
      ["Dlaczego moje ogłoszenie nie jest widoczne?", "Sprawdź status w panelu. Ogłoszenie może być szkicem, ukryte przez Ciebie lub moderatora, oznaczone jako sprzedane albo usunięte. Jeśli nie znasz powodu, skontaktuj się z obsługą."],
      ["Jak usunąć konto?", "Napisz na kontakt@brykado.pl z adresu przypisanego do konta. Przekażemy informacje o wpływie usunięcia na ogłoszenia, wiadomości i dokumentację. Żądania realizujemy zgodnie z prawem."],
    ],
  },
  {
    title: "Brykado Deal",
    icon: DealIcon,
    questions: [
      ["Jak rozpocząć negocjację?", "Otwórz ogłoszenie oznaczone jako Brykado Deal i kliknij „Zaproponuj cenę”. Musisz być zalogowany. Podaj kwotę, opcjonalną wiadomość i termin ważności."],
      ["Co oznaczają statusy negocjacji?", "Status pokazuje, czy propozycja czeka na odpowiedź, została zastąpiona kontrofertą, zaakceptowana, odrzucona, anulowana lub wygasła. Każda strona widzi tę samą historię."],
      ["Czy akceptacja ceny to umowa?", "Nie. Akceptacja w Deal oznacza porozumienie cenowe i możliwość dalszego kontaktu. Nie jest umową sprzedaży ani przeniesieniem własności pojazdu."],
      ["Czy mogę anulować propozycję?", "Tak. Dopóki negocjacja jest aktywna, możesz ją anulować. Druga strona zobaczy zmianę statusu."],
    ],
  },
  {
    title: "Proof i Swap",
    icon: ProofIcon,
    questions: [
      ["Czy Proof to badanie techniczne?", "Nie. Proof to dokumentacja dodana przez sprzedającego: zdjęcia, filmy, stan licznika i zgłoszone wady. Nie jest certyfikacją ani niezależną inspekcją. Procent oznacza kompletność materiałów, nie sprawność."],
      ["Dlaczego nie widzę dokumentów w Proof?", "Dokumenty mogą być prywatne lub zawierać dane osobowe. Sprzedający decyduje o widoczności. Możesz zapytać o dokumenty w prywatnej rozmowie."],
      ["Jak włączyć zamianę?", "W edycji ogłoszenia przejdź do etapu Brykado Swap, zaznacz otwartość na zamianę i ustaw preferencje. Zamiana wymaga aktywnego ogłoszenia."],
      ["Czy platforma pomaga rozliczyć dopłatę?", "Nie. Dopłata jest propozycją stron i jest rozliczana bezpośrednio. BRYKADO nie jest stroną zamiany ani nie przenosi własności pojazdów."],
    ],
  },
  {
    title: "Bezpieczeństwo i zgłoszenia",
    icon: MessageCircle,
    questions: [
      ["Jak zgłosić podejrzane ogłoszenie?", "Otwórz ogłoszenie i kliknij „Zgłoś to ogłoszenie”. Opisz problem. Zgłoszenie trafia do moderacji i nie jest automatycznie pokazywane sprzedającemu."],
      ["Jak zablokować użytkownika?", "W rozmowie użyj ikony blokady. Zablokowany użytkownik nie może wysłać wiadomości ani propozycji. Blokady możesz cofnąć w ustawieniach konta."],
      ["Czy macie weryfikację wszystkich sprzedawców?", "Nie. Konta mogą wymagać weryfikacji e-mail, a firmy przechodzą weryfikację po sprawdzeniu danych. Nie pokazujemy fałszywych odznak. Zawsze weryfikuj pojazd i dokumenty."],
      ["Co zrobić przed wpłatą zaliczki?", "Nie wpłacaj zaliczki przed osobistymi oględzinami, sprawdzeniem VIN, dowodu rejestracyjnego i tożsamości sprzedającego. Zachowaj korespondencję i potwierdzenia."],
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <section className="page-hero page-hero-light">
        <div className="container page-hero-inner">
          <div>
            <span className="section-index"><BookOpen size={13} /> Centrum pomocy</span>
            <h1>Jak możemy pomóc?</h1>
            <p>Odpowiedzi na najczęstsze pytania o konto, ogłoszenia, Deal, Proof, Swap i bezpieczeństwo.</p>
            <div className="hero-actions">
              <a href="mailto:kontakt@brykado.pl" className="btn btn-primary btn-lg"><Mail size={16} /> Napisz do obsługi</a>
              <Link href="/bezpieczenstwo" className="btn btn-outline btn-lg">Zasady bezpieczeństwa</Link>
            </div>
          </div>
          <div className="help-links">
            <Link href="/deal" className="help-link-card"><DealIcon size={17} /><span>Pomoc Deal</span><ArrowRight size={14} /></Link>
            <Link href="/proof" className="help-link-card"><ProofIcon size={17} /><span>Pomoc Proof</span><ArrowRight size={14} /></Link>
            <Link href="/jak-to-dziala" className="help-link-card"><CarFront size={17} /><span>Jak działa Brykado</span><ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container help-sections">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <div className="help-section" key={section.title}>
                <h2><Icon size={19} /> {section.title}</h2>
                {section.questions.map(([question, answer]) => (
                  <details className="faq-item" key={question}>
                    <summary>{question}<span className="faq-icon">+</span></summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            );
          })}
        </div>
      </section>
      <section className="section-tight">
        <div className="container">
          <div className="help-contact">
            <div><Mail size={23} /><div><strong>Nie znalazłeś odpowiedzi?</strong><p>Napisz na kontakt@brykado.pl. Staramy się odpowiadać w dni robocze.</p></div></div>
            <a href="mailto:kontakt@brykado.pl" className="btn btn-dark">Napisz wiadomość</a>
          </div>
        </div>
      </section>
    </>
  );
}
