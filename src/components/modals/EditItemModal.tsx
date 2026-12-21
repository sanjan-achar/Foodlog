import React, { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { DietType, LoggedMealItem } from '../../types';
import { DietMark } from '../DietMark';
import { round1 } from '../../utils/mealParser';

interface EditItemModalProps {
  open: boolean;
  item: LoggedMealItem | null;
  onClose: () => void;
  onSave: (updated: Partial<LoggedMealItem>) => void;
}

export const EditItemModal: React.FC<EditItemModalProps> = ({ open, item, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [servingLabel, setServingLabel] = useState('');
  const [diet, setDiet] = useState<DietType>('veg');
  const [kcal, setKcal] = useState('0');
  const [protein, setProtein] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');

  useEffect(() => {
    if (item) {
      setName(item.name);
      setServingLabel(item.servingLabel);
      setDiet(item.diet);
      setKcal(String(item.kcal));
      setProtein(String(item.protein));
      setCarbs(String(item.carbs));
      setFat(String(item.fat));
    }
  }, [item]);

  if (!open || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextKcal = Math.max(0, Math.round(parseFloat(kcal) || 0));
    const nextP = Math.max(0, round1(parseFloat(protein) || 0));
    const nextC = Math.max(0, round1(parseFloat(carbs) || 0));
    const nextF = Math.max(0, round1(parseFloat(fat) || 0));
    const mult = item.multiplier || 1;
    onSave({
      name: name.trim() || item.name,
      servingLabel: servingLabel.trim() || item.servingLabel,
      diet,
      kcal: nextKcal,
      protein: nextP,
      carbs: nextC,
      fat: nextF,
      baseKcal: Math.round(nextKcal / mult),
      baseProtein: round1(nextP / mult),
      baseCarbs: round1(nextC / mult),
      baseFat: round1(nextF / mult),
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
            <Pencil className="w-4 h-4" />
            <span>Edit Logged Item</span>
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
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Dish Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Serving Label
              </label>
              <input
                type="text"
                value={servingLabel}
                onChange={(e) => setServingLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand/60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Dietary Type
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

          <div className="grid grid-cols-4 gap-2.5">
            {[
              { label: 'kcal', val: kcal, set: setKcal, accent: 'focus:ring-brand' },
              { label: 'Protein (g)', val: protein, set: setProtein, accent: 'focus:ring-emeraldAccent' },
              { label: 'Carbs (g)', val: carbs, set: setCarbs, accent: 'focus:ring-brand' },
              { label: 'Fat (g)', val: fat, set: setFat, accent: 'focus:ring-amberAccent' },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1 truncate">
                  {field.label}
                </label>
                <input
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className={`w-full px-2.5 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white tabular-nums outline-none focus:ring-2 ${field.accent}`}
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl brand-gradient text-brand-ink font-semibold text-sm shadow-glow active:scale-[0.98] transition-transform"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
