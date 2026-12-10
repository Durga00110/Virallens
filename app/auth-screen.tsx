"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export type AuthMode = "login" | "signup";

type AuthScreenProps = {
  onAuthenticate: (
    email: string,
    password: string,
    authMode: AuthMode,
  ) => Promise<void>;
};

export default function AuthScreen({ onAuthenticate }: AuthScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function authenticate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onAuthenticate(email, password, authMode);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            ViralLens
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Chat with your documents
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Upload a PDF, ask a question, and inspect the evidence.
          </p>
        </div>
        <form onSubmit={authenticate} className="space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>
          <label className="block text-sm font-medium">
            Password (at least 10 characters)
            <input
              required
              minLength={authMode === "signup" ? 10 : 1}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>
          <button
            disabled={busy}
            className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50"
          >
            {busy
              ? "Please wait…"
              : authMode === "signup"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        <button
          onClick={() =>
            setAuthMode(authMode === "signup" ? "login" : "signup")
          }
          className="mt-4 text-sm text-indigo-700 underline"
        >
          {authMode === "signup"
            ? "Already registered? Sign in"
            : "New here? Create an account"}
        </button>
        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
