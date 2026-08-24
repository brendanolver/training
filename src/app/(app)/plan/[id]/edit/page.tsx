import { eq, and } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { SessionForm } from "@/components/plan/SessionForm";
import { ArrowLeftIcon } from "@/components/ui/icons";

export default async function EditSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;

  const session = await db.query.plannedSessions.findFirst({
    where: and(eq(schema.plannedSessions.id, id), eq(schema.plannedSessions.userId, userId)),
  });
  if (!session) notFound();

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Link href={`/plan/${id}`} className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back
      </Link>
      <h1 className="text-xl font-semibold">Edit session</h1>
      <SessionForm programId={session.programId} defaultDate={session.scheduledDate} existing={session} />
    </div>
  );
}
