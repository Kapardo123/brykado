"use server";

import { MESSAGES } from "@/lib/messages";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  acceptSwap,
  cancelSwap,
  completeSwap,
  counterSwap,
  createSwapProposal,
  rejectSwap,
  type CashDirection,
} from "@/lib/services/swap";
import type { ActionState } from "@/lib/action-types";

function parseDirection(value: FormDataEntryValue | null): CashDirection {
  return value === "initiator_pays" || value === "receiver_pays" ? value : "none";
}

export async function createSwapProposalAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Zaloguj się, aby zaproponować zamianę.", redirectTo: "/logowanie" };
  const initiatorListingId = Number(formData.get("initiatorListingId"));
  const receiverListingId = Number(formData.get("receiverListingId"));
  const cashAmount = Number(String(formData.get("cashAmount") || "0").replace(/\s/g, "").replace(",", "."));
  const cashDirection = parseDirection(formData.get("cashDirection"));
  const message = String(formData.get("message") || "").trim();
  if (!Number.isInteger(initiatorListingId) || !Number.isInteger(receiverListingId)) {
    return { error: "Wybierz dwa prawidłowe samochody." };
  }
  if (!Number.isFinite(cashAmount)) return { error: MESSAGES.invalidCashAdjustment };
  const rate = consumeRateLimit("swap-proposal", String(user.id), 10, 24 * 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele propozycji zamiany. Spróbuj jutro." };

  const result = createSwapProposal(getDb(), {
    initiatorId: user.id,
    initiatorListingId,
    receiverListingId,
    cashAmount: Math.round(cashAmount),
    cashDirection,
    message: message || undefined,
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/panel/swap");
  revalidatePath("/panel");
  redirect(`/panel/swap/${result.data.id}?wyslano=1`);
}

export async function swapAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/swap");
  const proposalId = Number(formData.get("proposalId"));
  const action = String(formData.get("action") || "");
  if (!Number.isInteger(proposalId)) return { error: "Nieprawidłowa propozycja." };
  const rate = consumeRateLimit("swap-action", String(user.id), 80, 60 * 60);
  if (!rate.allowed) return { error: "Zbyt wiele operacji. Spróbuj później." };
  const db = getDb();

  if (action === "accept") {
    const result = acceptSwap(db, proposalId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/swap");
    revalidatePath(`/panel/swap/${proposalId}`);
    return { success: "Propozycja zaakceptowana do dalszych rozmów." };
  }
  if (action === "reject") {
    const result = rejectSwap(db, proposalId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/swap");
    revalidatePath(`/panel/swap/${proposalId}`);
    return { success: "Propozycja została odrzucona." };
  }
  if (action === "counter") {
    const cashAmount = Number(String(formData.get("cashAmount") || "0").replace(/\s/g, "").replace(",", "."));
    const message = String(formData.get("message") || "").trim();
    if (!Number.isFinite(cashAmount)) return { error: "Podaj prawidłową kwotę." };
    const result = counterSwap(db, {
      proposalId,
      userId: user.id,
      cashAmount: Math.round(cashAmount),
      cashDirection: parseDirection(formData.get("cashDirection")),
      message: message || undefined,
    });
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/swap");
    revalidatePath(`/panel/swap/${proposalId}`);
    return { success: "Nowe warunki zamiany zostały wysłane." };
  }
  if (action === "cancel") {
    const result = cancelSwap(db, proposalId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/swap");
    revalidatePath(`/panel/swap/${proposalId}`);
    return { success: "Propozycja została anulowana." };
  }
  if (action === "complete") {
    const result = completeSwap(db, proposalId, user.id);
    if (!result.ok) return { error: result.error };
    revalidatePath("/panel/swap");
    revalidatePath(`/panel/swap/${proposalId}`);
    return { success: "Proces zamiany oznaczono jako zakończony." };
  }
  return { error: "Nieznana operacja." };
}
