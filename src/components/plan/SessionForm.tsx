import { upsertSessionAction } from "@/lib/actions/sessions";
import { TextField, SelectField, TextAreaField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

interface ExistingSession {
  id: string;
  title: string;
  sessionType: string;
  runSubtype: string | null;
  scheduledDate: string;
  isOptional: boolean;
  plannedDistanceMeters: number | null;
  plannedDurationSeconds: number | null;
  notes: string | null;
}

function formatDurationInput(seconds: number | null) {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function SessionForm({
  programId,
  defaultDate,
  existing,
}: {
  programId: string;
  defaultDate: string;
  existing?: ExistingSession;
}) {
  return (
    <form action={upsertSessionAction} className="flex flex-col gap-4">
      <input type="hidden" name="programId" value={programId} />
      {existing ? <input type="hidden" name="id" value={existing.id} /> : null}

      <TextField label="Title" name="title" required defaultValue={existing?.title} placeholder="e.g. Easy run" />

      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Type" name="sessionType" defaultValue={existing?.sessionType ?? "run"}>
          <option value="run">Run</option>
          <option value="cycle">Cycle</option>
          <option value="strength">Strength</option>
          <option value="swim">Swim</option>
          <option value="walk">Walk</option>
          <option value="mobility">Mobility</option>
          <option value="rest">Rest</option>
          <option value="other">Other</option>
        </SelectField>
        <SelectField label="Run type" name="runSubtype" defaultValue={existing?.runSubtype ?? ""}>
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
      </div>

      <TextField label="Date" name="scheduledDate" type="date" required defaultValue={existing?.scheduledDate ?? defaultDate} />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Distance (km, optional)"
          name="plannedDistanceKm"
          inputMode="decimal"
          defaultValue={existing?.plannedDistanceMeters ? existing.plannedDistanceMeters / 1000 : ""}
        />
        <TextField
          label="Duration (mm:ss, optional)"
          name="plannedDurationText"
          inputMode="numeric"
          defaultValue={formatDurationInput(existing?.plannedDurationSeconds ?? null)}
        />
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-inset px-3.5 py-3">
        <input type="checkbox" name="isOptional" defaultChecked={existing?.isOptional} className="h-5 w-5 accent-[var(--accent)]" />
        <span className="text-sm font-medium">Optional session</span>
      </label>

      <TextAreaField label="Notes (optional)" name="notes" rows={3} defaultValue={existing?.notes ?? ""} />

      <Button type="submit" size="lg" fullWidth>
        {existing ? "Save changes" : "Add session"}
      </Button>
    </form>
  );
}
