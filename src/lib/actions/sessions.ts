"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { z } from "zod";
import { optionalEnum } from "@/lib/validators/common";

async function getOwnedSession(userId: string, plannedSessionId: string) {
  const session = await db.query.plannedSessions.findFirst({
    where: and(eq(schema.plannedSessions.id, plannedSessionId), eq(schema.plannedSessions.userId, userId)),
  });
  if (!session) throw new Error("Session not found");
  return session;
}

function revalidateSessionViews() {
  revalidatePath("/today");
  revalidatePath("/plan");
  revalidatePath("/progress");
  revalidatePath("/programs");
}

export async function completeSessionAction(plannedSessionId: string) {
  const userId = await requireUserId();
  await getOwnedSession(userId, plannedSessionId);
  await db
    .update(schema.plannedSessions)
    .set({ status: "completed" })
    .where(eq(schema.plannedSessions.id, plannedSessionId));
  revalidateSessionViews();
}

const skipSchema = z.object({
  plannedSessionId: z.string().uuid(),
  reason: z.string().max(500).optional(),
});

export async function skipSessionAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = skipSchema.safeParse({
    plannedSessionId: formData.get("plannedSessionId"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) throw new Error("Invalid skip request");

  await getOwnedSession(userId, parsed.data.plannedSessionId);
  await db
    .update(schema.plannedSessions)
    .set({ status: "skipped", skipReason: parsed.data.reason ?? null })
    .where(eq(schema.plannedSessions.id, parsed.data.plannedSessionId));

  await db.insert(schema.planAdjustments).values({
    plannedSessionId: parsed.data.plannedSessionId,
    userId,
    adjustmentType: "skip",
    reason: parsed.data.reason,
  });

  revalidateSessionViews();
}

const rescheduleSchema = z.object({
  plannedSessionId: z.string().uuid(),
  newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date"),
});

export async function rescheduleSessionAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = rescheduleSchema.safeParse({
    plannedSessionId: formData.get("plannedSessionId"),
    newDate: formData.get("newDate"),
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid reschedule request");

  const session = await getOwnedSession(userId, parsed.data.plannedSessionId);
  const previousDate = session.scheduledDate;

  await db
    .update(schema.plannedSessions)
    .set({ status: "rescheduled", scheduledDate: parsed.data.newDate })
    .where(eq(schema.plannedSessions.id, parsed.data.plannedSessionId));

  await db.insert(schema.planAdjustments).values({
    plannedSessionId: parsed.data.plannedSessionId,
    userId,
    adjustmentType: "reschedule",
    previousDate,
    newDate: parsed.data.newDate,
  });

  revalidateSessionViews();
}

export async function reopenSessionAction(plannedSessionId: string) {
  const userId = await requireUserId();
  await getOwnedSession(userId, plannedSessionId);
  await db
    .update(schema.plannedSessions)
    .set({ status: "planned", skipReason: null })
    .where(eq(schema.plannedSessions.id, plannedSessionId));
  revalidateSessionViews();
}

const upsertSessionSchema = z.object({
  id: z.string().uuid().optional(),
  programId: z.string().uuid(),
  title: z.string().min(1, "Title is required").max(200),
  sessionType: z.enum(schema.sessionTypeEnum.enumValues),
  runSubtype: optionalEnum(schema.runSubtypeEnum.enumValues),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isOptional: z.coerce.boolean().optional(),
  plannedDistanceKm: z.string().optional(),
  plannedDurationText: z.string().optional(),
  notes: z.string().max(2000).optional(),
});

function parseDurationTextToSeconds(text?: string): number | undefined {
  if (!text) return undefined;
  const parts = text.split(":").map(Number);
  if (parts.some((p) => Number.isNaN(p))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

export async function upsertSessionAction(formData: FormData) {
  const userId = await requireUserId();
  const raw = Object.fromEntries(formData.entries());
  const parsed = upsertSessionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid session data");
  }
  const data = parsed.data;

  const program = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.id, data.programId), eq(schema.trainingPrograms.userId, userId)),
  });
  if (!program) throw new Error("Program not found");

  const values = {
    userId,
    programId: data.programId,
    title: data.title,
    sessionType: data.sessionType,
    runSubtype: data.runSubtype || null,
    isOptional: data.isOptional ?? false,
    plannedDistanceMeters: data.plannedDistanceKm ? Math.round(Number(data.plannedDistanceKm) * 1000) : null,
    plannedDurationSeconds: parseDurationTextToSeconds(data.plannedDurationText) ?? null,
    notes: data.notes || null,
  };

  let sessionId = data.id;

  if (data.id) {
    await getOwnedSession(userId, data.id);
    await db
      .update(schema.plannedSessions)
      .set({ ...values, scheduledDate: data.scheduledDate })
      .where(eq(schema.plannedSessions.id, data.id));
    await db.insert(schema.planAdjustments).values({
      plannedSessionId: data.id,
      userId,
      adjustmentType: "edit",
    });
  } else {
    const [inserted] = await db
      .insert(schema.plannedSessions)
      .values({
        ...values,
        scheduledDate: data.scheduledDate,
        originalScheduledDate: data.scheduledDate,
        status: "planned",
      })
      .returning();
    sessionId = inserted.id;
  }

  revalidateSessionViews();
  redirect(`/plan/${sessionId}`);
}

export async function deleteSessionAction(plannedSessionId: string) {
  const userId = await requireUserId();
  await getOwnedSession(userId, plannedSessionId);
  await db.delete(schema.plannedSessions).where(eq(schema.plannedSessions.id, plannedSessionId));
  revalidateSessionViews();
}
