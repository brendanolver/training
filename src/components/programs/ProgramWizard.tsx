"use client";

import { useState, useTransition } from "react";
import { createProgramAction } from "@/lib/actions/programs";
import { Button } from "@/components/ui/Button";
import { TextField, TextAreaField, SelectField } from "@/components/ui/Field";

const PROGRAM_TYPES = [
  { value: "running", label: "Running" },
  { value: "cycling", label: "Cycling" },
  { value: "triathlon", label: "Triathlon" },
  { value: "strength", label: "Strength" },
  { value: "general_fitness", label: "General fitness" },
  { value: "custom", label: "Custom" },
] as const;

const DAY_OPTIONS = [
  { value: "1", label: "Mon" },
  { value: "2", label: "Tue" },
  { value: "3", label: "Wed" },
  { value: "4", label: "Thu" },
  { value: "5", label: "Fri" },
  { value: "6", label: "Sat" },
  { value: "0", label: "Sun" },
];

interface Template {
  id: string;
  name: string;
  description: string | null;
  programType: string;
  isSystem: boolean;
}

interface CompletedProgram {
  id: string;
  name: string;
}

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function DayChips({
  selected,
  onToggle,
  name,
}: {
  selected: Set<string>;
  onToggle: (v: string) => void;
  name: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {DAY_OPTIONS.map((d) => (
        <label key={d.value} className="cursor-pointer">
          <input
            type="checkbox"
            name={name}
            value={d.value}
            checked={selected.has(d.value)}
            onChange={() => onToggle(d.value)}
            className="peer sr-only"
          />
          <span className="inline-flex h-10 min-w-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-text-muted transition-standard peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent">
            {d.label}
          </span>
        </label>
      ))}
    </div>
  );
}

