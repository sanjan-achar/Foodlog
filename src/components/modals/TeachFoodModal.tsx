import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { DietType, FoodCategory, FoodItem } from '../../types';
import { FOOD_CATEGORIES } from '../../data/indianFoods';
import { DietMark } from '../DietMark';
import { round1 } from '../../utils/mealParser';

interface TeachFoodModalProps {
  open: boolean;
  initialName: string;
  onClose: () => void;
  onTeach: (food: Omit<FoodItem, 'id' | 'isCustom'>) => void;
}

export const TeachFoodModal: React.FC<TeachFoodModalProps> = ({
  open,
  initialName,
  onClose,
  onTeach,
}) => {
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<FoodCategory>('Snacks & Drinks');
  const [diet, setDiet] = useState<DietType>('veg');
  const [servingLabel, setServingLabel] = useState('1 serving');
  const [kcal, setKcal] = useState('250');
  const [protein, setProtein] = useState('12');
  const [carbs, setCarbs] = useState('30');
  const [fat, setFat] = useState('8');

  useEffect(() => {
    setName(initialName);
    if (/\b(egg|anda|muttai|omelette|omlette)\b/i.test(initialName)) {
      setDiet('egg');
    } else {
      setDiet('veg');
    }
  }, [initialName, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onTeach({
      name: name.trim(),
      category,
      diet,
      servingLabel: servingLabel.trim() || '1 serving',
      kcal: Math.max(0, Math.round(parseFloat(kcal) || 0)),
      protein: Math.max(0, round1(parseFloat(protein) || 0)),
      carbs: Math.max(0, round1(parseFloat(carbs) || 0)),
      fat: Math.max(0, round1(parseFloat(fat) || 0)),
      aliases: [name.trim().toLowerCase()],
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-2xl overflow-hidden animate-slide-up safe-pb"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-daylight-border dark:border-midnight-border">
          <div className="flex items-center gap-2 text-brand font-semibold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>+ Teach BiteLog</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-daylight-elevated dark:hover:bg-midnight-elevated text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Save this dish to your personal dictionary so BiteLog recognizes it instantly next time you chat.
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Dish Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mom's Masala Maggi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand/60"
              >
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Dietary Badge
              </label>
              <div className="grid grid-cols-2 gap-2 h-[44px]">
                <button
                  type="button"
                  onClick={() => setDiet('veg')}
                  className={`rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold border transition-colors ${
                    diet === 'veg'
                      ? 'border-emeraldAccent bg-emeraldAccent/15 text-emeraldAccent'
                      : 'border-daylight-border dark:border-midnight-border text-slate-500'
                  }`}
                >
                  <DietMark diet="veg" size="xs" /> Veg
                </button>
                <button
                  type="button"
                  onClick={() => setDiet('egg')}
                  className={`rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold border transition-colors ${
                    diet === 'egg'
                      ? 'border-amberAccent bg-amberAccent/15 text-amberAccent'
                      : 'border-daylight-border dark:border-midnight-border text-slate-500'
                  }`}
                >
                  <DietMark diet="egg" size="xs" /> Egg
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Default Serving Size
            </label>
            <input
              type="text"
              value={servingLabel}
              onChange={(e) => setServingLabel(e.target.value)}
              placeholder="e.g. 1 bowl (220g)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand/60"
            />
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {[
              { label: 'kcal', val: kcal, set: setKcal },
              { label: 'Prot (g)', val: protein, set: setProtein },
              { label: 'Carb (g)', val: carbs, set: setCarbs },
              { label: 'Fat (g)', val: fat, set: setFat },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {f.label}
                </label>
                <input
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white tabular-nums outline-none focus:ring-2 focus:ring-brand/60"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl brand-gradient text-brand-ink font-semibold text-sm shadow-glow active:scale-[0.98] transition-transform"
          >
            Save &amp; Log to Meal
          </button>
        </div>
      </form>
    </div>
  );
};
