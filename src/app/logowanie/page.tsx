import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { isSafeRedirectPath } from "@/lib/security/request";

export const metadata: Metadata = {
  title: "Zaloguj się",
  description: "Zaloguj się do BRYKADO, aby zarządzać ogłoszeniami, negocjacjami i zamianami.",
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ dalszy?: string; zresetowano?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/panel/admin" : "/panel");
  const params = await searchParams;
  const next = isSafeRedirectPath(params.dalszy) ? params.dalszy : "";

  return (
    <AuthShell
      eyebrow="Witaj ponownie"
      title="Zaloguj się do BRYKADO"
      subtitle="Wróć do swoich ogłoszeń, rozmów i propozycji."
      footer={
        <p>
          Logując się, akceptujesz <Link href="/regulamin">regulamin</Link> i{" "}
          <Link href="/polityka-prywatnosci">politykę prywatności</Link>.
        </p>
      }
    >
      {params.zresetowano === "1" ? (
        <div className="alert alert-success">
          Hasło zostało zmienione. Możesz zalogować się nowym hasłem.
        </div>
      ) : null}
      <LoginForm next={next} />
    </AuthShell>
  );
}
