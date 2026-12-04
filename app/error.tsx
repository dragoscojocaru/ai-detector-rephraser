"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <p className="font-display text-3xl">Ceva nu a mers.</p>
      <p className="mt-3 text-muted">Verifică baza de date și încearcă din nou.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 w-fit border border-ink bg-ink px-4 py-2 text-paper"
      >
        Reîncearcă
      </button>
    </main>
  );
}
