import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
import { EmptyState } from "@/components/ui/empty-state";
import { getDb } from "@/lib/db";
import { get, nowIso } from "@/lib/db/helpers";
import { hashToken } from "@/lib/security/tokens";

export const metadata: Metadata = {
  title: "Ustaw nowe hasło",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const row = token
    ? get<{ id: number; expires_at: string; used_at: string | null }>(
        getDb(),
        "SELECT id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
        [hashToken(token)],
      )
    : undefined;
  const valid = row && !row.used_at && row.expires_at > nowIso();

  return (
    <AuthShell
      eyebrow="Bezpieczeństwo konta"
      title={valid ? "Ustaw nowe hasło" : "Link jest nieaktywny"}
      subtitle={
        valid
          ? "Wybierz hasło, którego nie używasz w innych serwisach."
          : "Link mógł wygasnąć lub został już wykorzystany."
      }
    >
      {valid ? (
        <ResetForm token={token} />
      ) : (
        <>
          <EmptyState
            icon={<KeyRound size={24} />}
            title="Nie można użyć tego linku"
            description="Poproś o nowy link do zmiany hasła. Ze względów bezpieczeństwa każdy link jest ważny tylko 60 minut i można go użyć raz."
            action={{ href: "/odzyskaj-haslo", label: "Poproś o nowy link" }}
          />
          <p className="auth-switch">
            <Link href="/logowanie">Wróć do logowania</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
