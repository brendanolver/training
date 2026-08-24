import { vi, describe, it, expect, beforeAll } from "vitest";

const TEST_USER_ID = "test-user-1";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("../setup/testDb");
  const db = await createTestDb();
  return { db };
});

vi.mock("@/lib/session", () => ({
  requireUserId: vi.fn(async () => TEST_USER_ID),
  getCurrentSession: vi.fn(async () => ({ user: { id: TEST_USER_ID, name: "Test User", email: "test@example.com" } })),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const { db } = await import("@/db");
const schema = await import("@/db/schema");
const { eq, and } = await import("drizzle-orm");
const { createProgramAction, setPrimaryProgramAction } = await import("@/lib/actions/programs");
const { rescheduleSessionAction, upsertSessionAction, skipSessionAction } = await import("@/lib/actions/sessions");
const { createWorkoutLogAction, updateWorkoutLogAction, deleteWorkoutLogAction } = await import(
  "@/lib/actions/workouts"
);

beforeAll(async () => {
  await db.insert(schema.user).values({
    id: TEST_USER_ID,
    name: "Test User",
    email: "test@example.com",
    emailVerified: true,
  });
});

function formData(fields: Record<string, string | string[]>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      for (const v of value) fd.append(key, v);
    } else {
      fd.set(key, value);
    }
  }
  return fd;
}

describe("plan template copying", () => {
  it("copies template sessions + steps into a new program without mutating the template", async () => {
    const [template] = await db
      .insert(schema.planTemplates)
      .values({ userId: null, isSystem: true, name: "Test Template", programType: "running", durationWeeks: 1 })
      .returning();

    const [templateSession] = await db
      .insert(schema.templateSessions)
      .values({
        templateId: template.id,
        dayOffset: 0,
        weekNumber: 1,
        title: "Original Title",
        sessionType: "run",
        runSubtype: "easy",
        plannedDistanceMeters: 5000,
      })
      .returning();

    await db.insert(schema.templateSessionSteps).values({
      templateSessionId: templateSession.id,
      stepOrder: 0,
      stepType: "work",
      distanceMeters: 5000,
      targetPaceMinSecondsPerKm: 385,
      targetPaceMaxSecondsPerKm: 405,
    });

    await createProgramAction(
      formData({
        source: "template",
        templateId: template.id,
        name: "Copied Program",
        programType: "running",
        startDate: "2026-01-05",
        endDate: "2026-01-11",
        distanceUnit: "km",
        paceFormat: "min_per_km",
      }),
    );

    const program = await db.query.trainingPrograms.findFirst({
      where: and(eq(schema.trainingPrograms.userId, TEST_USER_ID), eq(schema.trainingPrograms.name, "Copied Program")),
    });
    expect(program).toBeDefined();

    const copiedSessions = await db.query.plannedSessions.findMany({
      where: eq(schema.plannedSessions.programId, program!.id),
      with: { steps: true },
    });
    expect(copiedSessions).toHaveLength(1);
    expect(copiedSessions[0].title).toBe("Original Title");
    expect(copiedSessions[0].scheduledDate).toBe("2026-01-05"); // dayOffset 0 -> start date
    expect(copiedSessions[0].steps).toHaveLength(1);
    expect(copiedSessions[0].steps[0].distanceMeters).toBe(5000);

    // Editing the copied planned session must never touch the source template.
    await upsertSessionAction(
      formData({
        id: copiedSessions[0].id,
        programId: program!.id,
        title: "Edited After Copy",
        sessionType: "run",
        scheduledDate: "2026-01-05",
      }),
    );

    const untouchedTemplateSession = await db.query.templateSessions.findFirst({
      where: eq(schema.templateSessions.id, templateSession.id),
    });
    expect(untouchedTemplateSession?.title).toBe("Original Title");

    const editedPlannedSession = await db.query.plannedSessions.findFirst({
      where: eq(schema.plannedSessions.id, copiedSessions[0].id),
    });
    expect(editedPlannedSession?.title).toBe("Edited After Copy");
  });
});

describe("primary program enforcement", () => {
  it("only ever leaves one program marked primary for a user", async () => {
    const [programA] = await db
      .insert(schema.trainingPrograms)
      .values({
        userId: TEST_USER_ID,
        name: "Program A",
        programType: "running",
        status: "active",
        isPrimary: true,
        startDate: "2026-02-01",
        endDate: "2026-02-28",
      })
      .returning();

    const [programB] = await db
      .insert(schema.trainingPrograms)
      .values({
        userId: TEST_USER_ID,
        name: "Program B",
        programType: "running",
        status: "active",
        isPrimary: false,
        startDate: "2026-03-01",
        endDate: "2026-03-31",
      })
      .returning();

    await setPrimaryProgramAction(programB.id);

    const [refreshedA, refreshedB] = await Promise.all([
      db.query.trainingPrograms.findFirst({ where: eq(schema.trainingPrograms.id, programA.id) }),
      db.query.trainingPrograms.findFirst({ where: eq(schema.trainingPrograms.id, programB.id) }),
    ]);

    expect(refreshedA?.isPrimary).toBe(false);
    expect(refreshedB?.isPrimary).toBe(true);
  });

  it("rejects a second concurrently-primary row at the database level", async () => {
    // Clear any primary flag left over from other tests so this one starts clean.
    await db
      .update(schema.trainingPrograms)
      .set({ isPrimary: false })
      .where(eq(schema.trainingPrograms.userId, TEST_USER_ID));

    await db.insert(schema.trainingPrograms).values({
      userId: TEST_USER_ID,
      name: "Program C",
      programType: "running",
      status: "upcoming",
      isPrimary: true,
      startDate: "2026-04-01",
      endDate: "2026-04-30",
    });

    await expect(
      db.insert(schema.trainingPrograms).values({
        userId: TEST_USER_ID,
        name: "Program D",
        programType: "running",
        status: "upcoming",
        isPrimary: true,
        startDate: "2026-05-01",
        endDate: "2026-05-31",
      }),
    ).rejects.toThrow();
  });
});

describe("session rescheduling", () => {
  it("preserves the original date, updates the scheduled date, and logs an adjustment", async () => {
    const [program] = await db
      .insert(schema.trainingPrograms)
      .values({
        userId: TEST_USER_ID,
        name: "Reschedule Program",
        programType: "running",
        status: "active",
        startDate: "2026-06-01",
        endDate: "2026-06-30",
      })
      .returning();

    const [session] = await db
      .insert(schema.plannedSessions)
      .values({
        userId: TEST_USER_ID,
        programId: program.id,
        title: "Long run",
        sessionType: "run",
        runSubtype: "long",
        scheduledDate: "2026-06-07",
        originalScheduledDate: "2026-06-07",
      })
      .returning();

    await rescheduleSessionAction(formData({ plannedSessionId: session.id, newDate: "2026-06-08" }));

    const updated = await db.query.plannedSessions.findFirst({ where: eq(schema.plannedSessions.id, session.id) });
    expect(updated?.status).toBe("rescheduled");
    expect(updated?.scheduledDate).toBe("2026-06-08");
    expect(updated?.originalScheduledDate).toBe("2026-06-07"); // never changes

    const adjustment = await db.query.planAdjustments.findFirst({
      where: eq(schema.planAdjustments.plannedSessionId, session.id),
    });
    expect(adjustment?.adjustmentType).toBe("reschedule");
    expect(adjustment?.previousDate).toBe("2026-06-07");
    expect(adjustment?.newDate).toBe("2026-06-08");
  });

  it("records a reason when a session is skipped", async () => {
    const [program] = await db
      .insert(schema.trainingPrograms)
      .values({
        userId: TEST_USER_ID,
        name: "Skip Program",
        programType: "running",
        status: "active",
        startDate: "2026-07-01",
        endDate: "2026-07-31",
      })
      .returning();

    const [session] = await db
      .insert(schema.plannedSessions)
      .values({
        userId: TEST_USER_ID,
        programId: program.id,
        title: "Optional recovery run",
        sessionType: "run",
        scheduledDate: "2026-07-02",
        originalScheduledDate: "2026-07-02",
      })
      .returning();

    await skipSessionAction(formData({ plannedSessionId: session.id, reason: "Sore knee" }));

    const updated = await db.query.plannedSessions.findFirst({ where: eq(schema.plannedSessions.id, session.id) });
    expect(updated?.status).toBe("skipped");
    expect(updated?.skipReason).toBe("Sore knee");
  });
});

describe("workout logging", () => {
  it("creates a log linked to a planned session and marks it completed", async () => {
    const [program] = await db
      .insert(schema.trainingPrograms)
      .values({
        userId: TEST_USER_ID,
        name: "Logging Program",
        programType: "running",
        status: "active",
        startDate: "2026-08-01",
        endDate: "2026-08-31",
      })
      .returning();

    const [session] = await db
      .insert(schema.plannedSessions)
      .values({
        userId: TEST_USER_ID,
        programId: program.id,
        title: "Easy run",
        sessionType: "run",
        runSubtype: "easy",
        scheduledDate: "2026-08-03",
        originalScheduledDate: "2026-08-03",
      })
      .returning();

    await createWorkoutLogAction(
      formData({
        plannedSessionId: session.id,
        workoutType: "run",
        runSubtype: "easy",
        performedAtDate: "2026-08-03",
        performedAtTime: "06:30",
        location: "treadmill",
        distanceKm: "5",
        durationText: "32:27",
        rpe: "6.5",
      }),
    );

    const sessionAfterLog = await db.query.plannedSessions.findFirst({
      where: eq(schema.plannedSessions.id, session.id),
    });
    expect(sessionAfterLog?.status).toBe("completed");

    const log = await db.query.workoutLogs.findFirst({ where: eq(schema.workoutLogs.plannedSessionId, session.id) });
    expect(log).toBeDefined();
    expect(log?.distanceMeters).toBe(5000);
    expect(log?.durationSeconds).toBe(32 * 60 + 27);

    // Edit
    await updateWorkoutLogAction(
      log!.id,
      formData({
        workoutType: "run",
        performedAtDate: "2026-08-03",
        performedAtTime: "06:30",
        location: "treadmill",
        distanceKm: "6",
        durationText: "38:00",
      }),
    );
    const editedLog = await db.query.workoutLogs.findFirst({ where: eq(schema.workoutLogs.id, log!.id) });
    expect(editedLog?.distanceMeters).toBe(6000);

    // Delete
    await deleteWorkoutLogAction(log!.id);
    const deletedLog = await db.query.workoutLogs.findFirst({ where: eq(schema.workoutLogs.id, log!.id) });
    expect(deletedLog).toBeUndefined();
  });

  it("stores an early-morning workout under the correct Melbourne calendar date", async () => {
    // Regression test: performedAt must be interpreted as Melbourne wall-clock
    // time, not the server process's local timezone (Railway defaults to UTC).
    await createWorkoutLogAction(
      formData({
        workoutType: "run",
        performedAtDate: "2026-08-17",
        performedAtTime: "06:30",
        distanceKm: "5",
        durationText: "32:27",
      }),
    );

    const { dateInTimezone } = await import("@/lib/units");
    const log = await db.query.workoutLogs.findFirst({
      where: and(eq(schema.workoutLogs.userId, TEST_USER_ID), eq(schema.workoutLogs.distanceMeters, 5000)),
      orderBy: (t, { desc }) => desc(t.createdAt),
    });
    expect(log).toBeDefined();
    expect(dateInTimezone(log!.performedAt, "Australia/Melbourne")).toBe("2026-08-17");
  });

  it("allows logging an unplanned workout with no linked session", async () => {
    await createWorkoutLogAction(
      formData({
        workoutType: "cycle",
        performedAtDate: "2026-08-10",
        performedAtTime: "18:00",
        durationText: "45:00",
        rpe: "5",
      }),
    );

    const logs = await db.query.workoutLogs.findMany({
      where: and(eq(schema.workoutLogs.userId, TEST_USER_ID), eq(schema.workoutLogs.workoutType, "cycle")),
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].plannedSessionId).toBeNull();
  });
});
