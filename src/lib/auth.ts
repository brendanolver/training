import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";

/**
 * Single source of truth for authentication. There is no public sign-up:
 * `emailAndPassword.disableSignUp` blocks self-service account creation, and the
 * only way to create/reset the first (and only, for now) user is
 * `npm run create-admin`.
 *
 * The credential is a 4-digit PIN, not a full password — a deliberate,
 * user-requested trade-off for a faster login on a single-owner app. It's
 * stored and verified through the exact same hashed-credential path as a real
 * password (see `account.password`); the only difference is length. Because a
 * 4-digit PIN only has 10,000 possibilities, `/sign-in/email` is rate-limited
 * far more aggressively than a normal password login to slow brute-forcing —
 * see the custom rule below. This is a real, accepted reduction in security
 * over a full password; it is not appropriate for an app with more than one
 * trusted user or with more sensitive data than personal fitness logs.
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 4,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
    customRules: {
      // 5 attempts per 5 minutes — with a 4-digit PIN (10,000 combinations)
      // this bounds a sustained attacker to ~35 days minimum to exhaust the
      // space, versus seconds with no rate limit at all.
      "/sign-in/email": { window: 300, max: 5 },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh once per day of activity
    cookieCache: { enabled: true, maxAge: 300 },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
