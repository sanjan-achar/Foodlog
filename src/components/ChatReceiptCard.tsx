import React from 'react';
import {
  ArrowLeftRight,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { ChatReceiptEntry, LoggedMealItem } from '../types';
import { sumReceiptMacros } from '../hooks/useBiteLogStore';
import { DietMark } from './DietMark';
import { ChefBotIcon } from './ChefBotIcon';

interface ChatReceiptCardProps {
  entry: ChatReceiptEntry;
  onScaleReceipt: (receiptId: string, delta: number) => void;
  onSavePreset: (entry: ChatReceiptEntry) => void;
  onDeleteReceipt: (receiptId: string) => void;
  onSwapItem: (receiptId: string, item: LoggedMealItem) => void;
  onEditItem: (receiptId: string, item: LoggedMealItem) => void;
  onTeachItem: (receiptId: string, item: LoggedMealItem) => void;
  onDeleteItem: (receiptId: string, itemId: string) => void;
}

export const ChatReceiptCard: React.FC<ChatReceiptCardProps> = ({
  entry,
  onScaleReceipt,
  onSavePreset,
  onDeleteReceipt,
  onSwapItem,
  onEditItem,
  onTeachItem,
  onDeleteItem,
}) => {
  const totals = sumReceiptMacros(entry);
  const hasValidItem = entry.items.some((i) => !i.isUnknown);

  return (
    <div className="space-y-2 animate-slide-up">
      {/* User chat bubble (right-aligned) */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-md px-3.5 py-2 brand-gradient text-brand-ink shadow-sm">
          <p className="text-[13px] font-medium leading-snug break-words">{entry.rawInput}</p>
          <div className="text-[10px] text-brand-ink/70 text-right mt-0.5 tabular-nums">
            {entry.timestamp}
          </div>
        </div>
      </div>

      {/* BiteLog receipt card (left-aligned) */}
      <div className="flex items-start gap-2">
        <div className="mt-0.5 hidden sm:block">
          <ChefBotIcon size={28} />
        </div>
        <div className="flex-1 min-w-0 rounded-2xl rounded-tl-md bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-lightCard dark:shadow-card overflow-hidden">
          {/* Receipt Header */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-daylight-elevated/70 dark:bg-midnight-elevated/70 border-b border-daylight-border dark:border-midnight-border">
            <div className="flex items-center gap-2 min-w-0">
              <ChefBotIcon size={20} className="sm:hidden" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand shrink-0">
                {entry.source === 'recipe'
                  ? 'Recipe Receipt'
                  : entry.source === 'preset'
                  ? 'Preset Receipt'
                  : entry.source === 'directory'
                  ? 'Quick Log'
                  : 'Meal Receipt'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs tabular-nums shrink-0">
              <span className="font-bold text-slate-900 dark:text-white">
                {totals.kcal} kcal
              </span>
              <span className="font-semibold text-emeraldAccent">{totals.protein}g P</span>
            </div>
          </div>

          {/* Two-line mobile-friendly item rows (zero dish name truncation!) */}
          <div className="divide-y divide-daylight-border/70 dark:divide-midnight-border/70">
            {entry.items.map((item) => (
              <div key={item.id} className="px-3.5 py-2.5 space-y-1.5">
                {/* Line 1: Diet mark + full dish name + kcal */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <div className="mt-[3px]">
                      <DietMark diet={item.diet} size="xs" />
                    </div>
                    <span
                      className={`text-[13px] font-semibold leading-snug break-words ${
                        item.isUnknown
                          ? 'text-amberAccent'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[13px] font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {item.isUnknown ? '—' : `${item.kcal} kcal`}
                    </span>
                  </div>
                </div>

                {/* Line 2: Serving size + P/C/F macros + Swap/Edit actions */}
                {item.isUnknown ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 pl-[22px]">
                    <span className="text-[11px] text-amberAccent/90">
                      Not in dictionary yet
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onTeachItem(entry.id, item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand/15 text-brand hover:bg-brand/25 text-[11px] font-semibold transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        + Teach BiteLog
                      </button>
                      <button
                        onClick={() => onSwapItem(entry.id, item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-daylight-elevated dark:bg-midnight-elevated text-slate-600 dark:text-slate-300 text-[11px] font-medium"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        Swap
                      </button>
                      <button
                        onClick={() => onDeleteItem(entry.id, item.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-coralAccent"
                        aria-label="Remove unknown item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-y-1.5 gap-x-2 pl-[22px]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {item.servingLabel}
                      </span>
                      <span className="text-slate-300 dark:text-midnight-border">•</span>
                      <span className="font-semibold text-emeraldAccent">{item.protein}p</span>
                      <span className="font-semibold text-brand">{item.carbs}c</span>
                      <span className="font-semibold text-amberAccent">{item.fat}f</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => onSwapItem(entry.id, item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-daylight-elevated dark:bg-midnight-elevated hover:bg-brand/15 hover:text-brand text-slate-600 dark:text-slate-300 text-[10.5px] font-semibold transition-colors"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        Swap
                      </button>
                      <button
                        onClick={() => onEditItem(entry.id, item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-daylight-elevated dark:bg-midnight-elevated hover:bg-brand/15 hover:text-brand text-slate-600 dark:text-slate-300 text-[10.5px] font-semibold transition-colors"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Receipt Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-daylight-elevated/50 dark:bg-midnight-elevated/50 border-t border-daylight-border dark:border-midnight-border">
            <div className="flex items-center gap-1.5">
              {hasValidItem && (
                <>
                  <button
                    onClick={() => onScaleReceipt(entry.id, -0.5)}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:border-brand/50 active:scale-95 transition-all"
                    title="Decrease portions by 0.5x"
                  >
                    <Minus className="w-3 h-3" />
                    0.5x
                  </button>
                  <button
                    onClick={() => onScaleReceipt(entry.id, 0.5)}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:border-brand/50 active:scale-95 transition-all"
                    title="Increase portions by 0.5x"
                  >
                    <Plus className="w-3 h-3" />
                    0.5x
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {hasValidItem && (
                <button
                  onClick={() => onSavePreset(entry)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amberAccent/15 text-amberAccent hover:bg-amberAccent/25 text-[11px] font-semibold transition-colors active:scale-95"
                >
                  <Star className="w-3 h-3 fill-amberAccent" />
                  Save Preset
                </button>
              )}
              <button
                onClick={() => onDeleteReceipt(entry.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-400 hover:text-coralAccent hover:bg-coralAccent/10 text-[11px] font-medium transition-colors"
                aria-label="Delete meal receipt"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
