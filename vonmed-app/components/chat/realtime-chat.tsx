"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types/database";
import type { ChatMessage } from "@/types/platform";
import type { RealtimePostgresInsertPayload } from "@supabase/supabase-js";

type RealtimeChatProps = {
  consultationId: string;
  initialMessages: ChatMessage[];
  participantNames: Record<string, string>;
  viewerId: string;
};

function mergeMessageList(messages: ChatMessage[], incoming: ChatMessage) {
  if (messages.some((message) => message.id === incoming.id)) {
    return messages;
  }

  return [...messages, incoming].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
}

export function RealtimeChat({
  consultationId,
  initialMessages,
  participantNames,
  viewerId,
}: RealtimeChatProps) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const endOfThreadRef = useRef<HTMLDivElement | null>(null);
  const deferredMessages = useMemo(() => messages, [messages]);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    endOfThreadRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [deferredMessages]);

  useEffect(() => {
    let cancelled = false;

    try {
      const supabase = createClient();
      const channel = supabase
        .channel(`consultation-messages-${consultationId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            filter: `consultation_id=eq.${consultationId}`,
            schema: "public",
            table: "messages",
          },
          (
            payload: RealtimePostgresInsertPayload<{
              body: string;
              consultation_id: string;
              created_at: string;
              id: string;
              metadata: Record<string, unknown>;
              message_type: "text" | "image" | "system" | "ai";
              sender_id: string;
            }>,
          ) => {
            if (cancelled) {
              return;
            }

            setMessages((current) =>
              mergeMessageList(current, {
                body: payload.new.body,
                consultationId: payload.new.consultation_id,
                createdAt: payload.new.created_at,
                id: payload.new.id,
                metadata: payload.new.metadata as Json,
                messageType: payload.new.message_type,
                senderId: payload.new.sender_id,
                senderName:
                  participantNames[payload.new.sender_id] || "Equipe VonMed",
              }),
            );
          },
        )
        .subscribe();

      return () => {
        cancelled = true;
        void supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [consultationId, participantNames]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextDraft = draft.trim();

    if (!nextDraft) {
      return;
    }

    setFeedback(null);
    const optimisticMessage: ChatMessage = {
      body: nextDraft,
      consultationId,
      createdAt: new Date().toISOString(),
      id: `optimistic-${crypto.randomUUID()}`,
      metadata: {},
      messageType: "text",
      senderId: viewerId,
      senderName: participantNames[viewerId] || "Voce",
    };

    setMessages((current) => mergeMessageList(current, optimisticMessage));
    setDraft("");

    startTransition(async () => {
      const response = await fetch(
        `/api/consultations/${consultationId}/messages`,
        {
          body: JSON.stringify({
            body: nextDraft,
            messageType: "text",
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        },
      );

      const payload = (await response.json()) as {
        error?: string;
        message?: ChatMessage;
      };

      if (!response.ok || !payload.message) {
        setFeedback(payload.error || "Nao foi possivel enviar a mensagem.");
        setMessages((current) =>
          current.filter((message) => message.id !== optimisticMessage.id),
        );
        setDraft(nextDraft);
        return;
      }

      setMessages((current) => {
        const withoutOptimistic = current.filter(
          (message) => message.id !== optimisticMessage.id,
        );
        return mergeMessageList(withoutOptimistic, payload.message as ChatMessage);
      });
    });
  }

  return (
    <section className="rounded-[1.75rem] border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
            Chat em tempo real
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">
            Conversa clinica
          </h3>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
          Ao vivo
        </span>
      </div>

      <div className="max-h-[26rem] space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
        {deferredMessages.map((message) => {
          const isViewer = message.senderId === viewerId;
          const isAI = message.messageType === "ai";

          return (
            <article
              key={message.id}
              className={`flex ${isViewer ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[84%] rounded-[1.5rem] px-4 py-3 text-sm leading-7 shadow-sm ${
                  isAI
                    ? "bg-accent text-foreground"
                    : isViewer
                      ? "bg-primary text-[#00273d]"
                      : "bg-surface-strong text-foreground"
                }`}
              >
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                  {message.senderName}
                </p>
                <p>{message.body}</p>
              </div>
            </article>
          );
        })}
        <div ref={endOfThreadRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-border px-4 py-4 sm:px-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Digite a proxima mensagem clinica..."
            className="min-h-12 flex-1 rounded-full border border-border bg-[#001b2b] px-4 text-sm text-foreground outline-none transition placeholder:text-muted/70 focus:border-primary"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-[#00273d] transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? "Enviando..." : "Enviar"}
          </button>
        </div>
        {feedback ? (
          <p className="mt-3 text-sm text-danger">{feedback}</p>
        ) : null}
      </form>
    </section>
  );
}
