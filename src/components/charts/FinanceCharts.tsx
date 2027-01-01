import React, { useState } from 'react';
import { CurrencyCode } from '../../types/finance';
import { CategoryStat, TrendBucket, formatMoney } from '../../utils/financeUtils';

interface PieDonutProps {
  stats: CategoryStat[];
  currency: CurrencyCode;
  variant: 'pie' | 'donut';
  emptyText?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.99) {
    const p1 = polarToCartesian(cx, cy, outerR, 0);
    const p2 = polarToCartesian(cx, cy, outerR, 180);
    if (innerR <= 0) {
      return `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 1 1 ${p2.x} ${p2.y} A ${outerR} ${outerR} 0 1 1 ${p1.x} ${p1.y} Z`;
    }
    const i1 = polarToCartesian(cx, cy, innerR, 0);
    const i2 = polarToCartesian(cx, cy, innerR, 180);
    return [
      `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 1 1 ${p2.x} ${p2.y} A ${outerR} ${outerR} 0 1 1 ${p1.x} ${p1.y}`,
      `M ${i1.x} ${i1.y} A ${innerR} ${innerR} 0 1 0 ${i2.x} ${i2.y} A ${innerR} ${innerR} 0 1 0 ${i1.x} ${i1.y} Z`,
    ].join(' ');
  }

  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const largeArc = sweep > 180 ? 1 : 0;

  if (innerR <= 0) {
    return [
      `M ${cx} ${cy}`,
      `L ${endOuter.x} ${endOuter.y}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${startOuter.x} ${startOuter.y}`,
      'Z',
    ].join(' ');
  }

  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  return [
    `M ${endOuter.x} ${endOuter.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${startOuter.x} ${startOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${endInner.x} ${endInner.y}`,
    'Z',
  ].join(' ');
}

