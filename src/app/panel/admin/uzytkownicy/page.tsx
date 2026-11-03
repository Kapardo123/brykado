import type { Metadata } from "next";
import { Ban, Check, Search, ShieldCheck, UserRound, Users } from "lucide-react";
import { adminUsers } from "@/lib/queries/admin";
import { adminUserAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Użytkownicy",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; komunikat?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q || "").trim();
  const users = adminUsers(query);

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Użytkownicy</h1><p>Zarządzaj kontami, weryfikuj role i blokuj naruszenia zasad.</p></div>
        <div className="panel-page-actions"><Badge tone="neutral"><Users size={11} /> {users.length} w wyniku</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}
      <form method="get" className="panel-search-row">
        <div className="filter-search" style={{ flex: 1 }}>
          <Search size={15} />
          <input name="q" defaultValue={query} placeholder="E-mail, imię lub nazwa" aria-label="Szukaj użytkowników" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm">Szukaj</button>
      </form>

      <div className="table-wrap">
        <table className="data-table admin-table">
          <thead><tr><th>Konto</th><th>Rola</th><th>Status</th><th>Ogłoszenia</th><th>Dołączył</th><th>Akcje</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="admin-user-cell">
                    <span className="user-avatar">{user.display_name.slice(0, 1)}</span>
                    <div>
                      <strong>{user.display_name}</strong>
                      <span>{user.email}</span>
                      <small>{user.city || "Brak miejscowości"}{user.business_name ? ` · ${user.business_name}` : ""}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <Badge tone={user.role === "admin" ? "dark" : user.role === "professional" ? "mint" : "neutral"}>
                    {user.role === "admin" ? <ShieldCheck size={10} /> : <UserRound size={10} />}
                    {user.role === "admin" ? "Administrator" : user.role === "professional" ? "Profesjonalny" : "Prywatny"}
                  </Badge>
                </td>
                <td><Badge tone={user.status === "active" ? "mint" : "danger"}>{user.status === "active" ? "Aktywny" : "Zablokowany"}</Badge></td>
                <td>{user.listing_count}</td>
                <td className="tiny muted">{formatDate(user.created_at)}</td>
                <td>
                  {user.role !== "admin" ? (
                    <form action={adminUserAction} className="admin-user-action-form">
                      <input type="hidden" name="userId" value={user.id} />
                      {user.status === "active" ? (
                        <>
                          <input name="notes" className="input" placeholder="Powód blokady" maxLength={1000} />
                          <button type="submit" name="action" value="suspend" className="btn btn-danger-ghost btn-sm"><Ban size={13} /> Zablokuj</button>
                        </>
                      ) : (
                        <button type="submit" name="action" value="restore" className="btn btn-outline btn-sm"><Check size={13} /> Przywróć</button>
                      )}
                    </form>
                  ) : (
                    <span className="tiny muted">Konto administracyjne</span>
                  )}
                </td>
              </tr>
            ))}
            {!users.length ? <tr><td colSpan={6}><div className="table-empty">Brak użytkowników.</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="admin-warning">
        <Ban size={17} />
        <p>Blokada konta usuwa sesje i ukrywa aktywne ogłoszenia. Przywrócenie konta nie aktywuje ofert automatycznie.</p>
      </div>
    </>
  );
}
