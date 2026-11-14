<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# BRYKADO — mapa projektu i zasady pracy

Polski marketplace motoryzacyjny (Next.js 16.4 App Router, React 19, TypeScript, SQLite przez `node:sqlite`).
Trzy submarki-produkty: **Deal** (negocjacje ceny), **Proof** (dokumentacja stanu), **Swap** (zamiana pojazdów).
Interfejs i treści po polsku, waluta zł.

## Uruchomienie i weryfikacja

```bash
npm run dev                 # http://localhost:3000
npm run typecheck           # tsc --noEmit
npm run lint                # eslint
npm test                    # 33 testy node:test (tsx)
npm run build               # next build (Turbopack)
npm run check               # typecheck + lint + test
```

Stan zweryfikowany: typecheck 0, lint 0, testy 33/33, `next build` przechodzi (wszystkie trasy dynamiczne, `robots.txt` statyczny).

- Baza: `data/brykado.db` (WAL) + uploady w `data/uploads`; katalog marek/modeli dosiewa się przy każdym otwarciu bazy.
- Demo seeduje się tylko w development: 16 aktywnych ogłoszeń (+1 wersja robocza), 5 kont, 5 checklist Proof, 2 rozmowy, 1 wygasła negocjacja, 2 propozycje Swap.
- Konta demo: `admin@brykado.pl` / `BrykadoAdmin2026!`, `marek@demo.brykado.pl` / `BrykadoDemo2026!` (reszta w README).
- `.env.local` zawiera tylko klucz Google Maps; `APP_SECRET` nie jest ustawiony (dev działa na domyślnym pepperze).

## Architektura

```
src/app/            strony App Router, route handlery, 12 plików CSS (import w layout.tsx)
src/components/     auth/, catalog/, creator/, listing/, panel/, proof/, swap/, ui/
src/lib/db/         schema.ts (cały SQL), index.ts (połączenie, migracje, seed), seed.ts (dane demo)
src/lib/actions/    Server Actions — cienka warstwa: auth → walidacja Zod → serwis → revalidate
src/lib/queries/    odczyt (bez mutacji, poza markViewed/recordListingView)
src/lib/services/   logika transakcyjna: listings, deal, swap, messages, notifications
src/lib/security/   hasła (scrypt), sesje, rate-limit, weryfikacja origin, fingerprint
src/lib/validation/ schematy Zod (listingInputSchema = jedno źródło reguł ogłoszenia)
tests/              testy integracyjne na bazie :memory:
```

Przepływ: server component → `queries/*` → SQL. Mutacja: formularz / `useActionState` → `actions/*`
(`requireUser` → walidacja → `services/*` w transakcji → `revalidatePath` → `redirect`).

- Sesje: token w cookie `brykado_session` (HttpOnly, 30 dni), w bazie tylko SHA-256.
- `src/proxy.ts` to w Next 16 odpowiednik middleware (przekierowanie do logowania dla `/panel`).
- Uploady: `POST /api/uploads` (magic bytes + sharp → WebP max 2200 px), odczyt przez `GET /api/media/[id]` z kontrolą właściciela i widoczności.
- Publiczne API: `GET /api/v1/listings`, `/api/v1/listings/[slug]` (limit 120 zapytań/min, tylko odczyt).
- Wyszukiwanie opisowe: deterministyczny parser `src/lib/smart-search.ts` (bez LLM), wejście `/szukaj?q=`.
- Katalog pojazdów: `vehicle_catalog_*` z VehiclesDB (CC BY 4.0), 1 186 marek / 16 477 modeli; skrypty `catalog:sync|normalize|audit`.

## Model danych (skrót)

`users` (+`user_profiles`, `businesses`, `business_members`) · `vehicle_listings` (+`vehicle_media`, `vehicle_features`,
`vehicle_specifications`, `listing_status_history`) · `deal_negotiations`/`deal_offers` ·
`swap_preferences`/`swap_proposals`/`swap_counteroffers` · `proof_checklists`/`proof_media`/`proof_documents`/`proof_damage_markers` ·
`conversations`/`messages`/`blocked_users` · `favorites`/`saved_searches` · `notifications`/`reports`/`moderation_actions` ·
`analytics_events` · `auth_sessions`/`password_reset_tokens`/`rate_limit_events` · FTS5 `listing_search` (z triggerami).

