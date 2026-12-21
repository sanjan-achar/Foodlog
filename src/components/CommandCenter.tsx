import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Droplets,
  Scale,
  Target,
  Upload,
  User,
  Zap,
} from 'lucide-react';
import {
  AuthUser,
  DayLog,
  HabitState,
  MacroTargets,
  MacroValues,
  SyncStatus,
  UserProfile,
  WeightEntry,
} from '../types';
import { CalorieRing } from './CalorieRing';
import { AdherenceChart } from './AdherenceChart';
import { SyncBadge } from './SyncBadge';

interface CommandCenterProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  dayLogs: Record<string, DayLog>;
  totals: MacroValues;
  targets: MacroTargets;
  habits: HabitState;
  profile: UserProfile;
  weightLogs: WeightEntry[];
  onToggleCreatine: () => void;
  onAddWater: (deltaMl: number) => void;
  onLogWeight: (kg: number) => void;
  onOpenTargets: () => void;
  onOpenAuth: () => void;
  user: AuthUser | null;
  syncStatus: SyncStatus;
  onExportJSON: () => void;
  onImportJSON: (text: string) => void;
}

const MacroBar: React.FC<{
  label: string;
  value: number;
  target: number;
  colorClass: string;
  textClass: string;
}> = ({ label, value, target, colorClass, textClass }) => {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const isOver = value > target;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <span>
          <strong className={isOver ? 'text-coralAccent' : textClass}>{value}g</strong>
          <span className="text-slate-400"> / {target}g</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-daylight-elevated dark:bg-midnight-elevated overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isOver ? 'bg-coralAccent' : colorClass
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const CommandCenter: React.FC<CommandCenterProps> = ({
  selectedDate,
  onSelectDate,
  dayLogs,
  totals,
  targets,
  habits,
  profile,
  weightLogs,
  onToggleCreatine,
  onAddWater,
  onLogWeight,
  onOpenTargets,
  onOpenAuth,
  user,
  syncStatus,
  onExportJSON,
  onImportJSON,
}) => {
  const latestWeight = weightLogs[weightLogs.length - 1]?.weightKg ?? profile.currentWeightKg;
  const [weightInput, setWeightInput] = useState<string>(String(latestWeight));
  const fileRef = useRef<HTMLInputElement>(null);

  const creatineDone = habits.creatineGrams >= targets.creatineGoalG;
  const waterPct = Math.min(100, Math.round((habits.waterMl / targets.waterGoalMl) * 100));
  const startWeight = Math.max(profile.currentWeightKg, weightLogs[0]?.weightKg ?? 106, latestWeight);
  const weightToLose = Math.max(0, Math.round((latestWeight - profile.goalWeightKg) * 10) / 10);
  const weightSpan = Math.max(1, startWeight - profile.goalWeightKg);
  const weightProgress = Math.min(
    100,
    Math.max(0, Math.round(((startWeight - latestWeight) / weightSpan) * 100))
  );

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (Number.isFinite(val)) {
      onLogWeight(val);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <aside className="space-y-4">
      {/* Main Ring & Macro Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-lightCard dark:shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Command Center</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Goal: {targets.kcal.toLocaleString()} kcal · {targets.protein}g P
            </p>
          </div>
          <button
            onClick={onOpenTargets}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand/15 text-brand hover:bg-brand/25 text-[11px] font-semibold transition-colors"
          >
            <Target className="w-3.5 h-3.5" />
            Targets
          </button>
        </div>

        <div className="flex justify-center py-1">
          <CalorieRing consumed={totals.kcal} target={targets.kcal} size={162} strokeWidth={13} />
        </div>

        <div className="space-y-3">
          <MacroBar
            label="Protein"
            value={totals.protein}
            target={targets.protein}
            colorClass="bg-emeraldAccent"
            textClass="text-emeraldAccent"
          />
          <MacroBar
            label="Carbs"
            value={totals.carbs}
            target={targets.carbs}
            colorClass="bg-brand"
            textClass="text-brand"
          />
          <MacroBar
            label="Fat"
            value={totals.fat}
            target={targets.fat}
            colorClass="bg-amberAccent"
            textClass="text-amberAccent"
          />
        </div>
      </div>

      {/* Creatine & Water Habit Trackers */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onToggleCreatine}
          className={`p-3.5 rounded-2xl border text-left transition-all active:scale-95 ${
            creatineDone
              ? 'bg-emeraldAccent/15 border-emeraldAccent/50'
              : 'bg-white dark:bg-midnight-card border-daylight-border dark:border-midnight-border hover:border-brand/50'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <Zap className={`w-4 h-4 ${creatineDone ? 'text-emeraldAccent' : 'text-slate-400'}`} />
            {creatineDone && (
              <span className="w-5 h-5 rounded-full bg-emeraldAccent text-white flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-white">5g Creatine</div>
          <div
            className={`text-[10.5px] font-medium mt-0.5 tabular-nums ${
              creatineDone ? 'text-emeraldAccent' : 'text-slate-500'
            }`}
          >
            {creatineDone ? 'Completed!' : 'Tap to check off'}
          </div>
        </button>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border space-y-2">
          <div className="flex items-center justify-between">
            <Droplets className="w-4 h-4 text-cyanAccent" />
            <span className="text-[11px] font-bold text-cyanAccent tabular-nums">{waterPct}%</span>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
              {(habits.waterMl / 1000).toFixed(2)}L
            </div>
            <div className="text-[10px] text-slate-500 tabular-nums">
              of {(targets.waterGoalMl / 1000).toFixed(1)}L water
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onAddWater(250)}
              className="flex-1 py-1 rounded-lg bg-cyanAccent/15 text-cyanAccent hover:bg-cyanAccent/25 text-[10.5px] font-bold active:scale-95 transition-all"
            >
              +250 ml
            </button>
            {habits.waterMl >= 250 && (
              <button
                onClick={() => onAddWater(-250)}
                className="px-2 py-1 rounded-lg bg-daylight-elevated dark:bg-midnight-elevated text-slate-400 hover:text-coralAccent text-[10.5px] font-bold"
              >
                −
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Weight Goal Tracker */}
      <div className="p-4 rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-brand" />
            <span className="text-xs font-bold text-slate-900 dark:text-white">Weight Goal</span>
          </div>
          <span className="text-[11px] font-semibold text-emeraldAccent tabular-nums">
            {weightToLose > 0 ? `${weightToLose} kg left` : 'Goal reached!'}
          </span>
        </div>

        <div className="flex items-baseline justify-between tabular-nums">
          <div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {latestWeight}
            </span>
            <span className="text-xs text-slate-400 ml-1">kg</span>
          </div>
          <span className="text-xs text-slate-500">
            Target: <strong className="text-slate-800 dark:text-slate-200">{profile.goalWeightKg} kg</strong>
          </span>
        </div>

        <div className="h-2 rounded-full bg-daylight-elevated dark:bg-midnight-elevated overflow-hidden">
          <div
            className="h-full rounded-full brand-gradient transition-all duration-500"
            style={{ width: `${Math.max(4, weightProgress)}%` }}
          />
        </div>

        <form onSubmit={handleWeightSubmit} className="flex items-center gap-2">
          <input
            type="number"
            step="0.1"
            inputMode="decimal"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="kg"
            className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white tabular-nums outline-none focus:ring-2 focus:ring-brand/60"
          />
          <button
            type="submit"
            className="h-9 px-3.5 rounded-xl bg-brand/15 text-brand hover:bg-brand hover:text-brand-ink text-xs font-semibold transition-colors"
          >
            Log kg
          </button>
        </form>
      </div>

      {/* 7-Day Adherence Bar Chart */}
      <div className="p-4 rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border space-y-2">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white">7-Day Adherence</h3>
        <AdherenceChart
          dayLogs={dayLogs}
          endDate={selectedDate}
          targets={targets}
          onSelectDate={onSelectDate}
        />
      </div>

      {/* Cloud Sync & Account Card */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#393838] dark:text-[#F6F9FC] truncate">
              {user ? user.name : 'Local-Only Mode'}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {user ? user.email : 'Sign in to sync across devices'}
            </div>
          </div>
        </div>
        <SyncBadge status={syncStatus} onClick={onOpenAuth} />
      </div>

      {/* JSON Backup Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onExportJSON}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border hover:border-brand/50 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-brand" />
          Export JSON
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border hover:border-brand/50 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Upload className="w-3.5 h-3.5 text-emeraldAccent" />
          Import JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </aside>
  );
};
