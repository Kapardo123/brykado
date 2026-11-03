"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { SORT_OPTIONS } from "@/lib/constants";

export function SortSelect({
  currentSort,
  query,
}: {
  currentSort: string;
  query: Record<string, string | string[]>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(value: string) {
    const params = new URLSearchParams();
    for (const [key, raw] of Object.entries(query)) {
      if (key === "sort" || key === "page") continue;
      if (Array.isArray(raw)) raw.forEach((item) => item && params.append(key, item));
      else if (raw) params.append(key, raw);
    }
    if (value && value !== "trafnosc") params.set("sort", value);
    startTransition(() => {
      router.push(`/samochody${params.size ? `?${params.toString()}` : ""}`, { scroll: false });
    });
  }

  return (
    <label className="sort-control">
      <span>Sortuj</span>
      <select
        value={currentSort || "trafnosc"}
        onChange={(event) => change(event.target.value)}
        className="select"
        disabled={pending}
      >
        {SORT_OPTIONS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      {pending ? <Loader2 size={14} className="spin" /> : null}
    </label>
  );
}
