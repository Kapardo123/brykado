import { requireUser, getUserBusiness } from "@/lib/auth";
import { countUnreadMessages } from "@/lib/queries/messages";
import { countUnreadNotifications } from "@/lib/queries/user";
import { countDealsAwaitingUser } from "@/lib/queries/deal";
import { countSwapsAwaitingUser } from "@/lib/queries/swap";
import { PanelShell } from "@/components/panel/panel-shell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/panel");
  const business = await getUserBusiness(user.id);
  const unreadMessages = countUnreadMessages(user.id);
  const unreadNotifications = countUnreadNotifications(user.id);
  const dealAttention = countDealsAwaitingUser(user.id);
  const swapAttention = countSwapsAwaitingUser(user.id);
  const initials = user.display_name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <PanelShell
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
      dealAttention={dealAttention}
      swapAttention={swapAttention}
    >
      {children}
    </PanelShell>
  );
}
