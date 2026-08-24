import { eq, and } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { SessionCard } from "@/components/today/SessionCard";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { DeleteSessionButton } from "@/components/plan/DeleteSessionButton";

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;

  const session = await db.query.plannedSessions.findFirst({
    where: and(eq(schema.plannedSessions.id, id), eq(schema.plannedSessions.userId, userId)),
    with: { steps: { orderBy: (t, { asc }) => asc(t.stepOrder) } },
  });
  if (!session) notFound();

  const workoutLog = await db.query.workoutLogs.findFirst({
    where: eq(schema.workoutLogs.plannedSessionId, id),
  });

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Link href="/plan" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back to plan
      </Link>

      <SessionCard session={session} highlight workoutLogId={workoutLog?.id} />

      <div className="mt-2 flex items-center justify-between border-t border-border pt-4">
        <Button href={`/plan/${id}/edit`} variant="secondary">
          Edit session
        </Button>
        <DeleteSessionButton sessionId={id} />
      </div>
    </div>
  );
}
