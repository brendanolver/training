import Link from "next/link";
import { SessionTypeBadge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CheckIcon, SkipIcon, RescheduleIcon } from "@/components/ui/icons";
import { formatDistanceKm, formatDuration, formatPaceRange, formatPace, calculatePaceSecondsPerKm } from "@/lib/units";
import { completeSessionAction, skipSessionAction, rescheduleSessionAction } from "@/lib/actions/sessions";

const STEP_TYPE_LABEL: Record<string, string> = {
  warmup: "Warm-up",
  work: "Work",
  recovery: "Recovery",
  cooldown: "Cool-down",
  repeat: "Repeat",
};

interface Step {
  id: string;
  stepOrder: number;
  stepType: string;
  distanceMeters: number | null;
  durationSeconds: number | null;
  targetPaceMinSecondsPerKm: number | null;
  targetPaceMaxSecondsPerKm: number | null;
  targetEffort: string | null;
  repeatCount: number | null;
  notes: string | null;
}

interface WorkoutLogForCard {
  id: string;
  distanceMeters: number | null;
  durationSeconds: number | null;
  avgHeartRateBpm: number | null;
  maxHeartRateBpm: number | null;
  rpe: string | number | null;
  notes: string | null;
  hasPain: boolean;
  painNotes: string | null;
}

interface SessionForCard {
  id: string;
  title: string;
  sessionType: string;
  runSubtype: string | null;
  status: string;
  isOptional: boolean;
  scheduledDate: string;
  plannedDistanceMeters: number | null;
  plannedDurationSeconds: number | null;
  targetPaceMinSecondsPerKm: number | null;
  targetPaceMaxSecondsPerKm: number | null;
  outdoorInstructions: string | null;
  treadmillInstructions: string | null;
  notes: string | null;
  skipReason?: string | null;
  steps?: Step[];
}

function StepRow({ step }: { step: Step }) {
  const bits: string[] = [];
  if (step.distanceMeters) bits.push(formatDistanceKm(step.distanceMeters));
  if (step.durationSeconds) bits.push(formatDuration(step.durationSeconds));
  if (step.repeatCount) bits.push(`× ${step.repeatCount}`);
  const pace = formatPaceRange(step.targetPaceMinSecondsPerKm, step.targetPaceMaxSecondsPerKm);

  return (
    <li className="flex items-start justify-between gap-3 py-2 text-sm">
      <div>
        <span className="font-medium text-text">{STEP_TYPE_LABEL[step.stepType] ?? step.stepType}</span>
        {bits.length ? <span className="text-text-muted"> · {bits.join(" ")}</span> : null}
        {step.notes ? <p className="mt-0.5 text-text-muted">{step.notes}</p> : null}
      </div>
      {pace !== "—" ? <span className="shrink-0 font-mono text-accent">{pace}</span> : null}
    </li>
  );
}

function ActualBlock({ log }: { log: WorkoutLogForCard }) {
  const pace = calculatePaceSecondsPerKm(log.durationSeconds, log.distanceMeters);
  return (
    <div className="rounded-xl border border-border bg-surface-inset p-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">Actual</p>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        {log.distanceMeters ? (
          <span className="text-xl font-semibold tabular-nums">{formatDistanceKm(log.distanceMeters)}</span>
        ) : null}
        {log.durationSeconds ? (
          <span className="text-xl font-semibold tabular-nums">{formatDuration(log.durationSeconds)}</span>
        ) : null}
        {pace ? (
          <span className="text-sm text-text-muted">
            <span className="font-mono text-accent">{formatPace(pace)}</span>
          </span>
        ) : null}
      </div>
      {log.avgHeartRateBpm || log.rpe != null ? (
        <p className="mt-1.5 text-sm text-text-muted">
          {log.avgHeartRateBpm ? `${log.avgHeartRateBpm} bpm avg HR` : null}
          {log.avgHeartRateBpm && log.rpe != null ? " · " : null}
          {log.rpe != null ? `RPE ${log.rpe}/10` : null}
        </p>
      ) : null}
      {log.notes ? <p className="mt-1.5 text-sm text-text-muted italic">{log.notes}</p> : null}
      {log.hasPain ? (
        <p className="mt-1.5 text-sm text-danger">Pain noted{log.painNotes ? `: ${log.painNotes}` : ""}</p>
      ) : null}
    </div>
  );
}

