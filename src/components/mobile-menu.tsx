"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Heart, LayoutDashboard, LogOut, Menu, MessageCircle, Plus, Search, ShieldCheck, X } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

interface Props {
  user: {
    name: string;
    role: string;
    unreadMessages: number;
    unreadNotifications: number;
  } | null;
}

export function MobileMenu({ user }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="icon-button mobile-menu-button"
        aria-label="Otwórz menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu size={21} />
      </button>
      {open ? (
        <div className="mobile-drawer-wrap" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            className="mobile-drawer-backdrop"
            aria-label="Zamknij menu"
            onClick={() => setOpen(false)}
          />
          <div className="mobile-drawer">
            <div className="mobile-drawer-head">
              <span className="logo-word">
                brykado<span className="logo-dot">.</span>
              </span>
              <button type="button" className="icon-button" aria-label="Zamknij menu" onClick={() => setOpen(false)}>
                <X size={21} />
              </button>
            </div>
            {user ? (
              <div className="mobile-user">
                <span className="user-avatar">{user.name.slice(0, 1)}</span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.role === "admin" ? "Administrator" : user.role === "professional" ? "Sprzedawca profesjonalny" : "Konto prywatne"}</span>
                </div>
              </div>
            ) : (
              <div className="mobile-auth-row">
                <Link href="/logowanie" className="btn btn-outline btn-block">
                  Zaloguj się
                </Link>
                <Link href="/rejestracja" className="btn btn-dark btn-block">
                  Utwórz konto
                </Link>
              </div>
            )}
            <nav className="mobile-drawer-nav" aria-label="Nawigacja mobilna" onClick={() => setOpen(false)}>
              <Link href="/samochody">
                <Search size={19} /> Kup samochód
              </Link>
              <Link href="/zamiana">
                <Heart size={19} /> Zamień samochód
              </Link>
              <Link href="/jak-to-dziala">
                <ShieldCheck size={19} /> Jak działa Brykado
              </Link>
              <Link href="/panel/ogloszenia/dodaj">
                <Plus size={19} /> Wystaw za darmo
              </Link>
              {user ? (
                <>
                  <Link href="/panel">
                    <LayoutDashboard size={19} /> Mój panel
                  </Link>
                  <Link href="/panel/wiadomosci">
                    <MessageCircle size={19} /> Wiadomości
                    {user.unreadMessages > 0 ? <span className="pill pill-mint">{user.unreadMessages}</span> : null}
                  </Link>
                  <Link href="/panel/powiadomienia">
                    <Bell size={19} /> Powiadomienia
                    {user.unreadNotifications > 0 ? <span className="pill pill-mint">{user.unreadNotifications}</span> : null}
                  </Link>
                  {user.role === "admin" ? (
                    <Link href="/panel/admin">
                      <ShieldCheck size={19} /> Administracja
                    </Link>
                  ) : null}
                  <form action={logoutAction} className="mobile-logout-form">
                    <button type="submit">
                      <LogOut size={19} /> Wyloguj się
                    </button>
                  </form>
                </>
              ) : null}
            </nav>
            <div className="mobile-drawer-foot">
              <p>Dodawanie ogłoszeń jest zawsze darmowe.</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
