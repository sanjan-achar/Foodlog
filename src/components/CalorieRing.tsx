import React from 'react';

interface CalorieRingProps {
  consumed: number;
  target: number;
  size: number;
  strokeWidth?: number;
  compact?: boolean;
}

export const CalorieRing: React.FC<CalorieRingProps> = ({
  consumed,
  target,
  size,
  strokeWidth,
  compact = false,
}) => {
  const sw = strokeWidth ?? (compact ? 6 : 12);
  const radius = (size - sw) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? consumed / target : 0;
  const clamped = Math.min(Math.max(ratio, 0), 1);
  const dashOffset = circumference * (1 - clamped);
  const isOver = consumed > target;
  const remaining = Math.abs(Math.round(target - consumed));

  const gradId = `ring-grad-${size}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isOver ? '#EA5455' : '#F5531B'} />
            <stop offset="100%" stopColor={isOver ? '#FF7B7B' : '#28C76F'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          className="text-slate-200 dark:text-[#393838]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        {compact ? (
          <>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                isOver ? 'text-coralAccent' : 'text-slate-900 dark:text-white'
              }`}
            >
              {Math.round(ratio * 100)}%
            </span>
          </>
        ) : (
          <>
            <span
              className={`text-[11px] font-medium uppercase tracking-wider mb-1 ${
                isOver ? 'text-coralAccent' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isOver ? 'Over by' : 'Remaining'}
            </span>
            <span
              className={`text-3xl font-bold tabular-nums tracking-tight ${
                isOver ? 'text-coralAccent' : 'text-slate-900 dark:text-white'
              }`}
            >
              {remaining.toLocaleString()}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {consumed.toLocaleString()} / {target.toLocaleString()} kcal
            </span>
          </>
        )}
      </div>
    </div>
  );
};
