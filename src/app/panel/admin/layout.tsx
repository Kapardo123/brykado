import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/panel/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin-shell">
      <AdminNav />
      {children}
    </div>
  );
}
