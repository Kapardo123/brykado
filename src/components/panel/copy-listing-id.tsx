"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyListingId({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" onClick={copy} aria-label={`Kopiuj ID ${value}`}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? "Skopiowano ID" : "Kopiuj ID"}
    </button>
  );
}
