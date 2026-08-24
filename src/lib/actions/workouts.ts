"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { workoutLogSchema } from "@/lib/validators/workout";
import { parseDurationToSeconds, kmToMeters } from "@/lib/units";

function revalidateWorkoutViews() {
  revalidatePath("/today");
  revalidatePath("/plan");
  revalidatePath("/progress");
}

async function getUserTimezone(userId: string): Promise<string> {
  const prefs = await db.query.userPreferences.findFirst({ where: eq(schema.userPreferences.userId, userId) });
  return prefs?.timezone ?? "Australia/Melbourne";
}

function toRow(userId: string, data: ReturnType<typeof workoutLogSchema.parse>, timezone: string) {
  // The date/time fields are wall-clock values in the user's own timezone, not
  // the server's — never let the server's local TZ (e.g. UTC on Railway) decide
  // what instant "24 Aug, 6:30am" refers to.
  const performedAt = fromZonedTime(`${data.performedAtDate}T${data.performedAtTime}:00`, timezone);
  return {
    userId,
    plannedSessionId: data.plannedSessionId || null,
    workoutType: data.workoutType,
    runSubtype: data.runSubtype || null,
    performedAt,
    location: data.location || null,
    distanceMeters: data.distanceKm != null ? kmToMeters(data.distanceKm) : null,
    durationSeconds: data.durationText ? parseDurationToSeconds(data.durationText) : null,
    avgHeartRateBpm: data.avgHeartRateBpm ?? null,
    maxHeartRateBpm: data.maxHeartRateBpm ?? null,
    rpe: data.rpe != null ? String(data.rpe) : null,
    treadmillInclinePercent: data.treadmillInclinePercent != null ? String(data.treadmillInclinePercent) : null,
    elevationGainMeters: data.elevationGainMeters ?? null,
    notes: data.notes || null,
    hasPain: data.hasPain ?? false,
    painNotes: data.hasPain ? data.painNotes || null : null,
  };
}

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = workoutLogSchema.safeParse({ ...raw, hasPain: raw.hasPain === "on" || raw.hasPain === "true" });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid workout data");
  }
  return parsed.data;
}

export async function createWorkoutLogAction(formData: FormData) {
  const userId = await requireUserId();
  const data = parseForm(formData);

  if (data.plannedSessionId) {
    const owned = await db.query.plannedSessions.findFirst({
      where: and(eq(schema.plannedSessions.id, data.plannedSessionId), eq(schema.plannedSessions.userId, userId)),
    });
    if (!owned) throw new Error("Planned session not found");
    await db.update(schema.plannedSessions).set({ status: "completed" }).where(eq(schema.plannedSessions.id, data.plannedSessionId));
  }

  const timezone = await getUserTimezone(userId);
  await db.insert(schema.workoutLogs).values(toRow(userId, data, timezone));
  revalidateWorkoutViews();
}

export async function updateWorkoutLogAction(workoutLogId: string, formData: FormData) {
  const userId = await requireUserId();
  const existing = await db.query.workoutLogs.findFirst({
    where: and(eq(schema.workoutLogs.id, workoutLogId), eq(schema.workoutLogs.userId, userId)),
  });
  if (!existing) throw new Error("Workout log not found");

  const data = parseForm(formData);
  const timezone = await getUserTimezone(userId);
  await db.update(schema.workoutLogs).set(toRow(userId, data, timezone)).where(eq(schema.workoutLogs.id, workoutLogId));
  revalidateWorkoutViews();
}

export async function deleteWorkoutLogAction(workoutLogId: string) {
  const userId = await requireUserId();
  const existing = await db.query.workoutLogs.findFirst({
    where: and(eq(schema.workoutLogs.id, workoutLogId), eq(schema.workoutLogs.userId, userId)),
  });
  if (!existing) throw new Error("Workout log not found");

  await db.delete(schema.workoutLogs).where(eq(schema.workoutLogs.id, workoutLogId));
  revalidateWorkoutViews();
}
