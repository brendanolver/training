"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, and, ne } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { todayInTimezone } from "@/lib/units";
import { z } from "zod";

// Drizzle's transaction handle type differs slightly between the postgres.js and
// pglite drivers (see src/db/index.ts), even though both expose the same query
// builder API used here. `any` avoids fighting that union across driver-specific
// generics; every call still goes through the typed `db`/`schema` API internally.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Tx = any;

function revalidateProgramViews() {
  revalidatePath("/today");
  revalidatePath("/plan");
  revalidatePath("/progress");
  revalidatePath("/programs");
}

async function setPrimaryWithinTransaction(tx: Tx, userId: string, programId: string) {
  await tx
    .update(schema.trainingPrograms)
    .set({ isPrimary: false })
    .where(and(eq(schema.trainingPrograms.userId, userId), ne(schema.trainingPrograms.id, programId)));
  await tx.update(schema.trainingPrograms).set({ isPrimary: true }).where(eq(schema.trainingPrograms.id, programId));
}

export async function setPrimaryProgramAction(programId: string) {
  const userId = await requireUserId();
  const program = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)),
  });
  if (!program) throw new Error("Program not found");

  await db.transaction(async (tx) => {
    await setPrimaryWithinTransaction(tx, userId, programId);
  });
  revalidateProgramViews();
}

export async function archiveProgramAction(programId: string) {
  const userId = await requireUserId();
  await db
    .update(schema.trainingPrograms)
    .set({ status: "archived", isPrimary: false })
    .where(and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)));
  revalidateProgramViews();
}

export async function completeProgramAction(programId: string) {
  const userId = await requireUserId();
  await db
    .update(schema.trainingPrograms)
    .set({ status: "completed", isPrimary: false, progressStatus: "completed" })
    .where(and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)));
  revalidateProgramViews();
}

export async function updateProgressStatusAction(programId: string, progressStatus: string) {
  const userId = await requireUserId();
  const allowed = schema.programProgressStatusEnum.enumValues;
  if (!allowed.includes(progressStatus as (typeof allowed)[number])) throw new Error("Invalid status");
  await db
    .update(schema.trainingPrograms)
    .set({ progressStatus: progressStatus as (typeof allowed)[number] })
    .where(and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)));
  revalidateProgramViews();
}

