"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  blockUser,
  sendMessage,
  unblockUser,
} from "@/lib/services/messages";
import type { ActionState } from "@/lib/action-types";

export async function sendMessageAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/panel/wiadomosci");
  const conversationId = Number(formData.get("conversationId"));
  const body = String(formData.get("body") || "").trim();
  if (!Number.isInteger(conversationId)) return { error: "Nieprawidłowa rozmowa." };
  if (!body) return { error: "Napisz wiadomość." };
  const rate = consumeRateLimit("message", String(user.id), 80, 60 * 60);
  if (!rate.allowed) return { error: "Wysłano zbyt wiele wiadomości. Spróbuj później." };
  const db = getDb();
  const result = sendMessage(db, conversationId, user.id, body);
  if (!result.ok) return { error: result.error };
  revalidatePath("/panel/wiadomosci");
  revalidatePath(`/panel/wiadomosci/${conversationId}`);
  return { success: "Wiadomość wysłana." };
}

export async function blockUserAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/wiadomosci");
  const targetId = Number(formData.get("userId"));
  const conversationId = Number(formData.get("conversationId"));
  if (!Number.isInteger(targetId) || targetId === user.id) {
    redirect("/panel/wiadomosci?blad=parametry");
  }
  blockUser(getDb(), user.id, targetId);
  revalidatePath("/panel/wiadomosci");
  if (Number.isInteger(conversationId)) {
    revalidatePath(`/panel/wiadomosci/${conversationId}`);
    redirect(`/panel/wiadomosci/${conversationId}?zablokowano=1`);
  }
  redirect("/panel/wiadomosci?zablokowano=1");
}

export async function unblockUserAction(formData: FormData): Promise<void> {
  const user = await requireUser("/panel/ustawienia");
  const targetId = Number(formData.get("userId"));
  const conversationId = Number(formData.get("conversationId"));
  if (Number.isInteger(targetId)) {
    unblockUser(getDb(), user.id, targetId);
  }
  revalidatePath("/panel/ustawienia");
  if (Number.isInteger(conversationId)) {
    revalidatePath(`/panel/wiadomosci/${conversationId}`);
    redirect(`/panel/wiadomosci/${conversationId}?odblokowano=1`);
  }
  redirect("/panel/ustawienia?odblokowano=1");
}
