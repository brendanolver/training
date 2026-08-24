import { ReactNode } from "react";

type Tone = "neutral" | "accent" | "success" | "danger" | "warning";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-inset text-text-muted border-border",
  accent: "bg-accent-soft text-accent border-accent/30",
  success: "bg-success-soft text-success border-success/30",
  danger: "bg-danger-soft text-danger border-danger/30",
  warning: "bg-warning-soft text-warning border-warning/30",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

const SESSION_TYPE_LABEL: Record<string, string> = {
  run: "Run",
  cycle: "Cycle",
  strength: "Strength",
  swim: "Swim",
  walk: "Walk",
  mobility: "Mobility",
  rest: "Rest",
  other: "Other",
};

const SESSION_TYPE_TONE: Record<string, Tone> = {
  run: "accent",
  cycle: "warning",
  strength: "neutral",
  swim: "neutral",
  walk: "neutral",
  mobility: "neutral",
  rest: "neutral",
  other: "neutral",
};

export function SessionTypeBadge({ type, subtype }: { type: string; subtype?: string | null }) {
  const label = SESSION_TYPE_LABEL[type] ?? type;
  const sub = subtype ? RUN_SUBTYPE_LABEL[subtype] ?? subtype : null;
  return (
    <Badge tone={SESSION_TYPE_TONE[type] ?? "neutral"}>
      {label}
      {sub ? ` · ${sub}` : ""}
    </Badge>
  );
}

export const RUN_SUBTYPE_LABEL: Record<string, string> = {
  easy: "Easy",
  recovery: "Recovery",
  long: "Long",
  steady: "Steady",
  tempo: "Tempo",
  intervals: "Intervals",
  goal_pace: "Goal pace",
  race: "Race",
  other: "Other",
};

const STATUS_LABEL: Record<string, string> = {
  planned: "Planned",
  completed: "Completed",
  skipped: "Skipped",
  rescheduled: "Rescheduled",
};

const STATUS_TONE: Record<string, Tone> = {
  planned: "neutral",
  completed: "success",
  skipped: "danger",
  rescheduled: "warning",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{STATUS_LABEL[status] ?? status}</Badge>;
}
