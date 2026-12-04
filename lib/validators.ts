const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Credentials = {
  email: string;
  password: string;
};

export function parseCredentials(
  body: unknown,
): { ok: true; value: Credentials } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Cerere invalidă." };
  }

  const record = body as Record<string, unknown>;
  const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  const password = typeof record.password === "string" ? record.password : "";

  if (!EMAIL.test(email) || email.length > 254) {
    return { ok: false, error: "Introdu un email valid." };
  }
  if (password.length < 8 || password.length > 72) {
    return { ok: false, error: "Parola trebuie să aibă între 8 și 72 de caractere." };
  }

  return { ok: true, value: { email, password } };
}

export function parseAnalysisId(
  body: unknown,
): { ok: true; analysisId: string } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Cerere invalidă." };
  }
  const analysisId = (body as Record<string, unknown>).analysisId;
  if (typeof analysisId !== "string" || analysisId.length < 8 || analysisId.length > 64) {
    return { ok: false, error: "Analiza lipsește." };
  }
  return { ok: true, analysisId };
}
