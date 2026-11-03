import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/panel/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin-shell">
      <div className="admin-heading">
        <span className="section-index">Administracja BRYKADO</span>
        <p>Moderacja treści, kont i zgłoszeń. Wszystkie działania są zapisywane w dzienniku.</p>
      </div>
      <AdminNav />
      {children}
    </div>
  );
}
