'use client';

export type ChartType = 'bar' | 'line' | 'horizontal';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
}

interface StatsChartProps {
  data: ChartDatum[];
  chartType: ChartType;
  accentColor: string;
  unit?: string;
  emptyMessage?: string;
}

export function StatsChart({
  data,
  chartType,
  accentColor,
  unit = '',
  emptyMessage = 'Aún no hay datos suficientes para esta gráfica.',
}: StatsChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 text-center text-xs text-zinc-500">
        {emptyMessage}
      </div>
    );
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));

  if (chartType === 'horizontal') {
    return (
      <div className="w-full space-y-2.5 overflow-hidden">
        {data.map((d, i) => {
          const pct = Math.round((d.value / maxVal) * 100);
          return (
            <div key={i} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2 text-zinc-300">
                <span className="min-w-0 flex-1 truncate font-medium">
                  {d.label}
                </span>
                <span className="shrink-0 font-mono font-bold text-white">
                  {d.value}
                  {unit ? ` ${unit}` : ''}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: d.color ?? accentColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (chartType === 'line') {
    const width = 320;
    const height = 150;
    const padX = 24;
    const padY = 24;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const points = data.map((d, idx) => {
      const x =
        data.length === 1
          ? width / 2
          : padX + (idx / (data.length - 1)) * innerW;
      const y = padY + innerH - (d.value / maxVal) * innerH;
      return { x, y, ...d };
    });

    const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <div className="w-full space-y-2 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-hidden"
        >
          <polyline
            fill="none"
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          {points.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="4" fill={accentColor} />
              <text
                x={p.x}
                y={Math.max(12, p.y - 8)}
                textAnchor="middle"
                fill="#e4e4e7"
                fontSize="9"
                fontWeight="bold"
              >
                {p.value}
              </text>
            </g>
          ))}
        </svg>
        <div className="grid grid-flow-col auto-cols-fr gap-1 text-[9px] text-zinc-400">
          {data.map((d, i) => (
            <span key={i} className="min-w-0 truncate text-center">
              {d.label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Bar chart
  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex h-44 min-w-full items-end gap-1.5 pt-4">
        {data.map((d, i) => {
          const pct = Math.max(8, Math.round((d.value / maxVal) * 100));
          return (
            <div
              key={i}
              className="flex h-full min-w-[34px] flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-[10px] font-bold text-zinc-300">
                {d.value}
              </span>
              <div className="flex w-full flex-1 items-end px-0.5">
                <div
                  className="w-full rounded-t-lg transition-all duration-300"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: d.color ?? accentColor,
                  }}
                />
              </div>
              <span className="w-full truncate text-center text-[9px] text-zinc-400">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
