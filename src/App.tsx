import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Moon,
  Sun,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { ActiveTab, FoodItem, LoggedMealItem } from './types';
import { useBiteLogStore } from './hooks/useBiteLogStore';
import { useCloudSync } from './hooks/useCloudSync';
import { useKeyboardViewport } from './hooks/useKeyboardViewport';
import { formatFriendlyDate, shiftISODate } from './utils/dateUtils';
import { ChefBotIcon } from './components/ChefBotIcon';
import { MobileHud } from './components/MobileHud';
import { CommandCenter } from './components/CommandCenter';
import { SyncBadge } from './components/SyncBadge';
import { ChatLogView } from './views/ChatLogView';
import { RecipesView } from './views/RecipesView';
import { FoodsDirectoryView } from './views/FoodsDirectoryView';
import { StatsView } from './views/StatsView';
import { SwapModal } from './components/modals/SwapModal';
import { EditItemModal } from './components/modals/EditItemModal';
import { TeachFoodModal } from './components/modals/TeachFoodModal';
import { TargetsModal } from './components/modals/TargetsModal';
import { AuthModal } from './components/modals/AuthModal';

export function App() {
  const store = useBiteLogStore();
  const cloud = useCloudSync({
    buildPayload: store.buildSyncPayload,
    applyCloudPayload: store.applyCloudPayload,
    stateRevision: store.stateRevision,
    showToast: store.showToast,
  });
  const { keyboardOffset, isMobile } = useKeyboardViewport();

  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [isComposerFocused, setIsComposerFocused] = useState(false);

  // Modal states
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [swapState, setSwapState] = useState<{
    receiptId: string;
    item: LoggedMealItem;
  } | null>(null);
  const [editState, setEditState] = useState<{
    receiptId: string;
    item: LoggedMealItem;
  } | null>(null);
  const [teachState, setTeachState] = useState<{
    initialName: string;
    attachTo?: { receiptId: string; itemId: string };
  } | null>(null);

  const handleExportJSON = () => {
    const json = store.exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitelog-backup-${store.selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    store.showToast('JSON backup exported!');
  };

  const handleTeachSave = (foodInput: Omit<FoodItem, 'id' | 'isCustom'>) => {
    const food = store.teachCustomFood(foodInput, teachState?.attachTo);
    // If opened standalone from Indian Foods directory, log it immediately
    if (!teachState?.attachTo) {
      store.logFoodItem(food, 1);
    }
  };

  // Hide mobile bottom tab bar when chat composer is focused (iOS keyboard-aware docking)
  const hideBottomBar = isMobile && activeTab === 'chat' && (isComposerFocused || keyboardOffset > 0);

  return (
    <div className="min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip bg-daylight-bg dark:bg-midnight-bg text-[#393838] dark:text-[#F6F9FC] flex flex-col">
      {/* ================= DESKTOP / TABLET TOP NAV (>= 768px) ================= */}
      <header className="hidden md:block sticky top-0 z-30 frosted-surface border-b border-daylight-border dark:border-midnight-border">
        <div className="max-w-6xl mx-auto px-3 lg:px-5 h-16 flex items-center justify-between gap-2 lg:gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <ChefBotIcon size={32} />
            <div className="min-w-0">
              <div className="text-sm lg:text-base font-bold tracking-tight leading-none text-slate-900 dark:text-white">
                Bite<span className="text-brand">Log</span>
              </div>
              <div className="hidden lg:block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Indian Macro Chat Tracker
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1 p-1 rounded-2xl bg-daylight-elevated dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shrink-0">
            {[
              { id: 'chat' as ActiveTab, label: 'Chat Log', icon: MessageSquareText },
              { id: 'recipes' as ActiveTab, label: 'Recipes', icon: BookOpen },
              { id: 'foods' as ActiveTab, label: 'Indian Foods', icon: UtensilsCrossed },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id || (activeTab === 'stats' && tab.id === 'chat');
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 lg:px-4 py-1.5 lg:py-2 rounded-xl text-[11.5px] lg:text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'brand-gradient text-brand-ink shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-midnight-elevated'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            <div className="flex items-center gap-0.5 rounded-full bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border px-0.5 py-0.5">
              <button
                onClick={() => store.setSelectedDate(shiftISODate(store.selectedDate, -1))}
                className="p-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:text-brand"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] lg:text-xs font-semibold min-w-[60px] lg:min-w-[82px] text-center whitespace-nowrap">
                {formatFriendlyDate(store.selectedDate)}
              </span>
              <button
                onClick={() => store.setSelectedDate(shiftISODate(store.selectedDate, 1))}
                className="p-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:text-brand"
                aria-label="Next day"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <SyncBadge status={cloud.syncStatus} onClick={() => setAuthOpen(true)} compact />
            <button
              onClick={() => setAuthOpen(true)}
              aria-label={cloud.user ? `Account: ${cloud.user.name}` : 'Sign in'}
              className={`h-8 lg:h-9 w-8 lg:w-auto lg:px-3 rounded-full border inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all shrink-0 ${
                cloud.user
                  ? 'brand-gradient border-transparent shadow-sm'
                  : 'bg-white dark:bg-midnight-card border-daylight-border dark:border-midnight-border text-[#393838] dark:text-[#F6F9FC] hover:border-brand/50'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline max-w-[90px] truncate">
                {cloud.user ? cloud.user.name : 'Account'}
              </span>
            </button>
            <button
              onClick={store.toggleTheme}
              aria-label="Toggle theme"
              className="w-8 h-8 lg:w-9 lg:h-9 rounded-full bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border flex items-center justify-center text-[#393838] dark:text-[#F6F9FC] hover:text-brand transition-colors shrink-0"
            >
              {store.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ================= MOBILE STICKY MACRO HUD (< 768px) ================= */}
      <div className="sticky top-0 z-30 md:hidden">
        <MobileHud
          selectedDate={store.selectedDate}
          onSelectDate={store.setSelectedDate}
          totals={store.dayTotals}
          targets={store.targets}
          habits={store.currentDay.habits}
          theme={store.theme}
          onToggleTheme={store.toggleTheme}
          onOpenTargets={() => setTargetsOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          user={cloud.user}
          syncStatus={cloud.syncStatus}
          onToggleCreatine={store.toggleCreatine}
          onAddWater={store.addWater}
        />
      </div>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="flex-1 w-full max-w-6xl mx-auto md:px-5 md:py-5">
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_360px] md:gap-6 items-start">
          {/* Active Left View */}
          <section className="min-w-0 w-full md:min-h-[calc(100dvh-104px)] flex flex-col">
            {(activeTab === 'chat' || (!isMobile && activeTab === 'stats')) && (
              <ChatLogView
                entries={store.currentDay.entries}
                allFoods={store.allFoods}
                presets={store.presets}
                isMobile={isMobile}
                keyboardOffset={keyboardOffset}
                isComposerFocused={isComposerFocused}
                onComposerFocusChange={setIsComposerFocused}
                onSend={store.logChatMessage}
                onLogPreset={store.logPreset}
                onDeletePreset={store.deletePreset}
                onScaleReceipt={store.scaleEntireReceipt}
                onSavePreset={(entry) => store.saveReceiptAsPreset(entry)}
                onDeleteReceipt={store.deleteReceipt}
                onSwapItem={(receiptId, item) => setSwapState({ receiptId, item })}
                onEditItem={(receiptId, item) => setEditState({ receiptId, item })}
                onTeachItem={(receiptId, item) =>
                  setTeachState({
                    initialName: item.name,
                    attachTo: { receiptId, itemId: item.id },
                  })
                }
                onDeleteItem={store.deleteReceiptItem}
              />
            )}

            {activeTab === 'recipes' && (
              <RecipesView
                onLogRecipe={(recipe) => {
                  store.logRecipe(recipe);
                }}
              />
            )}

            {activeTab === 'foods' && (
              <FoodsDirectoryView
                allFoods={store.allFoods}
                onLogFood={(food) => store.logFoodItem(food, 1)}
                onOpenTeachFood={() => setTeachState({ initialName: '' })}
              />
            )}

            {isMobile && activeTab === 'stats' && (
              <StatsView
                selectedDate={store.selectedDate}
                onSelectDate={store.setSelectedDate}
                dayLogs={store.dayLogs}
                totals={store.dayTotals}
                targets={store.targets}
                habits={store.currentDay.habits}
                profile={store.profile}
                weightLogs={store.weightLogs}
                onToggleCreatine={store.toggleCreatine}
                onAddWater={store.addWater}
                onLogWeight={store.logWeight}
                onOpenTargets={() => setTargetsOpen(true)}
                onOpenAuth={() => setAuthOpen(true)}
                user={cloud.user}
                syncStatus={cloud.syncStatus}
                onExportJSON={handleExportJSON}
                onImportJSON={store.importBackupJSON}
              />
            )}
          </section>

          {/* Desktop / Tablet Sticky Command Center Sidebar (>= 768px) */}
          <div className="hidden md:block sticky top-[84px] max-h-[calc(100dvh-96px)] overflow-y-auto no-scrollbar pb-6">
            <CommandCenter
              selectedDate={store.selectedDate}
              onSelectDate={store.setSelectedDate}
              dayLogs={store.dayLogs}
              totals={store.dayTotals}
              targets={store.targets}
              habits={store.currentDay.habits}
              profile={store.profile}
              weightLogs={store.weightLogs}
              onToggleCreatine={store.toggleCreatine}
              onAddWater={store.addWater}
              onLogWeight={store.logWeight}
              onOpenTargets={() => setTargetsOpen(true)}
              onOpenAuth={() => setAuthOpen(true)}
              user={cloud.user}
              syncStatus={cloud.syncStatus}
              onExportJSON={handleExportJSON}
              onImportJSON={store.importBackupJSON}
            />
          </div>
        </div>
      </main>

      {/* ================= MOBILE FIXED 4-TAB BOTTOM NAVIGATION (< 768px) ================= */}
      {!hideBottomBar && (
        <nav
          aria-label="Primary navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 frosted-surface border-t border-daylight-border dark:border-midnight-border safe-pb"
        >
          <div className="grid grid-cols-4 h-16 px-2">
            {[
              { id: 'chat' as ActiveTab, label: 'Chat Log', icon: MessageSquareText },
              { id: 'recipes' as ActiveTab, label: 'Recipes', icon: BookOpen },
              { id: 'foods' as ActiveTab, label: 'Indian Foods', icon: UtensilsCrossed },
              { id: 'stats' as ActiveTab, label: 'Stats', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                    active ? 'text-brand' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`px-3 py-1 rounded-full transition-colors ${
                      active ? 'bg-brand/15' : ''
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* ================= TOAST FEEDBACK ================= */}
      {store.toast && (
        <div className="fixed top-20 md:top-20 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4 w-full max-w-sm flex justify-center">
          <div className="px-4 py-2 rounded-full bg-slate-900/90 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl animate-slide-up whitespace-nowrap">
            {store.toast}
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}
      <SwapModal
        open={Boolean(swapState)}
        targetItem={swapState?.item ?? null}
        foods={store.allFoods}
        onClose={() => setSwapState(null)}
        onSelect={(food) => {
          if (swapState) {
            store.swapReceiptItem(swapState.receiptId, swapState.item.id, food);
          }
        }}
      />

      <EditItemModal
        open={Boolean(editState)}
        item={editState?.item ?? null}
        onClose={() => setEditState(null)}
        onSave={(updated) => {
          if (editState) {
            store.editReceiptItem(editState.receiptId, editState.item.id, updated);
          }
        }}
      />

      <TeachFoodModal
        open={Boolean(teachState)}
        initialName={teachState?.initialName ?? ''}
        onClose={() => setTeachState(null)}
        onTeach={handleTeachSave}
      />

      <TargetsModal
        open={targetsOpen}
        targets={store.targets}
        profile={store.profile}
        onClose={() => setTargetsOpen(false)}
        onSave={(nextTargets, nextProfile) => {
          store.setTargets(nextTargets);
          store.setProfile(nextProfile);
          store.showToast('Macro targets updated!');
        }}
      />

      <AuthModal
        open={authOpen}
        user={cloud.user}
        syncStatus={cloud.syncStatus}
        lastSyncedAt={cloud.lastSyncedAt}
        loading={cloud.authLoading}
        onClose={() => setAuthOpen(false)}
        onLogin={cloud.login}
        onRegister={cloud.register}
        onLogout={cloud.logout}
        onManualSync={cloud.manualSync}
      />
    </div>
  );
}

export default App;
