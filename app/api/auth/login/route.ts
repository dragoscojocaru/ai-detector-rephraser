import { prisma } from "@/lib/db";
import { json, requestIsSecure } from "@/lib/http";
import { verifyPassword } from "@/lib/password";
import { sessionCookieOptions, signSession, SESSION_COOKIE } from "@/lib/session-token";
import { parseCredentials } from "@/lib/validators";

const DUMMY_HASH = "$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUe";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Cerere invalidă." }, 400);
  }

  const parsed = parseCredentials(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  try {
    const user = await prisma.user.findUnique({ where: { email: parsed.value.email } });
    const valid = await verifyPassword(parsed.value.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) {
      return json({ error: "Email sau parolă incorectă." }, 401);
    }

    const token = await signSession(user.id, user.email);
    const response = json({ email: user.email });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(requestIsSecure(request)));
    return response;
  } catch (error) {
    if (error instanceof Error && error.message.includes("AUTH_SECRET")) {
      return json({ error: "Serverul nu este configurat (AUTH_SECRET)." }, 500);
    }
    console.error(error);
    return json({ error: "Autentificarea a eșuat." }, 500);
  }
}
