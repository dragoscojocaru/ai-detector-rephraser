import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <Link href="/" className="font-display text-3xl tracking-tight">
        AI detector & rephraser
      </Link>
      <p className="mt-2 max-w-sm text-center text-sm text-muted">
        Detector local și reformulare, cu istoric pe cont.
      </p>
      <div className="mt-8 w-full max-w-sm">{children}</div>
    </div>
  );
}
