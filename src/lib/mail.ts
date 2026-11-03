interface MailInput {
  to: string;
  subject: string;
  text: string;
}

export async function sendMail({ to, subject, text }: MailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || "BRYKADO <kontakt@brykado.pl>";

  if (!apiKey) {
    console.info(`[brykado-mail] Brak skonfigurowanego dostawcy e-mail. Nie wysłano wiadomości: ${subject}`);
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
      }),
    });
    if (!response.ok) {
      console.error("[brykado-mail] Dostawca odrzucił wiadomość.", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[brykado-mail] Nie udało się wysłać wiadomości.", error);
    return false;
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  return sendMail({
    to,
    subject: "Reset hasła w BRYKADO",
    text: [
      "Otrzymaliśmy prośbę o zmianę hasła do Twojego konta BRYKADO.",
      "",
      `Aby ustawić nowe hasło, otwórz link (ważny 60 minut):`,
      resetUrl,
      "",
      "Jeśli to nie Ty, zignoruj tę wiadomość. Twoje obecne hasło pozostanie aktywne.",
    ].join("\n"),
  });
}
