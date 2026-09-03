import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

/**
 * Everything needed to build the full coach-summary report: the user's primary
 * (or most recent) program with its full session history and matched workout
 * logs, plus every workout log the user has ever recorded (including unplanned
 * ones with no matching planned session).
 */
export async function getTrainingSummaryData(userId: string) {
  const [programs, primaryProgram, allLogs] = await Promise.all([
    db.query.trainingPrograms.findMany({
      where: eq(schema.trainingPrograms.userId, userId),
      with: { eventGoal: true },
      orderBy: (t, { desc: descOrder }) => descOrder(t.startDate),
    }),
    db.query.trainingPrograms.findFirst({
      where: and(eq(schema.trainingPrograms.userId, userId), eq(schema.trainingPrograms.isPrimary, true)),
      with: { eventGoal: true },
    }),
    db.query.workoutLogs.findMany({
      where: eq(schema.workoutLogs.userId, userId),
      orderBy: (t, { asc: ascOrder }) => ascOrder(t.performedAt),
    }),
  ]);

  const program = primaryProgram ?? programs[0] ?? null;

  const sessions = program
    ? await db.query.plannedSessions.findMany({
        where: eq(schema.plannedSessions.programId, program.id),
        with: { workoutLogs: true },
        orderBy: (t, { asc: ascOrder }) => ascOrder(t.scheduledDate),
      })
    : [];

  const sessionLogIds = new Set(sessions.flatMap((s) => s.workoutLogs.map((l) => l.id)));
  const unplannedLogs = allLogs.filter((l) => !sessionLogIds.has(l.id));

  return { programs, program, sessions, allLogs, unplannedLogs };
}

export type TrainingSummaryData = Awaited<ReturnType<typeof getTrainingSummaryData>>;
