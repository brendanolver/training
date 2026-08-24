import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Full server-side session verification (DB-backed). Use in layouts/pages/actions. */
export async function getCurrentSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Requires an authenticated user; redirects to /login otherwise. Returns the userId. */
export async function requireUserId(): Promise<string> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  return session.user.id;
}
