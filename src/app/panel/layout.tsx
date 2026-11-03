import { requireUser, getUserBusiness } from "@/lib/auth";
import { countUnreadMessages } from "@/lib/queries/messages";
import { countUnreadNotifications } from "@/lib/queries/user";
import { PanelSidebar } from "@/components/panel/panel-sidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/panel");
  const business = await getUserBusiness(user.id);
  const unreadMessages = countUnreadMessages(user.id);
  const unreadNotifications = countUnreadNotifications(user.id);
  const initials = user.display_name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="container panel-shell">
      <PanelSidebar
        user={{
          name: user.display_name,
          email: user.email,
          role: user.role,
          initials,
          isDemo: user.is_demo === 1,
        }}
        hasBusiness={Boolean(business)}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
      />
      <main className="panel-main">{children}</main>
    </div>
  );
}