export const InteractivePieDonutChart: React.FC<PieDonutProps> = ({
  stats,
  currency,
  variant,
  emptyText = 'No expenses recorded in this period.',
}) => {
  const active = stats.filter((s) => s.total > 0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const total = active.reduce((acc, s) => acc + s.total, 0);

  if (active.length === 0 || total <= 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-400">
        {emptyText}
      </div>
    );
  }

  const cx = 110;
  const cy = 110;
  const outerR = 92;
  const innerR = variant === 'donut' ? 56 : 0;

  let currentAngle = 0;
  const slices = active.map((item) => {
    const sweep = (item.total / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return { item, startAngle, endAngle };
  });

  const hovered = active.find((s) => s.category.id === hoveredId) || active[0];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-52 h-52 shrink-0">
        <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
          {slices.map(({ item, startAngle, endAngle }) => {
            const isHovered = hoveredId === item.category.id;
            const path = describeSlice(
              cx,
              cy,
              isHovered ? outerR + 5 : outerR,
              innerR,
              startAngle,
              endAngle
            );
            return (
              <path
                key={item.category.id}
                d={path}
                fill={item.category.color}
                stroke="currentColor"
                strokeWidth={active.length > 1 ? 1.5 : 0}
                className="text-white dark:text-slate-900 transition-all duration-150 cursor-pointer"
                opacity={hoveredId && !isHovered ? 0.55 : 1}
                onMouseEnter={() => setHoveredId(item.category.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        {variant === 'donut' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
            <span className="text-[11px] font-medium text-slate-400 truncate max-w-full">
              {hovered.category.name}
            </span>
            <span className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
              {formatMoney(hovered.total, currency, true)}
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              {hovered.percent}%
            </span>
          </div>
        ) : (
          hoveredId && (
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-mono whitespace-nowrap shadow-lg pointer-events-none">
              {hovered.category.name}: {formatMoney(hovered.total, currency)} ({hovered.percent}%)
            </div>
          )
        )}
      </div>

      <div className="flex-1 w-full space-y-1.5 max-h-56 overflow-y-auto pr-1">
        {active.map((item) => {
          const isHovered = hoveredId === item.category.id;
          return (
            <div
              key={item.category.id}
              onMouseEnter={() => setHoveredId(item.category.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                isHovered
                  ? 'bg-slate-100 dark:bg-slate-800'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.category.color }}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                  {item.category.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 font-mono">
                <span className="text-slate-900 dark:text-white font-semibold">
                  {formatMoney(item.total, currency)}
                </span>
                <span className="text-slate-400 w-11 text-right">{item.percent}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TrendChartProps {
  buckets: TrendBucket[];
  currency: CurrencyCode;
  mode: 'line' | 'bar';
  showIncome?: boolean;
}

export const SpendingTrendChart: React.FC<TrendChartProps> = ({
  buckets,
  currency,
  mode,
  showIncome = false,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (buckets.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-400">
        No trend data in the selected range.
      </div>
    );
  }

  const W = 640;
  const H = 230;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const rawMax = Math.max(
    0,
    ...buckets.map((b) => (showIncome ? Math.max(b.spent, b.income) : b.spent))
  );
  const niceMax = rawMax <= 0 ? 1000 : Math.ceil(rawMax * 1.15);

  const yFor = (v: number) => padT + innerH - (v / niceMax) * innerH;
  const xStep = buckets.length > 1 ? innerW / (buckets.length - 1) : innerW / 2;
  const barSlot = innerW / buckets.length;

  const linePath = buckets
    .map((b, i) => {
      const x = buckets.length === 1 ? padL + innerW / 2 : padL + i * xStep;
      const y = yFor(b.spent);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath =
    buckets.length > 1
      ? `${linePath} L ${(padL + (buckets.length - 1) * xStep).toFixed(1)} ${padT + innerH} L ${padL} ${padT + innerH} Z`
      : '';

  const labelSkip = Math.max(1, Math.ceil(buckets.length / 8));
  const hovered = hoverIndex !== null ? buckets[hoverIndex] : null;

  return (
    <div className="relative">
      {hovered && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{hovered.label}</span>
          <div className="flex items-center gap-4 font-mono">
            <span className="text-rose-600 dark:text-rose-400 font-semibold">
              Spent: {formatMoney(hovered.spent, currency)}
            </span>
            {showIncome && (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Income: {formatMoney(hovered.income, currency)}
              </span>
            )}
          </div>
        </div>
      )}

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 overflow-visible select-none">
        {/* Horizontal Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = Math.round(niceMax * t);
          const y = yFor(val);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-slate-200 dark:text-slate-800"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {formatMoney(val, currency, true)}
              </text>
            </g>
          );
        })}

        {mode === 'line' ? (
          <>
            {areaPath && (
              <path d={areaPath} fill="#10b981" opacity={0.12} />
            )}
            <path
              d={linePath}
              fill="none"
              stroke="#10b981"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {buckets.map((b, i) => {
              const x = buckets.length === 1 ? padL + innerW / 2 : padL + i * xStep;
              const y = yFor(b.spent);
              const isHover = hoverIndex === i;
              return (
                <g key={b.key}>
                  <rect
                    x={x - Math.max(10, barSlot / 2)}
                    y={padT}
                    width={Math.max(20, barSlot)}
                    height={innerH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIndex(i)}
                    onMouseLeave={() => setHoverIndex(null)}
                  />
                  {isHover && (
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={padT + innerH}
                      stroke="#10b981"
                      strokeDasharray="2 2"
                      strokeWidth={1}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHover ? 5.5 : buckets.length > 24 ? 2.5 : 3.5}
                    fill={isHover ? '#059669' : '#10b981'}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                    className="pointer-events-none"
                  />
                </g>
              );
            })}
          </>
        ) : (
          buckets.map((b, i) => {
            const groupW = Math.max(6, barSlot * 0.72);
            const x = padL + i * barSlot + (barSlot - groupW) / 2;
            const isHover = hoverIndex === i;

            if (showIncome) {
              const singleW = Math.max(3, (groupW - 3) / 2);
              const incH = Math.max(b.income > 0 ? 2 : 0, (b.income / niceMax) * innerH);
              const expH = Math.max(b.spent > 0 ? 2 : 0, (b.spent / niceMax) * innerH);
              return (
                <g
                  key={b.key}
                  onMouseEnter={() => setHoverIndex(i)}
                  onMouseLeave={() => setHoverIndex(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={padT + innerH - incH}
                    width={singleW}
                    height={incH}
                    rx={3}
                    fill="#10b981"
                    opacity={hoverIndex !== null && !isHover ? 0.55 : 1}
                  />
                  <rect
                    x={x + singleW + 3}
                    y={padT + innerH - expH}
                    width={singleW}
                    height={expH}
                    rx={3}
                    fill="#f43f5e"
                    opacity={hoverIndex !== null && !isHover ? 0.55 : 1}
                  />
                </g>
              );
            }

            const barH = Math.max(b.spent > 0 ? 3 : 0, (b.spent / niceMax) * innerH);
            return (
              <rect
                key={b.key}
                x={x}
                y={padT + innerH - barH}
                width={groupW}
                height={barH}
                rx={4}
                fill={isHover ? '#059669' : '#10b981'}
                opacity={hoverIndex !== null && !isHover ? 0.55 : 1}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            );
          })
        )}

        {/* X Axis Labels */}
        {buckets.map((b, i) => {
          if (i % labelSkip !== 0 && i !== buckets.length - 1) return null;
          const x =
            mode === 'line'
              ? buckets.length === 1
                ? padL + innerW / 2
                : padL + i * xStep
              : padL + i * barSlot + barSlot / 2;
          return (
            <text
              key={`lbl_${b.key}`}
              x={x}
              y={H - 8}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {b.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

interface CategoryComparisonProps {
  stats: CategoryStat[];
  currency: CurrencyCode;
}

export const CategoryComparisonBars: React.FC<CategoryComparisonProps> = ({ stats, currency }) => {
  const active = stats.filter((s) => s.total > 0);
  if (active.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-400">
        No category expenditure in this period.
      </div>
    );
  }
  const maxTotal = Math.max(1, ...active.map((a) => a.total));

  return (
    <div className="space-y-3">
      {active.map((item) => {
        const w = Math.max(3, (item.total / maxTotal) * 100);
        return (
          <div key={item.category.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                {item.category.name}
              </span>
              <div className="flex items-center gap-2.5 shrink-0 font-mono">
                {item.deltaPercent !== null && (
                  <span
                    className={`text-[11px] font-semibold ${
                      item.deltaPercent > 0
                        ? 'text-rose-500'
                        : item.deltaPercent < 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {item.deltaPercent > 0 ? `+${item.deltaPercent}%` : `${item.deltaPercent}%`}
                  </span>
                )}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatMoney(item.total, currency)}
                </span>
                <span className="text-slate-400 w-10 text-right">{item.percent}%</span>
              </div>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${w}%`, backgroundColor: item.category.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
