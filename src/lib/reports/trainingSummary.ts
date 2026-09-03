import "server-only";
import {
  formatDateAu,
  formatDateTimeAu,
  formatDistanceKm,
  formatDuration,
  formatPace,
  calculatePaceSecondsPerKm,
  daysBetween,
  dateInTimezone,
  todayInTimezone,
} from "@/lib/units";
import { buildWeeklyRunningChart } from "@/lib/queries/progress";
import { mondayOf, addDaysIso } from "@/lib/queries/plan";
import type { TrainingSummaryData } from "@/lib/queries/report";

type WorkoutLog = TrainingSummaryData["allLogs"][number];
type Session = TrainingSummaryData["sessions"][number];

function mdEscape(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}

function actualCell(log: WorkoutLog | undefined): { amount: string; pace: string } {
  if (!log) return { amount: "—", pace: "—" };
  const pace = calculatePaceSecondsPerKm(log.durationSeconds, log.distanceMeters);
  const bits = [
    log.distanceMeters ? formatDistanceKm(log.distanceMeters) : null,
    log.durationSeconds ? formatDuration(log.durationSeconds) : null,
  ].filter(Boolean);
  return { amount: bits.length ? bits.join(" / ") : "logged", pace: pace ? formatPace(pace) : "—" };
}

function plannedCell(session: Session): { amount: string; pace: string } {
  const bits = [
    session.plannedDistanceMeters ? formatDistanceKm(session.plannedDistanceMeters) : null,
    session.plannedDurationSeconds ? formatDuration(session.plannedDurationSeconds) : null,
  ].filter(Boolean);
  const pace =
    session.targetPaceMinSecondsPerKm || session.targetPaceMaxSecondsPerKm
      ? [
          session.targetPaceMinSecondsPerKm ? formatPace(session.targetPaceMinSecondsPerKm) : null,
          session.targetPaceMaxSecondsPerKm ? formatPace(session.targetPaceMaxSecondsPerKm) : null,
        ]
          .filter(Boolean)
          .join("–")
      : "—";
  return { amount: bits.length ? bits.join(" / ") : "—", pace };
}

/**
 * Builds a single self-contained Markdown report combining goal context, headline
 * progress metrics, and the full planned-vs-actual session history — designed to be
 * pasted straight into an LLM for coaching feedback, so it favours completeness
 * (every metric the app tracks) over the app's own UI density.
 */
