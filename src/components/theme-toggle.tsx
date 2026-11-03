"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("brykado-theme", next);
  }

  return (
    <button
      type="button"
      className={withLabel ? "icon-button theme-toggle with-label" : "icon-button theme-toggle"}
      onClick={toggle}
      aria-label="Przełącz motyw jasny lub ciemny"
      title="Przełącz motyw"
    >
      <Moon size={18} className="theme-icon-moon" />
      <Sun size={18} className="theme-icon-sun" />
      {withLabel ? (
        <>
          <span className="theme-label-light">Tryb ciemny</span>
          <span className="theme-label-dark">Tryb jasny</span>
        </>
      ) : null}
    </button>
  );
}
