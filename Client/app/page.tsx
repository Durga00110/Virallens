"use client";

import { useCallback, useEffect, useState } from "react";
import AuthScreen, { type AuthMode } from "./auth-screen";
import ChatPanel from "./components/chat-panel";
import DeleteConfirmationDialog from "./components/delete-confirmation-dialog";
import DocumentSidebar from "./components/document-sidebar";
import { normalizeDocument } from "./document-utils";
import type { Doc, Message } from "./types";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:8080/api"
    : "");

export default function Home() {
  const [token, setToken] = useState("");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadInputResetKey, setUploadInputResetKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Doc | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const request = useCallback(
    async (path: string, init: RequestInit = {}) => {
      if (!API) {
        throw new Error(
          "NEXT_PUBLIC_API_URL is not configured for this deployment.",
        );
      }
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
      setUploadInputResetKey((key) => key + 1);
      await refreshDocs();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setFile(null);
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
      setFile(null);
      setUploadInputResetKey((key) => key + 1);
      await refreshDocs();
      setDeleteTarget(null);
      setNotice("Document and associated chunks deleted.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q) return;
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
          <DeleteConfirmationDialog
            document={deleteTarget}
            busy={busy}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => {
              void deleteDoc(deleteTarget.id);
            }}
          />
        )}
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <DocumentSidebar
            documents={docs}
            selectedDocumentId={selected}
            file={file}
            uploadInputResetKey={uploadInputResetKey}
            busy={busy}
            onFileChange={setFile}
            onUpload={() => void upload()}
            onSelectDocument={setSelected}
            onRequestDelete={setDeleteTarget}
          />
          <ChatPanel
            messages={messages}
            busy={busy}
            loading={chatLoading}
            onAsk={(question) => void ask(question)}
          />
        </div>
      </div>
    </main>
  );
}
