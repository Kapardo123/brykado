import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Bell, Building2, LockKeyhole, ShieldCheck, UserRound, UserX } from "lucide-react";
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

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ "zmieniono-haslo"?: string; odblokowano?: string }>;
}) {
  const user = await requireUser("/panel/ustawienia");
  const params = await searchParams;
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
          <h1>Ustawienia konta</h1>
          <p>Zarządzaj profilem, bezpieczeństwem i powiadomieniami.</p>
        </div>
        <div className="panel-page-actions">
          <Badge tone={user.role === "admin" ? "dark" : user.role === "professional" ? "mint" : "neutral"}>
            {user.role === "admin" ? "Administrator" : user.role === "professional" ? "Sprzedawca profesjonalny" : "Konto prywatne"}
          </Badge>
        </div>
      </div>

      {params["zmieniono-haslo"] ? <div className="alert alert-success panel-alert"><ShieldCheck size={16} /> Hasło zostało zmienione, a pozostałe sesje unieważnione.</div> : null}
      {params.odblokowano ? <div className="alert alert-success panel-alert">Użytkownik został odblokowany.</div> : null}

      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel-card" id="profil">
            <div className="panel-card-head">
              <div><h2><UserRound size={16} /> Profil</h2><p>Dane widoczne przy Twoich ogłoszeniach</p></div>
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

          <section className="panel-card" id="bezpieczenstwo">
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

          <section className="panel-card" id="powiadomienia">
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

          <section className="panel-card" id="zablokowani">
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
        </div>

        <aside className="settings-side">
          <div className="panel-card">
            <div className="panel-card-body">
              <h3 style={{ fontSize: 14 }}>Konto</h3>
              <div className="settings-side-row"><span>E-mail</span><strong>{user.email}</strong></div>
              <div className="settings-side-row"><span>Typ</span><strong>{user.role === "professional" ? "Profesjonalny" : user.role === "admin" ? "Administrator" : "Prywatny"}</strong></div>
              <div className="settings-side-row"><span>Status</span><strong>{user.status === "active" ? "Aktywny" : "Zablokowany"}</strong></div>
              <div className="settings-side-row"><span>Dołączył</span><strong>{formatDate(user.created_at)}</strong></div>
            </div>
          </div>
          <div className="panel-card">
            <div className="panel-card-body">
              <h3 style={{ fontSize: 14 }}><Building2 size={14} /> Firma</h3>
              <p className="tiny muted" style={{ marginTop: 6 }}>
                {business ? `${business.name} · ${business.verification_status === "verified" ? "profil zweryfikowany" : "oczekuje na weryfikację lub niezweryfikowany"}` : "Nie masz jeszcze profilu firmy."}
              </p>
              <Link href="/panel/firma" className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>
                {business ? "Zarządzaj profilem firmy" : "Załóż profil firmy"}
              </Link>
            </div>
          </div>
          <div className="panel-card">
            <div className="panel-card-body">
              <h3 style={{ fontSize: 14 }}>Prywatność i dane</h3>
              <p className="tiny muted" style={{ marginTop: 6 }}>
                Masz prawo dostępu do danych, ich poprawiania i usunięcia. Żądania kieruj
                na kontakt@brykado.pl. Szczegóły opisuje polityka prywatności.
              </p>
              <Link href="/polityka-prywatnosci" className="link-arrow" style={{ marginTop: 9 }}>Polityka prywatności <ArrowRight size={12} /></Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
