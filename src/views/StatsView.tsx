import React from 'react';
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
import { CommandCenter } from '../components/CommandCenter';

interface StatsViewProps {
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

export const StatsView: React.FC<StatsViewProps> = (props) => {
  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
          Stats &amp; Analytics
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Targets ({props.profile.heightCm} cm · {props.profile.currentWeightKg} →{' '}
          {props.profile.goalWeightKg} kg), 7-day protein streak &amp; backup
        </p>
      </div>

      <CommandCenter {...props} />
    </div>
  );
};
