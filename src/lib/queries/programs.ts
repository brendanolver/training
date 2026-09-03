import "server-only";
import { eq, or, and } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export async function getProgramsGrouped(userId: string) {
  const programs = await db.query.trainingPrograms.findMany({
    where: eq(schema.trainingPrograms.userId, userId),
    with: { eventGoal: true },
    orderBy: (t, { desc }) => desc(t.startDate),
  });

  return {
    active: programs.filter((p) => p.status === "active"),
    upcoming: programs.filter((p) => p.status === "upcoming"),
    completed: programs.filter((p) => p.status === "completed"),
    archived: programs.filter((p) => p.status === "archived"),
  };
}

export async function getAvailableTemplates(userId: string) {
  return db.query.planTemplates.findMany({
    where: or(eq(schema.planTemplates.isSystem, true), eq(schema.planTemplates.userId, userId)),
    orderBy: (t, { asc }) => asc(t.name),
  });
}

export async function getProgramDetail(userId: string, programId: string) {
  const program = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.id, programId), eq(schema.trainingPrograms.userId, userId)),
    with: { eventGoal: true, sourceTemplate: true },
  });
  if (!program) return null;

  const sessions = await db.query.plannedSessions.findMany({
    where: eq(schema.plannedSessions.programId, programId),
    with: { workoutLogs: true },
    orderBy: (t, { asc }) => asc(t.scheduledDate),
  });

  return { program, sessions };
}
