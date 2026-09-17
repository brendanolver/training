import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "../src/db";
import * as schema from "../src/db/schema";
import { MELBOURNE_HALF_TEMPLATE_SESSIONS } from "../src/db/seed-data/melbourne-half-template";
import type { SeedSession, SeedStep } from "../src/db/seed-data/types";

/**
 * Applies the 18 Sep – 10 Oct 2026 return-to-training schedule revision to the
 * owner's existing "Melbourne Half Marathon 2026" program, and separately syncs
 * the reusable system template so fresh databases seed the same revision.
 *
 * Safety model:
 *  - The program is matched by owner + program name + linked event (name/date),
 *    never a hardcoded row id.
 *  - Only `planned_sessions` rows with status = 'planned' are ever written.
 *    Anything completed/skipped/rescheduled is reported but left untouched —
 *    this is a structural guarantee, not just convention, since the update
 *    loop skips the write entirely for any row that isn't still 'planned'.
 *  - Nothing outside dayOffset 32–54 (18 Sep – 10 Oct) is touched. Race day
 *    (dayOffset 55, 11 Oct) is intentionally excluded — it isn't changing.
 *  - Idempotent: a session whose fields already match the revision is left
 *    alone (no redundant UPDATE, no duplicate plan_adjustments row) so running
 *    this twice is a no-op the second time.
 *  - Defaults to a dry run that only prints the before/after diff. Nothing is
 *    written until you pass --apply.
 *
 * Usage:
 *   npx tsx scripts/update-melbourne-schedule.ts             # dry run (default)
 *   npx tsx scripts/update-melbourne-schedule.ts --apply      # writes changes
 *
 * Reads DATABASE_URL and ADMIN_EMAIL from the environment, same as the other
 * scripts in this folder. To run against Railway, set DATABASE_URL to the
 * Postgres service's public connection string for the duration of this
 * command only — see README.md "Applying the September 2026 schedule
 * revision" for the backup steps to run first.
 */

const PROGRAM_NAME = "Melbourne Half Marathon 2026";
const EVENT_NAME = "Nike Melbourne Half Marathon";
const EVENT_DATE = "2026-10-11";
const MELBOURNE_TEMPLATE_NAME = "Melbourne Half Marathon (8-Week)";
const REVISION_CUTOFF_DAY_OFFSET = 32; // 18 Sep 2026 — the earliest day this script will ever write

const APPLY = process.argv.includes("--apply");

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type SessionFieldSet = {
  title: string;
  sessionType: string;
  runSubtype: string | null;
  isOptional: boolean;
  plannedDistanceMeters: number | null;
  plannedDurationSeconds: number | null;
  targetPaceMinSecondsPerKm: number | null;
  targetPaceMaxSecondsPerKm: number | null;
  outdoorInstructions: string | null;
  treadmillInstructions: string | null;
  notes: string | null;
};

function toFieldSet(s: SeedSession): SessionFieldSet {
  return {
    title: s.title,
    sessionType: s.sessionType,
    runSubtype: s.runSubtype ?? null,
    isOptional: s.isOptional ?? false,
    plannedDistanceMeters: s.plannedDistanceMeters ?? null,
    plannedDurationSeconds: s.plannedDurationSeconds ?? null,
    targetPaceMinSecondsPerKm: s.targetPaceMinSecondsPerKm ?? null,
    targetPaceMaxSecondsPerKm: s.targetPaceMaxSecondsPerKm ?? null,
    outdoorInstructions: s.outdoorInstructions ?? null,
    treadmillInstructions: s.treadmillInstructions ?? null,
    notes: s.notes ?? null,
  };
}

function diffFields(existing: SessionFieldSet, revised: SessionFieldSet): string[] {
  const changes: string[] = [];
  for (const key of Object.keys(revised) as (keyof SessionFieldSet)[]) {
    if (existing[key] !== revised[key]) {
      changes.push(`  ${key}: ${JSON.stringify(existing[key])} -> ${JSON.stringify(revised[key])}`);
    }
  }
  return changes;
}

