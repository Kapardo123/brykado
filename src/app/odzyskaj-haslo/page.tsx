import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Odzyskaj hasło",
  description: "Poproś o link do zmiany hasła do konta BRYKADO.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Odzyskiwanie dostępu"
      title="Nie pamiętasz hasła?"
      subtitle="Podaj adres e-mail przypisany do konta. Wyślemy link ważny przez 60 minut."
    >
      <ForgotForm />
    </AuthShell>
  );
}
