interface WeekBar {
  weekStart: string;
  plannedMeters: number;
  actualMeters: number;
}

export function WeeklyDistanceChart({ weeks }: { weeks: WeekBar[] }) {
  if (weeks.length === 0) return null;

  const maxKm = Math.max(1, ...weeks.map((w) => Math.max(w.plannedMeters, w.actualMeters) / 1000));
  const chartHeight = 120;

  return (
    <div>
      <svg viewBox={`0 0 ${weeks.length * 40} ${chartHeight + 20}`} className="w-full" role="img" aria-label="Weekly running distance: planned vs actual">
        {weeks.map((w, i) => {
          const plannedKm = w.plannedMeters / 1000;
          const actualKm = w.actualMeters / 1000;
          const plannedH = (plannedKm / maxKm) * chartHeight;
          const actualH = (actualKm / maxKm) * chartHeight;
          const groupX = i * 40;
          return (
            <g key={w.weekStart}>
              <rect
                x={groupX + 6}
                y={chartHeight - plannedH}
                width={12}
                height={plannedH}
                rx={2}
                className="fill-text-muted/35"
              />
              <rect
                x={groupX + 20}
                y={chartHeight - actualH}
                width={12}
                height={actualH}
                rx={2}
                fill="var(--accent)"
              />
              <text x={groupX + 19} y={chartHeight + 14} textAnchor="middle" className="fill-text-muted text-[9px]">
                W{i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center gap-4 text-xs text-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-text-muted/35" /> Planned
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-accent" /> Actual
        </span>
      </div>
    </div>
  );
}
