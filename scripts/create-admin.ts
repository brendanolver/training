import "dotenv/config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import * as schema from "../src/db/schema";

/**
 * One-time bootstrap for the single owner account. There is no public sign-up
 * screen; this script is the only way to create a user.
 *
 * Usage: npm run create-admin
 * Reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD from the environment (.env).
 */
async function main() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (in .env or the environment) before running this script.",
    );
  }
  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  }

  const existing = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (existing) {
    console.log(`Admin user already exists for ${email} (id: ${existing.id}). Nothing to do.`);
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
    emailAndPassword: { enabled: true, disableSignUp: false, minPasswordLength: 10 },
  });

  const result = await bootstrapAuth.api.signUpEmail({ body: { name, email, password } });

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
