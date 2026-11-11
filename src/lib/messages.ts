/**
 * Komunikaty dla użytkownika współdzielone przez warstwę serwerową i interfejs.
 * Trzymane w jednym miejscu, żeby zmiana treści nie rozjeżdżała się między
 * serwisami, akcjami i komponentami.
 */
export const MESSAGES = {
  awaitingResponse: "Oczekujesz na odpowiedź drugiej strony.",
  contactBlocked: "Kontakt z tym użytkownikiem jest zablokowany.",
  listingSaveFailed: "Nie udało się zapisać ogłoszenia.",
  photoRequired: "Dodaj co najmniej jedno zdjęcie.",
  photoUploadFailed: "Nie udało się przesłać zdjęcia.",
  invalidCashAdjustment: "Podaj prawidłową kwotę dopłaty.",
} as const;
