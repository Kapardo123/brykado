# BRYKADO.PL

Nowoczesny marketplace motoryzacyjny: kupowanie, sprzedawanie, negocjowanie ceny i zamiana samochodów. Aplikacja jest kompletnym, działającym projektem Next.js z trwałym backendem SQLite, kontami użytkowników, ogłoszeniami, wiadomościami oraz trzema autorskimi modułami:

- **BRYKADO DEAL** — propozycje ceny, kontroferty, historia i terminy ważności.
- **BRYKADO PROOF** — uporządkowana dokumentacja stanu pojazdu dodawana przez sprzedającego.
- **BRYKADO SWAP** — preferencje zamiany, dopłaty, propozycje i dwustronny ranking dopasowań.

## Szybki start

Wymagania: Node.js 20.9+ (testowano na 24) oraz npm.

```powershell
npm install
npm run dev
```

Aplikacja: [http://localhost:3000](http://localhost:3000)

W trybie development pierwsze uruchomienie tworzy `data/brykado.db` i dodaje oznaczone jako demo dane przykładowe. Jeśli baza jest już utworzona, seed nie nadpisuje danych.

### Konta demo

| Rola | E-mail | Hasło |
| --- | --- | --- |
| Administrator | `admin@brykado.pl` | `BrykadoAdmin2026!` |
| Osoba prywatna | `marek@demo.brykado.pl` | `BrykadoDemo2026!` |
| Osoba prywatna | `ola@demo.brykado.pl` | `BrykadoDemo2026!` |
| Komis / firma | `pawel@autoprime.pl` | `BrykadoDemo2026!` |
| Salon premium | `salon@prestige.pl` | `BrykadoDemo2026!` |

Wszystkie ogłoszenia z seeda mają znacznik `Demo` / `Oferta demonstracyjna`. Liczniki wyświetleń i aktywność nie są sztucznie zawyżane.

## Zmienne środowiskowe

Skopiuj `.env.example` do `.env.local`. Kluczowe zmienne:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_SECRET=dlugi-losowy-sekret
BRYKADO_DB_PATH=
```

- `BRYKADO_SEED_DEMO=0` wyłącza automatyczny seed w development.
- W produkcji automatyczny seed jest domyślnie wyłączony.
- `RESEND_API_KEY` oraz `MAIL_FROM` są wymagane do wysyłania linku resetowania hasła w produkcji. Bez dostawcy e-mail hasło można zresetować tylko w development (aplikacja pokazuje bezpieczny link deweloperski).
- `BRYKADO_DEMO_PASSWORD` i `BRYKADO_ADMIN_PASSWORD` pozwalają ustawić hasła kont demo przed pierwszym seedem.
- `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY` włącza darmową mapę Google Maps Embed API. Klucz powinien mieć ograniczenie do Maps Embed API i domen Brykado. Bez klucza pokazujemy klikalny podgląd lokalizacji.

## Skrypty

```powershell
npm run dev          # development
npm run build        # produkcyjny build Next.js
npm start            # uruchomienie builda
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm test             # testy logiki backendu
npm run check        # typecheck + lint + testy
npm run db:seed      # seed tylko dla pustej bazy
npm run catalog:sync # import/aktualizacja katalogu marek i modeli
npm run admin:create -- admin@twojadomena.pl "DlugieHaslo123!" "Imię Nazwisko"
```

Testy jednostkowe i integracyjne obejmują m.in. transakcje Deal, zamiany, uprawnienia, publikowanie ogłoszeń, prywatność wiadomości, kompletność Proof i parser wyszukiwania opisowego.

## Katalog pojazdów

Kategorie: osobowe, dostawcze, motocykle, ciężarowe, autobusy, przyczepy, rolnicze i budowlane.

- Wspólny katalog marek i modeli jest przechowywany w tabelach `vehicle_catalog_brands` / `vehicle_catalog_models`.
- Samochody osobowe, dostawcze, motocykle, ciężarowe i autobusy pochodzą z otwartego **VehiclesDB** (CC BY 4.0, `https://vehiclesdb.com`). Wymagana atrybucja jest widoczna w stopce i w kreatorze.
- Przyczepy, maszyny rolnicze i budowlane są uzupełniane ręcznie na podstawie publicznych katalogów producentów w `src/lib/vehicle-catalog.ts`.
- Po imporcie wersja i źródło są zapisywane w `vehicle_catalog_meta`.
- Po imporcie działa normalizacja: scala warianty pisowni marek, usuwa duplikaty modeli, poprawia oczywiste literówki i pomija wpisy ogólne typu „Truck”/„Bus”.
- Każda marka ma na końcu listy model **„Inny”** jako bezpieczną opcję dla pojazdu spoza katalogu.

Stan po normalizacji: **1 186 marek i 16 477 modeli** w ośmiu kategoriach.

Aktualizacja i audyt:

```powershell
npm run catalog:sync       # pobranie i normalizacja katalogu
npm run catalog:normalize  # normalizacja istniejącej bazy
npm run catalog:audit      # raport duplikatów, placeholderów i pustych marek
```

Skrypt `catalog:sync` pobiera aktualny plik `dist/vehicles.json` z repozytorium VehiclesDB, podmienia katalog marek/modeli w transakcji i nie usuwa ogłoszeń ani kont. Można go uruchamiać po wdrożeniu nowej wersji lub cyklicznie (np. raz w miesiącu). Jeśli źródło zmieni format, skrypt zakończy się błędem przed podmianą danych.

## Architektura

- **Next.js 16.4 App Router**, React 19, TypeScript.
- **SQLite przez wbudowany `node:sqlite`** — pełny schemat relacyjny, transakcje, indeksy, FTS5.
- Własna warstwa sesji: token w cookie `HttpOnly`, hash sesji w bazie, scrypt dla haseł.
- Serwerowe akcje Next.js dla mutacji + walidacja po stronie serwera (Zod).
- Upload plików przez zabezpieczony route handler; zdjęcia przetwarzane przez `sharp` do WebP, pliki serwowane przez kontrolowany endpoint z autoryzacją.
- Wewnętrzny system wiadomości, powiadomień, ulubionych, zapisanych wyszukiwań i moderacji.
- Publiczne API JSON: `GET /api/v1/listings` i `GET /api/v1/listings/[slug]`.
- SEO: dynamiczne metadane, canonical, Open Graph, JSON-LD, sitemap i robots.
- Bez zewnętrznego dostawcy płatności — wszystkie podstawowe funkcje są bezpłatne z założenia.

Główne katalogi:

```text
src/app/          strony, layouty i route handlery
src/components/   UI, formularze, panele
src/lib/db/       schemat, połączenie i seed
src/lib/actions/  Server Actions
src/lib/queries/  zapytania odczytu
src/lib/services/ logika transakcyjna Deal, Swap, wiadomości, ogłoszeń
src/lib/security/ hasła, sesje, rate limiting, weryfikacja origin
tests/            testy node:test
data/             lokalna baza i uploads (poza kontrolą wersji)
```

## Bezpieczeństwo

- Hasła: `scrypt` z losową solą i kosztem N=16384.
- Sesje: losowy token, w bazie tylko SHA-256, 30 dni, cookie HttpOnly/SameSite, Secure w produkcji.
- Rate limiting dla logowania, rejestracji, wiadomości, ofert, zamian, uploadów i API.
- Autoryzacja właściciela przy każdej mutacji ogłoszenia, Proof, Deal i Swap.
- Walidacja plików po zawartości (magic bytes) i limity rozmiaru.
- Nagłówki bezpieczeństwa i CSP w `next.config.ts`.
- Prywatne rozmowy, blokowanie użytkowników i zgłaszanie nadużyć.
- Formularze prawne są oznaczone jako **wersje robocze do weryfikacji prawnej**.

## Ograniczenia produkcyjne

Projekt jest w pełni funkcjonalny lokalnie i na pojedynczym serwerze, ale przed komercyjnym wdrożeniem wymaga:

1. **Weryfikacji prawnej** regulaminu, polityki prywatności i cookies oraz uzupełnienia danych operatora.
2. **Zewnętrznego magazynu plików** (np. S3/R2) i CDN, jeśli aplikacja ma działać na wielu instancjach lub serverless. Obecnie pliki są w `data/uploads`.
3. **Dostawcy e-mail** dla resetu hasła i powiadomień e-mail (Resend lub SMTP). W development link resetu jest pokazywany w UI.
4. **Bazy PostgreSQL** przy dużym ruchu i wielu instancjach — SQLite jest dobrym rozwiązaniem dla jednego node’a, ale nie jest bazą współdzieloną między instancjami.
5. **Zewnętrznego monitoringu błędów** (np. Sentry) — obecnie są logi serwera i error boundary.
6. Konfiguracji backupów, kopii bazy i polityki retencji.
7. Dalszej rozbudowy integracji B2B, płatnych wyróżnień i inspekcji — są przewidziane architektonicznie, ale nie są udawane jako gotowe.

### Wyszukiwanie opisowe

Pole „Opisz, czego szukasz” używa deterministycznego parsera kryteriów (budżet, paliwo, nadwozie, skrzynia, rocznik, przebieg, marka, model, miasto), a nie zewnętrznego modelu AI. Nie wymyśla parametrów pojazdu. Interfejs nie twierdzi, że jest to generatywne AI.

### API

```http
GET /api/v1/listings?marka=BMW&cena_do=150000&page=1&limit=20
GET /api/v1/listings/{slug}
```

API jest publiczne, tylko do odczytu i nie ujawnia ukrytego progu Deal, numeru telefonu ani prywatnych dokumentów Proof.

## Licencja treści

Zdjęcia demonstracyjne pochodzą z Unsplash/Pexels i służą wyłącznie jako przykładowe materiały seeda. Przed produkcją zastąp je zdjęciami użytkowników lub własnymi materiałami z odpowiednią licencją. Dane demo można usunąć, usuwając `data/brykado.db` w development i uruchamiając aplikację ponownie.
