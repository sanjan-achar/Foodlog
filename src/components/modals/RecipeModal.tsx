import React from 'react';
import { Clock, Flame, Plus, Sparkles, X } from 'lucide-react';
import { Recipe } from '../../types';
import { DietMark } from '../DietMark';
import { RecipeIllustration } from '../RecipeIllustrations';

interface RecipeModalProps {
  recipe: Recipe | null;
  onClose: () => void;
  onLog: (recipe: Recipe) => void;
}

export const RecipeModal: React.FC<RecipeModalProps> = ({ recipe, onClose, onLog }) => {
  if (!recipe) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle for mobile bottom sheet feel */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-midnight-border" />
        </div>

        <div className="relative p-4 pb-0 shrink-0">
          <RecipeIllustration kind={recipe.illustration} className="w-full h-36 rounded-2xl object-cover" />
          <button
            onClick={onClose}
            aria-label="Close recipe"
            className="absolute top-6 right-6 p-2 rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2.5 left-6 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[11px] font-medium">
            <DietMark diet={recipe.diet} size="xs" />
            <span>{recipe.diet === 'veg' ? 'Pure Veg' : 'Egg Special'}</span>
            <span>·</span>
            <span>{recipe.slot}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {recipe.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{recipe.subtitle}</p>
            <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-brand" />
                {recipe.prepMinutes + recipe.cookMinutes} min total
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amberAccent" />
                {recipe.servingLabel}
              </span>
            </div>
          </div>

          {/* Macro Summary Strip */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Calories', val: `${recipe.kcal}`, unit: 'kcal', color: 'text-slate-900 dark:text-white' },
              { label: 'Protein', val: `${recipe.protein}`, unit: 'g', color: 'text-emeraldAccent' },
              { label: 'Carbs', val: `${recipe.carbs}`, unit: 'g', color: 'text-brand' },
              { label: 'Fat', val: `${recipe.fat}`, unit: 'g', color: 'text-amberAccent' },
            ].map((m) => (
              <div
                key={m.label}
                className="p-2.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-center"
              >
                <div className={`text-base font-bold tabular-nums leading-tight ${m.color}`}>
                  {m.val}
                  <span className="text-[10px] font-medium ml-0.5 text-slate-400">{m.unit}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{m.label}</div>
              </div>
            ))}
          </div>

          {/* Ingredients */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Ingredients
            </h3>
            <ul className="space-y-1.5">
              {recipe.ingredients.map((ing, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand mt-1.5 shrink-0" />
                  <span>{ing}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Steps */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Method
            </h3>
            <ol className="space-y-2.5">
              {recipe.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                >
                  <span className="w-5 h-5 rounded-full bg-brand/15 text-brand font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {recipe.proTip && (
            <div className="p-3 rounded-xl bg-emeraldAccent/10 border border-emeraldAccent/25 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emeraldAccent shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong className="text-emeraldAccent">Macro Tip:</strong> {recipe.proTip}
              </p>
            </div>
          )}
        </div>

        <div className="p-4 pt-3 border-t border-daylight-border dark:border-midnight-border bg-white dark:bg-midnight-card safe-pb shrink-0">
          <button
            onClick={() => {
              onLog(recipe);
              onClose();
            }}
            className="w-full py-3 rounded-xl brand-gradient text-brand-ink font-semibold text-sm flex items-center justify-center gap-2 shadow-glow active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4" />
            Log Meal · {recipe.kcal} kcal · {recipe.protein}g P
          </button>
        </div>
      </div>
    </div>
  );
};
