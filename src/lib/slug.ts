export function slugify(value: string): string {
  const map: Record<string, string> = {
    ą: "a",
    ć: "c",
    ę: "e",
    ł: "l",
    ń: "n",
    ó: "o",
    ś: "s",
    ź: "z",
    ż: "z",
  };
  return value
    .toLocaleLowerCase("pl")
    .replace(/[ąćęłńóśźż]/g, (character) => map[character] || character)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function listingSlug(input: {
  brand: string;
  model: string;
  version?: string | null;
  year: number;
  city: string;
}): string {
  return [
    slugify(input.brand),
    slugify(input.model),
    slugify(input.version || ""),
    input.year,
    slugify(input.city),
  ]
    .filter(Boolean)
    .join("-");
}
