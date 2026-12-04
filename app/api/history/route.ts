import { isSignal } from "@/lib/detector";
import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return json({ error: "Neautentificat." }, 401);

  const rows = await prisma.analysis.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return json({
    items: rows.map((row) => ({
      id: row.id,
      originalText: row.originalText,
      aiScore: row.aiScore,
      signals: Array.isArray(row.signals) ? row.signals.filter(isSignal) : [],
      rephrasedText: row.rephrasedText,
      createdAt: row.createdAt.toISOString(),
    })),
  });
}