function stepsEqual(existing: SeedStep[], revised: SeedStep[]): boolean {
  if (existing.length !== revised.length) return false;
  return existing.every((e, i) => {
    const r = revised[i];
    return (
      e.stepType === r.stepType &&
      (e.distanceMeters ?? null) === (r.distanceMeters ?? null) &&
      (e.durationSeconds ?? null) === (r.durationSeconds ?? null) &&
      (e.targetPaceMinSecondsPerKm ?? null) === (r.targetPaceMinSecondsPerKm ?? null) &&
      (e.targetPaceMaxSecondsPerKm ?? null) === (r.targetPaceMaxSecondsPerKm ?? null) &&
      (e.targetEffort ?? null) === (r.targetEffort ?? null) &&
      (e.repeatCount ?? null) === (r.repeatCount ?? null) &&
      (e.notes ?? null) === (r.notes ?? null)
    );
  });
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) throw new Error("ADMIN_EMAIL must be set to know which user's program to update.");

  console.log(`Mode: ${APPLY ? "APPLY (will write changes)" : "DRY RUN (no changes will be written)"}`);
  console.log(`Database: ${process.env.DATABASE_URL ?? "pglite://./.data/local.db (local fallback)"}`);
  console.log("");

  const owner = await db.query.user.findFirst({ where: eq(schema.user.email, adminEmail) });
  if (!owner) throw new Error(`No user found for ${adminEmail}.`);

  // --- Match the program by owner + name + linked event, never a hardcoded id ---
  const program = await db.query.trainingPrograms.findFirst({
    where: and(eq(schema.trainingPrograms.userId, owner.id), eq(schema.trainingPrograms.name, PROGRAM_NAME)),
    with: { eventGoal: true },
  });
  if (!program) {
    throw new Error(`No program named "${PROGRAM_NAME}" found for ${adminEmail}. Nothing to update.`);
  }
  if (program.eventGoal?.name !== EVENT_NAME || program.eventGoal?.eventDate !== EVENT_DATE) {
    throw new Error(
      `Found a program named "${PROGRAM_NAME}" but its linked event doesn't match ` +
        `(expected "${EVENT_NAME}" on ${EVENT_DATE}, found "${program.eventGoal?.name}" on ${program.eventGoal?.eventDate}). ` +
        `Refusing to guess — stopping without changes.`,
    );
  }
  console.log(`Matched program: ${program.name} (${program.id}), status=${program.status}, progressStatus=${program.progressStatus}`);
  console.log("");

  // --- Read-only verification of the illness period (never written to by this script) ---
  console.log("--- Verifying 12–17 Sep history (read-only, not modified by this script) ---");
  const historyDates = ["2026-09-12", "2026-09-13", "2026-09-14", "2026-09-15", "2026-09-16", "2026-09-17"];
  for (const date of historyDates) {
    const session = await db.query.plannedSessions.findFirst({
      where: and(eq(schema.plannedSessions.programId, program.id), eq(schema.plannedSessions.scheduledDate, date)),
      with: { workoutLogs: true },
    });
    if (!session) {
      console.log(`  ${date}: NO SESSION FOUND — inconsistency, expected one to exist`);
      continue;
    }
    const logSummary = session.workoutLogs.length
      ? ` — ${session.workoutLogs.length} workout log(s): ${session.workoutLogs
          .map((l) => `${l.distanceMeters ? `${l.distanceMeters / 1000}km` : l.workoutType}${l.rpe ? ` RPE ${l.rpe}` : ""}`)
          .join(", ")}`
      : "";
    const expectSkipped = date !== "2026-09-17";
    const flag = expectSkipped
      ? session.status === "skipped"
        ? ""
        : `  ⚠ expected 'skipped', found '${session.status}'`
      : session.status === "completed"
        ? ""
        : `  ⚠ expected 'completed', found '${session.status}'`;
    console.log(`  ${date}: ${session.title} — status=${session.status}${session.skipReason ? ` (${session.skipReason})` : ""}${logSummary}${flag}`);
  }
  console.log("");

  // --- Build the revision diff for planned_sessions ---
  const revisedSessions = MELBOURNE_HALF_TEMPLATE_SESSIONS.filter((s) => s.dayOffset >= REVISION_CUTOFF_DAY_OFFSET);

  type PlanEntry = {
    date: string;
    label: string;
    action: "update" | "unchanged" | "skip-not-planned" | "missing";
    changes: string[];
    plannedSessionId?: string;
    revised: SeedSession;
  };
  const planEntries: PlanEntry[] = [];

  for (const revised of revisedSessions) {
    const date = addDays(program.startDate, revised.dayOffset);
    const existing = await db.query.plannedSessions.findFirst({
      where: and(eq(schema.plannedSessions.programId, program.id), eq(schema.plannedSessions.scheduledDate, date)),
      with: { steps: { orderBy: (t, { asc }) => asc(t.stepOrder) } },
    });

    if (!existing) {
      planEntries.push({ date, label: revised.title, action: "missing", changes: [], revised });
      continue;
    }
    if (existing.status !== "planned") {
      planEntries.push({
        date,
        label: `${existing.title} (status: ${existing.status})`,
        action: "skip-not-planned",
        changes: [],
        plannedSessionId: existing.id,
        revised,
      });
      continue;
    }

    const fieldChanges = diffFields(existing as SessionFieldSet, toFieldSet(revised));
    const existingSteps = (existing.steps ?? []) as SeedStep[];
    const revisedSteps = revised.steps ?? [];
    const stepsChanged = !stepsEqual(existingSteps, revisedSteps);
    if (fieldChanges.length === 0 && !stepsChanged) {
      planEntries.push({ date, label: existing.title, action: "unchanged", changes: [], plannedSessionId: existing.id, revised });
    } else {
      const changes = [...fieldChanges];
      if (stepsChanged) changes.push(`  steps: ${existingSteps.length} step(s) -> ${revisedSteps.length} step(s)`);
      planEntries.push({
        date,
        label: `${existing.title} -> ${revised.title}`,
        action: "update",
        changes,
        plannedSessionId: existing.id,
        revised,
      });
    }
  }

  console.log(`--- Program sessions: proposed changes (18 Sep – 10 Oct 2026) ---`);
  for (const entry of planEntries) {
    const tag = { update: "WILL UPDATE", unchanged: "unchanged", "skip-not-planned": "SKIP (not 'planned')", missing: "MISSING" }[
      entry.action
    ];
    console.log(`  ${entry.date} [${tag}] ${entry.label}`);
    for (const c of entry.changes) console.log(c);
  }
  console.log("");

  // --- Build the revision diff for the system template (separate table, no user data risk) ---
  const template = await db.query.planTemplates.findFirst({
    where: and(eq(schema.planTemplates.name, MELBOURNE_TEMPLATE_NAME), eq(schema.planTemplates.isSystem, true)),
  });

  type TemplateEntry = {
    dayOffset: number;
    label: string;
    action: "update" | "unchanged" | "missing";
    changes: string[];
    templateSessionId?: string;
    revised: SeedSession;
  };
  const templateEntries: TemplateEntry[] = [];

  if (!template) {
    console.log(`--- System template "${MELBOURNE_TEMPLATE_NAME}" not found — skipping template sync ---`);
  } else {
    for (const revised of revisedSessions) {
      const existing = await db.query.templateSessions.findFirst({
        where: and(eq(schema.templateSessions.templateId, template.id), eq(schema.templateSessions.dayOffset, revised.dayOffset)),
        with: { steps: { orderBy: (t, { asc }) => asc(t.stepOrder) } },
      });
      if (!existing) {
        templateEntries.push({ dayOffset: revised.dayOffset, label: revised.title, action: "missing", changes: [], revised });
        continue;
      }
      const fieldChanges = diffFields(existing as SessionFieldSet, toFieldSet(revised));
      const existingSteps = (existing.steps ?? []) as SeedStep[];
      const revisedSteps = revised.steps ?? [];
      const stepsChanged = !stepsEqual(existingSteps, revisedSteps);
      if (fieldChanges.length === 0 && !stepsChanged) {
        templateEntries.push({
          dayOffset: revised.dayOffset,
          label: existing.title,
          action: "unchanged",
          changes: [],
          templateSessionId: existing.id,
          revised,
        });
      } else {
        const changes = [...fieldChanges];
        if (stepsChanged) changes.push(`  steps: ${existingSteps.length} step(s) -> ${revisedSteps.length} step(s)`);
        templateEntries.push({
          dayOffset: revised.dayOffset,
          label: `${existing.title} -> ${revised.title}`,
          action: "update",
          changes,
          templateSessionId: existing.id,
          revised,
        });
      }
    }

    console.log(`--- System template sessions: proposed changes ---`);
    for (const entry of templateEntries) {
      const tag = { update: "WILL UPDATE", unchanged: "unchanged", missing: "MISSING" }[entry.action];
      console.log(`  dayOffset ${entry.dayOffset} [${tag}] ${entry.label}`);
      for (const c of entry.changes) console.log(c);
    }
    console.log("");
  }

  // --- Summary ---
  const toUpdate = planEntries.filter((e) => e.action === "update");
  const unchanged = planEntries.filter((e) => e.action === "unchanged");
  const skipped = planEntries.filter((e) => e.action === "skip-not-planned");
  const missing = planEntries.filter((e) => e.action === "missing");
  console.log(
    `Program summary: ${toUpdate.length} to update, ${unchanged.length} already correct, ${skipped.length} skipped (not 'planned' — preserved), ${missing.length} missing.`,
  );
  if (template) {
    const tUpdate = templateEntries.filter((e) => e.action === "update");
    const tUnchanged = templateEntries.filter((e) => e.action === "unchanged");
    const tMissing = templateEntries.filter((e) => e.action === "missing");
    console.log(`Template summary: ${tUpdate.length} to update, ${tUnchanged.length} already correct, ${tMissing.length} missing.`);
  }
  console.log("");

  if (!APPLY) {
    console.log("DRY RUN — no changes were written. Re-run with --apply to commit these changes.");
    return;
  }

  if (toUpdate.length === 0 && templateEntries.filter((e) => e.action === "update").length === 0) {
    console.log("Nothing to apply — already up to date.");
    return;
  }

  await db.transaction(async (txRaw) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tx = txRaw as any;

    for (const entry of toUpdate) {
      const revised = entry.revised;
      await tx
        .update(schema.plannedSessions)
        .set({
          title: revised.title,
          sessionType: revised.sessionType,
          runSubtype: revised.runSubtype ?? null,
          isOptional: revised.isOptional ?? false,
          plannedDistanceMeters: revised.plannedDistanceMeters ?? null,
          plannedDurationSeconds: revised.plannedDurationSeconds ?? null,
          targetPaceMinSecondsPerKm: revised.targetPaceMinSecondsPerKm ?? null,
          targetPaceMaxSecondsPerKm: revised.targetPaceMaxSecondsPerKm ?? null,
          outdoorInstructions: revised.outdoorInstructions ?? null,
          treadmillInstructions: revised.treadmillInstructions ?? null,
          notes: revised.notes ?? null,
        })
        .where(eq(schema.plannedSessions.id, entry.plannedSessionId!));

      await tx.delete(schema.sessionSteps).where(eq(schema.sessionSteps.plannedSessionId, entry.plannedSessionId!));
      if (revised.steps?.length) {
        await tx.insert(schema.sessionSteps).values(
          revised.steps.map((step, index) => ({
            plannedSessionId: entry.plannedSessionId!,
            stepOrder: index,
            stepType: step.stepType,
            distanceMeters: step.distanceMeters,
            durationSeconds: step.durationSeconds,
            targetPaceMinSecondsPerKm: step.targetPaceMinSecondsPerKm,
            targetPaceMaxSecondsPerKm: step.targetPaceMaxSecondsPerKm,
            targetEffort: step.targetEffort,
            repeatCount: step.repeatCount,
            notes: step.notes,
          })),
        );
      }

      await tx.insert(schema.planAdjustments).values({
        plannedSessionId: entry.plannedSessionId!,
        userId: owner.id,
        adjustmentType: "edit",
        reason: "Return-to-training schedule revision after mid-September illness (applied via update-melbourne-schedule script).",
      });
    }

    if (template) {
      for (const entry of templateEntries.filter((e) => e.action === "update")) {
        const revised = entry.revised;
        await tx
          .update(schema.templateSessions)
          .set({
            title: revised.title,
            sessionType: revised.sessionType,
            runSubtype: revised.runSubtype ?? null,
            isOptional: revised.isOptional ?? false,
            plannedDistanceMeters: revised.plannedDistanceMeters ?? null,
            plannedDurationSeconds: revised.plannedDurationSeconds ?? null,
            targetPaceMinSecondsPerKm: revised.targetPaceMinSecondsPerKm ?? null,
            targetPaceMaxSecondsPerKm: revised.targetPaceMaxSecondsPerKm ?? null,
            outdoorInstructions: revised.outdoorInstructions ?? null,
            treadmillInstructions: revised.treadmillInstructions ?? null,
            notes: revised.notes ?? null,
          })
          .where(eq(schema.templateSessions.id, entry.templateSessionId!));

        await tx.delete(schema.templateSessionSteps).where(eq(schema.templateSessionSteps.templateSessionId, entry.templateSessionId!));
        if (revised.steps?.length) {
          await tx.insert(schema.templateSessionSteps).values(
            revised.steps.map((step, index) => ({
              templateSessionId: entry.templateSessionId!,
              stepOrder: index,
              stepType: step.stepType,
              distanceMeters: step.distanceMeters,
              durationSeconds: step.durationSeconds,
              targetPaceMinSecondsPerKm: step.targetPaceMinSecondsPerKm,
              targetPaceMaxSecondsPerKm: step.targetPaceMaxSecondsPerKm,
              targetEffort: step.targetEffort,
              repeatCount: step.repeatCount,
              notes: step.notes,
            })),
          );
        }
      }
    }
  });

  console.log(`APPLIED — updated ${toUpdate.length} program session(s) and ${templateEntries.filter((e) => e.action === "update").length} template session(s).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
