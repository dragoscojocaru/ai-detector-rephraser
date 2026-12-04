import { json } from "@/lib/http";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return json({ error: "Neautentificat." }, 401);
  return json({ email: session.email });
}
