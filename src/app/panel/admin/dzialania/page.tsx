import type { Metadata } from "next";
import { ScrollText, ShieldCheck } from "lucide-react";
import { getModerationLog } from "@/lib/queries/admin";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dziennik administracji",
  robots: { index: false, follow: false },
};

export default function AdminActionsPage() {
  const actions = getModerationLog(300);
  return (
    <>
      <div className="panel-page-head">
        <div><h1>Dziennik działań</h1><p>Zapis operacji moderacyjnych, weryfikacji i zmian statusów.</p></div>
        <div className="panel-page-actions"><span className="badge badge-neutral"><ScrollText size={11} /> {actions.length} wpisów</span></div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Data</th><th>Administrator</th><th>Akcja</th><th>Cel</th><th>Notatka</th></tr></thead>
          <tbody>
            {actions.map((action) => (
              <tr key={action.id}>
                <td className="tiny muted">{formatDateTime(action.created_at)}</td>
                <td>{action.admin_name}</td>
                <td><span className="badge badge-neutral">{action.action}</span></td>
                <td>{action.target_type} #{action.target_id}</td>
                <td className="tiny muted">{action.notes || "—"}</td>
              </tr>
            ))}
            {!actions.length ? <tr><td colSpan={5}><div className="table-empty">Brak działań administracyjnych.</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="admin-warning">
        <ShieldCheck size={17} />
        <p>Dziennik jest zapisywany przy każdej operacji moderacyjnej. Nie usuwamy wpisów historii.</p>
      </div>
    </>
  );
}
