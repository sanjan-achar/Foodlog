import React, { useMemo, useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { MEAL_SLOTS, RECIPES } from '../data/recipes';
import { DietType, MealSlot, Recipe } from '../types';
import { DietMark } from '../components/DietMark';
import { RecipeIllustration } from '../components/RecipeIllustrations';
import { RecipeModal } from '../components/modals/RecipeModal';

interface RecipesViewProps {
  onLogRecipe: (recipe: Recipe) => void;
}

export const RecipesView: React.FC<RecipesViewProps> = ({ onLogRecipe }) => {
  const [selectedSlot, setSelectedSlot] = useState<'All' | MealSlot>('All');
  const [selectedDiet, setSelectedDiet] = useState<'all' | DietType>('all');
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);

  const filtered = useMemo(() => {
    return RECIPES.filter((r) => {
      if (selectedSlot !== 'All' && r.slot !== selectedSlot) return false;
      if (selectedDiet !== 'all' && r.diet !== selectedDiet) return false;
      return true;
    });
  }, [selectedDiet, selectedSlot]);

  return (
    <div className="px-3.5 md:px-1 pt-3 pb-24 md:pb-8 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
            High-Protein Indian Recipes
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {RECIPES.length} curated lacto-veg &amp; egg meals · tap any card for steps
          </p>
        </div>
        {/* Diet Filter Chips */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-midnight-card p-1 rounded-xl border border-daylight-border dark:border-midnight-border self-start sm:self-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'veg', label: 'Pure Veg', diet: 'veg' as DietType },
            { id: 'egg', label: 'Egg Specials', diet: 'egg' as DietType },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSelectedDiet(opt.id as 'all' | DietType)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                selectedDiet === opt.id
                  ? 'bg-brand text-brand-ink shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-daylight-elevated dark:hover:bg-midnight-elevated'
              }`}
            >
              {opt.diet && <DietMark diet={opt.diet} size="xs" />}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Meal Slot Filter Pills */}
      <div className="flex items-center md:flex-wrap gap-2 overflow-x-auto md:overflow-visible no-scrollbar pb-0.5">
        {(['All', ...MEAL_SLOTS] as const).map((slot) => (
          <button
            key={slot}
            onClick={() => setSelectedSlot(slot)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              selectedSlot === slot
                ? 'bg-brand/15 border-brand text-brand'
                : 'bg-white dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-slate-600 dark:text-slate-300'
            }`}
          >
            {slot}
          </button>
        ))}
      </div>

      {/* Recipe Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2 gap-3.5">
        {filtered.map((recipe) => (
          <div
            key={recipe.id}
            onClick={() => setActiveRecipe(recipe)}
            className="group cursor-pointer rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border overflow-hidden shadow-lightCard dark:shadow-card hover:border-brand/50 transition-all flex flex-col"
          >
            <div className="relative p-2.5 pb-0">
              <RecipeIllustration kind={recipe.illustration} className="w-full h-32 rounded-xl" />
              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold">
                <DietMark diet={recipe.diet} size="xs" />
                <span>{recipe.slot}</span>
              </div>
              <div className="absolute top-4 right-4 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium tabular-nums">
                <Clock className="w-3 h-3" />
                {recipe.prepMinutes + recipe.cookMinutes}m
              </div>
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-brand transition-colors">
                  {recipe.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {recipe.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-daylight-border/70 dark:border-midnight-border/70">
                <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                  <span className="text-slate-900 dark:text-white">{recipe.kcal} kcal</span>
                  <span className="text-emeraldAccent">{recipe.protein}p</span>
                  <span className="text-brand">{recipe.carbs}c</span>
                  <span className="text-amberAccent">{recipe.fat}f</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLogRecipe(recipe);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand/15 text-brand hover:bg-brand hover:text-brand-ink text-[11px] font-semibold transition-colors active:scale-95 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  Log Meal
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-sm text-slate-400">
          No recipes match this filter. Try switching diet or meal slot.
        </div>
      )}

      <RecipeModal
        recipe={activeRecipe}
        onClose={() => setActiveRecipe(null)}
        onLog={onLogRecipe}
      />
    </div>
  );
};
