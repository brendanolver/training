import Link from "next/link";
import { requireUserId } from "@/lib/session";
import { getPrimaryProgram, getUserTimezone } from "@/lib/queries/today";
import { todayInTimezone } from "@/lib/units";
import { SessionForm } from "@/components/plan/SessionForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { ArrowLeftIcon } from "@/components/ui/icons";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const userId = await requireUserId();
  const timezone = await getUserTimezone(userId);
  const today = todayInTimezone(timezone);
  const program = await getPrimaryProgram(userId);
  const { date } = await searchParams;

  if (!program) {
    return (
      <EmptyState
        title="No active program"
        description="Create a program before adding sessions."
        action={<Button href="/programs/new">Create a program</Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Link href="/plan" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back
      </Link>
      <h1 className="text-xl font-semibold">Add session</h1>
      <SessionForm programId={program.id} defaultDate={date ?? today} />
    </div>
  );
}
