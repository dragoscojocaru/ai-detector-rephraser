import { Prisma } from "@prisma/client";
import { detectAi, MAX_CHARS } from "@/lib/detector";
import { prisma } from "@/lib/db";
import { canViewAdvancedMetrics } from "@/lib/entitlements";
import { json } from "@/lib/http";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Cerere invalidă." }, 400);
  }

  const text = body && typeof body === "object" ? (body as Record<string, unknown>).text : undefined;
  if (typeof text !== "string" || text.trim().length === 0) {
    return json({ error: "Introdu un text." }, 400);
  }
  if (text.length > MAX_CHARS) {
    return json({ error: `Textul depășește ${MAX_CHARS} de caractere.` }, 400);
  }

  const result = detectAi(text);
  if (!result.ok) return json({ error: result.message }, 400);

  if (!session || !canViewAdvancedMetrics(true)) {
    return json({
      aiScore: result.aiScore,
      wordCount: result.wordCount,
    });
  }

  try {
    const analysis = await prisma.analysis.create({
      data: {
        userId: session.userId,
        originalText: text.trim(),
        aiScore: result.aiScore,
        signals: result.signals as unknown as Prisma.InputJsonValue,
      },
    });

    return json({
      id: analysis.id,
      aiScore: result.aiScore,
      signals: result.signals,
      wordCount: result.wordCount,
    });
  } catch (error) {
    console.error(error);
    return json({ error: "Analiza nu a putut fi salvată." }, 500);
  }
}