async function copySessionsBetweenProgramsOrTemplate(
  tx: Tx,
  userId: string,
  newProgramId: string,
  startDate: string,
  source:
    | { kind: "template"; templateId: string }
    | { kind: "program"; programId: string },
) {
  if (source.kind === "template") {
    const templateSessions = await tx.query.templateSessions.findMany({
      where: eq(schema.templateSessions.templateId, source.templateId),
      with: { steps: true },
    });
    for (const s of templateSessions) {
      const scheduledDate = addDays(startDate, s.dayOffset);
      const [planned] = await tx
        .insert(schema.plannedSessions)
        .values({
          userId,
          programId: newProgramId,
          title: s.title,
          sessionType: s.sessionType,
          runSubtype: s.runSubtype,
          status: "planned",
          isOptional: s.isOptional,
          scheduledDate,
          originalScheduledDate: scheduledDate,
          plannedDistanceMeters: s.plannedDistanceMeters,
          plannedDurationSeconds: s.plannedDurationSeconds,
          targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm,
          targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm,
          outdoorInstructions: s.outdoorInstructions,
          treadmillInstructions: s.treadmillInstructions,
          notes: s.notes,
          sourceTemplateSessionId: s.id,
        })
        .returning();

      if (s.steps.length) {
        await tx.insert(schema.sessionSteps).values(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          s.steps.map((step: any) => ({
            plannedSessionId: planned.id,
            stepOrder: step.stepOrder,
            stepType: step.stepType,
            distanceMeters: step.distanceMeters,
            durationSeconds: step.durationSeconds,
            targetPaceMinSecondsPerKm: step.targetPaceMinSecondsPerKm,
            targetPaceMaxSecondsPerKm: step.targetPaceMaxSecondsPerKm,
            targetEffort: step.targetEffort,
            repeatCount: step.repeatCount,
            notes: step.notes,
          })),
        );
      }
    }
  } else {
    const sourceSessions = await tx.query.plannedSessions.findMany({
      where: eq(schema.plannedSessions.programId, source.programId),
      with: { steps: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      orderBy: (t: any, { asc }: any) => asc(t.originalScheduledDate),
    });
    if (sourceSessions.length === 0) return;
    const firstDate = sourceSessions[0].originalScheduledDate;
    for (const s of sourceSessions) {
      const offset = daysBetween(firstDate, s.originalScheduledDate);
      const scheduledDate = addDays(startDate, offset);
      const [planned] = await tx
        .insert(schema.plannedSessions)
        .values({
          userId,
          programId: newProgramId,
          title: s.title,
          sessionType: s.sessionType,
          runSubtype: s.runSubtype,
          status: "planned",
          isOptional: s.isOptional,
          scheduledDate,
          originalScheduledDate: scheduledDate,
          plannedDistanceMeters: s.plannedDistanceMeters,
          plannedDurationSeconds: s.plannedDurationSeconds,
          targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm,
          targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm,
          outdoorInstructions: s.outdoorInstructions,
          treadmillInstructions: s.treadmillInstructions,
          notes: s.notes,
        })
        .returning();

      if (s.steps.length) {
        await tx.insert(schema.sessionSteps).values(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          s.steps.map((step: any) => ({
            plannedSessionId: planned.id,
            stepOrder: step.stepOrder,
            stepType: step.stepType,
            distanceMeters: step.distanceMeters,
            durationSeconds: step.durationSeconds,
            targetPaceMinSecondsPerKm: step.targetPaceMinSecondsPerKm,
            targetPaceMaxSecondsPerKm: step.targetPaceMaxSecondsPerKm,
            targetEffort: step.targetEffort,
            repeatCount: step.repeatCount,
            notes: step.notes,
          })),
        );
      }
    }
  }
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`);
  const to = new Date(`${toIso}T00:00:00Z`);
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

const createProgramSchema = z.object({
  source: z.enum(["blank", "template", "duplicate"]),
  templateId: z.string().uuid().optional(),
  duplicateFromProgramId: z.string().uuid().optional(),
  name: z.string().min(1, "Program name is required").max(200),
  programType: z.enum(schema.programTypeEnum.enumValues),
  eventName: z.string().max(200).optional(),
  eventDate: z.string().optional(),
  eventDistanceKm: z.string().optional(),
  goalTimeText: z.string().optional(),
  textGoal: z.string().max(500).optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  isPrimary: z.coerce.boolean().optional(),
  preferredTrainingDays: z.array(z.string()).optional(),
  preferredRestDays: z.array(z.string()).optional(),
  availableEquipment: z.string().optional(),
  indoorOutdoorPreference: z.string().optional(),
  distanceUnit: z.enum(["km", "mi"]).default("km"),
  paceFormat: z.enum(["min_per_km", "min_per_mi"]).default("min_per_km"),
  notes: z.string().max(2000).optional(),
});

function parseGoalTimeToSeconds(text?: string): number | undefined {
  if (!text) return undefined;
  const parts = text.split(":").map(Number);
  if (parts.some((p) => Number.isNaN(p))) return undefined;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return undefined;
}

export async function createProgramAction(formData: FormData) {
  const userId = await requireUserId();
  const raw = Object.fromEntries(formData.entries());
  const days = formData.getAll("preferredTrainingDays").map(String);
  const restDays = formData.getAll("preferredRestDays").map(String);

  const parsed = createProgramSchema.safeParse({
    ...raw,
    preferredTrainingDays: days,
    preferredRestDays: restDays,
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid program data");
  }
  const data = parsed.data;

  let programId = "";

  await db.transaction(async (tx: Tx) => {

    let eventGoalId: string | null = null;
    if (data.eventName || data.eventDate || data.eventDistanceKm || data.goalTimeText || data.textGoal) {
      const [goal] = await tx
        .insert(schema.eventsGoals)
        .values({
          userId,
          name: data.eventName || data.name,
          eventDate: data.eventDate || null,
          distanceMeters: data.eventDistanceKm ? Math.round(Number(data.eventDistanceKm) * 1000) : null,
          goalTimeSeconds: parseGoalTimeToSeconds(data.goalTimeText) ?? null,
          textGoal: data.textGoal || null,
        })
        .returning();
      eventGoalId = goal.id;
    }

    const [program] = await tx
      .insert(schema.trainingPrograms)
      .values({
        userId,
        name: data.name,
        programType: data.programType,
        status: "upcoming",
        isPrimary: false,
        eventGoalId,
        sourceTemplateId: data.source === "template" ? data.templateId : null,
        startDate: data.startDate,
        endDate: data.endDate,
        preferredTrainingDays: data.preferredTrainingDays?.map(Number) ?? [],
        preferredRestDays: data.preferredRestDays?.map(Number) ?? [],
        availableEquipment: data.availableEquipment
          ? data.availableEquipment.split(",").map((e) => e.trim()).filter(Boolean)
          : [],
        indoorOutdoorPreference: data.indoorOutdoorPreference || null,
        distanceUnit: data.distanceUnit,
        paceFormat: data.paceFormat,
        notes: data.notes || null,
      })
      .returning();

    programId = program.id;

    if (data.source === "template" && data.templateId) {
      await copySessionsBetweenProgramsOrTemplate(tx, userId, program.id, data.startDate, {
        kind: "template",
        templateId: data.templateId,
      });
    } else if (data.source === "duplicate" && data.duplicateFromProgramId) {
      await copySessionsBetweenProgramsOrTemplate(tx, userId, program.id, data.startDate, {
        kind: "program",
        programId: data.duplicateFromProgramId,
      });
    }

    if (data.isPrimary) {
      await setPrimaryWithinTransaction(tx, userId, program.id);
      await tx.update(schema.trainingPrograms).set({ status: "active" }).where(eq(schema.trainingPrograms.id, program.id));
    }
  });

  revalidateProgramViews();
  redirect(`/programs/${programId}`);
}

export async function duplicateProgramAction(programId: string) {
  const userId = await requireUserId();
  const source = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)),
  });
  if (!source) throw new Error("Program not found");

  const prefs = await db.query.userPreferences.findFirst({ where: eq(schema.userPreferences.userId, userId) });
  const today = todayInTimezone(prefs?.timezone ?? "Australia/Melbourne");
  const durationDays = daysBetween(source.startDate, source.endDate);
  const newEndDate = addDays(today, durationDays);

  let newProgramId = "";
  await db.transaction(async (tx: Tx) => {
    const [program] = await tx
      .insert(schema.trainingPrograms)
      .values({
        userId,
        name: `${source.name} (copy)`,
        programType: source.programType,
        status: "upcoming",
        isPrimary: false,
        eventGoalId: source.eventGoalId,
        sourceTemplateId: source.sourceTemplateId,
        startDate: today,
        endDate: newEndDate,
        preferredTrainingDays: source.preferredTrainingDays,
        preferredRestDays: source.preferredRestDays,
        availableEquipment: source.availableEquipment,
        indoorOutdoorPreference: source.indoorOutdoorPreference,
        distanceUnit: source.distanceUnit,
        paceFormat: source.paceFormat,
        notes: source.notes,
      })
      .returning();
    newProgramId = program.id;
    await copySessionsBetweenProgramsOrTemplate(tx, userId, program.id, today, {
      kind: "program",
      programId: source.id,
    });
  });

  revalidateProgramViews();
  redirect(`/programs/${newProgramId}`);
}

export async function saveAsTemplateAction(programId: string, templateName: string) {
  const userId = await requireUserId();
  const program = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)),
  });
  if (!program) throw new Error("Program not found");

  const sessions = await db.query.plannedSessions.findMany({
    where: eq(schema.plannedSessions.programId, programId),
    with: { steps: true },
    orderBy: (t, { asc }) => asc(t.originalScheduledDate),
  });

  await db.transaction(async (tx: Tx) => {
    const [template] = await tx
      .insert(schema.planTemplates)
      .values({
        userId,
        isSystem: false,
        name: templateName,
        description: `Saved from program "${program.name}".`,
        programType: program.programType,
        durationWeeks: sessions.length ? Math.ceil((daysBetween(program.startDate, program.endDate) + 1) / 7) : null,
      })
      .returning();

    if (sessions.length === 0) return;
    const firstDate = sessions[0].originalScheduledDate;

    for (const s of sessions) {
      const dayOffset = daysBetween(firstDate, s.originalScheduledDate);
      const [templateSession] = await tx
        .insert(schema.templateSessions)
        .values({
          templateId: template.id,
          dayOffset,
          weekNumber: Math.floor(dayOffset / 7) + 1,
          title: s.title,
          sessionType: s.sessionType,
          runSubtype: s.runSubtype,
          isOptional: s.isOptional,
          plannedDistanceMeters: s.plannedDistanceMeters,
          plannedDurationSeconds: s.plannedDurationSeconds,
          targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm,
          targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm,
          outdoorInstructions: s.outdoorInstructions,
          treadmillInstructions: s.treadmillInstructions,
          notes: s.notes,
        })
        .returning();

      if (s.steps.length) {
        await tx.insert(schema.templateSessionSteps).values(
          s.steps.map((step) => ({
            templateSessionId: templateSession.id,
            stepOrder: step.stepOrder,
            stepType: step.stepType,
            distanceMeters: step.distanceMeters,
            durationSeconds: step.durationSeconds,
            targetPaceMinSecondsPerKm: step.targetPaceMinSecondsPerKm,
            targetPaceMaxSecondsPerKm: step.targetPaceMaxSecondsPerKm,
            targetEffort: step.targetEffort,
            repeatCount: step.repeatCount,
            notes: step.notes,
          })),
        );
      }
    }
  });

  revalidatePath("/programs");
}
