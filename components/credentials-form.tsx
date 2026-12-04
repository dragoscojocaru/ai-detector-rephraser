"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function CredentialsForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Cererea a eșuat.");
        setPending(false);
        return;
      }
      // Încărcare completă, ca sesiunea nouă și reformularea pregătită să fie citite împreună.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      setError("Nu am putut contacta serverul.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="border border-line bg-card p-6 shadow-[0_1px_0_rgba(26,23,20,0.04)]">
      <h1 className="font-display text-2xl">{isRegister ? "Creează cont" : "Intră în cont"}</h1>
      <label className="mt-5 block text-sm" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        className="mt-1 w-full border border-line bg-paper px-3 py-2 outline-none focus:border-ink"
      />
      <label className="mt-4 block text-sm" htmlFor="password">
        Parolă
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
        required
        minLength={8}
        maxLength={72}
        className="mt-1 w-full border border-line bg-paper px-3 py-2 outline-none focus:border-ink"
      />
      {isRegister ? <p className="mt-2 text-sm text-muted">Minim 8 caractere.</p> : null}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-high">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-5 w-full bg-ink px-4 py-2 text-paper disabled:opacity-60"
      >
        {pending ? "Se verifică..." : isRegister ? "Creează cont" : "Intră"}
      </button>
      <p className="mt-4 text-sm text-muted">
        {isRegister ? (
          <>
            Ai deja cont?{" "}
            <Link className="text-ink underline" href="/login">
              Intră
            </Link>
          </>
        ) : (
          <>
            Nu ai cont?{" "}
            <Link className="text-ink underline" href="/register">
              Creează unul
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
