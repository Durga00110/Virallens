"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Message } from "../types";

type ChatPanelProps = {
  messages: Message[];
  busy: boolean;
  loading: boolean;
  onAsk: (question: string) => void;
};

export default function ChatPanel({
  messages,
  busy,
  loading,
  onAsk,
}: ChatPanelProps) {
  const [question, setQuestion] = useState("");
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, loading]);

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) return;
    setQuestion("");
    onAsk(trimmedQuestion);
  }

  return (
    <section className="flex h-[70vh] min-h-[24rem] max-h-[800px] min-w-0 flex-col rounded-2xl border bg-white">
      <div className="border-b p-5">
        <h2 className="font-semibold">Ask your documents</h2>
        <p className="mt-1 text-sm text-slate-600">
          Ask a specific question. If the evidence is missing, the assistant
          should say so.
        </p>
      </div>
      <div
        ref={messagesContainerRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
      >
        {messages.length === 0 && (
          <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
            <p className="font-medium text-slate-800">Try a question like:</p>
            <p className="mt-2">
              “What is the cancellation policy? Cite the page that supports your
              answer.”
            </p>
          </div>
        )}
        {messages.map((message, index) => (
          <article
            key={index}
            className={`rounded-xl p-4 ${message.role === "user" ? "ml-8 bg-indigo-50" : "mr-4 bg-slate-50"}`}
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {message.role === "user" ? "You" : "ViralLens"}
            </p>
            <p className="whitespace-pre-wrap text-sm leading-6">
              {message.text}
            </p>
            {message.sources && message.sources.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Sources
                </p>
                <div className="space-y-2">
                  {message.sources.map((source, sourceIndex) => (
                    <div
                      key={`${source.sourceId}-${source.documentId}-${source.pageNumber}-${sourceIndex}`}
                      className="rounded-lg border bg-white p-3"
                    >
                      <p className="text-sm font-semibold">
                        [{source.sourceId}] {source.documentName} — page{" "}
                        {source.pageNumber}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {source.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>
        ))}
        {loading && (
          <div
            aria-live="polite"
            className="mr-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"
            role="status"
          >
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600"
            />
            <span>Searching your documents and preparing an answer…</span>
          </div>
        )}
      </div>
      <form onSubmit={submitQuestion} className="border-t p-4">
        <div className="flex gap-2">
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about your documents…"
            className="min-w-0 flex-1 rounded-lg border p-3 text-sm"
          />
          <button
            disabled={busy || !question.trim()}
            className="rounded-lg bg-indigo-600 px-5 font-semibold text-white disabled:opacity-50"
          >
            Ask
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Do not treat model output as a substitute for reviewing important
          source documents.
        </p>
      </form>
    </section>
  );
}