export function SessionCard({
  session,
  highlight = false,
  workoutLog,
}: {
  session: SessionForCard;
  highlight?: boolean;
  workoutLog?: WorkoutLogForCard;
}) {
  const pace = formatPaceRange(session.targetPaceMinSecondsPerKm, session.targetPaceMaxSecondsPerKm);
  const isActionable = session.status === "planned" || session.status === "rescheduled";

  return (
    <div
      className={`rounded-2xl border p-5 ${
        highlight ? "border-accent/40 bg-surface-raised shadow-[0_0_0_1px_rgba(77,124,15,0.08)]" : "border-border bg-surface-raised"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SessionTypeBadge type={session.sessionType} subtype={session.runSubtype} />
        <StatusBadge status={session.status} />
        {session.isOptional ? <span className="text-xs text-text-muted">Optional</span> : null}
      </div>

      <h3 className="text-lg font-semibold text-text">{session.title}</h3>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        {session.plannedDistanceMeters ? (
          <div>
            <span className="text-2xl font-semibold tabular-nums">{formatDistanceKm(session.plannedDistanceMeters)}</span>
          </div>
        ) : null}
        {session.plannedDurationSeconds ? (
          <div>
            <span className="text-2xl font-semibold tabular-nums">{formatDuration(session.plannedDurationSeconds)}</span>
          </div>
        ) : null}
        {pace !== "—" ? (
          <div className="text-sm text-text-muted">
            Target <span className="font-mono text-accent">{pace}</span>
          </div>
        ) : null}
      </div>

      {session.outdoorInstructions ? (
        <p className="mt-3 text-sm text-text-muted">
          <span className="font-medium text-text">Outdoor:</span> {session.outdoorInstructions}
        </p>
      ) : null}
      {session.treadmillInstructions ? (
        <p className="mt-1.5 text-sm text-text-muted">
          <span className="font-medium text-text">Treadmill:</span> {session.treadmillInstructions}
        </p>
      ) : null}
      {session.notes ? <p className="mt-1.5 text-sm text-text-muted italic">{session.notes}</p> : null}

      {session.steps && session.steps.length > 0 ? (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {session.steps.map((step) => (
            <StepRow key={step.id} step={step} />
          ))}
        </ul>
      ) : null}

      {isActionable ? (
        <div className="mt-5 flex flex-col gap-2">
          <Button href={`/log?sessionId=${session.id}`} size="lg" fullWidth>
            Log session
          </Button>
          <div className="grid grid-cols-3 gap-2">
            <form action={completeSessionAction.bind(null, session.id)}>
              <Button type="submit" variant="secondary" size="md" fullWidth>
                <CheckIcon width={18} height={18} />
                Complete
              </Button>
            </form>
            <details className="group relative col-span-1">
              <summary className="flex h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-inset text-sm font-medium text-text transition-standard hover:border-text-muted [&::-webkit-details-marker]:hidden">
                <SkipIcon width={18} height={18} />
                Skip
              </summary>
              <form action={skipSessionAction} className="absolute left-1/2 top-full z-10 mt-2 w-64 -translate-x-1/2 rounded-xl border border-border bg-surface-raised p-3 shadow-xl">
                <input type="hidden" name="plannedSessionId" value={session.id} />
                <label htmlFor={`skip-reason-${session.id}`} className="mb-1 block text-xs font-medium text-text-muted">
                  Reason (optional)
                </label>
                <textarea
                  id={`skip-reason-${session.id}`}
                  name="reason"
                  rows={2}
                  className="mb-2 w-full rounded-lg border border-border bg-surface-inset px-2 py-1.5 text-sm"
                  placeholder="e.g. sore knee"
                />
                <Button type="submit" size="md" fullWidth variant="danger">
                  Confirm skip
                </Button>
              </form>
            </details>
            <details className="group relative col-span-1">
              <summary className="flex h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-inset text-sm font-medium text-text transition-standard hover:border-text-muted [&::-webkit-details-marker]:hidden">
                <RescheduleIcon width={18} height={18} />
                Move
              </summary>
              <form action={rescheduleSessionAction} className="absolute right-0 top-full z-10 mt-2 w-64 rounded-xl border border-border bg-surface-raised p-3 shadow-xl">
                <input type="hidden" name="plannedSessionId" value={session.id} />
                <label htmlFor={`reschedule-date-${session.id}`} className="mb-1 block text-xs font-medium text-text-muted">
                  New date
                </label>
                <input
                  id={`reschedule-date-${session.id}`}
                  name="newDate"
                  type="date"
                  required
                  className="mb-2 w-full rounded-lg border border-border bg-surface-inset px-2 py-1.5 text-sm"
                />
                <Button type="submit" size="md" fullWidth>
                  Confirm move
                </Button>
              </form>
            </details>
          </div>
        </div>
      ) : session.status === "completed" ? (
        <div className="mt-5 flex flex-col gap-3">
          {workoutLog ? <ActualBlock log={workoutLog} /> : null}
          <Link
            href={workoutLog ? `/log?logId=${workoutLog.id}` : `/log?sessionId=${session.id}`}
            className="text-sm font-medium text-accent hover:underline"
          >
            {workoutLog ? "View / edit logged workout →" : "Add workout details →"}
          </Link>
        </div>
      ) : session.status === "skipped" ? (
        <div className="mt-5 flex items-center justify-between gap-3">
          {session.skipReason ? <p className="text-sm text-text-muted">Reason: {session.skipReason}</p> : <span />}
          <form action={completeSessionAction.bind(null, session.id)}>
            <Button type="submit" variant="ghost" size="md">
              Mark done instead
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
