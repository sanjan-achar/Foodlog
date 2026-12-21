import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Search, X } from 'lucide-react';
import { FoodItem, LoggedMealItem } from '../../types';
import { DietMark } from '../DietMark';
import { normalizeIndianText } from '../../utils/mealParser';

interface SwapModalProps {
  open: boolean;
  targetItem: LoggedMealItem | null;
  foods: FoodItem[];
  onClose: () => void;
  onSelect: (food: FoodItem) => void;
}

export const SwapModal: React.FC<SwapModalProps> = ({
  open,
  targetItem,
  foods,
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeIndianText(query);
    if (!q) return foods.slice(0, 40);
    return foods
      .filter((f) => {
        const hay = normalizeIndianText(
          `${f.name} ${f.category} ${(f.aliases ?? []).join(' ')}`
        );
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [foods, query]);

  if (!open || !targetItem) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/65 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[82dvh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-daylight-border dark:border-midnight-border">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-brand font-semibold text-sm">
              <ArrowLeftRight className="w-4 h-4" />
              <span>Swap Dish</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Replacing: <strong className="text-slate-800 dark:text-slate-200">{targetItem.name}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-daylight-elevated dark:hover:bg-midnight-elevated text-slate-500"
            aria-label="Close swap modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-daylight-border dark:border-midnight-border">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search replacement (e.g. soya pulao, egg bhurji)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-brand/60"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 safe-pb divide-y divide-daylight-border/70 dark:divide-midnight-border/70">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">
              No matching Indian dishes found.
            </p>
          ) : (
            filtered.map((food) => (
              <button
                key={food.id}
                onClick={() => {
                  onSelect(food);
                  setQuery('');
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-3 text-left rounded-xl hover:bg-daylight-elevated dark:hover:bg-midnight-elevated transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-1">
                    <DietMark diet={food.diet} size="sm" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {food.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {food.servingLabel} · {food.category}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {food.kcal} <span className="text-[10px] font-medium text-slate-400">kcal</span>
                  </div>
                  <div className="text-[11px] font-semibold text-emeraldAccent">
                    {food.protein}g P
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
