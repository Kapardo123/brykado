"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // Clipboard can be unavailable in very restricted browser contexts.
      }
    }
  }

  return (
    <button type="button" className="btn btn-outline btn-sm" onClick={share}>
      {copied ? <Check size={15} /> : <Share2 size={15} />}
      {copied ? "Skopiowano" : "Udostępnij"}
    </button>
  );
}
