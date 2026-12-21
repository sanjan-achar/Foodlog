import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Sparkles, Star, X } from 'lucide-react';
import { ChatReceiptEntry, FoodItem, LoggedMealItem, SavedPreset } from '../types';
import { getAutocompleteContext } from '../utils/mealParser';
import { ChatReceiptCard } from '../components/ChatReceiptCard';
import { DietMark } from '../components/DietMark';
import { ChefBotIcon } from '../components/ChefBotIcon';

interface ChatLogViewProps {
  entries: ChatReceiptEntry[];
  allFoods: FoodItem[];
  presets: SavedPreset[];
  isMobile: boolean;
  keyboardOffset: number;
  isComposerFocused: boolean;
  onComposerFocusChange: (focused: boolean) => void;
  onSend: (text: string) => void;
  onLogPreset: (preset: SavedPreset) => void;
  onDeletePreset: (presetId: string) => void;
  onScaleReceipt: (receiptId: string, delta: number) => void;
  onSavePreset: (entry: ChatReceiptEntry) => void;
  onDeleteReceipt: (receiptId: string) => void;
  onSwapItem: (receiptId: string, item: LoggedMealItem) => void;
  onEditItem: (receiptId: string, item: LoggedMealItem) => void;
  onTeachItem: (receiptId: string, item: LoggedMealItem) => void;
  onDeleteItem: (receiptId: string, itemId: string) => void;
}

const QUICK_EXAMPLES = [
  '50g soya chunks, 2 roti',
  '1.5 scoops whey + filter coffee',
  'half plate paneer biriyani',
  'biriyani 480 kcal 16p 60c 15f',
];

