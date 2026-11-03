import Link from "next/link";
import { Bell, Heart, LayoutDashboard, MessageCircle, Plus, Search, ShieldCheck, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { countUnreadMessages } from "@/lib/queries/messages";
import { countUnreadNotifications } from "@/lib/queries/user";
import { logoutAction } from "@/lib/actions/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileMenu } from "@/components/mobile-menu";

export async function Header() {
  const user = await getCurrentUser();
  const unreadMessages = user ? countUnreadMessages(user.id) : 0;
  const unreadNotifications = user ? countUnreadNotifications(user.id) : 0;
  const initials = user?.display_name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Nawigacja główna">
          <Link href="/samochody" className="nav-link">
            Kup samochód
          </Link>
          <Link href="/zamiana" className="nav-link">
            Zamień samochód
          </Link>
          <Link href="/jak-to-dziala" className="nav-link">
            Jak działa Brykado
          </Link>
          {!user ? (
            <>
              <Link href="/panel/ulubione" className="nav-link">
                Ulubione
              </Link>
              <Link href="/panel/wiadomosci" className="nav-link">
                Wiadomości
              </Link>
            </>
          ) : null}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/panel/wiadomosci"
                className="icon-button header-desktop-only"
                aria-label={`Wiadomości${unreadMessages ? `, ${unreadMessages} nieprzeczytanych` : ""}`}
                title="Wiadomości"
              >
                <MessageCircle size={19} />
                {unreadMessages > 0 ? <span className="notification-dot">{unreadMessages > 9 ? "9+" : unreadMessages}</span> : null}
              </Link>
              <Link
                href="/panel/ulubione"
                className="icon-button header-desktop-only"
                aria-label="Ulubione"
                title="Ulubione"
              >
                <Heart size={19} />
              </Link>
              <Link
                href="/panel/powiadomienia"
                className="icon-button header-desktop-only"
                aria-label={`Powiadomienia${unreadNotifications ? `, ${unreadNotifications} nowych` : ""}`}
                title="Powiadomienia"
              >
                <Bell size={19} />
                {unreadNotifications > 0 ? <span className="notification-dot">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span> : null}
              </Link>
              <details className="user-menu">
                <summary className="user-menu-trigger" aria-label="Menu konta">
                  <span className="user-avatar">{initials || "B"}</span>
                  <span className="user-menu-name">{user.display_name.split(" ")[0]}</span>
                </summary>
                <div className="user-menu-popover">
                  <div className="user-menu-head">
                    <strong>{user.display_name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link href="/panel">
                    <LayoutDashboard size={16} /> Mój panel
                  </Link>
                  <Link href="/panel/ogloszenia">
                    <Search size={16} /> Moje ogłoszenia
                  </Link>
                  <Link href="/panel/ogloszenia/dodaj">
                    <Plus size={16} /> Dodaj samochód
                  </Link>
                  {user.role === "admin" ? (
                    <Link href="/panel/admin">
                      <ShieldCheck size={16} /> Panel administratora
                    </Link>
                  ) : null}
                  <form action={logoutAction}>
                    <button type="submit" className="user-menu-logout">
                      Wyloguj się
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/logowanie" className="header-login header-desktop-only">
                Zaloguj się
              </Link>
              <Link href="/rejestracja" className="icon-button header-mobile-auth" aria-label="Zaloguj się">
                <UserRound size={19} />
              </Link>
            </>
          )}
          <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary btn-sm header-cta">
            <Plus size={17} /> Wystaw za darmo
          </Link>
          <MobileMenu
            user={
              user
                ? {
                    name: user.display_name,
                    role: user.role,
                    unreadMessages,
                    unreadNotifications,
                  }
                : null
            }
          />
        </div>
      </div>
    </header>
  );
}
