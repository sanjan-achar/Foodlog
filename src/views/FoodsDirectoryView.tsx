import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { FOOD_CATEGORIES } from '../data/indianFoods';
import { DietType, FoodCategory, FoodItem } from '../types';
import { DietMark } from '../components/DietMark';
import { normalizeIndianText } from '../utils/mealParser';

interface FoodsDirectoryViewProps {
  allFoods: FoodItem[];
  onLogFood: (food: FoodItem) => void;
  onOpenTeachFood: () => void;
}

export const FoodsDirectoryView: React.FC<FoodsDirectoryViewProps> = ({
  allFoods,
  onLogFood,
  onOpenTeachFood,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>('All');
  const [dietFilter, setDietFilter] = useState<'all' | DietType>('all');

  const filtered = useMemo(() => {
    const q = normalizeIndianText(query);
    return allFoods.filter((food) => {
      if (selectedCategory !== 'All' && food.category !== selectedCategory) return false;
      if (dietFilter !== 'all' && food.diet !== dietFilter) return false;
      if (!q) return true;
      const haystack = normalizeIndianText(
        `${food.name} ${food.category} ${(food.aliases ?? []).join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [allFoods, dietFilter, query, selectedCategory]);

  return (
    <div className="px-3.5 md:px-1 pt-3 pb-24 md:pb-8 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
            Indian Foods Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {allFoods.length} South &amp; North Indian foods with 1-tap logging
          </p>
        </div>
        <button
          onClick={onOpenTeachFood}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand/15 text-brand hover:bg-brand/25 text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Custom
        </button>
      </div>

      {/* Search & Diet Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search idly, soya pulav, paneer, omelette..."
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-brand/60"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 bg-white dark:bg-midnight-card p-1 rounded-xl border border-daylight-border dark:border-midnight-border self-start sm:self-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'veg', label: 'Veg', diet: 'veg' as DietType },
            { id: 'egg', label: 'Egg', diet: 'egg' as DietType },
          ].map((d) => (
            <button
              key={d.id}
              onClick={() => setDietFilter(d.id as 'all' | DietType)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                dietFilter === d.id
                  ? 'bg-brand text-brand-ink'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              {d.diet && <DietMark diet={d.diet} size="xs" />}
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['All', ...FOOD_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-semibold border transition-all whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-brand/15 border-brand text-brand'
                : 'bg-white dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results Count */}
      <div className="text-[11px] font-medium text-slate-400 tabular-nums px-0.5">
        Showing {filtered.length} {filtered.length === 1 ? 'dish' : 'dishes'}
      </div>

      {/* Directory List */}
      <div className="grid grid-cols-1 gap-2">
        {filtered.map((food) => (
          <div
            key={food.id}
            className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border hover:border-brand/40 transition-colors"
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="mt-1">
                <DietMark diet={food.diet} size="sm" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-white leading-snug">
                    {food.name}
                  </span>
                  {food.isCustom && (
                    <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-brand/15 text-brand">
                      Custom
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px] tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">{food.servingLabel}</span>
                  <span className="text-slate-300 dark:text-midnight-border">•</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {food.kcal} kcal
                  </span>
                  <span className="font-semibold text-emeraldAccent">{food.protein}p</span>
                  <span className="font-semibold text-brand">{food.carbs}c</span>
                  <span className="font-semibold text-amberAccent">{food.fat}f</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onLogFood(food)}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand/15 text-brand hover:bg-brand hover:text-brand-ink text-xs font-semibold transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              Log
            </button>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="p-8 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-center space-y-3">
          <p className="text-sm text-slate-500">No foods matched “{query}”.</p>
          <button
            onClick={onOpenTeachFood}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl brand-gradient text-brand-ink text-xs font-semibold shadow-glow"
          >
            <Plus className="w-3.5 h-3.5" />
            Teach BiteLog this dish
          </button>
        </div>
      )}
    </div>
  );
};
