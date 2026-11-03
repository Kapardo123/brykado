"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  acceptDeal,
  cancelDeal,
  closeDeal,
  counterDeal,
  createDealNegotiation,
  rejectDeal,
} from "@/lib/services/deal";
import type { ActionState } from "@/lib/action-types";

export async function createDealAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Zaloguj się, aby zaproponować cenę.", redirectTo: "/logowanie" };
  const listingId = Number(formData.get("listingId"));
  const amount = Number(String(formData.get("amount") || "").replace(/\s/g, "").replace(",", "."));
  const message = String(formData.get("message") || "").trim();
  const expiresInHours = Number(formData.get("expiresInHours") || 72);
  if (!Number.isInteger(listingId)) return { error: "Nieprawidłowe ogłoszenie." };
  if (!Number.isFinite(amount)) return { error: "Podaj prawidłową kwotę." };
  const rate = consumeRateLimit("deal-create", String(user.id), 12, 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele propozycji. Odczekaj chwilę i spróbuj ponownie." };

  const result = createDealNegotiation(getDb(), {
    listingId,
    buyerId: user.id,
    amount: Math.round(amount),
    message: message || undefined,
    expiresInHours,
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/panel/deal");
  revalidatePath("/panel");
  redirect(`/panel/deal/${result.data.id}?wyslano=1`);
}

export async function dealAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/deal");
  const negotiationId = Number(formData.get("negotiationId"));
  const action = String(formData.get("action") || "");
  if (!Number.isInteger(negotiationId)) return { error: "Nieprawidłowa negocjacja." };
  const rate = consumeRateLimit("deal-action", String(user.id), 80, 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele operacji. Spróbuj ponownie później." };
  const db = getDb();

  if (action === "accept") {
    const result = acceptDeal(db, negotiationId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/deal");
    revalidatePath(`/panel/deal/${negotiationId}`);
    revalidatePath("/panel");
    return { success: "Porozumienie cenowe zostało zapisane po obu stronach." };
  }
  if (action === "reject") {
    const result = rejectDeal(db, negotiationId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/deal");
    revalidatePath(`/panel/deal/${negotiationId}`);
    return { success: "Propozycja została odrzucona." };
  }
  if (action === "cancel") {
    const result = cancelDeal(db, negotiationId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/deal");
    revalidatePath(`/panel/deal/${negotiationId}`);
    return { success: "Negocjacja została anulowana." };
  }
  if (action === "counter") {
    const amount = Number(String(formData.get("amount") || "").replace(/\s/g, "").replace(",", "."));
    const message = String(formData.get("message") || "").trim();
    const expiresInHours = Number(formData.get("expiresInHours") || 72);
    if (!Number.isFinite(amount)) return { error: "Podaj prawidłową kwotę kontroferty." };
    const result = counterDeal(db, {
      negotiationId,
      userId: user.id,
      amount: Math.round(amount),
      message: message || undefined,
      expiresInHours,
    });
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/deal");
    revalidatePath(`/panel/deal/${negotiationId}`);
    return { success: "Kontroferta została wysłana." };
  }
  if (action === "close") {
    const result = closeDeal(db, negotiationId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/deal");
    revalidatePath(`/panel/deal/${negotiationId}`);
    return { success: "Negocjacja została zamknięta." };
  }
  return { error: "Nieznana operacja." };
}
