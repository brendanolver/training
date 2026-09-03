import "server-only";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export async function getProgramSessionsInRange(programId: string, start: string, end: string) {
  return db.query.plannedSessions.findMany({
    where: and(
      eq(schema.plannedSessions.programId, programId),
      gte(schema.plannedSessions.scheduledDate, start),
      lte(schema.plannedSessions.scheduledDate, end),
    ),
    with: { workoutLogs: true },
    orderBy: (t, { asc }) => asc(t.scheduledDate),
  });
}

export async function getAllProgramSessions(programId: string) {
  return db.query.plannedSessions.findMany({
    where: eq(schema.plannedSessions.programId, programId),
    with: { workoutLogs: true },
    orderBy: (t, { asc }) => asc(t.scheduledDate),
  });
}

export function groupByWeek<T extends { scheduledDate: string }>(sessions: T[]) {
  const groups = new Map<string, T[]>();
  for (const s of sessions) {
    const weekStart = mondayOf(s.scheduledDate);
    const list = groups.get(weekStart) ?? [];
    list.push(s);
    groups.set(weekStart, list);
  }
  return [...groups.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
}

export function mondayOf(dateIso: string): string {
  const d = new Date(`${dateIso}T00:00:00Z`);
  const dow = d.getUTCDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
