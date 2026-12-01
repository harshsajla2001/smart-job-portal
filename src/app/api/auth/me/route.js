import { getSessionUser } from "@/lib/auth.js";
import { fail, ok } from "@/lib/api-response.js";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return fail("Not authenticated.", 401);
  }
  return ok({ user });
}
