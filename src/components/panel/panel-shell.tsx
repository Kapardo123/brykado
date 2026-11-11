"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Bookmark,
  Building2,
  CarFront,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { DealIcon, ProofIcon, SwapIcon } from "@/components/ui/service-icon";
import { logoutAction } from "@/lib/actions/auth";

interface PanelUser {
  name: string;
  email: string;
  role: string;
  initials: string;
  isDemo?: boolean;
}

interface PanelShellProps {
  user: PanelUser;
  hasBusiness: boolean;
  unreadMessages: number;
  unreadNotifications: number;
  dealAttention: number;
  swapAttention: number;
  children: React.ReactNode;
}

interface NavLink {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  exact?: boolean;
  tone?: "deal" | "proof" | "swap";
  count?: number;
}

export function PanelShell({
  user,
  hasBusiness,
  unreadMessages,
  unreadNotifications,
  dealAttention,
  swapAttention,
  children,
}: PanelShellProps) {
  const pathname = usePathname();
  const focused = /^\/panel\/ogloszenia\/[^/]+\/edytuj$/.test(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function isActive(link: NavLink): boolean {
    if (link.exact) return pathname === link.href;
    if (link.href === "/panel/ogloszenia") {
      return pathname === "/panel/ogloszenia" || pathname.startsWith("/panel/ogloszenia/");
    }
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  }

  const groups: Array<{ label: string; links: NavLink[] }> = [
    {
      label: "Pulpit",
      links: [{ href: "/panel", label: "Przegląd", icon: LayoutDashboard, exact: true }],
    },
    {
      label: "Moje pojazdy",
      links: [
        { href: "/panel/ogloszenia", label: "Moje ogłoszenia", icon: CarFront },
        { href: "/wystaw", label: "Dodaj pojazd", icon: Plus },
      ],
    },
    {
      label: "Transakcje i dokumentacja",
      links: [
        { href: "/panel/deal", label: "Brykado Deal", icon: DealIcon, tone: "deal", count: dealAttention },
        { href: "/panel/swap", label: "Brykado Swap", icon: SwapIcon, tone: "swap", count: swapAttention },
        { href: "/panel/proof", label: "Brykado Proof", icon: ProofIcon, tone: "proof" },
      ],
    },
    {
      label: "Komunikacja",
      links: [
        { href: "/panel/wiadomosci", label: "Wiadomości", icon: MessageCircle, count: unreadMessages },
        { href: "/panel/powiadomienia", label: "Powiadomienia", icon: Bell, count: unreadNotifications },
      ],
    },
    {
      label: "Zapisane",
      links: [
        { href: "/panel/ulubione", label: "Ulubione", icon: Heart },
        { href: "/panel/zapisane-wyszukiwania", label: "Zapisane wyszukiwania", icon: Bookmark },
      ],
    },
    {
      label: "Konto",
      links: [
        { href: "/panel/ustawienia", label: "Ustawienia", icon: Settings },
        {
          href: "/panel/firma",
          label: hasBusiness ? "Profil firmy" : "Załóż profil firmy",
          icon: Building2,
        },
      ],
    },
  ];

  if (user.role === "admin") {
    groups.push({
      label: "Administracja",
      links: [
        { href: "/panel/admin", label: "Panel administratora", icon: ShieldAlert },
      ],
    });
  }

  const roleLabel = `${
    user.role === "admin"
      ? "Administrator"
      : user.role === "professional"
        ? "Sprzedawca profesjonalny"
        : "Konto prywatne"
  }${user.isDemo ? " · demo" : ""}`;

  if (focused) {
    return <div className="panel-app panel-app-wizard-only">{children}</div>;
  }

  return (
    <div className="panel-app">
      <header className="panel-topbar">
        <div className="panel-topbar-inner">
          <button
            type="button"
            className="panel-mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Otwórz menu panelu"
            aria-expanded={mobileOpen}
          >
            <Menu size={20} />
          </button>
          <Logo href="/panel" />
          <span className="panel-topbar-divider" aria-hidden="true" />
          <span className="panel-topbar-title">Panel</span>
          <div className="panel-topbar-actions">
            <Link href="/samochody" className="panel-topbar-link">
              <Search size={16} /> <span>Katalog</span>
            </Link>
            <Link
              href="/panel/powiadomienia"
              className="panel-topbar-icon"
              aria-label={`Powiadomienia${unreadNotifications ? `, ${unreadNotifications} nieprzeczytanych` : ""}`}
              title="Powiadomienia"
            >
              <Bell size={18} />
              {unreadNotifications > 0 ? (
                <span className="panel-count">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>
              ) : null}
            </Link>
            <details className="panel-user-menu">
              <summary className="panel-user-trigger" aria-label="Menu użytkownika">
                <span className="user-avatar">{user.initials || "B"}</span>
                <span className="panel-user-name">{user.name.split(" ")[0]}</span>
                <ChevronDown size={14} />
              </summary>
              <div className="panel-user-popover">
                <div className="panel-user-popover-head">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <Link href="/panel">
                  <LayoutDashboard size={16} /> Przegląd
                </Link>
                <Link href="/panel/ustawienia">
                  <Settings size={16} /> Ustawienia konta
                </Link>
                <Link href="/panel/firma">
                  <Building2 size={16} /> {hasBusiness ? "Profil firmy" : "Załóż profil firmy"}
                </Link>
                <form action={logoutAction}>
                  <button type="submit">
                    <LogOut size={16} /> Wyloguj się
                  </button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <button
          type="button"
          className="panel-drawer-backdrop"
          aria-label="Zamknij menu panelu"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="panel-app-body">
        <aside className={`panel-app-sidebar${mobileOpen ? " is-open" : ""}`} aria-label="Nawigacja panelu">
          <div className="panel-sidebar-head">
            <span className="user-avatar">{user.initials || "B"}</span>
            <div>
              <strong>{user.name}</strong>
              <span>{roleLabel}</span>
            </div>
            <button
              type="button"
              className="panel-sidebar-close"
              onClick={() => setMobileOpen(false)}
              aria-label="Zamknij menu panelu"
            >
              <X size={19} />
            </button>
          </div>
          <nav className="panel-app-nav">
            {groups.map((group) => (
              <div className="panel-nav-group" key={group.label}>
                <span className="panel-nav-group-label">{group.label}</span>
                {group.links.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`panel-nav-link${active ? " active" : ""}${link.tone ? ` tone-${link.tone}` : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon size={17} />
                      <span>{link.label}</span>
                      {link.count ? (
                        <span className="panel-nav-count">{link.count > 99 ? "99+" : link.count}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="panel-sidebar-foot">
            <Link href="/pomoc">Pomoc</Link>
            <Link href="/regulamin">Regulamin</Link>
            <Link href="/polityka-prywatnosci">Prywatność</Link>
          </div>
        </aside>

        <div className="panel-workspace" id="panel-content">
          {children}
        </div>
      </div>

      <footer className="panel-app-footer">
        <span>BRYKADO · panel użytkownika</span>
        <div>
          <Link href="/pomoc">Pomoc</Link>
          <Link href="/regulamin">Regulamin</Link>
          <Link href="/polityka-prywatnosci">Prywatność</Link>
        </div>
      </footer>
    </div>
  );
}
