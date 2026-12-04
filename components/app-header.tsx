import Link from "next/link";

export function AppHeader({ email }: { email: string }) {
  return (
    <header className="border-b border-line bg-card/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-display text-xl tracking-tight">
          AI detector & rephraser
        </Link>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Link href="/" className="hover:text-accent">
            Analiză
          </Link>
          <Link href="/istoric" className="hover:text-accent">
            Istoric
          </Link>
          <span className="text-muted">{email}</span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="underline decoration-line underline-offset-4 hover:text-accent">
              Ieșire
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
