import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Building2,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  UserX,
} from "lucide-react";
import { requireUser, getUserBusiness } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { get } from "@/lib/db/helpers";
import { getBlockedUsers } from "@/lib/queries/user";
import { ProfileSettingsForm, PasswordSettingsForm, NotificationSettingsForm } from "@/components/panel/settings-forms";
import { ImageUploader } from "@/components/panel/image-uploader";
import { unblockUserAction } from "@/lib/actions/messages";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Ustawienia konta",
  robots: { index: false, follow: false },
};

const tabs = [
  { value: "profil", label: "Profil", icon: UserRound },
  { value: "bezpieczenstwo", label: "Bezpieczeństwo", icon: LockKeyhole },
  { value: "powiadomienia", label: "Powiadomienia", icon: Bell },
  { value: "firma", label: "Firma", icon: Building2 },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; "zmieniono-haslo"?: string; odblokowano?: string }>;
}) {
  const user = await requireUser("/panel/ustawienia");
  const params = await searchParams;
  const tab = tabs.some((item) => item.value === params.tab) ? params.tab : "profil";
  const profile = get<{
    avatar_url: string | null;
    bio: string | null;
    notify_messages: number;
    notify_deals: number;
    notify_swaps: number;
    notify_saved_searches: number;
    marketing_consent: number;
  }>(getDb(), "SELECT * FROM user_profiles WHERE user_id = ?", [user.id]);
  const business = await getUserBusiness(user.id);
  const blockedUsers = getBlockedUsers(user.id);

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Ustawienia</h1>
          <p>Zarządzaj profilem, bezpieczeństwem, powiadomieniami i danymi firmy.</p>
        </div>
        <div className="panel-page-actions">
          <Badge tone={user.role === "admin" ? "dark" : user.role === "professional" ? "mint" : "neutral"}>
            {user.role === "admin" ? "Administrator" : user.role === "professional" ? "Sprzedawca profesjonalny" : "Konto prywatne"}
          </Badge>
        </div>
      </div>

      {params["zmieniono-haslo"] ? <div className="alert alert-success panel-alert"><ShieldCheck size={16} /> Hasło zostało zmienione, a pozostałe sesje unieważnione.</div> : null}
      {params.odblokowano ? <div className="alert alert-success panel-alert">Użytkownik został odblokowany.</div> : null}

      <div className="panel-toolbar">
        <div className="panel-tabs">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.value}
                href={`/panel/ustawienia?tab=${item.value}`}
                className={`panel-tab${tab === item.value ? " active" : ""}`}
              >
                <Icon size={13} /> {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="settings-layout">
        {tab === "profil" ? (
          <>
            <section className="panel-card">
              <div className="panel-card-head">
                <div><h2><UserRound size={16} /> Profil publiczny</h2><p>Dane widoczne przy Twoich ogłoszeniach</p></div>
              </div>
              <div className="panel-card-body">
                <div className="settings-avatar-row">
                  <ImageUploader purpose="avatar" currentUrl={profile?.avatar_url} name={user.display_name} />
                  <div>
                    <strong>{user.display_name}</strong>
                    <span>{user.email}</span>
                    <span className="tiny muted">Na Brykado od {formatDate(user.created_at)}</span>
                  </div>
                  {user.role === "professional" && business?.verification_status === "verified" ? (
                    <Badge tone="mint"><BadgeCheck size={11} /> Profil zweryfikowany</Badge>
                  ) : null}
                </div>
                <ProfileSettingsForm
                  displayName={user.display_name}
                  phone={user.phone || ""}
                  city={user.city || ""}
                  bio={profile?.bio || ""}
                />
                <div className="settings-note">
                  Adres e-mail jest używany do logowania. Zmiana adresu wymaga ponownej weryfikacji —
                  skontaktuj się z obsługą przez <a href="mailto:kontakt@brykado.pl">kontakt@brykado.pl</a>.
                </div>
              </div>
            </section>
            <div className="settings-side">
              <div className="panel-card">
                <div className="panel-card-body">
                  <h3 style={{ fontSize: 14 }}>Konto</h3>
                  <div className="settings-side-row"><span>E-mail</span><strong>{user.email}</strong></div>
                  <div className="settings-side-row"><span>Typ</span><strong>{user.role === "professional" ? "Profesjonalny" : user.role === "admin" ? "Administrator" : "Prywatny"}</strong></div>
                  <div className="settings-side-row"><span>Status</span><strong>{user.status === "active" ? "Aktywny" : "Zablokowany"}</strong></div>
                </div>
              </div>
              <div className="panel-card">
                <div className="panel-card-body">
                  <h3 style={{ fontSize: 14 }}>Prywatność i dane</h3>
                  <p className="tiny muted" style={{ marginTop: 6 }}>
                    Masz prawo dostępu do danych, ich poprawiania i usunięcia. Szczegóły opisuje polityka prywatności.
                  </p>
                  <Link href="/polityka-prywatnosci" className="link-arrow" style={{ marginTop: 9 }}>Polityka prywatności <ArrowRight size={12} /></Link>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {tab === "bezpieczenstwo" ? (
          <>
            <section className="panel-card">
              <div className="panel-card-head">
                <div><h2><LockKeyhole size={16} /> Bezpieczeństwo</h2><p>Zmień hasło i wyloguj inne urządzenia</p></div>
              </div>
              <div className="panel-card-body">
                <PasswordSettingsForm />
                <div className="settings-note">
                  Zmiana hasła unieważnia wszystkie pozostałe sesje. Jeśli zauważysz podejrzaną
                  aktywność, natychmiast zmień hasło i zgłoś to obsłudze.
                </div>
              </div>
            </section>
            <section className="panel-card">
              <div className="panel-card-head">
                <div><h2><UserX size={16} /> Zablokowani użytkownicy</h2><p>Osoby, z którymi nie możesz się kontaktować</p></div>
              </div>
              <div className="panel-card-body">
                {blockedUsers.length ? (
                  <div className="blocked-user-list">
                    {blockedUsers.map((blocked) => (
                      <div key={blocked.id} className="blocked-user-row">
                        <span className="user-avatar">{blocked.display_name.slice(0, 1)}</span>
                        <div>
                          <strong>{blocked.display_name}</strong>
                          <span>{blocked.city || "Brak miejscowości"}</span>
                        </div>
                        <form action={unblockUserAction}>
                          <input type="hidden" name="userId" value={blocked.id} />
                          <button type="submit" className="btn btn-outline btn-sm">Odblokuj</button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="tiny muted">Nie zablokowano żadnego użytkownika.</p>
                )}
              </div>
            </section>
          </>
        ) : null}

        {tab === "powiadomienia" ? (
          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2><Bell size={16} /> Powiadomienia</h2><p>Wybierz, o czym chcesz wiedzieć</p></div>
            </div>
            <div className="panel-card-body">
              <NotificationSettingsForm
                notifyMessages={profile?.notify_messages !== 0}
                notifyDeals={profile?.notify_deals !== 0}
                notifySwaps={profile?.notify_swaps !== 0}
                notifySavedSearches={profile?.notify_saved_searches !== 0}
                marketing={profile?.marketing_consent === 1}
              />
            </div>
          </section>
        ) : null}

        {tab === "firma" ? (
          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2><Building2 size={16} /> Profil firmy</h2><p>Dane widoczne dla kupujących i w ogłoszeniach firmowych</p></div>
              {business ? (
                <Badge tone={business.verification_status === "verified" ? "mint" : "warning"}>
                  {business.verification_status === "verified" ? <BadgeCheck size={11} /> : null}
                  {business.verification_status === "verified" ? "Zweryfikowana" : business.verification_status === "pending" ? "W weryfikacji" : "Niezweryfikowana"}
                </Badge>
              ) : null}
            </div>
            <div className="panel-card-body">
              {business ? (
                <>
                  <div className="settings-side-row"><span>Nazwa</span><strong>{business.name}</strong></div>
                  <div className="settings-side-row"><span>NIP</span><strong>{business.nip || "Nie podano"}</strong></div>
                  <div className="settings-side-row"><span>Miasto</span><strong>{business.city || "Nie podano"}</strong></div>
                  <div className="settings-side-row"><span>E-mail</span><strong>{business.email || "Nie podano"}</strong></div>
                  <div className="settings-side-row"><span>Telefon</span><strong>{business.phone || "Nie podano"}</strong></div>
                  <div className="cluster" style={{ marginTop: 14 }}>
                    <Link href="/panel/firma" className="btn btn-primary btn-sm">Zarządzaj profilem firmy</Link>
                    <Link href="/panel/firma/statystyki" className="btn btn-outline btn-sm">Statystyki sprzedaży</Link>
                  </div>
                </>
              ) : (
                <div className="attention-empty" style={{ padding: "8px 0" }}>
                  <span className="attention-icon"><Building2 size={18} /></span>
                  <div>
                    <strong>Nie masz jeszcze profilu firmy</strong>
                    <span>Załóż profil, aby publikować jako sprzedawca profesjonalny.</span>
                    <Link href="/panel/firma" className="btn btn-primary btn-sm" style={{ marginTop: 9 }}>Załóż profil firmy</Link>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
