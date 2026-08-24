import { updatePreferencesAction } from "@/lib/actions/settings";
import { TextField, SelectField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

const DAY_OPTIONS = [
  { value: "1", label: "Mon" },
  { value: "2", label: "Tue" },
  { value: "3", label: "Wed" },
  { value: "4", label: "Thu" },
  { value: "5", label: "Fri" },
  { value: "6", label: "Sat" },
  { value: "0", label: "Sun" },
];

interface Preferences {
  timezone: string;
  distanceUnit: string;
  paceFormat: string;
  defaultTreadmillInclinePercent: string;
  preferredTrainingDays: number[];
  preferredRestDays: number[];
  availableEquipment: string[];
}

function DayChips({ name, selected }: { name: string; selected: number[] }) {
  const set = new Set(selected.map(String));
  return (
    <div className="flex flex-wrap gap-2">
      {DAY_OPTIONS.map((d) => (
        <label key={d.value} className="cursor-pointer">
          <input type="checkbox" name={name} value={d.value} defaultChecked={set.has(d.value)} className="peer sr-only" />
          <span className="inline-flex h-10 min-w-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-text-muted transition-standard peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent">
            {d.label}
          </span>
        </label>
      ))}
    </div>
  );
}

export function PreferencesForm({ preferences }: { preferences: Preferences }) {
  return (
    <form action={updatePreferencesAction} className="flex flex-col gap-4">
      <TextField label="Time zone" name="timezone" defaultValue={preferences.timezone} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Distance unit" name="distanceUnit" defaultValue={preferences.distanceUnit}>
          <option value="km">Kilometres</option>
          <option value="mi">Miles</option>
        </SelectField>
        <SelectField label="Pace format" name="paceFormat" defaultValue={preferences.paceFormat}>
          <option value="min_per_km">min/km</option>
          <option value="min_per_mi">min/mi</option>
        </SelectField>
      </div>
      <TextField
        label="Default treadmill incline (%)"
        name="defaultTreadmillInclinePercent"
        defaultValue={preferences.defaultTreadmillInclinePercent}
        inputMode="decimal"
      />
      <div>
        <p className="mb-1.5 text-sm font-medium">Preferred training days</p>
        <DayChips name="preferredTrainingDays" selected={preferences.preferredTrainingDays} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">Preferred rest days</p>
        <DayChips name="preferredRestDays" selected={preferences.preferredRestDays} />
      </div>
      <TextField
        label="Available equipment (comma-separated)"
        name="availableEquipment"
        defaultValue={preferences.availableEquipment.join(", ")}
      />
      <Button type="submit">Save preferences</Button>
    </form>
  );
}
