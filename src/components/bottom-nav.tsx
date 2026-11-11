"use client";

import Link from "next/link";
import { CarFront, MessageCircle, Plus, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { SwapIcon } from "@/components/ui/service-icon";

const items = [
  { href: "/samochody", label: "Szukaj", icon: CarFront, match: ["/samochody"] },
  { href: "/zamiana", label: "Zamiana", icon: SwapIcon, match: ["/zamiana"] },
  { href: "/wystaw", label: "Dodaj", icon: Plus, match: ["/wystaw"], primary: true },
  { href: "/panel/wiadomosci", label: "Czaty", icon: MessageCircle, match: ["/panel/wiadomosci"] },
  { href: "/panel", label: "Konto", icon: UserRound, match: ["/panel", "/logowanie"] },
];

export function BottomNav() {
  const pathname = usePathname();
  if (/^\/samochody\/.+/.test(pathname)) return null;
  return (
    <nav className="bottom-nav" aria-label="Szybka nawigacja mobilna">
      {items.map((item) => {
        const active = item.match.some((path) => pathname === path || pathname.startsWith(`${path}/`));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`bottom-nav-item${active ? " active" : ""}${item.primary ? " bottom-nav-primary" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="bottom-nav-icon">
              <Icon size={item.primary ? 23 : 20} />
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
