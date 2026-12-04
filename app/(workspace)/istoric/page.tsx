import type { Metadata } from "next";
import Link from "next/link";
import { LocalDate } from "@/components/local-date";
import { ScoreReadout } from "@/components/score-readout";
import { isSignal, scoreBand } from "@/lib/detector";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Istoric" };

export default async function HistoryPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const rows = await prisma.analysis.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h1 className="font-display text-4xl tracking-tight">Istoric</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Detecțiile și reformulările salvate pe contul tău.
      </p>
      {rows.length === 100 ? (
        <p className="mt-4 text-sm text-muted">Se afișează cele mai recente 100 de analize.</p>
      ) : null}
      {rows.length === 0 ? (
        <p className="mt-10 border border-dashed border-line bg-card px-5 py-8 text-muted">
          Nu ai încă nicio analiză.{" "}
          <Link className="text-ink underline" href="/">
            Analizează un text
          </Link>
          .
        </p>
      ) : (
        <ol className="mt-8 space-y-6">
          {rows.map((row) => {
            const signals = Array.isArray(row.signals) ? row.signals.filter(isSignal) : [];
            const band = scoreBand(row.aiScore);
            return (
              <li key={row.id} className="border border-line bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="text-sm text-muted">
                    <LocalDate iso={row.createdAt.toISOString()} />
                  </p>
                  <p className="text-right">
                    <span className="font-display text-3xl">{row.aiScore}</span>
                    <span className="ml-3 text-sm text-muted">{band.label}</span>
                  </p>
                </div>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm">Text original</summary>
                  <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7">{row.originalText}</p>
                </details>
                {row.rephrasedText ? (
                  <div className="mt-4">
                    <h2 className="text-sm font-medium">Text reformulat</h2>
                    <p className="mt-2 whitespace-pre-wrap border-l-2 border-accent pl-4 text-[15px] leading-7">
                      {row.rephrasedText}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted">Fără reformulare.</p>
                )}
                {signals.length > 0 ? (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm">Semnale</summary>
                    <div className="mt-3">
                      <ScoreReadout score={row.aiScore} signals={signals} headline={false} />
                    </div>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
