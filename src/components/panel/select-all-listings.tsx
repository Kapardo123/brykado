"use client";

import { CheckSquare, Square } from "lucide-react";
import { useState } from "react";

export function SelectAllListings() {
  const [all, setAll] = useState(false);

  function toggle() {
    const next = !all;
    document
      .querySelectorAll<HTMLInputElement>('input[name="listingIds"]')
      .forEach((input) => {
        input.checked = next;
      });
    setAll(next);
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm select-all-button" onClick={toggle}>
      {all ? <CheckSquare size={14} /> : <Square size={14} />}
      {all ? "Odznacz wszystkie" : "Zaznacz wszystkie"}
    </button>
  );
}
