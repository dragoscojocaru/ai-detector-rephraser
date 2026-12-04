import { redirectTo, requestIsSecure } from "@/lib/http";
import { sessionCookieOptions, SESSION_COOKIE } from "@/lib/session-token";

export async function POST(request: Request) {
  const response = redirectTo(request, "/login");
  response.cookies.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions(requestIsSecure(request)),
    maxAge: 0,
  });
  return response;
}
