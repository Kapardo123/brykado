export const LISTING_STATUS_META: Record<
  string,
  { label: string; tone: "neutral" | "mint" | "deal" | "proof" | "swap" | "warning" | "danger" | "info" | "dark" }
> = {
  draft: { label: "Wersja robocza", tone: "neutral" },
  active: { label: "Aktywne", tone: "mint" },
  sold: { label: "Sprzedane", tone: "info" },
  hidden: { label: "Ukryte", tone: "warning" },
  removed: { label: "Usunięte", tone: "danger" },
};

export const DEAL_TONE: Record<string, "neutral" | "mint" | "warning" | "danger" | "info" | "deal"> = {
  sent: "deal",
  viewed: "info",
  countered: "warning",
  accepted: "mint",
  rejected: "danger",
  cancelled: "neutral",
  expired: "neutral",
  closed: "neutral",
};

export const SWAP_TONE: Record<string, "neutral" | "mint" | "warning" | "danger" | "info" | "swap"> = {
  sent: "swap",
  viewed: "info",
  countered: "warning",
  accepted: "mint",
  rejected: "danger",
  cancelled: "neutral",
  completed: "mint",
  expired: "neutral",
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  open: "Nowe",
  in_review: "W trakcie",
  resolved: "Rozwiązane",
  dismissed: "Odrzucone",
};
