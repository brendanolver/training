import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export async function getUserWithPreferences(userId: string) {
  const [user, preferences] = await Promise.all([
    db.query.user.findFirst({ where: eq(schema.user.id, userId) }),
    db.query.userPreferences.findFirst({ where: eq(schema.userPreferences.userId, userId) }),
  ]);
  return { user, preferences };
}
