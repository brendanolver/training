import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserId } from "@/lib/session";
import { getProgramDetail } from "@/lib/queries/programs";
import { groupByWeek } from "@/lib/queries/plan";
import { SessionRow } from "@/components/plan/SessionRow";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { SaveAsTemplateForm } from "@/components/programs/SaveAsTemplateForm";
import { formatDateAu, formatDistanceKm, formatDuration, formatPace } from "@/lib/units";

export default async function ProgramDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;
  const detail = await getProgramDetail(userId, id);
  if (!detail) notFound();

  const { program, sessions } = detail;
  const weeks = groupByWeek(sessions);
  const completed = sessions.filter((s) => s.status === "completed").length;
  const total = sessions.filter((s) => s.sessionType !== "rest").length;

  return (
    <div className="flex flex-col gap-5 pb-8">
      <Link href="/programs" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back to programs
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold">{program.name}</h1>
          {program.isPrimary ? <Badge tone="accent">Primary</Badge> : null}
          <StatusBadgeForProgram status={program.status} />
        </div>
        <p className="mt-1 text-sm text-text-muted">
          {formatDateAu(program.startDate)} – {formatDateAu(program.endDate)} · {completed}/{total} sessions completed
        </p>
      </div>

      {program.eventGoal ? (
        <Card>
          <p className="text-sm text-text-muted">Goal / event</p>
          <p className="font-medium">{program.eventGoal.name}</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-text-muted">
            {program.eventGoal.eventDate ? <span>{formatDateAu(program.eventGoal.eventDate)}</span> : null}
            {program.eventGoal.distanceMeters ? <span>{formatDistanceKm(program.eventGoal.distanceMeters)}</span> : null}
            {program.eventGoal.goalTimeSeconds ? <span>Sub {formatDuration(program.eventGoal.goalTimeSeconds)}</span> : null}
            {program.eventGoal.goalPaceSecondsPerKm ? <span>{formatPace(program.eventGoal.goalPaceSecondsPerKm)} avg</span> : null}
          </div>
          {program.eventGoal.textGoal ? <p className="mt-2 text-sm">{program.eventGoal.textGoal}</p> : null}
        </Card>
      ) : null}

      {program.notes ? <p className="text-sm text-text-muted">{program.notes}</p> : null}

      <div className="flex items-center gap-2">
        <SaveAsTemplateForm programId={program.id} defaultName={program.name} />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Sessions</h2>
        {weeks.length === 0 ? (
          <p className="text-sm text-text-muted">No sessions yet.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {weeks.map(([weekStart, weekSessions]) => (
              <details key={weekStart} className="rounded-xl border border-border bg-surface-inset p-3">
                <summary className="cursor-pointer text-sm font-medium text-text-muted [&::-webkit-details-marker]:hidden">
                  Week of {formatDateAu(weekStart)}
                </summary>
                <div className="mt-3 flex flex-col gap-2">
                  {weekSessions.map((s) => (
                    <SessionRow key={s.id} session={s} />
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatusBadgeForProgram({ status }: { status: string }) {
  const label = { upcoming: "Upcoming", active: "Active", completed: "Completed", archived: "Archived" }[status] ?? status;
  const tone = status === "active" ? "success" : status === "archived" ? "neutral" : "warning";
  return <Badge tone={tone as "success" | "neutral" | "warning"}>{label}</Badge>;
}
