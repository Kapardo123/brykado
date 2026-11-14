export function formatPrice(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 }).format(value)} zł`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pl-PL").format(value);
}

export function formatMileage(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${formatNumber(value)} km`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "long", year: "numeric" }).format(
    date,
  );
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("pl", { numeric: "auto" });
  const abs = Math.abs(seconds);
  if (abs < 60) return formatter.format(Math.round(seconds), "second");
  if (abs < 3600) return formatter.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return formatter.format(Math.round(seconds / 86400), "day");
  return formatter.format(Math.round(seconds / (86400 * 30)), "month");
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" }).format(
    date,
  );
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

/** Polska odmiana: 1 / 2–4 / 5+. Używana do liczników w panelu. */
export function pluralize(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  if (count % 100 >= 12 && count % 100 <= 14) return many;
  const last = count % 10;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function labelFrom<T extends readonly { value: string; label: string }[]>(
  items: T,
  value: string | null | undefined,
): string {
  return items.find((item) => item.value === value)?.label || value || "—";
}

export function safeNextPath(path: string | undefined | null): string {
  return path && path.startsWith("/") && !path.startsWith("//") ? path : "";
}

export function buildCatalogUrl(filters: Record<string, string | number | boolean | string[] | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "" || value === false) continue;
    if (Array.isArray(value)) {
      for (const item of value) if (item) params.append(key, item);
    } else if (value === true) {
      params.set(key, "1");
    } else {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return `/samochody${query ? `?${query}` : ""}`;
}
