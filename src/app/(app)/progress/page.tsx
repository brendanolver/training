import { requireUserId } from "@/lib/session";
import { getPrimaryProgram, getUserTimezone } from "@/lib/queries/today";
import { getProgressData, buildWeeklyRunningChart } from "@/lib/queries/progress";
import {
  todayInTimezone,
  dateInTimezone,
  formatDateAu,
  formatDistanceKm,
  formatDuration,
  formatPace,
  daysBetween,
  calculatePaceSecondsPerKm,
} from "@/lib/units";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/progress/StatTile";
import { WeeklyDistanceChart } from "@/components/progress/WeeklyDistanceChart";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { SessionTypeBadge } from "@/components/ui/Badge";
import { ProgressStatusSelect } from "@/components/progress/ProgressStatusSelect";

export default async function ProgressPage() {
  const userId = await requireUserId();
  const timezone = await getUserTimezone(userId);
  const today = todayInTimezone(timezone);
  const program = await getPrimaryProgram(userId);

  if (!program) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Progress</h1>
        <EmptyState
          title="No active program"
          description="Create a program to start tracking progress."
          action={<Button href="/programs/new">Create a program</Button>}
        />
      </div>
    );
  }

  const { weekStart, weekEnd, weekSessions, allSessions, recentLogs, allRunLogs } = await getProgressData(
    userId,
    program.id,
    today,
  );

  const weekCompleted = weekSessions.filter((s) => s.sessionType !== "rest" && s.status === "completed").length;
  const weekTotal = weekSessions.filter((s) => s.sessionType !== "rest").length;
  const weekPlannedRunMeters = weekSessions
    .filter((s) => s.sessionType === "run")
    .reduce((sum, s) => sum + (s.plannedDistanceMeters ?? 0), 0);
  const weekActualRunMeters = allRunLogs
    .filter((l) => {
      const d = dateInTimezone(l.performedAt, timezone);
      return d >= weekStart && d <= weekEnd;
    })
    .reduce((sum, l) => sum + (l.distanceMeters ?? 0), 0);

  const pastNonRestSessions = allSessions.filter((s) => s.sessionType !== "rest" && s.scheduledDate <= today);
  const completedCount = pastNonRestSessions.filter((s) => s.status === "completed").length;
  const completionPct = pastNonRestSessions.length ? Math.round((completedCount / pastNonRestSessions.length) * 100) : 0;

  const longestRunMeters = allRunLogs.reduce((max, l) => Math.max(max, l.distanceMeters ?? 0), 0);

  const recentRunsWithPace = allRunLogs.filter((l) => l.distanceMeters && l.durationSeconds).slice(0, 8);
  const avgPace = recentRunsWithPace.length
    ? recentRunsWithPace.reduce((sum, l) => sum + calculatePaceSecondsPerKm(l.durationSeconds, l.distanceMeters)!, 0) /
      recentRunsWithPace.length
    : null;

  const logsWithRpe = recentLogs.filter((l) => l.rpe != null);
  const avgRpe = logsWithRpe.length ? logsWithRpe.reduce((sum, l) => sum + Number(l.rpe), 0) / logsWithRpe.length : null;

  const logsWithHr = recentLogs.filter((l) => l.avgHeartRateBpm != null);
  const avgHr = logsWithHr.length
    ? Math.round(logsWithHr.reduce((sum, l) => sum + (l.avgHeartRateBpm ?? 0), 0) / logsWithHr.length)
    : null;

  const goalPaceLogs = allRunLogs.filter((l) => l.runSubtype === "goal_pace" || l.runSubtype === "race");

  const daysToEvent = program.eventGoal?.eventDate ? daysBetween(today, program.eventGoal.eventDate) : null;

  const weeklyChart = buildWeeklyRunningChart(program.startDate, program.endDate, allSessions, allRunLogs, timezone);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <h1 className="text-2xl font-semibold">Progress</h1>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-text-muted">{program.name}</p>
            {daysToEvent != null ? <p className="text-sm text-text-muted">{daysToEvent} days to {program.eventGoal?.name}</p> : null}
          </div>
          <ProgressStatusSelect programId={program.id} value={program.progressStatus} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-inset">
            <div className="h-full rounded-full bg-accent" style={{ width: `${completionPct}%` }} />
          </div>
          <span className="text-sm font-medium tabular-nums">{completionPct}%</span>
        </div>
        <p className="mt-1 text-xs text-text-muted">{completedCount} of {pastNonRestSessions.length} sessions completed so far</p>
      </Card>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">This week</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Sessions" value={`${weekCompleted}/${weekTotal}`} sub="completed" />
          <StatTile
            label="Running distance"
            value={formatDistanceKm(weekActualRunMeters)}
            sub={`of ${formatDistanceKm(weekPlannedRunMeters)} planned`}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Recent performance</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Longest run" value={formatDistanceKm(longestRunMeters)} />
          <StatTile label="Recent avg pace" value={avgPace ? formatPace(avgPace) : "—"} />
          <StatTile label="Recent avg RPE" value={avgRpe ? avgRpe.toFixed(1) : "—"} sub="of 10" />
          <StatTile label="Avg heart rate" value={avgHr ? `${avgHr} bpm` : "—"} />
        </div>
      </section>

      {weeklyChart.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Weekly running distance</h2>
          <Card>
            <WeeklyDistanceChart weeks={weeklyChart} />
          </Card>
        </section>
      ) : null}

      {goalPaceLogs.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Goal-pace results</h2>
          <div className="flex flex-col gap-2">
            {goalPaceLogs.map((l) => {
              const pace = calculatePaceSecondsPerKm(l.durationSeconds, l.distanceMeters);
              const onTarget = pace && program.eventGoal?.goalPaceSecondsPerKm ? Math.abs(pace - program.eventGoal.goalPaceSecondsPerKm) <= 5 : null;
              return (
                <Card key={l.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-text-muted">{formatDateAu(l.performedAt)}</p>
                    <p className="font-medium">{formatDistanceKm(l.distanceMeters)} · {formatDuration(l.durationSeconds)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-accent">{pace ? formatPace(pace) : "—"}</p>
                    {onTarget != null ? (
                      <p className="text-xs text-text-muted">{onTarget ? "On goal pace" : "Off goal pace"}</p>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">Recent workouts</h2>
        {recentLogs.length === 0 ? (
          <EmptyState title="No workouts logged yet" action={<Button href="/log">Log a workout</Button>} />
        ) : (
          <div className="flex flex-col gap-2">
            {recentLogs.map((l) => (
              <Card key={l.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-text-muted">{formatDateAu(l.performedAt)}</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <SessionTypeBadge type={l.workoutType} subtype={l.runSubtype} />
                  </div>
                </div>
                <div className="text-right text-sm">
                  {l.distanceMeters ? <p className="font-medium tabular-nums">{formatDistanceKm(l.distanceMeters)}</p> : null}
                  {l.durationSeconds ? <p className="text-text-muted tabular-nums">{formatDuration(l.durationSeconds)}</p> : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
