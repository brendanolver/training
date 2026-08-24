import "dotenv/config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { hashPassword } from "better-auth/crypto";
import { eq, and } from "drizzle-orm";
import { db } from "../src/db";
import * as schema from "../src/db/schema";

/**
 * One-time bootstrap for the single owner account — and the only way to
 * (re)set their 4-digit PIN, since there is no public sign-up screen and no
 * "forgot PIN" flow.
 *
 * Usage: npm run create-admin
 * Reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PIN from the environment (.env).
 * Safe to re-run: if a user with ADMIN_EMAIL already exists, this resets
 * their PIN to ADMIN_PIN instead of creating a second account.
 */
async function main() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const pin = process.env.ADMIN_PIN;

  if (!name || !email || !pin) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PIN (in .env or the environment) before running this script.");
  }
  if (!/^\d{4}$/.test(pin)) {
    throw new Error("ADMIN_PIN must be exactly 4 digits.");
  }

  const existing = await db.query.user.findFirst({ where: eq(schema.user.email, email) });

  if (existing) {
    const hash = await hashPassword(pin);
    const updated = await db
      .update(schema.account)
      .set({ password: hash })
      .where(and(eq(schema.account.userId, existing.id), eq(schema.account.providerId, "credential")))
      .returning();

    if (updated.length === 0) {
      throw new Error(`User ${email} exists but has no credential account to reset. This shouldn't happen.`);
    }
    console.log(`Reset PIN for existing admin user ${email} (id: ${existing.id}).`);
    return;
  }

  // A local instance with sign-up enabled, used only to create this one account
  // via better-auth's own hashing/session logic. The app's real `auth` instance
  // (src/lib/auth.ts) keeps disableSignUp: true at all times.
  const bootstrapAuth = betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: { enabled: true, disableSignUp: false, minPasswordLength: 4 },
  });

  const result = await bootstrapAuth.api.signUpEmail({ body: { name, email, password: pin } });

  await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, result.user.id));

  await db.insert(schema.userPreferences).values({ userId: result.user.id }).onConflictDoNothing();

  console.log(`Created admin user ${email} (id: ${result.user.id}).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