export function buildTrainingSummaryMarkdown(data: TrainingSummaryData, timezone: string): string {
  const { program, sessions, allLogs, unplannedLogs } = data;
  const today = todayInTimezone(timezone);
  const lines: string[] = [];

  if (!program) {
    lines.push("# Training Summary", "", "No training program has been created yet.");
    return lines.join("\n");
  }

  const goal = program.eventGoal;
  const daysToEvent = goal?.eventDate ? daysBetween(today, goal.eventDate) : null;

  lines.push(`# ${program.name} — Training Summary`);
  lines.push(`_Generated ${formatDateAu(today)} (${timezone})_`);
  lines.push("");

  // ---------- Goal ----------
  lines.push("## Goal");
  if (goal) {
    const eventLine = [
      goal.eventDate ? `on ${formatDateAu(goal.eventDate)}` : null,
      daysToEvent != null ? `(${daysToEvent} days away)` : null,
    ]
      .filter(Boolean)
      .join(" ");
    lines.push(`- Event: **${goal.name}** ${eventLine}`.trim());
    if (goal.distanceMeters) lines.push(`- Distance: ${formatDistanceKm(goal.distanceMeters)}`);
    if (goal.goalTimeSeconds) lines.push(`- Goal time: sub ${formatDuration(goal.goalTimeSeconds)}`);
    if (goal.goalPaceSecondsPerKm) lines.push(`- Goal pace: ${formatPace(goal.goalPaceSecondsPerKm)} even`);
    if (goal.textGoal) lines.push(`- Goal notes: ${goal.textGoal}`);
  } else if (program.notes) {
    lines.push(`- ${program.notes}`);
  } else {
    lines.push("- No goal set.");
  }
  lines.push(
    `- Program: ${program.status} · progress status **${program.progressStatus.replace("_", " ")}** · ${formatDateAu(program.startDate)} – ${formatDateAu(program.endDate)}`,
  );
  lines.push("");

  // ---------- Snapshot metrics ----------
  const pastNonRest = sessions.filter((s) => s.sessionType !== "rest" && s.scheduledDate <= today);
  const completedCount = pastNonRest.filter((s) => s.status === "completed").length;
  const completionPct = pastNonRest.length ? Math.round((completedCount / pastNonRest.length) * 100) : 0;
  const skippedCount = pastNonRest.filter((s) => s.status === "skipped").length;

  const weekStart = mondayOf(today);
  const weekEnd = addDaysIso(weekStart, 6);
  const weekSessions = sessions.filter((s) => s.scheduledDate >= weekStart && s.scheduledDate <= weekEnd);
  const weekCompleted = weekSessions.filter((s) => s.sessionType !== "rest" && s.status === "completed").length;
  const weekTotal = weekSessions.filter((s) => s.sessionType !== "rest").length;
  const weekPlannedRunMeters = weekSessions
    .filter((s) => s.sessionType === "run")
    .reduce((sum, s) => sum + (s.plannedDistanceMeters ?? 0), 0);
  const weekActualRunMeters = allLogs
    .filter((l) => l.workoutType === "run" && l.distanceMeters)
    .filter((l) => {
      const d = dateInTimezone(l.performedAt, timezone);
      return d >= weekStart && d <= weekEnd;
    })
    .reduce((sum, l) => sum + (l.distanceMeters ?? 0), 0);

  const runLogs = allLogs.filter((l) => l.workoutType === "run" && l.distanceMeters);
  const longestRunMeters = runLogs.reduce((max, l) => Math.max(max, l.distanceMeters ?? 0), 0);
  const totalRunMeters = runLogs.reduce((sum, l) => sum + (l.distanceMeters ?? 0), 0);

  const recentRunsWithPace = [...runLogs].reverse().filter((l) => l.durationSeconds).slice(0, 8);
  const avgPace = recentRunsWithPace.length
    ? recentRunsWithPace.reduce((sum, l) => sum + (calculatePaceSecondsPerKm(l.durationSeconds, l.distanceMeters) ?? 0), 0) /
      recentRunsWithPace.length
    : null;

  const recentLogs = [...allLogs].reverse().slice(0, 10);
  const logsWithRpe = recentLogs.filter((l) => l.rpe != null);
  const avgRpe = logsWithRpe.length ? logsWithRpe.reduce((sum, l) => sum + Number(l.rpe), 0) / logsWithRpe.length : null;
  const logsWithHr = recentLogs.filter((l) => l.avgHeartRateBpm != null);
  const avgHr = logsWithHr.length
    ? Math.round(logsWithHr.reduce((sum, l) => sum + (l.avgHeartRateBpm ?? 0), 0) / logsWithHr.length)
    : null;

  lines.push("## Snapshot");
  lines.push(`- Program completion: ${completionPct}% (${completedCount} of ${pastNonRest.length} sessions completed, ${skippedCount} skipped)`);
  lines.push(`- This week: ${weekCompleted}/${weekTotal} sessions completed, ${formatDistanceKm(weekActualRunMeters)} of ${formatDistanceKm(weekPlannedRunMeters)} planned running distance`);
  lines.push(`- Longest run to date: ${formatDistanceKm(longestRunMeters)}`);
  lines.push(`- Total running distance logged: ${formatDistanceKm(totalRunMeters)}`);
  lines.push(`- Recent avg pace (last ${recentRunsWithPace.length} runs): ${avgPace ? formatPace(avgPace) : "—"}`);
  lines.push(`- Recent avg RPE (last ${logsWithRpe.length} logs): ${avgRpe ? `${avgRpe.toFixed(1)}/10` : "—"}`);
  lines.push(`- Recent avg heart rate (last ${logsWithHr.length} logs): ${avgHr ? `${avgHr} bpm` : "—"}`);
  lines.push("");

  // ---------- Weekly running distance ----------
  const weeklyChart = buildWeeklyRunningChart(program.startDate, program.endDate, sessions, runLogs, timezone);
  if (weeklyChart.length > 0) {
    lines.push("## Weekly running distance — planned vs actual");
    lines.push("| Week starting | Planned | Actual |");
    lines.push("|---|---|---|");
    for (const w of weeklyChart) {
      lines.push(`| ${formatDateAu(w.weekStart)} | ${formatDistanceKm(w.plannedMeters)} | ${formatDistanceKm(w.actualMeters)} |`);
    }
    lines.push("");
  }

  // ---------- Goal-pace / race results ----------
  const goalPaceLogs = allLogs.filter((l) => l.runSubtype === "goal_pace" || l.runSubtype === "race");
  if (goalPaceLogs.length > 0) {
    lines.push("## Goal-pace / race results");
    lines.push("| Date | Distance | Duration | Pace | vs goal pace |");
    lines.push("|---|---|---|---|---|");
    for (const l of goalPaceLogs) {
      const pace = calculatePaceSecondsPerKm(l.durationSeconds, l.distanceMeters);
      const diffSec = pace && goal?.goalPaceSecondsPerKm ? Math.round(pace - goal.goalPaceSecondsPerKm) : null;
      const vsGoal =
        diffSec == null ? "—" : diffSec === 0 ? "on pace" : `${diffSec > 0 ? "+" : ""}${diffSec}s/km`;
      lines.push(
        `| ${formatDateAu(l.performedAt)} | ${formatDistanceKm(l.distanceMeters)} | ${formatDuration(l.durationSeconds)} | ${pace ? formatPace(pace) : "—"} | ${vsGoal} |`,
      );
    }
    lines.push("");
  }

  // ---------- Pain / injury flags ----------
  const painLogs = allLogs.filter((l) => l.hasPain);
  if (painLogs.length > 0) {
    lines.push("## Pain / injury notes flagged during logging");
    for (const l of painLogs) {
      lines.push(`- ${formatDateAu(l.performedAt)}: ${l.painNotes ? mdEscape(l.painNotes) : "(no detail given)"}`);
    }
    lines.push("");
  }

  // ---------- Full session log ----------
  lines.push("## Full session log (planned vs actual)");
  lines.push("| Date | Session | Status | Planned | Target pace | Actual | Actual pace | Avg HR | RPE | Notes |");
  lines.push("|---|---|---|---|---|---|---|---|---|---|");
  for (const s of sessions) {
    const planned = plannedCell(s);
    const log = s.workoutLogs[0];
    const actual = actualCell(log);
    const noteBits = [s.status === "skipped" && s.skipReason ? `Skipped: ${s.skipReason}` : null, log?.notes]
      .filter(Boolean)
      .map((n) => mdEscape(String(n)));
    lines.push(
      `| ${formatDateAu(s.scheduledDate)} | ${mdEscape(s.title)} (${s.sessionType}${s.runSubtype ? `/${s.runSubtype}` : ""}) | ${s.status} | ${planned.amount} | ${planned.pace} | ${actual.amount} | ${actual.pace} | ${log?.avgHeartRateBpm ?? "—"} | ${log?.rpe ?? "—"} | ${noteBits.join("; ") || "—"} |`,
    );
  }
  lines.push("");

  // ---------- Unplanned / extra workouts ----------
  if (unplannedLogs.length > 0) {
    lines.push("## Additional logged workouts (not tied to a planned session)");
    lines.push("| Date | Type | Distance | Duration | Pace | Avg HR | RPE | Notes |");
    lines.push("|---|---|---|---|---|---|---|---|");
    for (const l of unplannedLogs) {
      const pace = calculatePaceSecondsPerKm(l.durationSeconds, l.distanceMeters);
      lines.push(
        `| ${formatDateTimeAu(l.performedAt)} | ${l.workoutType}${l.runSubtype ? `/${l.runSubtype}` : ""} | ${formatDistanceKm(l.distanceMeters)} | ${formatDuration(l.durationSeconds)} | ${pace ? formatPace(pace) : "—"} | ${l.avgHeartRateBpm ?? "—"} | ${l.rpe ?? "—"} | ${l.notes ? mdEscape(l.notes) : "—"} |`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