Statusy ogłoszenia: `draft → active → sold | hidden | removed`. Reguły serwisowe warte zapamiętania:
- `active` wymaga ≥1 zdjęcia i opisu ≥30 znaków (Zod + serwis),
- duplikat liczony po fingerprint (kategoria|marka|model|rok|tys. km|miasto),
- limity: 200 ogłoszeń na konto, 30 nowych ogłoszeń / dobę,
- Deal: max 2 aktywne negocjacje na auto i kupującego, próg `deal_min_price` nigdy nie jest publiczny, oferty wygasają (6–168 h),
- Swap: scoring preferencji obu stron + dopłata + odległość w `services/swap.ts`; akceptacja ≠ przeniesienie własności,
- Proof: kompletność liczona z kategorii materiałów (`proof-utils.ts`); to nie certyfikacja stanu technicznego.

## Design system

- Tokeny globalne w `globals.css`: `--mint #68ff8e`, `--bg #050a07`, `--surface*`, `--border*`, `--radius-*`;
  fonty Instrument Sans (body) + Manrope (display). `<html data-theme="dark">` — ciemny motyw jest jedyny w użyciu.
- Panel ma **własne** tokeny `--panel-*` (`panel-app.css`, tło `#080f0c`) — nie mieszać z globalnymi.
- Kolory submarek: Deal = miętowy/teal, Proof = niebieski `#8cb4ff`, Swap = bursztyn `#ffc06a`.
- Kolejność importów CSS w `layout.tsx` to kolejność kaskady: globals → home → catalog → account → features →
  panels-extended → readability → editorial → listing-detail → catalog-v2 → brand-assets → panel-app → creator-v4.
  Późniejsze pliki nadpisują wcześniejsze; `readability.css` i `editorial.css` to warstwy korekt.
- ~614 klas jest zdefiniowanych w 2+ plikach — przed zmianą stylu sprawdź wszystkie wystąpienia danego selektora.
- Assety marki: `public/brand/` (+`brand-assets.css`); zdjęcia demo: `public/images/`.

## Znane pułapki

1. **Dwa kreatory ogłoszeń**: `/wystaw` → `components/creator/listing-creator.tsx` (nowy, 7 kroków, autozapis w localStorage,
   `saveCreatorAction`), edycja → `components/panel/listing-wizard.tsx` (starszy, `saveListingAction`). Zmiana pola ogłoszenia
   wymaga zwykle obu komponentów + `lib/creator-data.ts` + `lib/validation/listing.ts`.
2. **`/api/dev/session` nie istnieje**, a `src/proxy.ts` przekierowuje tam w development przy braku cookie sesji →
   każda strona poza `/logowanie`, `/rejestracja` i `/api/*` zwraca 404, dopóki nie zalogujesz się ręcznie.
3. `vercel.json` ma rewrite `/(.*) → /index.html` (spadek po statycznym szablonie); dla Next.js to 404 na całej witrynie.
4. Brak systemu migracji: `ensureSchemaMigrations` w `lib/db/index.ts` dokłada kolumny przez `ALTER TABLE`.
   Nową kolumnę dopisz do `SCHEMA_SQL` **i** do tej funkcji.
5. Next 16: middleware nazywa się `proxy.ts`; typy tras `PageProps<"/...">`, `LayoutProps<"/">`; `params` i `searchParams`
   to Promise. Przed pisaniem kodu sięgnij do `node_modules/next/dist/docs/`.
6. `node:sqlite` jest synchroniczny — zapytania w komponentach serwerowych blokują render; trzymaj je zwięzłe i w `queries/*`.
7. Helpery `isBlockedEitherWay`, `ensureConversation` i kilka innych powtarzają się w `services/deal.ts`, `services/swap.ts`, `services/messages.ts`.
8. Daty w bazie to ISO z `T`/`Z`, a część zapytań porównuje je z `datetime('now', …)` (format ze spacją) — porównania w obrębie
   tego samego dnia mogą wypadać o dobę obok.

## Konwencje pracy

- Stack bez rozbudowy: Next + React + Zod + sharp + lucide-react. Nowe zależności tylko po uzgodnieniu.
- Mutacje wyłącznie przez Server Actions i `services/*` w transakcji, z autoryzacją właściciela w każdej akcji.
- Po zmianie: `npm run typecheck`, `npm run lint`, `npm test`; przy zmianach routingu/renderowania dodatkowo `npm run build`.
- Testy dopisuj w `tests/*.test.ts` (wzór: `tests/helpers.ts`, baza `:memory:`).
- Komentarze i treści UI po polsku; ton konkretny, bez marketingowego przeładowania.
