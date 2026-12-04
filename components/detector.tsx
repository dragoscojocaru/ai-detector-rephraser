"use client";

import { useState, type FormEvent } from "react";
import { MAX_CHARS, type Signal } from "@/lib/detector";
import { ScoreReadout } from "@/components/score-readout";

type Detection = {
  id: string;
  aiScore: number;
  signals: Signal[];
  wordCount: number;
  text: string;
};

export function Detector() {
  const [text, setText] = useState("");
  const [detection, setDetection] = useState<Detection | null>(null);
  const [rephrased, setRephrased] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rephraseError, setRephraseError] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [rephrasing, setRephrasing] = useState(false);

  const textChanged = detection !== null && detection.text !== text.trim();

  async function onDetect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setRephraseError(null);
    setRephrased(null);
    setDetecting(true);

    try {
      const response = await fetch("/api/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        id?: string;
        aiScore?: number;
        signals?: Signal[];
        wordCount?: number;
      };
      if (!response.ok || !data.id || data.aiScore === undefined || !data.signals) {
        setDetection(null);
        setError(data.error ?? "Detecția a eșuat.");
        return;
      }
      setDetection({
        id: data.id,
        aiScore: data.aiScore,
        signals: data.signals,
        wordCount: data.wordCount ?? 0,
        text: text.trim(),
      });
    } catch {
      setError("Nu am putut contacta serverul.");
    } finally {
      setDetecting(false);
    }
  }

  async function onRephrase() {
    if (!detection) return;
    setRephraseError(null);
    setRephrasing(true);
    try {
      const response = await fetch("/api/rephrase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: detection.id }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        rephrasedText?: string;
      };
      if (!response.ok || !data.rephrasedText) {
        setRephraseError(data.error ?? "Reformularea a eșuat.");
        return;
      }
      setRephrased(data.rephrasedText);
    } catch {
      setRephraseError("Nu am putut contacta serverul.");
    } finally {
      setRephrasing(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <form onSubmit={onDetect} className="border border-line bg-card p-5">
        <label htmlFor="text" className="font-display text-2xl">
          Text de analizat
        </label>
        <p className="mt-2 text-sm text-muted">
          Cel puțin 50 de cuvinte. Textul rămâne în baza ta de date, legat de cont.
        </p>
        <textarea
          id="text"
          name="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_CHARS}
          required
          rows={16}
          className="mt-4 w-full resize-y border border-line bg-paper px-3 py-3 outline-none focus:border-ink"
          placeholder="Lipește aici textul..."
        />
        <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
          <span>
            {text.length}/{MAX_CHARS}
          </span>
          <button
            type="submit"
            disabled={detecting || text.trim().length === 0}
            className="bg-ink px-4 py-2 text-paper disabled:opacity-60"
          >
            {detecting ? "Se analizează..." : "Detectează"}
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-high">
            {error}
          </p>
        ) : null}
      </form>

      <section className="border border-line bg-card p-5">
        <h2 className="font-display text-2xl">Rezultat</h2>
        {detection ? (
          <div className="mt-5">
            <p className="text-sm text-muted">{detection.wordCount} cuvinte</p>
            <div className="mt-4">
              <ScoreReadout score={detection.aiScore} signals={detection.signals} />
            </div>
            <div className="mt-6 border-t border-line pt-5">
              <button
                type="button"
                onClick={onRephrase}
                disabled={rephrasing || textChanged}
                className="border border-ink px-4 py-2 disabled:opacity-60"
              >
                {rephrasing ? "Se reformulează..." : "Reformulează"}
              </button>
              <p className="mt-2 text-sm text-muted">
                Reformularea trimite textul original către OpenAI.
              </p>
              {textChanged ? (
                <p className="mt-2 text-sm text-mid">
                  Textul s-a schimbat. Rulează detecția din nou înainte de reformulare.
                </p>
              ) : null}
              {rephraseError ? (
                <p role="alert" className="mt-3 text-sm text-high">
                  {rephraseError}
                </p>
              ) : null}
              {rephrased ? (
                <div className="mt-4">
                  <h3 className="text-sm font-medium">Text reformulat</h3>
                  <p className="mt-2 whitespace-pre-wrap border-l-2 border-accent pl-4 text-[15px] leading-7">
                    {rephrased}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Scorul și semnalele apar aici după detecție. Reformularea se salvează pe aceeași intrare din istoric.
          </p>
        )}
      </section>
    </div>
  );
}
