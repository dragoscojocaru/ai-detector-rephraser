import Link from "next/link";
import { scoreBand, type Signal } from "@/lib/detector";

const toneClass = {
  low: "text-low",
  mid: "text-mid",
  high: "text-high",
} as const;

const barClass = {
  low: "bg-low",
  mid: "bg-mid",
  high: "bg-high",
} as const;

export function ScoreReadout({
  score,
  signals,
  headline = true,
  metricsLocked = false,
}: {
  score: number;
  signals: Signal[];
  headline?: boolean;
  metricsLocked?: boolean;
}) {
  const band = scoreBand(score);

  return (
    <div>
      {headline ? (
        <>
          <div className="flex items-end justify-between gap-4">
            <p className={`font-display text-6xl leading-none ${toneClass[band.tone]}`}>{score}</p>
            <p className={`pb-1 text-sm ${toneClass[band.tone]}`}>{band.label}</p>
          </div>
          <div
            className="mt-4 h-2 bg-line"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score}
            aria-label="Scor de probabilitate AI"
          >
            <div className={`h-2 ${barClass[band.tone]}`} style={{ width: `${score}%` }} />
          </div>
          <p className="mt-3 text-sm text-muted">
            Scorul este o estimare locală, din semnale de stil. Nu este un model neuronal și poate greși.
          </p>
        </>
      ) : null}
      {metricsLocked ? (
        <div className={`${headline ? "mt-5" : ""} border-t border-line pt-4`}>
          <p className="text-sm font-medium">Metrici detaliate</p>
          <p className="mt-1 text-sm text-muted">
            Variația propozițiilor, vocabularul și conectorii se văd după autentificare.
          </p>
          <Link href="/login" className="mt-3 inline-block text-sm underline">
            Intră în cont
          </Link>
        </div>
      ) : (
        <ul className={`${headline ? "mt-5" : ""} space-y-4`}>
          {signals.map((item) => (
            <li key={item.key} className="border-t border-line pt-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-sm tabular-nums text-muted">
                  {item.points}/{item.weight}
                </p>
              </div>
              <p className="mt-1 text-sm text-muted">{item.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
