"use client";

import { MESSAGES } from "@/lib/messages";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Check, Loader2, Send, ShieldAlert } from "lucide-react";
import { sendMessageAction } from "@/lib/actions/messages";
import { emptyActionState } from "@/lib/action-types";

interface DisplayMessage {
  id: number;
  sender_id: number;
  body: string;
  kind: string;
  created_at: string;
  sender_name: string;
  timeLabel: string;
  dateLabel: string | null;
}

function parseStructuredMessage(body: string, kind: string, mine: boolean) {
  const [firstLine, ...restLines] = body.split("\n");
  const rest = restLines.join("\n").trim();
  if (kind === "deal") {
    const match = firstLine.match(
      /^(Propozycja cenowa Brykado Deal|Kontroferta Brykado Deal|Porozumienie cenowe):\s*(.+)$/,
    );
    if (match) return { label: match[1], value: match[2], rest };
  }
  if (kind === "swap") {
    for (const prefix of ["Propozycja zamiany Brykado Swap: ", "Nowe warunki zamiany: "]) {
      if (firstLine.startsWith(prefix)) {
        let value = firstLine.slice(prefix.length);
        if (!mine) {
          value = value
            .replace("z moją dopłatą", "z dopłatą drugiej strony")
            .replace("z dopłatą inicjatora", "z dopłatą drugiej strony")
            .replace("z dopłatą odbiorcy", "z dopłatą drugiej strony");
        }
        return { label: "Brykado Swap", value, rest };
      }
    }
  }
  return null;
}

export function MessageThread({
  conversationId,
  messages,
  currentUserId,
  otherName,
  isBlocked,
}: {
  conversationId: number;
  messages: DisplayMessage[];
  currentUserId: number;
  otherName: string;
  isBlocked: boolean;
}) {
  const [state, action, pending] = useActionState(sendMessageAction, emptyActionState);
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      textareaRef.current?.focus();
    }
  }, [state.success]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 20000);
    return () => window.clearInterval(timer);
  }, [router]);

  return (
    <div className="message-thread-component">
      <div className="message-thread-scroll" aria-live="polite">
        {messages.length ? (
          messages.map((message) => {
            const mine = message.sender_id === currentUserId;
            const system = message.kind === "deal" || message.kind === "swap";
            const structured = parseStructuredMessage(message.body, message.kind, mine);
            return (
              <div key={message.id}>
                {message.dateLabel ? <div className="message-date-sep">{message.dateLabel}</div> : null}
                <div className={`message-row${mine ? " mine" : ""}${system ? " system" : ""}`}>
                  {!mine ? <span className="message-sender-avatar">{otherName.slice(0, 1)}</span> : null}
                  <div className="message-bubble-wrap">
                    {!mine ? <span className="message-sender-name">{message.sender_name}</span> : null}
                    <div className="message-bubble">
                      {system && !structured ? <span className="message-system-label">{message.kind === "deal" ? "Brykado Deal" : "Brykado Swap"}</span> : null}
                      {structured ? (
                        <div className="message-structured-card">
                          <small>{structured.label}</small>
                          <strong>{structured.value}</strong>
                          {structured.rest ? <p>{structured.rest}</p> : null}
                        </div>
                      ) : (
                        <p>{message.body}</p>
                      )}
                    </div>
                    <span className="message-time">{message.timeLabel}</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="message-thread-empty">
            <p>To początek rozmowy. Napisz pierwszą wiadomość.</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {isBlocked ? (
        <div className="message-blocked">
          <ShieldAlert size={17} />
          <div>
            <strong>{MESSAGES.contactBlocked}</strong>
            <span>Odblokuj go w ustawieniach konta, aby kontynuować rozmowę.</span>
          </div>
        </div>
      ) : (
        <form action={action} ref={formRef} className="message-composer">
          <input type="hidden" name="conversationId" value={conversationId} />
          <div className="message-composer-input">
            <textarea
              ref={textareaRef}
              name="body"
              rows={2}
              maxLength={4000}
              required
              placeholder="Napisz wiadomość…"
              aria-label="Treść wiadomości"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <span className="message-composer-hint">Enter wyśle, Shift + Enter doda nową linię</span>
          </div>
          <button type="submit" className="btn btn-primary message-send-button" disabled={pending} aria-label="Wyślij wiadomość">
            {pending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
          </button>
          {state.error ? <span className="message-composer-error">{state.error}</span> : null}
          {state.success ? <span className="sr-only"><Check size={12} /> {state.success}</span> : null}
        </form>
      )}
    </div>
  );
}
