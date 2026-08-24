"use client";

import { useActionState, useMemo, useState } from "react";
import { submitWorkoutLog, deleteWorkoutLog, type LogFormState } from "./actions";
import { TextField, SelectField, TextAreaField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { calculatePaceSecondsPerKm, formatPace } from "@/lib/units";

type SessionType = "run" | "cycle" | "strength" | "swim" | "walk" | "mobility" | "rest" | "other";

interface ExistingLog {
  id: string;
  workoutType: SessionType;
  runSubtype: string | null;
  performedAt: Date;
  location: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  avgHeartRateBpm: number | null;
  maxHeartRateBpm: number | null;
  rpe: string | null;
  treadmillInclinePercent: string | null;
  elevationGainMeters: number | null;
  notes: string | null;
  hasPain: boolean;
  painNotes: string | null;
}

interface LinkedSession {
  id: string;
  sessionType: SessionType;
}

function localDateTimeDefaults(date?: Date) {
  const d = date ?? new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function formatDurationInput(seconds: number | null) {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const initialState: LogFormState = {};

export function LogWorkoutForm({
  existingLog,
  plannedSession,
}: {
  existingLog?: ExistingLog;
  plannedSession?: LinkedSession;
}) {
  const [state, formAction, pending] = useActionState(submitWorkoutLog, initialState);
  const [workoutType, setWorkoutType] = useState<SessionType>(
    existingLog?.workoutType ?? plannedSession?.sessionType ?? "run",
  );
  const [location, setLocation] = useState(existingLog?.location ?? "outdoor");
  const [hasPain, setHasPain] = useState(existingLog?.hasPain ?? false);
  const [distanceKm, setDistanceKm] = useState(
    existingLog?.distanceMeters ? String(existingLog.distanceMeters / 1000) : "",
  );
  const [durationText, setDurationText] = useState(formatDurationInput(existingLog?.durationSeconds ?? null));

  const { date, time } = localDateTimeDefaults(existingLog?.performedAt);

  const livePace = useMemo(() => {
    const km = Number(distanceKm);
    const parts = durationText.split(":").map(Number);
    const seconds = parts.length === 2 ? parts[0] * 60 + parts[1] : NaN;
    if (!km || Number.isNaN(seconds) || km <= 0) return null;
    return calculatePaceSecondsPerKm(seconds, km * 1000);
  }, [distanceKm, durationText]);

  const isRun = workoutType === "run";
  const isCycle = workoutType === "cycle";
  const isStrength = workoutType === "strength";

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {existingLog ? <input type="hidden" name="logId" value={existingLog.id} /> : null}
      {plannedSession ? <input type="hidden" name="plannedSessionId" value={plannedSession.id} /> : null}

      <SelectField
        label="Type"
        name="workoutType"
        defaultValue={workoutType}
        onChange={(e) => setWorkoutType(e.target.value as SessionType)}
      >
        <option value="run">Run</option>
        <option value="cycle">Cycle</option>
        <option value="strength">Strength</option>
        <option value="swim">Swim</option>
        <option value="walk">Walk</option>
        <option value="mobility">Mobility</option>
        <option value="other">Other</option>
      </SelectField>

      {isRun ? (
        <SelectField label="Run type" name="runSubtype" defaultValue={existingLog?.runSubtype ?? ""}>
          <option value="">—</option>
          <option value="easy">Easy</option>
          <option value="recovery">Recovery</option>
          <option value="long">Long</option>
          <option value="steady">Steady</option>
          <option value="tempo">Tempo</option>
          <option value="intervals">Intervals</option>
          <option value="goal_pace">Goal pace</option>
          <option value="race">Race</option>
          <option value="other">Other</option>
        </SelectField>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <TextField label="Date" name="performedAtDate" type="date" defaultValue={date} required />
        <TextField label="Time" name="performedAtTime" type="time" defaultValue={time} required />
      </div>

      {isRun ? (
        <SelectField
          label="Location"
          name="location"
          defaultValue={location}
          onChange={(e) => setLocation(e.target.value)}
        >
          <option value="outdoor">Outdoor</option>
          <option value="treadmill">Treadmill</option>
        </SelectField>
      ) : isCycle ? (
        <SelectField label="Location" name="location" defaultValue={existingLog?.location ?? "class"}>
          <option value="class">Class</option>
          <option value="outdoor">Outdoor</option>
          <option value="indoor">Indoor (other)</option>
        </SelectField>
      ) : null}

      {!isStrength ? (
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={isCycle ? "Distance (km, optional)" : "Distance (km)"}
            name="distanceKm"
            inputMode="decimal"
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value)}
            placeholder="5.0"
            required={isRun}
          />
          <TextField
            label="Duration (mm:ss)"
            name="durationText"
            inputMode="numeric"
            value={durationText}
            onChange={(e) => setDurationText(e.target.value)}
            placeholder="32:27"
            required
          />
        </div>
      ) : (
        <TextField label="Duration (mm:ss)" name="durationText" inputMode="numeric" placeholder="40:00" required defaultValue={formatDurationInput(existingLog?.durationSeconds ?? null)} />
      )}

      {livePace ? (
        <p className="-mt-2 text-sm text-text-muted">
          Average pace: <span className="font-medium text-accent">{formatPace(livePace)}</span> (calculated)
        </p>
      ) : null}

      {isRun && location === "treadmill" ? (
        <TextField
          label="Treadmill incline %"
          name="treadmillInclinePercent"
          inputMode="decimal"
          defaultValue={existingLog?.treadmillInclinePercent ?? "1.0"}
        />
      ) : null}

      {!isStrength ? (
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Avg heart rate (optional)"
            name="avgHeartRateBpm"
            inputMode="numeric"
            defaultValue={existingLog?.avgHeartRateBpm ?? ""}
            placeholder="bpm"
          />
          <TextField
            label="Max heart rate (optional)"
            name="maxHeartRateBpm"
            inputMode="numeric"
            defaultValue={existingLog?.maxHeartRateBpm ?? ""}
            placeholder="bpm"
          />
        </div>
      ) : null}

      {isRun ? (
        <TextField
          label="Elevation gain, m (optional)"
          name="elevationGainMeters"
          inputMode="numeric"
          defaultValue={existingLog?.elevationGainMeters ?? ""}
        />
      ) : null}

      <div>
        <label htmlFor="rpe" className="mb-1.5 block text-sm font-medium text-text">
          Effort / RPE (1–10)
        </label>
        <input
          id="rpe"
          name="rpe"
          type="range"
          min={1}
          max={10}
          step={0.5}
          defaultValue={existingLog?.rpe ?? "6"}
          className="w-full accent-[var(--accent)]"
        />
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-inset px-3.5 py-3">
        <input
          type="checkbox"
          name="hasPain"
          checked={hasPain}
          onChange={(e) => setHasPain(e.target.checked)}
          className="h-5 w-5 accent-[var(--danger)]"
        />
        <span className="text-sm font-medium">Pain or unusual discomfort</span>
      </label>

      {hasPain ? <TextAreaField label="Pain notes" name="painNotes" defaultValue={existingLog?.painNotes ?? ""} rows={2} /> : null}

      <TextAreaField label="Notes (optional)" name="notes" defaultValue={existingLog?.notes ?? ""} rows={3} />

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Saving…" : existingLog ? "Save changes" : "Save workout"}
      </Button>

      {existingLog ? (
        <Button
          type="button"
          variant="danger"
          size="lg"
          fullWidth
          onClick={() => {
            if (confirm("Delete this workout log? This cannot be undone.")) {
              deleteWorkoutLog(existingLog.id);
            }
          }}
        >
          Delete workout
        </Button>
      ) : null}
    </form>
  );
}
