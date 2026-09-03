"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId, getCurrentSession } from "@/lib/session";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { z } from "zod";
import { getUserTimezone } from "@/lib/queries/today";
import { getTrainingSummaryData } from "@/lib/queries/report";
import { buildTrainingSummaryMarkdown } from "@/lib/reports/trainingSummary";

const preferencesSchema = z.object({
  timezone: z.string().min(1),
  distanceUnit: z.enum(["km", "mi"]),
  paceFormat: z.enum(["min_per_km", "min_per_mi"]),
  defaultTreadmillInclinePercent: z.string(),
  preferredTrainingDays: z.array(z.string()).optional(),
  preferredRestDays: z.array(z.string()).optional(),
  availableEquipment: z.string().optional(),
});

export async function updatePreferencesAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = preferencesSchema.safeParse({
    timezone: formData.get("timezone"),
    distanceUnit: formData.get("distanceUnit"),
    paceFormat: formData.get("paceFormat"),
    defaultTreadmillInclinePercent: formData.get("defaultTreadmillInclinePercent"),
    preferredTrainingDays: formData.getAll("preferredTrainingDays").map(String),
    preferredRestDays: formData.getAll("preferredRestDays").map(String),
    availableEquipment: formData.get("availableEquipment") || undefined,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid preferences");
  const data = parsed.data;

  await db
    .update(schema.userPreferences)
    .set({
      timezone: data.timezone,
      distanceUnit: data.distanceUnit,
      paceFormat: data.paceFormat,
      defaultTreadmillInclinePercent: data.defaultTreadmillInclinePercent,
      preferredTrainingDays: data.preferredTrainingDays?.map(Number) ?? [],
      preferredRestDays: data.preferredRestDays?.map(Number) ?? [],
      availableEquipment: data.availableEquipment
        ? data.availableEquipment.split(",").map((e) => e.trim()).filter(Boolean)
        : [],
    })
    .where(eq(schema.userPreferences.userId, userId));

  revalidatePath("/settings");
  revalidatePath("/today");
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(10, "New password must be at least 10 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function changePasswordAction(
  formData: FormData,
): Promise<{ error?: string } | void> {
  await requireUserId();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password data" };
  }

  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
    });
  } catch {
    return { error: "Current password is incorrect." };
  }
}

export async function exportCoachSummaryAction(): Promise<string> {
  const userId = await requireUserId();
  const timezone = await getUserTimezone(userId);
  const data = await getTrainingSummaryData(userId);
  return buildTrainingSummaryMarkdown(data, timezone);
}

export async function exportDataAction(): Promise<string> {
  const userId = await requireUserId();

  const [programs, plannedSessions, workoutLogs, preferences, eventsGoals] = await Promise.all([
    db.query.trainingPrograms.findMany({ where: eq(schema.trainingPrograms.userId, userId) }),
    db.query.plannedSessions.findMany({
      where: eq(schema.plannedSessions.userId, userId),
      with: { steps: true },
    }),
    db.query.workoutLogs.findMany({ where: eq(schema.workoutLogs.userId, userId) }),
    db.query.userPreferences.findFirst({ where: eq(schema.userPreferences.userId, userId) }),
    db.query.eventsGoals.findMany({ where: eq(schema.eventsGoals.userId, userId) }),
  ]);

  return JSON.stringify(
    { exportedAt: new Date().toISOString(), preferences, eventsGoals, programs, plannedSessions, workoutLogs },
    null,
    2,
  );
}

export async function deleteAllDataAction() {
  const session = await getCurrentSession();
  if (!session) throw new Error("Not authenticated");
  const userId = session.user.id;

  // Cascades handle programs/sessions/logs/preferences/goals; the user row itself
  // (and its better-auth session/account rows) is removed last.
  await db.delete(schema.user).where(eq(schema.user.id, userId));
}
