const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

interface WeekSession {
  scheduledDate: string;
  status: string;
  sessionType: string;
}

function statusColor(status: string, sessionType: string) {
  if (sessionType === "rest") return "bg-surface-inset border-border";
  if (status === "completed") return "bg-success border-success";
  if (status === "skipped") return "bg-danger/70 border-danger";
  if (status === "rescheduled") return "bg-warning/70 border-warning";
  return "bg-transparent border-border";
}

export function WeekDots({ weekSessions, today }: { weekSessions: WeekSession[]; today: string }) {
  const byDate = new Map<string, WeekSession[]>();
  for (const s of weekSessions) {
    const list = byDate.get(s.scheduledDate) ?? [];
    list.push(s);
    byDate.set(s.scheduledDate, list);
  }
  const dates = [...byDate.keys()].sort();
  const completed = weekSessions.filter((s) => s.sessionType !== "rest" && s.status === "completed").length;
  const total = weekSessions.filter((s) => s.sessionType !== "rest").length;

  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-raised px-4 py-3">
      <div className="flex gap-2">
        {dates.map((date, i) => {
          const sessions = byDate.get(date) ?? [];
          const primary = sessions[0];
          const isToday = date === today;
          return (
            <div key={date} className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-text-muted">{DAY_LABELS[i] ?? ""}</span>
              <span
                title={sessions.map((s) => `${s.sessionType}: ${s.status}`).join(", ")}
                className={`h-3 w-3 rounded-full border-2 ${primary ? statusColor(primary.status, primary.sessionType) : "border-border"} ${
                  isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-surface-raised" : ""
                }`}
              />
            </div>
          );
        })}
      </div>
      <p className="text-sm font-medium text-text-muted">
        <span className="text-text">{completed}</span>/{total} this week
      </p>
    </div>
  );
}