export const ChatLogView: React.FC<ChatLogViewProps> = ({
  entries,
  allFoods,
  presets,
  isMobile,
  keyboardOffset,
  isComposerFocused,
  onComposerFocusChange,
  onSend,
  onLogPreset,
  onDeletePreset,
  onScaleReceipt,
  onSavePreset,
  onDeleteReceipt,
  onSwapItem,
  onEditItem,
  onTeachItem,
  onDeleteItem,
}) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef<number>(entries.length);

  const autocomplete = useMemo(
    () => getAutocompleteContext(input, allFoods),
    [input, allFoods]
  );

  // Only auto-scroll when a NEW meal receipt is appended (never yank scroll on mount/tab switch/delete)
  useEffect(() => {
    if (entries.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    prevCountRef.current = entries.length;
  }, [entries.length]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
    if (isMobile) {
      inputRef.current?.blur();
    }
  };

  const handlePickSuggestion = (food: FoodItem) => {
    const nextText = autocomplete.applySuggestion(food);
    setInput(`${nextText}, `);
    inputRef.current?.focus();
  };

  // Bottom dock offset:
  // On mobile when keyboard is open / input focused -> hide bottom tab bar & snap flush above keyboard!
  // On mobile idle -> sit cleanly above the 64px fixed bottom tab bar + safe area inset.
  const composerStyle: React.CSSProperties | undefined = isMobile
    ? {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom:
          isComposerFocused || keyboardOffset > 0
            ? `${keyboardOffset}px`
            : 'calc(65px + env(safe-area-inset-bottom, 0px))',
        zIndex: 35,
      }
    : undefined;

  return (
    <div className="flex flex-col min-h-full">
      {/* Message Timeline */}
      <div
        className={`flex-1 space-y-4 ${
          isMobile ? 'px-3.5 pt-3 pb-[170px]' : 'px-1 pt-2 pb-4'
        }`}
      >
        {/* Welcome Hint Card if empty */}
        {entries.length === 0 ? (
          <div className="p-5 rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-center space-y-4 animate-fade-in">
            <div className="flex justify-center">
              <ChefBotIcon size={56} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                What did you eat today?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                Chat naturally in Indian terms — supports regional spellings like{' '}
                <em className="text-brand font-medium">pulav</em>,{' '}
                <em className="text-brand font-medium">biriyani</em>,{' '}
                <em className="text-brand font-medium">meal maker</em>, quantities, and inline macros.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setInput(ex)}
                  className="px-3 py-1.5 rounded-full bg-daylight-elevated dark:bg-midnight-elevated hover:bg-brand/15 hover:text-brand text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  “{ex}”
                </button>
              ))}
            </div>
          </div>
        ) : (
          entries.map((entry) => (
            <ChatReceiptCard
              key={entry.id}
              entry={entry}
              onScaleReceipt={onScaleReceipt}
              onSavePreset={onSavePreset}
              onDeleteReceipt={onDeleteReceipt}
              onSwapItem={onSwapItem}
              onEditItem={onEditItem}
              onTeachItem={onTeachItem}
              onDeleteItem={onDeleteItem}
            />
          ))
        )}

        {/* Quick tip pill under timeline */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
          <Sparkles className="w-3 h-3 text-brand" />
          <span>Tip: Try “2 roti + 50g soya + 1 katori dahi”</span>
        </div>

        <div ref={bottomRef} />
      </div>

      {/* Chat Composer (Sticky dock on mobile, inline sticky bottom on desktop) */}
      <div
        style={composerStyle}
        className={`${
          isMobile
            ? 'frosted-surface border-t border-daylight-border dark:border-midnight-border px-3 pt-2 pb-2 transition-all duration-150'
            : 'sticky bottom-0 frosted-surface pt-2.5 pb-4 mt-auto border-t border-daylight-border/70 dark:border-midnight-border/70'
        }`}
      >
        {/* Live Horizontal Autocomplete Tray OR 1-Tap Presets */}
        {autocomplete.suggestions.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            {autocomplete.suggestions.map((food) => (
              <button
                key={food.id}
                type="button"
                onMouseDown={(e) => {
                  // Prevent blur before click on desktop/mobile
                  e.preventDefault();
                }}
                onClick={() => handlePickSuggestion(food)}
                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white dark:bg-midnight-card border border-brand/40 shadow-sm hover:border-brand transition-colors active:scale-95"
              >
                <DietMark diet={food.diet} size="xs" />
                <span className="text-[11.5px] font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {food.name}
                </span>
                <span className="text-[10px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                  {food.kcal}
                </span>
                <span className="text-[10px] font-bold text-emeraldAccent tabular-nums whitespace-nowrap">
                  {food.protein}p
                </span>
              </button>
            ))}
          </div>
        ) : (
          presets.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  className="shrink-0 inline-flex items-center rounded-full bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onLogPreset(preset)}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:text-brand active:scale-95 transition-all whitespace-nowrap"
                  >
                    <Star className="w-2.5 h-2.5 text-amberAccent fill-amberAccent shrink-0" />
                    <DietMark diet={preset.diet} size="xs" />
                    <span>{preset.name}</span>
                    <span className="text-[10px] text-emeraldAccent tabular-nums">
                      {preset.totalProtein}p
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`Remove preset ${preset.name}`}
                    className="pr-2 pl-0.5 py-1 text-slate-400 hover:text-coralAccent"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {/* Chat Input Bar */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => onComposerFocusChange(true)}
              onBlur={() => {
                // Delay briefly so autocomplete taps register before unfocus
                window.setTimeout(() => onComposerFocusChange(false), 120);
              }}
              placeholder="e.g. 2 roti, 50g soya chunks, 1 egg..."
              enterKeyHint="send"
              className="w-full h-11 pl-4 pr-9 rounded-2xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-brand/60 shadow-sm"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                aria-label="Clear input"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Log meal"
            className="w-11 h-11 rounded-2xl brand-gradient text-brand-ink flex items-center justify-center shrink-0 shadow-glow disabled:opacity-45 disabled:shadow-none active:scale-95 transition-all"
          >
            <Send className="w-[18px] h-[18px]" />
          </button>
        </form>
      </div>
    </div>
  );
};
