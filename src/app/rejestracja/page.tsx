import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";
import { isSafeRedirectPath } from "@/lib/security/request";

export const metadata: Metadata = {
  title: "Zarejestruj się bezpłatnie",
  description:
    "Utwórz konto BRYKADO i wystawiaj samochody za 0 zł. Negocjuj, dokumentuj stan auta i proponuj zamiany.",
  robots: { index: false, follow: true },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ dalszy?: string; typ?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/panel");
  const params = await searchParams;
  const next = isSafeRedirectPath(params.dalszy) ? params.dalszy : "";
  const initialType = params.typ === "professional" ? "professional" : "private";

  return (
    <AuthShell
      eyebrow="Konto bez opłat"
      title="Zacznij sprzedawać na Brykado"
      subtitle="0 zł za wystawienie samochodu. Bez prowizji i obowiązkowego abonamentu."
    >
      <RegisterForm next={next} initialType={initialType} />
    </AuthShell>
  );
}
