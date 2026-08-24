import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { LogWorkoutForm } from "./LogWorkoutForm";
import { ArrowLeftIcon } from "@/components/ui/icons";
import Link from "next/link";

export default async function LogWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; logId?: string }>;
}) {
  const userId = await requireUserId();
  const { sessionId, logId } = await searchParams;

  const [plannedSession, existingLog] = await Promise.all([
    sessionId
      ? db.query.plannedSessions.findFirst({
          where: and(eq(schema.plannedSessions.id, sessionId), eq(schema.plannedSessions.userId, userId)),
        })
      : Promise.resolve(undefined),
    logId
      ? db.query.workoutLogs.findFirst({
          where: and(eq(schema.workoutLogs.id, logId), eq(schema.workoutLogs.userId, userId)),
        })
      : Promise.resolve(undefined),
  ]);

  const linkedSession =
    plannedSession ??
    (existingLog?.plannedSessionId
      ? await db.query.plannedSessions.findFirst({ where: eq(schema.plannedSessions.id, existingLog.plannedSessionId) })
      : undefined);

  return (
    <div className="pb-8">
      <Link href="/today" className="mb-4 inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back
      </Link>
      <h1 className="mb-1 text-xl font-semibold">{existingLog ? "Edit workout" : "Log workout"}</h1>
      <p className="mb-6 text-sm text-text-muted">
        {linkedSession ? `Linked to: ${linkedSession.title}` : "Unplanned workout — not tied to a planned session."}
      </p>
      <LogWorkoutForm existingLog={existingLog} plannedSession={linkedSession} />
    </div>
  );
}
