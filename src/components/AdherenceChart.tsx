import React from 'react';
import { DayLog, MacroTargets } from '../types';
import { sumDayMacros } from '../hooks/useBiteLogStore';
import { formatShortWeekday, lastNDates } from '../utils/dateUtils';

interface AdherenceChartProps {
  dayLogs: Record<string, DayLog>;
  endDate: string;
  targets: MacroTargets;
  onSelectDate?: (date: string) => void;
  height?: number;
}

/**
 * 7-day SVG calorie adherence bar chart.
 * Bars turn Emerald (#28C76F) when daily protein hits 140g+!
 */
export const AdherenceChart: React.FC<AdherenceChartProps> = ({
  dayLogs,
  endDate,
  targets,
  onSelectDate,
  height = 148,
}) => {
  const dates = lastNDates(endDate, 7);
  const data = dates.map((d) => {
    const totals = sumDayMacros(dayLogs[d]);
    return {
      date: d,
      label: formatShortWeekday(d),
      kcal: totals.kcal,
      protein: totals.protein,
      hitProtein: totals.protein >= 140,
      isOver: totals.kcal > targets.kcal * 1.05,
      isSelected: d === endDate,
    };
  });

  const maxVal = Math.max(targets.kcal * 1.15, ...data.map((d) => d.kcal), 2200);
  const viewW = 320;
  const viewH = height;
  const topPad = 18;
  const bottomPad = 24;
  const chartH = viewH - topPad - bottomPad;
  const targetY = topPad + chartH * (1 - targets.kcal / maxVal);
  const colW = viewW / 7;
  const barW = 24;

  const proteinHitDays = data.filter((d) => d.hitProtein).length;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3 text-[10px] font-medium text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emeraldAccent" />
            140g+ P
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-brand" />
            Under
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-coralAccent" />
            Over
          </span>
        </div>
        <span className="text-[11px] font-semibold text-emeraldAccent tabular-nums">
          {proteinHitDays}/7 hit
        </span>
      </div>

      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="7-day calorie adherence chart"
      >
        {/* Target dashed line */}
        <line
          x1={0}
          y1={targetY}
          x2={viewW}
          y2={targetY}
          stroke="#F5531B"
          strokeWidth={1.2}
          strokeDasharray="4 4"
          opacity={0.55}
        />
        <text
          x={viewW - 2}
          y={targetY - 4}
          textAnchor="end"
          fontSize="9"
          fontWeight="600"
          fill="#F5531B"
          className="tabular-nums"
        >
          {targets.kcal}
        </text>

        {data.map((d, i) => {
          const cx = i * colW + colW / 2;
          const barH = d.kcal > 0 ? Math.max(6, (d.kcal / maxVal) * chartH) : 4;
          const x = cx - barW / 2;
          const y = topPad + chartH - barH;
          const fill =
            d.kcal === 0
              ? 'rgba(148,163,184,0.22)'
              : d.hitProtein
              ? '#28C76F'
              : d.isOver
              ? '#EA5455'
              : '#F5531B';

          return (
            <g
              key={d.date}
              onClick={() => onSelectDate?.(d.date)}
              className={onSelectDate ? 'cursor-pointer group' : ''}
            >
              {/* Invisible hit target */}
              <rect x={i * colW} y={0} width={colW} height={viewH} fill="transparent" />
              {/* Value label */}
              {d.kcal > 0 && (
                <text
                  x={cx}
                  y={Math.max(10, y - 5)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={d.hitProtein ? '#28C76F' : d.isOver ? '#EA5455' : '#94a3b8'}
                  className="tabular-nums"
                >
                  {Math.round(d.kcal / 100) / 10}k
                </text>
              )}
              {/* Bar */}
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={7}
                fill={fill}
                opacity={d.isSelected ? 1 : 0.85}
                className="transition-all duration-300"
              />
              {d.isSelected && (
                <circle cx={cx} cy={viewH - 3} r={2.2} fill="#F5531B" />
              )}
              <text
                x={cx}
                y={viewH - 9}
                textAnchor="middle"
                fontSize="10"
                fontWeight={d.isSelected ? '700' : '500'}
                fill={d.isSelected ? '#F5531B' : '#94a3b8'}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
