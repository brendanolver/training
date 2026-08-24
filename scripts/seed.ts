import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { db } from "../src/db";
import * as schema from "../src/db/schema";
import { MELBOURNE_HALF_TEMPLATE_SESSIONS } from "../src/db/seed-data/melbourne-half-template";
import { GOAL_PACE_SECONDS_PER_KM, GOAL_TIME_SECONDS, HALF_MARATHON_METERS } from "../src/db/seed-data/paces";

const MELBOURNE_TEMPLATE_NAME = "Melbourne Half Marathon (8-Week)";
const BLANK_TEMPLATE_NAME = "Blank Custom Program";

const PROGRAM_START = "2026-08-17";
const PROGRAM_END = "2026-10-11";

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) throw new Error("ADMIN_EMAIL must be set (see .env) to know which user to seed.");

  const owner = await db.query.user.findFirst({ where: eq(schema.user.email, adminEmail) });
  if (!owner) {
    throw new Error(`No user found for ${adminEmail}. Run "npm run create-admin" first.`);
  }

  const alreadySeeded = await db.query.planTemplates.findFirst({
    where: and(eq(schema.planTemplates.name, MELBOURNE_TEMPLATE_NAME), eq(schema.planTemplates.isSystem, true)),
  });
  if (alreadySeeded) {
    console.log("Seed data already present (Melbourne template exists). Skipping.");
    return;
  }

  // --- Preferences ---
  await db
    .insert(schema.userPreferences)
    .values({
      userId: owner.id,
      timezone: "Australia/Melbourne",
      distanceUnit: "km",
      paceFormat: "min_per_km",
      defaultTreadmillInclinePercent: "1.0",
      preferredTrainingDays: [1, 2, 3, 5, 6, 0], // Mon,Tue,Wed,Fri,Sat,Sun (0=Sun..6=Sat)
      preferredRestDays: [4], // Thu is optional/rest by design
      availableEquipment: ["treadmill", "indoor cycle studio", "dumbbells"],
    })
    .onConflictDoUpdate({
      target: schema.userPreferences.userId,
      set: {
        timezone: "Australia/Melbourne",
        distanceUnit: "km",
        paceFormat: "min_per_km",
        defaultTreadmillInclinePercent: "1.0",
        preferredTrainingDays: [1, 2, 3, 5, 6, 0],
        preferredRestDays: [4],
        availableEquipment: ["treadmill", "indoor cycle studio", "dumbbells"],
      },
    });

  // --- Templates ---
  const [melbourneTemplate] = await db
    .insert(schema.planTemplates)
    .values({
      userId: null,
      isSystem: true,
      name: MELBOURNE_TEMPLATE_NAME,
      description:
        "8-week build to the Nike Melbourne Half Marathon: easy Monday, cycle Tuesday, quality Wednesday, optional recovery Thursday, strength Friday, cycle Saturday, long run Sunday.",
      programType: "running",
      durationWeeks: 8,
    })
    .returning();

  await db.insert(schema.planTemplates).values({
    userId: null,
    isSystem: true,
    name: BLANK_TEMPLATE_NAME,
    description: "Start from nothing and build your own sessions from scratch.",
    programType: "custom",
    durationWeeks: null,
  });

  // --- Template sessions + steps ---
  const templateSessionIdByDayOffset = new Map<number, string>();

  for (const s of MELBOURNE_HALF_TEMPLATE_SESSIONS) {
    const [row] = await db
      .insert(schema.templateSessions)
      .values({
        templateId: melbourneTemplate.id,
        dayOffset: s.dayOffset,
        weekNumber: s.weekNumber,
        title: s.title,
        sessionType: s.sessionType,
        runSubtype: s.runSubtype,
        isOptional: s.isOptional ?? false,
        plannedDistanceMeters: s.plannedDistanceMeters,
        plannedDurationSeconds: s.plannedDurationSeconds,
        targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm,
        targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm,
        outdoorInstructions: s.outdoorInstructions,
        treadmillInstructions: s.treadmillInstructions,
        notes: s.notes,
      })
      .returning();

    templateSessionIdByDayOffset.set(s.dayOffset, row.id);

    if (s.steps?.length) {
      await db.insert(schema.templateSessionSteps).values(
        s.steps.map((step, index) => ({
          templateSessionId: row.id,
          stepOrder: index,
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

  // --- Event/goal ---
  const [eventGoal] = await db
    .insert(schema.eventsGoals)
    .values({
      userId: owner.id,
      name: "Nike Melbourne Half Marathon",
      eventDate: "2026-10-11",
      distanceMeters: HALF_MARATHON_METERS,
      goalTimeSeconds: GOAL_TIME_SECONDS,
      goalPaceSecondsPerKm: GOAL_PACE_SECONDS_PER_KM,
    })
    .returning();

  // --- Program (created from the Melbourne template) ---
  const [program] = await db
    .insert(schema.trainingPrograms)
    .values({
      userId: owner.id,
      name: "Melbourne Half Marathon 2026",
      programType: "running",
      status: "active",
      isPrimary: true,
      progressStatus: "on_track",
      eventGoalId: eventGoal.id,
      sourceTemplateId: melbourneTemplate.id,
      startDate: PROGRAM_START,
      endDate: PROGRAM_END,
      preferredTrainingDays: [1, 2, 3, 5, 6, 0],
      preferredRestDays: [4],
      availableEquipment: ["treadmill", "indoor cycle studio", "dumbbells"],
      distanceUnit: "km",
      paceFormat: "min_per_km",
      notes: "Goal: sub-2:00:00 at an even 5:38–5:42/km.",
    })
    .returning();

  // --- Copy template sessions -> planned sessions (independent of the template from here on) ---
  const plannedSessionIdByDayOffset = new Map<number, string>();

  for (const s of MELBOURNE_HALF_TEMPLATE_SESSIONS) {
    const scheduledDate = addDays(PROGRAM_START, s.dayOffset);
    const [planned] = await db
      .insert(schema.plannedSessions)
      .values({
        userId: owner.id,
        programId: program.id,
        title: s.title,
        sessionType: s.sessionType,
        runSubtype: s.runSubtype,
        status: "planned",
        isOptional: s.isOptional ?? false,
        scheduledDate,
        originalScheduledDate: scheduledDate,
        plannedDistanceMeters: s.plannedDistanceMeters,
        plannedDurationSeconds: s.plannedDurationSeconds,
        targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm,
        targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm,
        outdoorInstructions: s.outdoorInstructions,
        treadmillInstructions: s.treadmillInstructions,
        notes: s.notes,
        sourceTemplateSessionId: templateSessionIdByDayOffset.get(s.dayOffset),
      })
      .returning();

    plannedSessionIdByDayOffset.set(s.dayOffset, planned.id);

    if (s.steps?.length) {
      await db.insert(schema.sessionSteps).values(
        s.steps.map((step, index) => ({
          plannedSessionId: planned.id,
          stepOrder: index,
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

  // --- Historical workout logs (demonstrate planned-vs-actual, incl. a reschedule) ---

  const week1MondayId = plannedSessionIdByDayOffset.get(0)!; // Mon 17 Aug — easy run
  const week1WednesdayId = plannedSessionIdByDayOffset.get(2)!; // Wed 19 Aug — quality intervals
  const week1SundayLongRunId = plannedSessionIdByDayOffset.get(6)!; // Sun 23 Aug — long run

  // 17 Aug: completed exactly as planned.
  await db.update(schema.plannedSessions).set({ status: "completed" }).where(eq(schema.plannedSessions.id, week1MondayId));
  await db.insert(schema.workoutLogs).values({
    userId: owner.id,
    plannedSessionId: week1MondayId,
    workoutType: "run",
    runSubtype: "easy",
    performedAt: new Date("2026-08-17T06:30:00+10:00"),
    location: "treadmill",
    distanceMeters: 5000,
    durationSeconds: 32 * 60 + 27,
    rpe: "6.8",
    treadmillInclinePercent: "1.0",
    notes: "First run after approximately four weeks in Europe.",
  });

  // 19 Aug: completed same day as the planned quality session, but as an unstructured outdoor run.
  await db.update(schema.plannedSessions).set({ status: "completed" }).where(eq(schema.plannedSessions.id, week1WednesdayId));
  await db.insert(schema.workoutLogs).values({
    userId: owner.id,
    plannedSessionId: week1WednesdayId,
    workoutType: "run",
    runSubtype: "other",
    performedAt: new Date("2026-08-19T06:45:00+10:00"),
    location: "outdoor",
    distanceMeters: 5000,
    durationSeconds: 30 * 60 + 45,
    avgHeartRateBpm: 174,
    notes:
      "Noosa National Park, hilly terrain. Heart-rate reading (~174 bpm) flagged as unreliable — likely a strap/GPS error. Felt good; run while attending a business conference and did not follow the originally prescribed interval structure.",
  });

  // 24 Aug: the Week 1 long run, delayed from Sun 23 Aug to Mon 24 Aug — a genuine reschedule.
  const previousDate = addDays(PROGRAM_START, 6); // 2026-08-23
  const newDate = "2026-08-24";
  await db
    .update(schema.plannedSessions)
    .set({ status: "completed", scheduledDate: newDate })
    .where(eq(schema.plannedSessions.id, week1SundayLongRunId));
  await db.insert(schema.planAdjustments).values({
    plannedSessionId: week1SundayLongRunId,
    userId: owner.id,
    adjustmentType: "reschedule",
    previousDate,
    newDate,
    reason: "Delayed due to travel — moved from Sun 23 Aug to Mon 24 Aug.",
  });
  await db.insert(schema.workoutLogs).values({
    userId: owner.id,
    plannedSessionId: week1SundayLongRunId,
    workoutType: "run",
    runSubtype: "long",
    performedAt: new Date("2026-08-24T06:15:00+10:00"),
    location: "treadmill",
    distanceMeters: 8360,
    durationSeconds: 54 * 60 + 5,
    avgHeartRateBpm: 150,
    rpe: "5.5",
    treadmillInclinePercent: "1.0",
    notes: "Felt very good during and after the run.",
  });

  console.log(`Seeded Melbourne Half Marathon 2026 program (${program.id}) for ${adminEmail}.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
