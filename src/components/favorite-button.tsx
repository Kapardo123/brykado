"use client";

import { MESSAGES } from "@/lib/messages";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { toggleFavoriteAction } from "@/lib/actions/listings";

export function FavoriteButton({
  listingId,
  initial,
  variant = "overlay",
  label,
}: {
  listingId: number;
  initial: boolean;
  variant?: "overlay" | "inline";
  label?: string;
}) {
  const [favorite, setFavorite] = useState(Boolean(initial));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function handleClick() {
    setError("");
    startTransition(async () => {
      const result = await toggleFavoriteAction(listingId);
      if (result.requiresAuth) {
        router.push(`/logowanie?dalszy=${encodeURIComponent(pathname)}`);
        return;
      }
      if (!result.ok) {
        setError(result.error || MESSAGES.listingSaveFailed);
        return;
      }
      setFavorite(Boolean(result.favorite));
    });
  }

  if (variant === "inline") {
    return (
      <div className="favorite-inline">
        <button
          type="button"
          className={`btn btn-outline${favorite ? " is-favorite" : ""}`}
          onClick={handleClick}
          disabled={pending}
          aria-pressed={favorite}
          title={error || undefined}
        >
          {pending ? <Loader2 size={16} className="spin" /> : <Heart size={16} fill={favorite ? "currentColor" : "none"} />}
          {favorite ? "Zapisane" : label || "Zapisz do ulubionych"}
        </button>
        {error ? <span className="favorite-error">{error}</span> : null}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`favorite-button${favorite ? " is-favorite" : ""}`}
      onClick={handleClick}
      disabled={pending}
      aria-label={favorite ? "Usuń z ulubionych" : "Zapisz do ulubionych"}
      aria-pressed={favorite}
      title={error || (favorite ? "Usuń z ulubionych" : "Zapisz do ulubionych")}
    >
      {pending ? <Loader2 size={17} className="spin" /> : <Heart size={17} fill={favorite ? "currentColor" : "none"} />}
    </button>
  );
}
