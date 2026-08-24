import Link from "next/link";

interface CalSession {
  id: string;
  scheduledDate: string;
  status: string;
  sessionType: string;
}

const DOT_CLASS: Record<string, string> = {
  completed: "bg-success",
  skipped: "bg-danger",
  rescheduled: "bg-warning",
  planned: "bg-accent",
};

function toneFor(sessions: CalSession[]) {
  if (sessions.some((s) => s.status === "completed")) return DOT_CLASS.completed;
  if (sessions.some((s) => s.status === "skipped")) return DOT_CLASS.skipped;
  if (sessions.some((s) => s.status === "rescheduled")) return DOT_CLASS.rescheduled;
  return DOT_CLASS.planned;
}

export function MonthCalendar({
  monthIso,
  sessions,
  today,
}: {
  monthIso: string; // YYYY-MM
  sessions: CalSession[];
  today: string;
}) {
  const [year, month] = monthIso.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const startDow = firstOfMonth.getUTCDay(); // 0=Sun
  const leadingBlanks = startDow === 0 ? 6 : startDow - 1; // Monday-first grid
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const byDate = new Map<string, CalSession[]>();
  for (const s of sessions) {
    const list = byDate.get(s.scheduledDate) ?? [];
    list.push(s);
    byDate.set(s.scheduledDate, list);
  }

  const cells: Array<{ date: string; day: number } | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ date, day });
  }

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-text-muted">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, i) => {
          if (!cell) return <div key={`blank-${i}`} />;
          const daySessions = byDate.get(cell.date) ?? [];
          const isToday = cell.date === today;
          return (
            <Link
              key={cell.date}
              href={`/plan?view=list&date=${cell.date}`}
              className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border text-sm transition-standard hover:border-text-muted ${
                isToday ? "border-accent" : "border-border"
              } ${daySessions.length ? "bg-surface-raised" : "bg-transparent"}`}
            >
              <span className={isToday ? "font-semibold text-accent" : "text-text"}>{cell.day}</span>
              {daySessions.length ? <span className={`h-1.5 w-1.5 rounded-full ${toneFor(daySessions)}`} /> : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
