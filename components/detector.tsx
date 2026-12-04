"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_CHARS, type Signal } from "@/lib/detector";
import { ScoreReadout } from "@/components/score-readout";

const PENDING_REFRESH_TEXT = "pending-refresh-text";
const PREVIEW_MS = 1200;

type Detection = {
  id: string | null;
  aiScore: number;
  signals: Signal[];
  wordCount: number;
  text: string;
};

type DetectPayload = {
  error?: string;
  id?: string;
  aiScore?: number;
  signals?: Signal[];
  wordCount?: number;
};

async function requestDetect(text: string) {
  const response = await fetch("/api/detect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data = (await response.json().catch(() => ({}))) as DetectPayload;
  if (!response.ok || data.aiScore === undefined) {
    return { ok: false as const, error: data.error ?? "Detecția a eșuat." };
  }
  return {
    ok: true as const,
    id: data.id ?? null,
    aiScore: data.aiScore,
    signals: data.signals ?? [],
    wordCount: data.wordCount ?? 0,
  };
}

export function Detector({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [detection, setDetection] = useState<Detection | null>(null);
  const [rephrased, setRephrased] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rephraseError, setRephraseError] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [rephrasing, setRephrasing] = useState(false);
  const [unlockPrompt, setUnlockPrompt] = useState(false);
  const resumeStarted = useRef(false);

  const textChanged = detection !== null && detection.text !== text.trim();

  const runRefresh = useCallback(async (sourceText: string, existingId: string | null) => {
    setRephrasing(true);
    setRephraseError(null);
    setUnlockPrompt(false);
    setRephrased(null);

    try {
      let analysisId = existingId;
      if (!analysisId) {
        const detected = await requestDetect(sourceText);
        if (!detected.ok || !detected.id) {
          setRephraseError(detected.ok ? "Reformularea nu a putut fi pornită." : detected.error);
          return;
        }
        analysisId = detected.id;
        setDetection({
          id: detected.id,
          aiScore: detected.aiScore,
          signals: detected.signals,
          wordCount: detected.wordCount,
          text: sourceText.trim(),
        });
      }

      const response = await fetch("/api/rephrase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId }),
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
  }, []);

  useEffect(() => {
    if (!signedIn || resumeStarted.current) return;
    const pending = sessionStorage.getItem(PENDING_REFRESH_TEXT);
    if (!pending) return;
    const timer = window.setTimeout(() => {
      if (resumeStarted.current) return;
      resumeStarted.current = true;
      sessionStorage.removeItem(PENDING_REFRESH_TEXT);
      setText(pending);
      void runRefresh(pending, null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [signedIn, runRefresh]);

  async function onDetect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setRephraseError(null);
    setRephrased(null);
    setUnlockPrompt(false);
    setDetecting(true);

    try {
      const detected = await requestDetect(text);
      if (!detected.ok) {
        setDetection(null);
        setError(detected.error);
        return;
      }
      setDetection({
        id: detected.id,
        aiScore: detected.aiScore,
        signals: detected.signals,
        wordCount: detected.wordCount,
        text: text.trim(),
      });
    } catch {
      setError("Nu am putut contacta serverul.");
    } finally {
      setDetecting(false);
    }
  }

  async function onRephrase() {
    if (!detection || textChanged) return;
    setRephraseError(null);
    setRephrased(null);

    if (!signedIn) {
      setUnlockPrompt(false);
      setRephrasing(true);
      await new Promise((resolve) => setTimeout(resolve, PREVIEW_MS));
      setRephrasing(false);
      setUnlockPrompt(true);
      return;
    }

    await runRefresh(detection.text, detection.id);
  }

  function goToLogin() {
    if (detection) sessionStorage.setItem(PENDING_REFRESH_TEXT, detection.text);
    router.push("/login");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <form onSubmit={onDetect} className="border border-line bg-card p-5">
        <label htmlFor="text" className="font-display text-2xl">
          Text de analizat
        </label>
        <p className="mt-2 text-sm text-muted">
          Cel puțin 50 de cuvinte. Scorul este disponibil fără cont.
          {signedIn
            ? " Analiza se salvează în istoricul tău."
            : " Metricile detaliate se văd după autentificare."}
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
              <ScoreReadout
                score={detection.aiScore}
                signals={detection.signals}
                metricsLocked={!signedIn}
              />
            </div>
            <div className="mt-6 border-t border-line pt-5">
              {unlockPrompt ? (
                <div>
                  <p className="text-sm">Reformularea este gata.</p>
                  <p className="mt-1 text-sm text-muted">Intră în cont ca să o deblochezi.</p>
                  <button type="button" onClick={goToLogin} className="mt-3 bg-ink px-4 py-2 text-paper">
                    Deblochează
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onRephrase}
                  disabled={rephrasing || textChanged}
                  className="border border-ink px-4 py-2 disabled:opacity-60"
                >
                  {rephrasing ? "Se reformulează..." : "Reformulează"}
                </button>
              )}
              {signedIn ? (
                <p className="mt-2 text-sm text-muted">
                  Reformularea trimite textul original către OpenAI.
                </p>
              ) : null}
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
            Scorul apare aici după detecție. Reformularea se deblochează din cont.
          </p>
        )}
      </section>
    </div>
  );
}
