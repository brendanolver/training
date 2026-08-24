import "server-only";
import { and, eq, gt, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { todayInTimezone } from "@/lib/units";

export async function getUserTimezone(userId: string): Promise<string> {
  const prefs = await db.query.userPreferences.findFirst({
    where: eq(schema.userPreferences.userId, userId),
  });
  return prefs?.timezone ?? "Australia/Melbourne";
}

export async function getPrimaryProgram(userId: string) {
  return db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.userId, userId), eq(schema.trainingPrograms.isPrimary, true)),
    with: { eventGoal: true },
  });
}

export async function getSessionWithSteps(plannedSessionId: string) {
  return db.query.plannedSessions.findFirst({
    where: eq(schema.plannedSessions.id, plannedSessionId),
    with: { steps: { orderBy: (t, { asc: ascOrder }) => ascOrder(t.stepOrder) } },
  });
}

export async function getTodayDashboard(userId: string) {
  const timezone = await getUserTimezone(userId);
  const today = todayInTimezone(timezone);
  const program = await getPrimaryProgram(userId);

  if (!program) {
    return { timezone, today, program: null as null, todaySessions: [], nextSessions: [], weekSessions: [] };
  }

  const todaySessions = await db.query.plannedSessions.findMany({
    where: and(
      eq(schema.plannedSessions.programId, program.id),
      eq(schema.plannedSessions.scheduledDate, today),
    ),
    with: { steps: { orderBy: (t, { asc: ascOrder }) => ascOrder(t.stepOrder) } },
    orderBy: (t, { asc: ascOrder }) => ascOrder(t.createdAt),
  });

  const nextSessions = await db.query.plannedSessions.findMany({
    where: and(
      eq(schema.plannedSessions.programId, program.id),
      gt(schema.plannedSessions.scheduledDate, today),
      eq(schema.plannedSessions.status, "planned"),
    ),
    orderBy: (t, { asc: ascOrder }) => ascOrder(t.scheduledDate),
    limit: 3,
  });

  const { weekStart, weekEnd } = currentWeekRange(today);
  const weekSessions = await db.query.plannedSessions.findMany({
    where: and(
      eq(schema.plannedSessions.programId, program.id),
      gte(schema.plannedSessions.scheduledDate, weekStart),
      lte(schema.plannedSessions.scheduledDate, weekEnd),
    ),
    orderBy: (t, { asc: ascOrder }) => ascOrder(t.scheduledDate),
  });

  return { timezone, today, program, todaySessions, nextSessions, weekSessions };
}

/** Monday-start week containing the given YYYY-MM-DD date. */
export function currentWeekRange(dateIso: string) {
  const d = new Date(`${dateIso}T00:00:00Z`);
  const dow = d.getUTCDay(); // 0=Sun..6=Sat
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() + mondayOffset);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return { weekStart: monday.toISOString().slice(0, 10), weekEnd: sunday.toISOString().slice(0, 10) };
}