export function ProgramWizard({
  templates,
  completedPrograms,
  defaultTemplateId,
}: {
  templates: Template[];
  completedPrograms: CompletedProgram[];
  defaultTemplateId?: string;
}) {
  const [step, setStep] = useState(1);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [programType, setProgramType] = useState<string>("running");
  const [name, setName] = useState("");
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventDistanceKm, setEventDistanceKm] = useState("");
  const [goalTimeText, setGoalTimeText] = useState("");
  const [textGoal, setTextGoal] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);

  const [trainingDays, setTrainingDays] = useState<Set<string>>(new Set(["1", "2", "3", "5", "6", "0"]));
  const [restDays, setRestDays] = useState<Set<string>>(new Set(["4"]));
  const [equipment, setEquipment] = useState("");
  const [indoorOutdoor, setIndoorOutdoor] = useState("no_preference");
  const [distanceUnit, setDistanceUnit] = useState("km");
  const [paceFormat, setPaceFormat] = useState("min_per_km");
  const [notes, setNotes] = useState("");

  const [source, setSource] = useState<"blank" | "template" | "duplicate">(
    defaultTemplateId ? "template" : "blank",
  );
  const [templateId, setTemplateId] = useState(defaultTemplateId ?? templates[0]?.id ?? "");
  const [duplicateFromProgramId, setDuplicateFromProgramId] = useState(completedPrograms[0]?.id ?? "");

  function toggle(set: Set<string>, setter: (s: Set<string>) => void, value: string) {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  }

  function canAdvance() {
    if (step === 1) return !!programType;
    if (step === 2) return name.trim().length > 0 && startDate && endDate;
    return true;
  }

  function handleSubmit() {
    setError(null);
    const formData = new FormData();
    formData.set("source", source);
    if (source === "template") formData.set("templateId", templateId);
    if (source === "duplicate") formData.set("duplicateFromProgramId", duplicateFromProgramId);
    formData.set("name", name);
    formData.set("programType", programType);
    formData.set("eventName", eventName);
    formData.set("eventDate", eventDate);
    formData.set("eventDistanceKm", eventDistanceKm);
    formData.set("goalTimeText", goalTimeText);
    formData.set("textGoal", textGoal);
    formData.set("startDate", startDate);
    formData.set("endDate", endDate);
    if (isPrimary) formData.set("isPrimary", "true");
    trainingDays.forEach((d) => formData.append("preferredTrainingDays", d));
    restDays.forEach((d) => formData.append("preferredRestDays", d));
    formData.set("availableEquipment", equipment);
    formData.set("indoorOutdoorPreference", indoorOutdoor);
    formData.set("distanceUnit", distanceUnit);
    formData.set("paceFormat", paceFormat);
    formData.set("notes", notes);

    startTransition(async () => {
      try {
        await createProgramAction(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create program");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? "bg-accent" : "bg-surface-inset"}`} />
        ))}
      </div>

      {step === 1 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">1. Program type</h2>
          <div className="grid grid-cols-2 gap-2">
            {PROGRAM_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setProgramType(t.value)}
                className={`rounded-xl border px-4 py-4 text-left text-sm font-medium transition-standard ${
                  programType === t.value ? "border-accent bg-accent-soft text-accent" : "border-border text-text hover:border-text-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">2. Goal or event</h2>
          <TextField label="Program name" name="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Melbourne Half Marathon 2026" />
          <TextField label="Goal / event name (optional)" name="eventName" value={eventName} onChange={(e) => setEventName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Event date (optional)" name="eventDate" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            <TextField label="Event distance, km (optional)" name="eventDistanceKm" value={eventDistanceKm} onChange={(e) => setEventDistanceKm(e.target.value)} />
          </div>
          <TextField label="Goal time (hh:mm:ss, optional)" name="goalTimeText" value={goalTimeText} onChange={(e) => setGoalTimeText(e.target.value)} placeholder="2:00:00" />
          <TextAreaField label="Text goal (optional)" name="textGoal" value={textGoal} onChange={(e) => setTextGoal(e.target.value)} rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Program start date" name="startDate" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <TextField label="Program end date" name="endDate" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-inset px-3.5 py-3">
            <input type="checkbox" checked={isPrimary} onChange={(e) => setIsPrimary(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
            <span className="text-sm font-medium">Make this my primary active program</span>
          </label>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">3. Preferences</h2>
          <div>
            <p className="mb-1.5 text-sm font-medium">Preferred training days</p>
            <DayChips selected={trainingDays} onToggle={(v) => toggle(trainingDays, setTrainingDays, v)} name="preferredTrainingDays" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Preferred rest days</p>
            <DayChips selected={restDays} onToggle={(v) => toggle(restDays, setRestDays, v)} name="preferredRestDays" />
          </div>
          <TextField label="Available equipment (comma-separated)" name="availableEquipment" value={equipment} onChange={(e) => setEquipment(e.target.value)} placeholder="treadmill, dumbbells" />
          <SelectField label="Indoor / outdoor preference" name="indoorOutdoorPreference" value={indoorOutdoor} onChange={(e) => setIndoorOutdoor(e.target.value)}>
            <option value="no_preference">No preference</option>
            <option value="indoor">Prefer indoor</option>
            <option value="outdoor">Prefer outdoor</option>
          </SelectField>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Distance unit" name="distanceUnit" value={distanceUnit} onChange={(e) => setDistanceUnit(e.target.value)}>
              <option value="km">Kilometres</option>
              <option value="mi">Miles</option>
            </SelectField>
            <SelectField label="Pace format" name="paceFormat" value={paceFormat} onChange={(e) => setPaceFormat(e.target.value)}>
              <option value="min_per_km">min/km</option>
              <option value="min_per_mi">min/mi</option>
            </SelectField>
          </div>
          <TextAreaField label="Notes (optional)" name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </section>
      ) : null}

      {step === 4 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">4. Starting point</h2>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setSource("blank")}
              className={`rounded-xl border px-4 py-3 text-left transition-standard ${source === "blank" ? "border-accent bg-accent-soft" : "border-border hover:border-text-muted"}`}
            >
              <p className="font-medium">Blank program</p>
              <p className="text-sm text-text-muted">Start empty and add sessions yourself.</p>
            </button>
            <button
              type="button"
              onClick={() => setSource("template")}
              disabled={templates.length === 0}
              className={`rounded-xl border px-4 py-3 text-left transition-standard disabled:opacity-40 ${source === "template" ? "border-accent bg-accent-soft" : "border-border hover:border-text-muted"}`}
            >
              <p className="font-medium">From a template</p>
              <p className="text-sm text-text-muted">Copy sessions from a reusable template.</p>
            </button>
            {source === "template" ? (
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="h-11 rounded-xl border border-border bg-surface-inset px-3.5 text-sm"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            ) : null}
            <button
              type="button"
              onClick={() => setSource("duplicate")}
              disabled={completedPrograms.length === 0}
              className={`rounded-xl border px-4 py-3 text-left transition-standard disabled:opacity-40 ${source === "duplicate" ? "border-accent bg-accent-soft" : "border-border hover:border-text-muted"}`}
            >
              <p className="font-medium">Duplicate a completed program</p>
              <p className="text-sm text-text-muted">Reuse a program you already finished.</p>
            </button>
            {source === "duplicate" ? (
              <select
                value={duplicateFromProgramId}
                onChange={(e) => setDuplicateFromProgramId(e.target.value)}
                className="h-11 rounded-xl border border-border bg-surface-inset px-3.5 text-sm"
              >
                {completedPrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex gap-3">
        {step > 1 ? (
          <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        ) : null}
        {step < 4 ? (
          <Button type="button" fullWidth disabled={!canAdvance()} onClick={() => setStep(step + 1)}>
            Continue
          </Button>
        ) : (
          <Button type="button" fullWidth disabled={pending} onClick={handleSubmit}>
            {pending ? "Creating…" : "Create program"}
          </Button>
        )}
      </div>
    </div>
  );
}
