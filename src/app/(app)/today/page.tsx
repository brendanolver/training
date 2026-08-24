import { inArray } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { getTodayDashboard } from "@/lib/queries/today";
import { SessionCard } from "@/components/today/SessionCard";
import { WeekDots } from "@/components/today/WeekDots";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SessionTypeBadge } from "@/components/ui/Badge";
import { formatDateAu, formatDistanceKm, formatDuration, daysBetween, formatPace } from "@/lib/units";

function greeting(hour: number) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function TodayPage() {
  const userId = await requireUserId();
  const { timezone, today, program, todaySessions, nextSessions, weekSessions } = await getTodayDashboard(userId);

  const hour = new Date().toLocaleString("en-US", { timeZone: timezone, hour: "numeric", hour12: false });

  if (!program) {
    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="text-sm text-text-muted">{formatDateAu(today)}</p>
          <h1 className="text-2xl font-semibold">{greeting(Number(hour))}</h1>
        </header>
        <EmptyState
          title="No active program yet"
          description="Create a program or start from the Melbourne Half Marathon template to see today's session here."
          action={<Button href="/programs/new">Create a program</Button>}
        />
      </div>
    );
  }

  const relevantIds = [...todaySessions, ...nextSessions].map((s) => s.id);
  const logsForSessions = relevantIds.length
    ? await db.query.workoutLogs.findMany({ where: inArray(schema.workoutLogs.plannedSessionId, relevantIds) })
    : [];
  const logIdBySessionId = new Map(logsForSessions.map((l) => [l.plannedSessionId as string, l.id]));

  const daysToEvent = program.eventGoal?.eventDate ? daysBetween(today, program.eventGoal.eventDate) : null;
  const goalText = program.eventGoal
    ? [
        program.eventGoal.goalTimeSeconds ? `Sub ${formatDuration(program.eventGoal.goalTimeSeconds)}` : null,
        program.eventGoal.goalPaceSecondsPerKm ? `${formatPace(program.eventGoal.goalPaceSecondsPerKm)} avg` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : program.notes;

  const actionableToday = todaySessions.filter((s) => s.sessionType !== "rest");
  const restToday = todaySessions.find((s) => s.sessionType === "rest");

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-text-muted">{formatDateAu(today)}</p>
        <h1 className="text-2xl font-semibold">{greeting(Number(hour))}</h1>
      </header>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-text-muted">Active program</p>
          <p className="font-medium">{program.name}</p>
        </div>
        {daysToEvent != null ? (
          <div className="text-right">
            <p className="text-2xl font-semibold tabular-nums text-accent">{daysToEvent}</p>
            <p className="text-xs text-text-muted">days to {program.eventGoal?.name}</p>
          </div>
        ) : null}
      </Card>

      {goalText ? <p className="-mt-2 text-sm text-text-muted">Goal: {goalText}</p> : null}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Today&apos;s session</h2>
        {actionableToday.length > 0 ? (
          <div className="flex flex-col gap-3">
            {actionableToday.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                highlight
                workoutLogId={logIdBySessionId.get(session.id)}
              />
            ))}
          </div>
        ) : restToday ? (
          <Card className="text-center">
            <p className="text-lg font-medium">Rest day</p>
            <p className="mt-1 text-sm text-text-muted">{restToday.notes ?? "No session scheduled — recover well."}</p>
          </Card>
        ) : (
          <EmptyState
            title="No session scheduled today"
            description="Enjoy the rest, or log an unplanned workout if you moved anyway."
            action={
              <Button href="/log" variant="secondary">
                Log unplanned workout
              </Button>
            }
          />
        )}
      </section>

      <WeekDots weekSessions={weekSessions} today={today} />

      {nextSessions.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Coming up</h2>
          <div className="flex flex-col gap-2">
            {nextSessions.map((session) => (
              <Link
                key={session.id}
                href="/plan"
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised px-4 py-3 transition-standard hover:border-text-muted"
              >
                <div>
                  <p className="text-sm text-text-muted">{formatDateAu(session.scheduledDate)}</p>
                  <p className="font-medium">{session.title}</p>
                </div>
                <div className="flex items-center gap-2">
                  <SessionTypeBadge type={session.sessionType} subtype={session.runSubtype} />
                  {session.plannedDistanceMeters ? (
                    <span className="text-sm font-medium tabular-nums text-text-muted">
                      {formatDistanceKm(session.plannedDistanceMeters)}
                    </span>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
