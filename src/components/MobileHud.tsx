import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Moon,
  Sun,
  Target,
  User,
  Zap,
} from 'lucide-react';
import { AuthUser, HabitState, MacroTargets, MacroValues, SyncStatus } from '../types';
import { formatFriendlyDate, shiftISODate } from '../utils/dateUtils';
import { CalorieRing } from './CalorieRing';
import { SyncBadge } from './SyncBadge';

interface MobileHudProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  totals: MacroValues;
  targets: MacroTargets;
  habits: HabitState;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenTargets: () => void;
  onOpenAuth: () => void;
  user: AuthUser | null;
  syncStatus: SyncStatus;
  onToggleCreatine: () => void;
  onAddWater: (deltaMl: number) => void;
}

export const MobileHud: React.FC<MobileHudProps> = ({
  selectedDate,
  onSelectDate,
  totals,
  targets,
  habits,
  theme,
  onToggleTheme,
  onOpenTargets,
  onOpenAuth,
  user,
  syncStatus,
  onToggleCreatine,
  onAddWater,
}) => {
  const creatineDone = habits.creatineGrams >= targets.creatineGoalG;
  const remaining = Math.round(targets.kcal - totals.kcal);
  const isOver = remaining < 0;

  const miniBars = [
    { label: 'P', val: totals.protein, target: targets.protein, bar: 'bg-emeraldAccent', text: 'text-emeraldAccent' },
    { label: 'C', val: totals.carbs, target: targets.carbs, bar: 'bg-brand', text: 'text-brand' },
    { label: 'F', val: totals.fat, target: targets.fat, bar: 'bg-amberAccent', text: 'text-amberAccent' },
  ];

  return (
    <header className="frosted-surface border-b border-daylight-border dark:border-midnight-border safe-pt">
      <div className="px-3.5 pt-2.5 pb-2.5 space-y-2.5">
        {/* Top bar: Date switcher + Targets & Theme buttons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-full bg-white/80 dark:bg-midnight-card/90 border border-daylight-border dark:border-midnight-border px-1 py-0.5">
            <button
              onClick={() => onSelectDate(shiftISODate(selectedDate, -1))}
              aria-label="Previous day"
              className="p-1.5 rounded-full text-slate-500 hover:text-brand active:scale-90 transition-transform"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-900 dark:text-white min-w-[78px] text-center">
              {formatFriendlyDate(selectedDate)}
            </span>
            <button
              onClick={() => onSelectDate(shiftISODate(selectedDate, 1))}
              aria-label="Next day"
              className="p-1.5 rounded-full text-slate-500 hover:text-brand active:scale-90 transition-transform"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <SyncBadge status={syncStatus} onClick={onOpenAuth} compact />
            <button
              onClick={onOpenAuth}
              aria-label={user ? `Account: ${user.name}` : 'Sign in or create account'}
              className={`w-8 h-8 rounded-full border flex items-center justify-center active:scale-95 transition-transform ${
                user
                  ? 'bg-brand text-brand-ink border-brand'
                  : 'bg-white/80 dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-[#393838] dark:text-[#F6F9FC]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onOpenTargets}
              aria-label="Edit targets and BMR calculator"
              className="w-8 h-8 rounded-full bg-brand/15 text-brand inline-flex items-center justify-center active:scale-95 transition-transform"
            >
              <Target className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className="w-8 h-8 rounded-full bg-white/80 dark:bg-midnight-card border border-daylight-border dark:border-midnight-border flex items-center justify-center text-[#393838] dark:text-[#F6F9FC] active:scale-95 transition-transform"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 54px SVG Calorie Ring + P/C/F Mini Bars */}
        <div className="flex items-center gap-3">
          <CalorieRing
            consumed={totals.kcal}
            target={targets.kcal}
            size={54}
            strokeWidth={5.5}
            compact
          />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 tabular-nums">
              <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                {totals.kcal.toLocaleString()}
                <span className="text-[11px] font-normal text-slate-400">
                  {' '}
                  / {targets.kcal.toLocaleString()} kcal
                </span>
              </span>
              <span
                className={`text-[11px] font-semibold shrink-0 ${
                  isOver ? 'text-coralAccent' : 'text-emeraldAccent'
                }`}
              >
                {isOver ? `+${Math.abs(remaining)} over` : `${remaining} left`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {miniBars.map((b) => {
                const pct = b.target > 0 ? Math.min(100, Math.round((b.val / b.target) * 100)) : 0;
                return (
                  <div key={b.label} className="space-y-0.5 min-w-0">
                    <div className="flex items-center justify-between text-[10px] tabular-nums leading-none">
                      <span className={`font-bold ${b.text}`}>{b.label}</span>
                      <span className="text-slate-600 dark:text-slate-300 font-semibold truncate">
                        {Math.round(b.val)}/{b.target}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-midnight-elevated overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${b.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2 Full-Width Habit Pills */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onToggleCreatine}
            className={`w-full h-9 px-3 rounded-xl border flex items-center justify-between text-[11.5px] font-semibold transition-all active:scale-[0.98] ${
              creatineDone
                ? 'bg-emeraldAccent/15 border-emeraldAccent/50 text-emeraldAccent'
                : 'bg-white/80 dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-slate-700 dark:text-slate-200'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>5g Creatine</span>
            </span>
            {creatineDone && <Check className="w-3.5 h-3.5 shrink-0" />}
          </button>

          <button
            onClick={() => onAddWater(250)}
            className="w-full h-9 px-3 rounded-xl border bg-cyanAccent/10 border-cyanAccent/35 text-cyanAccent flex items-center justify-between text-[11.5px] font-semibold active:scale-[0.98] transition-all tabular-nums"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Droplets className="w-3.5 h-3.5 shrink-0" />
              <span>Water +250 ml</span>
            </span>
            <span className="text-[10.5px] font-bold shrink-0">
              {(habits.waterMl / 1000).toFixed(2)}L
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
