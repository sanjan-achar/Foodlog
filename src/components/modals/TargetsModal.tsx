import React, { useMemo, useState } from 'react';
import { Calculator, Target, X } from 'lucide-react';
import { MacroTargets, UserProfile } from '../../types';

interface TargetsModalProps {
  open: boolean;
  targets: MacroTargets;
  profile: UserProfile;
  onClose: () => void;
  onSave: (targets: MacroTargets, profile: UserProfile) => void;
}

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: 'Sedentary (Desk job)' },
  { value: 1.375, label: 'Light (1–3 workouts/wk)' },
  { value: 1.45, label: 'Moderate (3–4 workouts/wk)' },
  { value: 1.55, label: 'Active (4–5 workouts/wk)' },
  { value: 1.725, label: 'Very Active (6+ days)' },
];

export const TargetsModal: React.FC<TargetsModalProps> = ({
  open,
  targets,
  profile,
  onClose,
  onSave,
}) => {
  const [kcal, setKcal] = useState(targets.kcal);
  const [protein, setProtein] = useState(targets.protein);
  const [carbs, setCarbs] = useState(targets.carbs);
  const [fat, setFat] = useState(targets.fat);
  const [waterGoalMl, setWaterGoalMl] = useState(targets.waterGoalMl);

  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [currentWeightKg, setCurrentWeightKg] = useState(profile.currentWeightKg);
  const [goalWeightKg, setGoalWeightKg] = useState(profile.goalWeightKg);
  const [age, setAge] = useState(profile.age);
  const [sex, setSex] = useState<'male' | 'female'>(profile.sex);
  const [activityFactor, setActivityFactor] = useState(profile.activityFactor);
  const [dailyDeficit, setDailyDeficit] = useState(profile.dailyDeficit);

  const calc = useMemo(() => {
    // Mifflin-St Jeor BMR
    const bmr =
      sex === 'male'
        ? 10 * currentWeightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * currentWeightKg + 6.25 * heightCm - 5 * age - 161;
    const tdee = Math.round(bmr * activityFactor);
    const cutKcal = Math.max(1200, Math.round((tdee - dailyDeficit) / 25) * 25);
    const recProtein = Math.round(goalWeightKg * 1.65); // ~162g at 98kg goal weight
    const recFat = Math.round((cutKcal * 0.27) / 9);
    const recCarbs = Math.max(50, Math.round((cutKcal - recProtein * 4 - recFat * 9) / 4));
    const kgToLose = Math.max(0, currentWeightKg - goalWeightKg);
    const weeksEst = dailyDeficit > 0 ? Math.round((kgToLose * 7700) / (dailyDeficit * 7)) : 0;

    return {
      bmr: Math.round(bmr),
      tdee,
      cutKcal,
      recProtein,
      recCarbs,
      recFat,
      weeksEst,
    };
  }, [age, activityFactor, currentWeightKg, dailyDeficit, goalWeightKg, heightCm, sex]);

  if (!open) return null;

  const applyCalculated = () => {
    setKcal(calc.cutKcal);
    setProtein(calc.recProtein);
    setCarbs(calc.recCarbs);
    setFat(calc.recFat);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        kcal: Math.max(1000, Math.round(kcal)),
        protein: Math.max(40, Math.round(protein)),
        carbs: Math.max(20, Math.round(carbs)),
        fat: Math.max(20, Math.round(fat)),
        waterGoalMl: Math.max(1000, Math.round(waterGoalMl)),
        creatineGoalG: 5,
      },
      {
        heightCm,
        currentWeightKg,
        goalWeightKg,
        age,
        sex,
        activityFactor,
        dailyDeficit,
      }
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-daylight-border dark:border-midnight-border shrink-0">
          <div className="flex items-center gap-2 text-brand font-semibold text-sm">
            <Target className="w-4 h-4" />
            <span>Macro Targets &amp; BMR/TDEE Cut Calculator</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-daylight-elevated dark:hover:bg-midnight-elevated text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 safe-pb">
          {/* Interactive BMR/TDEE Calculator */}
          <div className="p-4 rounded-2xl bg-daylight-elevated dark:bg-midnight-elevated border border-daylight-border dark:border-midnight-border space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Calculator className="w-3.5 h-3.5 text-brand" />
                <span>Cut Calculator (Mifflin-St Jeor)</span>
              </div>
              <span className="text-[11px] font-medium text-emeraldAccent tabular-nums">
                Est. ~{calc.weeksEst} wks to {goalWeightKg} kg
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-midnight-card tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Current (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-midnight-card tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Goal (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={goalWeightKg}
                  onChange={(e) => setGoalWeightKg(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-midnight-card tabular-nums outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-midnight-card tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Sex</label>
                <div className="grid grid-cols-2 gap-1.5 h-[40px]">
                  {(['male', 'female'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSex(s)}
                      className={`rounded-xl text-xs font-semibold capitalize border transition-colors ${
                        sex === s
                          ? 'bg-brand text-brand-ink border-brand'
                          : 'bg-white dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-slate-500'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Activity Level</label>
                <select
                  value={activityFactor}
                  onChange={(e) => setActivityFactor(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-midnight-card text-xs outline-none"
                >
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">
                  Daily Deficit ({dailyDeficit} kcal)
                </label>
                <input
                  type="range"
                  min={250}
                  max={1000}
                  step={50}
                  value={dailyDeficit}
                  onChange={(e) => setDailyDeficit(Number(e.target.value))}
                  className="w-full accent-brand mt-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-daylight-border dark:border-midnight-border">
              <div className="text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                BMR <strong>{calc.bmr}</strong> · TDEE <strong>{calc.tdee}</strong> · Rec:{' '}
                <strong className="text-brand">{calc.cutKcal} kcal</strong>
              </div>
              <button
                type="button"
                onClick={applyCalculated}
                className="px-3 py-1.5 rounded-lg bg-brand/15 text-brand hover:bg-brand/25 text-xs font-semibold transition-colors"
              >
                Apply to Targets
              </button>
            </div>
          </div>

          {/* Direct Macro Targets */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Daily Targets
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Calories</label>
                <input
                  type="number"
                  value={kcal}
                  onChange={(e) => setKcal(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated font-semibold tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-emeraldAccent font-medium mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated font-semibold tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-brand font-medium mb-1">Carbs (g)</label>
                <input
                  type="number"
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated font-semibold tabular-nums outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-amberAccent font-medium mb-1">Fat (g)</label>
                <input
                  type="number"
                  value={fat}
                  onChange={(e) => setFat(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated font-semibold tabular-nums outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-cyanAccent font-medium mb-1">
                Hydration Goal (ml)
              </label>
              <input
                type="number"
                step={250}
                value={waterGoalMl}
                onChange={(e) => setWaterGoalMl(Number(e.target.value) || 2500)}
                className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated font-semibold tabular-nums outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl brand-gradient text-brand-ink font-semibold text-sm shadow-glow active:scale-[0.98] transition-transform"
          >
            Save Targets
          </button>
        </div>
      </form>
    </div>
  );
};
