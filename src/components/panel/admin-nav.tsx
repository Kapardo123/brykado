"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building2,
  CarFront,
  ClipboardCheck,
  Copy,
  Flag,
  LayoutDashboard,
  ScrollText,
  Users,
} from "lucide-react";

const links = [
  { href: "/panel/admin", label: "Przegląd", icon: LayoutDashboard, exact: true },
  { href: "/panel/admin/ogloszenia", label: "Ogłoszenia", icon: CarFront },
  { href: "/panel/admin/zgloszenia", label: "Zgłoszenia", icon: Flag },
  { href: "/panel/admin/uzytkownicy", label: "Użytkownicy", icon: Users },
  { href: "/panel/admin/firmy", label: "Firmy", icon: Building2 },
  { href: "/panel/admin/proof", label: "Proof", icon: ClipboardCheck },
  { href: "/panel/admin/duplikaty", label: "Duplikaty", icon: Copy },
  { href: "/panel/admin/slowniki", label: "Słowniki", icon: BookOpen },
  { href: "/panel/admin/dzialania", label: "Dziennik", icon: ScrollText },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-subnav" aria-label="Nawigacja administracji">
      {links.map((link) => {
        const Icon = link.icon;
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href} className={active ? "active" : ""}>
            <Icon size={14} /> {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
