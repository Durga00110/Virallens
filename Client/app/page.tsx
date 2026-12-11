"use client";

import { useCallback, useEffect, useState } from "react";
import AuthScreen, { type AuthMode } from "./auth-screen";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";
type Doc = { id: string; name: string; chunkCount: number; createdAt: string };
type Source = {
  sourceId: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  excerpt: string;
};
type Message = { role: "user" | "assistant"; text: string; sources?: Source[] };

function normalizeDocument(value: unknown): Doc {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid document in /documents response.");
  }

  const id =
    "_id" in value && typeof value._id === "string"
      ? value._id
      : "id" in value && typeof value.id === "string"
        ? value.id
        : null;
  if (!id) {
    throw new Error("Document response is missing its ID.");
  }

  return {
    id,
    name: "name" in value && typeof value.name === "string" ? value.name : id,
    chunkCount:
      "chunkCount" in value && typeof value.chunkCount === "number"
        ? value.chunkCount
        : 0,
    createdAt:
      "createdAt" in value && typeof value.createdAt === "string"
        ? value.createdAt
        : "",
  };
}

export default function Home() {
  const [token, setToken] = useState("");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doc | null>(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const request = useCallback(
    async (path: string, init: RequestInit = {}) => {
      const response = await fetch(`${API}${path}`, {
        ...init,
        headers: {
          ...(init.body instanceof FormData
            ? {}
            : { "Content-Type": "application/json" }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...init.headers,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || `Request failed (${response.status})`);
      return data;
    },
    [token],
  );

  const refreshDocs = useCallback(async () => {
    if (!token) return;
    const data = await request("/documents");
    const payload = data?.data ?? data;
    const list: unknown[] | null = Array.isArray(payload)
      ? payload
      : payload &&
          typeof payload === "object" &&
          "documents" in payload &&
          Array.isArray(payload.documents)
        ? payload.documents
        : null;
    if (!list) {
      throw new Error(
        "Invalid response from /documents: expected a document list.",
      );
    }
    const documents = list.map(normalizeDocument);
    setDocs(documents);
    setSelected((prev) =>
      documents.some((doc) => doc.id === prev) ? prev : null,
    );
  }, [token, request]);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("virallens-token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) refreshDocs().catch((e) => setError(e.message));
  }, [token, refreshDocs]);

  async function authenticate(
    email: string,
    password: string,
    authMode: AuthMode,
  ) {
    const data = await request(`/auth/${authMode}`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    window.sessionStorage.setItem("virallens-token", data.token);
    setNotice(`Signed in as ${data.user.email}`);
  }

  async function upload() {
    if (!file) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("document", file);
      const response = await request("/documents/upload", {
        method: "POST",
        body: form,
      });
      const doc = normalizeDocument(response?.data);
      const chunkNotice =
        typeof doc.chunkCount === "number"
          ? `; indexed ${doc.chunkCount} text chunks`
          : "";
      setNotice(`Uploaded ${doc.name || file.name}${chunkNotice}.`);
      setFile(null);
      await refreshDocs();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteDoc(id: string) {
    if (!id) {
      setError("Cannot delete this document because its ID is missing.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await request(`/documents/${id}`, { method: "DELETE" });
      setSelected((prev) => (prev === id ? null : prev));
      await refreshDocs();
      setDeleteTarget(null);
      setNotice("Document and associated chunks deleted.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setError("");
    setBusy(true);
    setChatLoading(true);
    try {
      const response = await request("/chat", {
        method: "POST",
        body: JSON.stringify({
          question: q,
          ...(selected ? { documentId: selected } : {}),
        }),
      });
      const data = response?.data ?? response;
      if (!data || typeof data.answer !== "string") {
        throw new Error("Invalid response from /chat: expected an answer.");
      }
      const sources = data.sources ?? [];
      if (!Array.isArray(sources)) {
        throw new Error("Invalid response from /chat: expected a source list.");
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer, sources },
      ]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setChatLoading(false);
    }
  }

  function logout() {
    window.sessionStorage.removeItem("virallens-token");
    setToken("");
    setDocs([]);
    setSelected(null);
    setMessages([]);
    setNotice("");
  }

  if (!token) return <AuthScreen onAuthenticate={authenticate} />;
  console.log("docs", docs);

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
              ViralLens
            </p>
            <h1 className="text-2xl font-bold">Your document workspace</h1>
            <p className="text-sm text-slate-600">
              Answers should be grounded in your files. Check the sources.
            </p>
          </div>
          <button
            onClick={logout}
            className="rounded-lg border bg-white px-4 py-2 text-sm"
          >
            Sign out
          </button>
        </header>
        {notice && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            {notice}
          </p>
        )}
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"
            role="presentation"
          >
            <section
              aria-labelledby="delete-confirmation-title"
              aria-describedby="delete-confirmation-description"
              aria-modal="true"
              className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 shadow-xl"
              role="alertdialog"
            >
              <h2
                className="text-lg font-semibold text-slate-900"
                id="delete-confirmation-title"
              >
                Delete document?
              </h2>
              <p
                className="mt-2 text-sm text-slate-600"
                id="delete-confirmation-description"
              >
                Delete <span className="font-medium">{deleteTarget.name}</span>{" "}
                and its indexed chunks? This action cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-3">
                <button
                  className="rounded-lg border px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  disabled={busy}
                  onClick={() => setDeleteTarget(null)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  disabled={busy}
                  onClick={() => {
                    void deleteDoc(deleteTarget.id);
                  }}
                  type="button"
                >
                  {busy ? "Deleting…" : "Delete"}
                </button>
              </div>
            </section>
          </div>
        )}
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <aside className="space-y-5">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="font-semibold">Add a PDF</h2>
              <p className="mb-3 mt-1 text-sm text-slate-600">
                Text-based PDFs up to the configured upload limit.
              </p>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm"
              />
              <button
                disabled={!file || busy}
                onClick={upload}
                className="mt-4 w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Working…" : "Upload and index"}
              </button>
            </section>
            <section className="rounded-2xl border bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold">Your documents</h2>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                  {docs.length}
                </span>
              </div>
              {docs.length === 0 && (
                <p className="text-sm text-slate-500">
                  No documents yet. Upload a PDF to begin.
                </p>
              )}
              <div className="space-y-3">
                {docs.map((doc) => (
                  <div key={doc.id} className="rounded-xl border p-3">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={selected === doc.id}
                        onChange={(e) =>
                          setSelected(e.target.checked ? doc.id : null)
                        }
                        className="mt-1"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-medium">
                          {doc.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          {doc.chunkCount} chunks
                        </span>
                      </span>
                    </label>
                    <button
                      onClick={() => setDeleteTarget(doc)}
                      disabled={busy}
                      className="mt-2 text-xs text-red-700 underline"
                    >
                      Delete document
                    </button>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Select one document to narrow the search. With none selected, all
                your documents are searched.
              </p>
            </section>
          </aside>
          <section className="flex min-h-[650px] flex-col rounded-2xl border bg-white">
            <div className="border-b p-5">
              <h2 className="font-semibold">Ask your documents</h2>
              <p className="mt-1 text-sm text-slate-600">
                Ask a specific question. If the evidence is missing, the
                assistant should say so.
              </p>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 && (
                <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
                  <p className="font-medium text-slate-800">
                    Try a question like:
                  </p>
                  <p className="mt-2">
                    “What is the cancellation policy? Cite the page that
                    supports your answer.”
                  </p>
                </div>
              )}
              {messages.map((message, i) => (
                <article
                  key={i}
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
                        {message.sources.map((s) => (
                          <div
                            key={s.sourceId}
                            className="rounded-lg border bg-white p-3"
                          >
                            <p className="text-sm font-semibold">
                              [{s.sourceId}] {s.documentName} — page{" "}
                              {s.pageNumber}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-600">
                              {s.excerpt}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
              {chatLoading && (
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
            <form onSubmit={ask} className="border-t p-4">
              <div className="flex gap-2">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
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
                Do not treat model output as a substitute for reviewing
                important source documents.
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
