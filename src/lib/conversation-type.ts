export type ConversationType = "message" | "deal" | "swap";

export function getConversationType(subject: string | null | undefined): ConversationType {
  if (subject?.startsWith("Negocjacje:")) return "deal";
  if (subject?.startsWith("Zamiana:")) return "swap";
  return "message";
}

export const CONVERSATION_TYPE_META: Record<
  ConversationType,
  { label: string; tone: "neutral" | "deal" | "swap" }
> = {
  message: { label: "Wiadomość", tone: "neutral" },
  deal: { label: "Deal", tone: "deal" },
  swap: { label: "Swap", tone: "swap" },
};
