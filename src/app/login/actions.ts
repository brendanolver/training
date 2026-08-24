"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { pinSchema } from "@/lib/validators/pin";

export type PinLoginState = { error?: string };

export async function signInWithPinAction(
  pin: string,
  next: string,
): Promise<PinLoginState> {
  const parsed = pinSchema.safeParse(pin);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid PIN" };
  }

  // Single-owner app: there's exactly one account, so the PIN alone identifies
  // it without asking for an email.
  const owner = await db.query.user.findFirst();
  if (!owner) {
    return { error: "No account exists yet. Run `npm run create-admin` first." };
  }

  try {
    await auth.api.signInEmail({
      headers: await headers(),
      body: { email: owner.email, password: parsed.data },
    });
  } catch (err) {
    const status = (err as { status?: number | string })?.status;
    if (status === 429 || status === "TOO_MANY_REQUESTS") {
      return { error: "Too many attempts. Wait a few minutes and try again." };
    }
    return { error: "Incorrect PIN." };
  }

  redirect(next && next.startsWith("/") ? next : "/today");
}
