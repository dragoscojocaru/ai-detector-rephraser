export class RephraseError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function rephraseText(text: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new RephraseError(
      "Cheia OpenAI lipsește. Setează OPENAI_API_KEY ca să poți reformula.",
      503,
    );
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content:
              "Rescrii textul primit în aceeași limbă. Păstrezi sensul, faptele și numele. Schimbi ritmul frazelor ca să sune natural, scris de un om atent, fără clișee și fără introduceri de tip „desigur” sau „în concluzie”. Răspunzi doar cu textul rescris, fără ghilimele și fără explicații.",
          },
          { role: "user", content: text },
        ],
      }),
    });
  } catch {
    throw new RephraseError("Serviciul de reformulare nu a răspuns. Încearcă din nou.", 502);
  }

  if (!response.ok) {
    throw new RephraseError("Serviciul de reformulare a refuzat cererea. Încearcă din nou.", 502);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new RephraseError("Reformularea a venit goală.", 502);
  }
  return content;
}
