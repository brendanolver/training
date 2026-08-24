import "server-only";
import { and, eq, gte, lte, desc, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { mondayOf, addDaysIso } from "@/lib/queries/plan";
import { dateInTimezone } from "@/lib/units";

export async function getProgressData(userId: string, programId: string, today: string) {
  const weekStart = mondayOf(today);
  const weekEnd = addDaysIso(weekStart, 6);

  const [weekSessions, allSessions, recentLogs, allRunLogs] = await Promise.all([
    db.query.plannedSessions.findMany({
      where: and(
        eq(schema.plannedSessions.programId, programId),
        gte(schema.plannedSessions.scheduledDate, weekStart),
        lte(schema.plannedSessions.scheduledDate, weekEnd),
      ),
    }),
    db.query.plannedSessions.findMany({ where: eq(schema.plannedSessions.programId, programId) }),
    db.query.workoutLogs.findMany({
      where: eq(schema.workoutLogs.userId, userId),
      orderBy: desc(schema.workoutLogs.performedAt),
      limit: 10,
    }),
    db.query.workoutLogs.findMany({
      where: and(eq(schema.workoutLogs.userId, userId), eq(schema.workoutLogs.workoutType, "run"), isNotNull(schema.workoutLogs.distanceMeters)),
      orderBy: desc(schema.workoutLogs.performedAt),
    }),
  ]);

  return { weekStart, weekEnd, weekSessions, allSessions, recentLogs, allRunLogs };
}

interface SessionLike {
  scheduledDate: string;
  sessionType: string;
  plannedDistanceMeters: number | null;
}

interface RunLogLike {
  performedAt: Date;
  distanceMeters: number | null;
}

export function buildWeeklyRunningChart(
  startDate: string,
  endDate: string,
  sessions: SessionLike[],
  runLogs: RunLogLike[],
  timezone = "Australia/Melbourne",
) {
  const weeks: { weekStart: string; plannedMeters: number; actualMeters: number }[] = [];
  let cursor = mondayOf(startDate);
  const lastWeek = mondayOf(endDate);

  while (cursor <= lastWeek) {
    const weekEnd = addDaysIso(cursor, 6);
    const plannedMeters = sessions
      .filter((s) => s.sessionType === "run" && s.scheduledDate >= cursor && s.scheduledDate <= weekEnd)
      .reduce((sum, s) => sum + (s.plannedDistanceMeters ?? 0), 0);
    const actualMeters = runLogs
      .filter((l) => {
        const d = dateInTimezone(l.performedAt, timezone);
        return d >= cursor && d <= weekEnd;
      })
      .reduce((sum, l) => sum + (l.distanceMeters ?? 0), 0);
    weeks.push({ weekStart: cursor, plannedMeters, actualMeters });
    cursor = addDaysIso(cursor, 7);
  }

  return weeks;
}
