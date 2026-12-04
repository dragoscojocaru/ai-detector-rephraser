import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { json, requestIsSecure } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { sessionCookieOptions, signSession, SESSION_COOKIE } from "@/lib/session-token";
import { parseCredentials } from "@/lib/validators";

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
    const passwordHash = await hashPassword(parsed.value.password);
    const user = await prisma.user.create({
      data: { email: parsed.value.email, passwordHash },
    });
    const token = await signSession(user.id, user.email);
    const response = json({ email: user.email });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(requestIsSecure(request)));
    return response;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return json({ error: "Există deja un cont cu acest email." }, 409);
    }
    if (error instanceof Error && error.message.includes("AUTH_SECRET")) {
      return json({ error: "Serverul nu este configurat (AUTH_SECRET)." }, 500);
    }
    console.error(error);
    return json({ error: "Contul nu a putut fi creat." }, 500);
  }
}
