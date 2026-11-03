"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bookmark,
  Building2,
  CarFront,
  Heart,
  HandCoins,
  LayoutDashboard,
  MessageCircle,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

interface Props {
  user: {
    name: string;
    email: string;
    role: string;
    initials: string;
    isDemo?: boolean;
  };
  hasBusiness: boolean;
  unreadMessages: number;
  unreadNotifications: number;
}

const mainLinks = [
  { href: "/panel", label: "Przegląd", icon: LayoutDashboard, exact: true },
  { href: "/panel/ogloszenia", label: "Moje ogłoszenia", icon: CarFront },
  { href: "/panel/ogloszenia/dodaj", label: "Dodaj samochód", icon: Plus },
  { href: "/panel/deal", label: "Brykado Deal", icon: HandCoins },
  { href: "/panel/swap", label: "Brykado Swap", icon: ArrowLeftRight },
  { href: "/panel/proof", label: "Brykado Proof", icon: ShieldCheck },
];

const accountLinks = [
  { href: "/panel/wiadomosci", label: "Wiadomości", icon: MessageCircle, messages: true },
  { href: "/panel/ulubione", label: "Ulubione", icon: Heart },
  { href: "/panel/zapisane-wyszukiwania", label: "Zapisane wyszukiwania", icon: Bookmark },
  { href: "/panel/powiadomienia", label: "Powiadomienia", icon: Bell, notifications: true },
  { href: "/panel/ustawienia", label: "Ustawienia konta", icon: Settings },
];

export function PanelSidebar({ user, hasBusiness, unreadMessages, unreadNotifications }: Props) {
  const pathname = usePathname();

  function isActive(href: string, exact = false) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="panel-sidebar">
      <div className="panel-user">
        <span className="user-avatar">{user.initials || "B"}</span>
        <div>
          <strong>{user.name}</strong>
          <span>{user.isDemo ? "Konto demonstracyjne" : user.role === "admin" ? "Administrator" : user.role === "professional" ? "Sprzedawca profesjonalny" : "Konto prywatne"}</span>
        </div>
      </div>
      <nav className="panel-nav" aria-label="Menu panelu">
        <span className="panel-nav-label">Moje Brykado</span>
        {mainLinks.map((link) => {
          const Icon = link.icon;
          const active =
            link.href === "/panel/ogloszenia"
              ? pathname === "/panel/ogloszenia" ||
                (pathname.startsWith("/panel/ogloszenia/") &&
                  !pathname.startsWith("/panel/ogloszenia/dodaj"))
              : isActive(link.href, link.exact);
          return (
            <Link key={link.href} href={link.href} className={active ? "active" : ""}>
              <Icon size={15} /> {link.label}
            </Link>
          );
        })}
        <span className="panel-nav-label">Konto i komunikacja</span>
        {accountLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link key={link.href} href={link.href} className={isActive(link.href) ? "active" : ""}>
              <Icon size={15} /> {link.label}
              {link.messages && unreadMessages > 0 ? <span className="pill pill-mint">{unreadMessages}</span> : null}
              {link.notifications && unreadNotifications > 0 ? <span className="pill pill-mint">{unreadNotifications}</span> : null}
            </Link>
          );
        })}
        {hasBusiness ? (
          <>
            <span className="panel-nav-label">Firma</span>
            <Link href="/panel/firma" className={isActive("/panel/firma") ? "active" : ""}>
              <Building2 size={15} /> Profil firmy
            </Link>
            <Link href="/panel/firma/statystyki" className={isActive("/panel/firma/statystyki") ? "active" : ""}>
              <BarChart3 size={15} /> Statystyki sprzedaży
            </Link>
          </>
        ) : (
          <>
            <span className="panel-nav-label">Firma</span>
            <Link href="/panel/firma" className={isActive("/panel/firma") ? "active" : ""}>
              <Building2 size={15} /> Załóż profil firmy
            </Link>
          </>
        )}
        {user.role === "admin" ? (
          <>
            <span className="panel-nav-label">Administracja</span>
            <Link href="/panel/admin" className={isActive("/panel/admin") ? "active" : ""}>
              <ShieldAlert size={15} /> Panel administratora
            </Link>
          </>
        ) : null}
      </nav>
      <div className="panel-sidebar-cta">
        <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary btn-block btn-sm">
          <Plus size={14} /> Wystaw auto za 0 zł
        </Link>
      </div>
    </aside>
  );
}
