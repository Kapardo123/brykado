"use client";

import { MESSAGES } from "@/lib/messages";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Check, Loader2, Send, ShieldAlert, ShieldCheck } from "lucide-react";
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
  groupStart: boolean;
  groupEnd: boolean;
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
  otherHue,
  isBlocked,
}: {
  conversationId: number;
  messages: DisplayMessage[];
  currentUserId: number;
  otherName: string;
  otherHue: number;
  isBlocked: boolean;
}) {
  const [state, action, pending] = useActionState(sendMessageAction, emptyActionState);
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const otherInitials = otherName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [messages.length]);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      if (textareaRef.current) textareaRef.current.style.height = "";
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
    <div className="msg-thread-body">
      <div className="msg-scroll" ref={scrollRef} aria-live="polite">
        <p className="msg-safety">
          <ShieldCheck size={14} />
          Nie wpłacaj zaliczki przed obejrzeniem auta. BRYKADO nie jest stroną transakcji.
        </p>
        {messages.length ? (
          messages.map((message) => {
            const mine = message.sender_id === currentUserId;
            const system = message.kind === "deal" || message.kind === "swap";
            const structured = parseStructuredMessage(message.body, message.kind, mine);
            const classes = [
              "msg-line",
              mine ? "is-mine" : "is-theirs",
              system ? `is-${message.kind}` : "",
              message.groupStart ? "is-group-start" : "",
              message.groupEnd ? "is-group-end" : "",
            ].filter(Boolean).join(" ");
            return (
              <div key={message.id} className="msg-item">
                {message.dateLabel ? (
                  <div className="msg-day" role="separator">
                    <span>{message.dateLabel}</span>
                  </div>
                ) : null}
                <div className={classes}>
                  {!mine ? (
                    <span className="msg-bubble-avatar" style={{ "--hue": otherHue } as React.CSSProperties} aria-hidden="true">
                      {message.groupEnd ? otherInitials : null}
                    </span>
                  ) : null}
                  <div className="msg-bubble">
                    {structured || system ? (
                      <div className="msg-card">
                        <span className="msg-card-label">
                          {structured?.label || (message.kind === "deal" ? "Brykado Deal" : "Brykado Swap")}
                        </span>
                        {structured ? <strong>{structured.value}</strong> : null}
                        {structured ? (structured.rest ? <p>{structured.rest}</p> : null) : <p>{message.body}</p>}
                      </div>
                    ) : (
                      <p>{message.body}</p>
                    )}
                    <time dateTime={message.created_at} className="msg-time">{message.timeLabel}</time>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="msg-thread-empty">
            <p>To początek rozmowy. Napisz pierwszą wiadomość.</p>
          </div>
        )}
      </div>

      {isBlocked ? (
        <div className="msg-blocked">
          <ShieldAlert size={17} />
          <div>
            <strong>{MESSAGES.contactBlocked}</strong>
            <span>Odblokuj go w ustawieniach konta, aby kontynuować rozmowę.</span>
          </div>
        </div>
      ) : (
        <form action={action} ref={formRef} className="msg-composer">
          <input type="hidden" name="conversationId" value={conversationId} />
          <label className="sr-only" htmlFor="msg-composer-input">Treść wiadomości</label>
          <textarea
            id="msg-composer-input"
            ref={textareaRef}
            name="body"
            rows={1}
            maxLength={4000}
            required
            placeholder="Napisz wiadomość…"
            onInput={(event) => {
              const field = event.currentTarget;
              field.style.height = "auto";
              field.style.height = `${Math.min(field.scrollHeight, 180)}px`;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button type="submit" className="btn btn-primary msg-send" disabled={pending} aria-label="Wyślij wiadomość">
            {pending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
          </button>
          <span className="msg-composer-hint">Enter — wyślij · Shift + Enter — nowa linia</span>
          {state.error ? <span className="msg-composer-error" role="alert">{state.error}</span> : null}
          {state.success ? <span className="sr-only"><Check size={12} /> {state.success}</span> : null}
        </form>
      )}
    </div>
  );
}
