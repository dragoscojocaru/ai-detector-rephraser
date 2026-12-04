import { prisma } from "@/lib/db";
import { canRunRefresh } from "@/lib/entitlements";
import { json } from "@/lib/http";
import { RephraseError, rephraseText } from "@/lib/openai";
import { getSession } from "@/lib/session";
import { parseAnalysisId } from "@/lib/validators";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !canRunRefresh(Boolean(session))) {
    return json({ error: "Intră în cont ca să deblochezi reformularea." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Cerere invalidă." }, 400);
  }

  const parsed = parseAnalysisId(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const analysis = await prisma.analysis.findFirst({
    where: { id: parsed.analysisId, userId: session.userId },
  });
  if (!analysis) return json({ error: "Analiza nu a fost găsită." }, 404);

  try {
    const rephrasedText = await rephraseText(analysis.originalText);
    await prisma.analysis.update({
      where: { id: analysis.id },
      data: { rephrasedText },
    });
    return json({ rephrasedText });
  } catch (error) {
    if (error instanceof RephraseError) {
      return json({ error: error.message }, error.status);
    }
    console.error(error);
    return json({ error: "Reformularea a eșuat." }, 500);
  }
}
