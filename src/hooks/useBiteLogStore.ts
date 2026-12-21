import { useCallback, useEffect, useMemo, useState } from 'react';
import { INDIAN_FOODS } from '../data/indianFoods';
import {
  AppBackupPayload,
  ChatReceiptEntry,
  DayLog,
  FoodItem,
  LoggedMealItem,
  MacroTargets,
  MacroValues,
  Recipe,
  SavedPreset,
  SyncStatePayload,
  UserProfile,
  WeightEntry,
} from '../types';
import { formatTimeNow, makeId, todayISO } from '../utils/dateUtils';
import {
  DEFAULT_PRESETS,
  DEFAULT_PROFILE,
  DEFAULT_TARGETS,
} from '../utils/defaults';
import { createLoggedItemFromFood, parseMealInput, rescaleLoggedItem, round1 } from '../utils/mealParser';
import { canonicalStateHash } from '../utils/syncMerge';

/**
 * Modular storage keys — swap out `storageAdapter` later for Supabase/Firebase cloud sync.
 */
const KEYS = {
  dayPrefix: 'bitelog_day_',
  customFoods: 'bitelog_custom_foods',
  presets: 'bitelog_presets',
  targets: 'bitelog_targets',
  weightLogs: 'bitelog_weight_logs',
  profile: 'bitelog_profile',
  theme: 'bitelog_theme_v4',
  initialized: 'bitelog_initialized_v1',
  seedCleaned: 'bitelog_seed_cleaned_v1',
  deletedReceipts: 'bitelog_deleted_receipts',
  deletedPresets: 'bitelog_deleted_presets',
  clientUpdatedAt: 'bitelog_client_updated_at',
};

const storageAdapter = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors gracefully
    }
  },
  loadAllDays(): Record<string, DayLog> {
    const map: Record<string, DayLog> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(KEYS.dayPrefix)) {
          const iso = k.slice(KEYS.dayPrefix.length);
          const raw = localStorage.getItem(k);
          if (raw) {
            map[iso] = JSON.parse(raw) as DayLog;
          }
        }
      }
    } catch {
      // ignore
    }
    return map;
  },
  saveDay(day: DayLog): void {
    storageAdapter.set(`${KEYS.dayPrefix}${day.date}`, day);
  },
};

function createEmptyDay(date: string): DayLog {
  return {
    date,
    entries: [],
    habits: {
      creatineGrams: 0,
      waterMl: 0,
    },
  };
}

export function sumDayMacros(day: DayLog | undefined): MacroValues {
  if (!day) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const entry of day.entries) {
    for (const item of entry.items) {
      if (item.isUnknown) continue;
      kcal += item.kcal;
      protein += item.protein;
      carbs += item.carbs;
      fat += item.fat;
    }
  }
  return {
    kcal: Math.round(kcal),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
  };
}

export function sumReceiptMacros(entry: ChatReceiptEntry): MacroValues {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const item of entry.items) {
    if (item.isUnknown) continue;
    kcal += item.kcal;
    protein += item.protein;
    carbs += item.carbs;
    fat += item.fat;
  }
  return {
    kcal: Math.round(kcal),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
  };
}

function initializeStorageIfNeeded(): Record<string, DayLog> {
  const alreadyInit = localStorage.getItem(KEYS.initialized);
  if (!alreadyInit) {
    storageAdapter.set(KEYS.presets, DEFAULT_PRESETS);
    storageAdapter.set(KEYS.targets, DEFAULT_TARGETS);
    storageAdapter.set(KEYS.weightLogs, []);
    storageAdapter.set(KEYS.profile, DEFAULT_PROFILE);
    storageAdapter.set(KEYS.theme, 'light');
    localStorage.setItem(KEYS.initialized, '1');
    localStorage.setItem(KEYS.seedCleaned, '1');
    return {};
  }

  const loaded = storageAdapter.loadAllDays();

  // One-time non-destructive cleanup of legacy seed-* history entries for existing users
  if (!localStorage.getItem(KEYS.seedCleaned)) {
    const cleaned: Record<string, DayLog> = {};
    for (const [date, day] of Object.entries(loaded)) {
      const hadSeed = day.entries.some((e) => e.id.startsWith('seed-'));
      const realEntries = day.entries.filter((e) => !e.id.startsWith('seed-'));
      if (realEntries.length > 0) {
        const nextDay: DayLog = { ...day, entries: realEntries };
        cleaned[date] = nextDay;
        storageAdapter.saveDay(nextDay);
      } else if (hadSeed) {
        try {
          localStorage.removeItem(`${KEYS.dayPrefix}${date}`);
        } catch {
          // ignore
        }
      } else {
        cleaned[date] = day;
      }
    }
    // Also clear legacy seeded weight logs if they exactly match the old 4-point sample
    const weights = storageAdapter.get<WeightEntry[]>(KEYS.weightLogs, []);
    if (
      weights.length === 4 &&
      weights[0].weightKg === 106.8 &&
      weights[3].weightKg === 106.0
    ) {
      storageAdapter.set(KEYS.weightLogs, []);
    }
    localStorage.setItem(KEYS.seedCleaned, '1');
    return cleaned;
  }

  return loaded;
}

export function useBiteLogStore() {
  const [selectedDate, setSelectedDate] = useState<string>(() => todayISO());
  const [dayLogs, setDayLogs] = useState<Record<string, DayLog>>(() => initializeStorageIfNeeded());
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() =>
    storageAdapter.get<FoodItem[]>(KEYS.customFoods, [])
  );
  const [presets, setPresets] = useState<SavedPreset[]>(() =>
    storageAdapter.get<SavedPreset[]>(KEYS.presets, DEFAULT_PRESETS)
  );
  const [targets, setTargets] = useState<MacroTargets>(() =>
    storageAdapter.get<MacroTargets>(KEYS.targets, DEFAULT_TARGETS)
  );
  const [weightLogs, setWeightLogs] = useState<WeightEntry[]>(() =>
    storageAdapter.get<WeightEntry[]>(KEYS.weightLogs, [])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    storageAdapter.get<UserProfile>(KEYS.profile, DEFAULT_PROFILE)
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    storageAdapter.get<'dark' | 'light'>(KEYS.theme, 'light')
  );
  const [deletedReceiptIds, setDeletedReceiptIds] = useState<Record<string, string>>(() =>
    storageAdapter.get<Record<string, string>>(KEYS.deletedReceipts, {})
  );
  const [deletedPresetIds, setDeletedPresetIds] = useState<Record<string, string>>(() =>
    storageAdapter.get<Record<string, string>>(KEYS.deletedPresets, {})
  );
  const [clientUpdatedAt, setClientUpdatedAt] = useState<string>(() =>
    localStorage.getItem(KEYS.clientUpdatedAt) ?? ''
  );
  const [toast, setToast] = useState<string | null>(null);

  const touchLocalTimestamp = useCallback((iso?: string) => {
    const ts = iso ?? new Date().toISOString();
    setClientUpdatedAt(ts);
    try {
      localStorage.setItem(KEYS.clientUpdatedAt, ts);
    } catch {
      // ignore
    }
    return ts;
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply theme class to document root + meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#212020' : '#F6F9FC');
    }
    storageAdapter.set(KEYS.theme, theme);
  }, [theme]);

  // Persist auxiliary collections
  useEffect(() => storageAdapter.set(KEYS.customFoods, customFoods), [customFoods]);
  useEffect(() => storageAdapter.set(KEYS.presets, presets), [presets]);
  useEffect(() => storageAdapter.set(KEYS.targets, targets), [targets]);
  useEffect(() => storageAdapter.set(KEYS.weightLogs, weightLogs), [weightLogs]);
  useEffect(() => storageAdapter.set(KEYS.profile, profile), [profile]);
  useEffect(() => storageAdapter.set(KEYS.deletedReceipts, deletedReceiptIds), [deletedReceiptIds]);
  useEffect(() => storageAdapter.set(KEYS.deletedPresets, deletedPresetIds), [deletedPresetIds]);

  // Merged food dictionary (custom foods prioritized so taught items override)
  const allFoods = useMemo<FoodItem[]>(
    () => [...customFoods, ...INDIAN_FOODS],
    [customFoods]
  );

  const currentDay = useMemo<DayLog>(
    () => dayLogs[selectedDate] ?? createEmptyDay(selectedDate),
    [dayLogs, selectedDate]
  );

  const dayTotals = useMemo<MacroValues>(() => sumDayMacros(currentDay), [currentDay]);

  const updateDay = useCallback(
    (date: string, updater: (prev: DayLog) => DayLog) => {
      const nowIso = touchLocalTimestamp();
      setDayLogs((prev) => {
        const base = prev[date] ?? createEmptyDay(date);
        const next: DayLog = { ...updater(base), updatedAt: nowIso };
        storageAdapter.saveDay(next);
        return { ...prev, [date]: next };
      });
    },
    [touchLocalTimestamp]
  );

  // ---- Meal Logging Actions ----
  const logChatMessage = useCallback(
    (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;
      const items = parseMealInput(trimmed, allFoods);
      if (items.length === 0) return;
      const receipt: ChatReceiptEntry = {
        id: makeId('rcpt'),
        timestamp: formatTimeNow(),
        rawInput: trimmed,
        items,
        source: 'chat',
        updatedAt: new Date().toISOString(),
      };
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: [...day.entries, receipt],
      }));
      const unknownCount = items.filter((i) => i.isUnknown).length;
      if (unknownCount > 0) {
        showToast(`Logged! ${unknownCount} unknown item — tap + Teach BiteLog`);
      } else {
        const total = sumReceiptMacros(receipt);
        showToast(`Logged ${total.kcal} kcal · ${round1(total.protein)}g P`);
      }
    },
    [allFoods, selectedDate, showToast, updateDay]
  );

  const logFoodItem = useCallback(
    (food: FoodItem, multiplier = 1) => {
      const item = createLoggedItemFromFood(food, multiplier);
      const receipt: ChatReceiptEntry = {
        id: makeId('rcpt'),
        timestamp: formatTimeNow(),
        rawInput: `${multiplier === 1 ? '' : `${multiplier}x `}${food.name}`,
        items: [item],
        source: 'directory',
        updatedAt: new Date().toISOString(),
      };
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: [...day.entries, receipt],
      }));
      showToast(`Added ${food.name} (${item.kcal} kcal)`);
    },
    [selectedDate, showToast, updateDay]
  );

  const logRecipe = useCallback(
    (recipe: Recipe) => {
      const item: LoggedMealItem = {
        id: makeId('item'),
        name: recipe.title,
        diet: recipe.diet,
        servingLabel: recipe.servingLabel,
        multiplier: 1,
        baseKcal: recipe.kcal,
        baseProtein: recipe.protein,
        baseCarbs: recipe.carbs,
        baseFat: recipe.fat,
        kcal: recipe.kcal,
        protein: recipe.protein,
        carbs: recipe.carbs,
        fat: recipe.fat,
      };
      const receipt: ChatReceiptEntry = {
        id: makeId('rcpt'),
        timestamp: formatTimeNow(),
        rawInput: `Recipe: ${recipe.title}`,
        items: [item],
        source: 'recipe',
        updatedAt: new Date().toISOString(),
      };
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: [...day.entries, receipt],
      }));
      showToast(`Logged ${recipe.title} (+${recipe.protein}g P)`);
    },
    [selectedDate, showToast, updateDay]
  );

  const logPreset = useCallback(
    (preset: SavedPreset) => {
      const items: LoggedMealItem[] = preset.items.map((p) => ({
        id: makeId('item'),
        foodId: p.foodId,
        name: p.name,
        diet: p.diet,
        servingLabel: p.servingLabel,
        multiplier: p.multiplier,
        baseKcal: p.baseKcal,
        baseProtein: p.baseProtein,
        baseCarbs: p.baseCarbs,
        baseFat: p.baseFat,
        kcal: Math.round(p.baseKcal * p.multiplier),
        protein: round1(p.baseProtein * p.multiplier),
        carbs: round1(p.baseCarbs * p.multiplier),
        fat: round1(p.baseFat * p.multiplier),
      }));
      const receipt: ChatReceiptEntry = {
        id: makeId('rcpt'),
        timestamp: formatTimeNow(),
        rawInput: `★ ${preset.name}`,
        items,
        source: 'preset',
        updatedAt: new Date().toISOString(),
      };
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: [...day.entries, receipt],
      }));
      showToast(`Logged preset: ${preset.name}`);
    },
    [selectedDate, showToast, updateDay]
  );

  // ---- Receipt Item Mutations ----
  const scaleReceiptItem = useCallback(
    (receiptId: string, itemId: string, delta: number) => {
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: day.entries.map((entry) => {
          if (entry.id !== receiptId) return entry;
          return {
            ...entry,
            updatedAt: new Date().toISOString(),
            items: entry.items.map((it) =>
              it.id === itemId ? rescaleLoggedItem(it, delta) : it
            ),
          };
        }),
      }));
    },
    [selectedDate, updateDay]
  );

  const scaleEntireReceipt = useCallback(
    (receiptId: string, delta: number) => {
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: day.entries.map((entry) => {
          if (entry.id !== receiptId) return entry;
          return {
            ...entry,
            updatedAt: new Date().toISOString(),
            items: entry.items.map((it) =>
              it.isUnknown ? it : rescaleLoggedItem(it, delta)
            ),
          };
        }),
      }));
    },
    [selectedDate, updateDay]
  );

  const deleteReceipt = useCallback(
    (receiptId: string) => {
      const ts = new Date().toISOString();
      setDeletedReceiptIds((prev) => ({ ...prev, [receiptId]: ts }));
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: day.entries.filter((e) => e.id !== receiptId),
      }));
      showToast('Meal receipt deleted');
    },
    [selectedDate, showToast, updateDay]
  );

  const deleteReceiptItem = useCallback(
    (receiptId: string, itemId: string) => {
      const ts = new Date().toISOString();
      updateDay(selectedDate, (day) => {
        const nextEntries = day.entries
          .map((e) =>
            e.id === receiptId
              ? { ...e, updatedAt: ts, items: e.items.filter((i) => i.id !== itemId) }
              : e
          );
        const target = nextEntries.find((e) => e.id === receiptId);
        if (target && target.items.length === 0) {
          setDeletedReceiptIds((prev) => ({ ...prev, [receiptId]: ts }));
        }
        return {
          ...day,
          entries: nextEntries.filter((e) => e.items.length > 0),
        };
      });
    },
    [selectedDate, updateDay]
  );

  const swapReceiptItem = useCallback(
    (receiptId: string, itemId: string, newFood: FoodItem) => {
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: day.entries.map((entry) => {
          if (entry.id !== receiptId) return entry;
          return {
            ...entry,
            updatedAt: new Date().toISOString(),
            items: entry.items.map((it) => {
              if (it.id !== itemId) return it;
              return {
                ...createLoggedItemFromFood(newFood, 1),
                id: it.id,
              };
            }),
          };
        }),
      }));
      showToast(`Swapped to ${newFood.name}`);
    },
    [selectedDate, showToast, updateDay]
  );

  const editReceiptItem = useCallback(
    (receiptId: string, itemId: string, updated: Partial<LoggedMealItem>) => {
      updateDay(selectedDate, (day) => ({
        ...day,
        entries: day.entries.map((entry) => {
          if (entry.id !== receiptId) return entry;
          return {
            ...entry,
            updatedAt: new Date().toISOString(),
            items: entry.items.map((it) => {
              if (it.id !== itemId) return it;
              const next: LoggedMealItem = {
                ...it,
                ...updated,
                isUnknown: false,
              };
              return next;
            }),
          };
        }),
      }));
      showToast('Item macros updated');
    },
    [selectedDate, showToast, updateDay]
  );

  const teachCustomFood = useCallback(
    (
      newFoodInput: Omit<FoodItem, 'id' | 'isCustom'>,
      attachTo?: { receiptId: string; itemId: string }
    ) => {
      const food: FoodItem = {
        ...newFoodInput,
        id: makeId('custom'),
        isCustom: true,
        aliases: [newFoodInput.name.toLowerCase(), ...(newFoodInput.aliases ?? [])],
      };
      setCustomFoods((prev) => [food, ...prev]);
      touchLocalTimestamp();

      if (attachTo) {
        updateDay(selectedDate, (day) => ({
          ...day,
          entries: day.entries.map((entry) => {
            if (entry.id !== attachTo.receiptId) return entry;
            return {
              ...entry,
              updatedAt: new Date().toISOString(),
              items: entry.items.map((it) => {
                if (it.id !== attachTo.itemId) return it;
                return {
                  ...createLoggedItemFromFood(food, 1),
                  id: it.id,
                };
              }),
            };
          }),
        }));
      }
      showToast(`Taught BiteLog: ${food.name}`);
      return food;
    },
    [selectedDate, showToast, touchLocalTimestamp, updateDay]
  );

  // ---- Presets ----
  const saveReceiptAsPreset = useCallback(
    (entry: ChatReceiptEntry, customName?: string) => {
      const validItems = entry.items.filter((i) => !i.isUnknown);
      if (validItems.length === 0) return;
      const totals = sumReceiptMacros(entry);
      const hasEgg = validItems.some((i) => i.diet === 'egg');
      const fallbackName =
        validItems.length === 1
          ? validItems[0].name
          : `${validItems[0].name.split(' ')[0]} + ${validItems.length - 1}`;
      const preset: SavedPreset = {
        id: makeId('preset'),
        name: (customName?.trim() || fallbackName).slice(0, 28),
        diet: hasEgg ? 'egg' : 'veg',
        totalKcal: totals.kcal,
        totalProtein: totals.protein,
        items: validItems.map((i) => ({
          foodId: i.foodId,
          name: i.name,
          diet: i.diet,
          servingLabel: i.servingLabel,
          multiplier: i.multiplier,
          baseKcal: i.baseKcal,
          baseProtein: i.baseProtein,
          baseCarbs: i.baseCarbs,
          baseFat: i.baseFat,
        })),
      };
      setPresets((prev) => [preset, ...prev]);
      touchLocalTimestamp();
      showToast(`Saved preset: ★ ${preset.name}`);
    },
    [showToast, touchLocalTimestamp]
  );

  const deletePreset = useCallback(
    (presetId: string) => {
      const ts = touchLocalTimestamp();
      setDeletedPresetIds((prev) => ({ ...prev, [presetId]: ts }));
      setPresets((prev) => prev.filter((p) => p.id !== presetId));
      showToast('Preset removed');
    },
    [showToast, touchLocalTimestamp]
  );

  // ---- Habits ----
  const toggleCreatine = useCallback(() => {
    const ts = new Date().toISOString();
    updateDay(selectedDate, (day) => ({
      ...day,
      habits: {
        ...day.habits,
        creatineGrams: day.habits.creatineGrams >= targets.creatineGoalG ? 0 : targets.creatineGoalG,
        updatedAt: ts,
      },
    }));
  }, [selectedDate, targets.creatineGoalG, updateDay]);

  const addWater = useCallback(
    (deltaMl: number) => {
      const ts = new Date().toISOString();
      updateDay(selectedDate, (day) => ({
        ...day,
        habits: {
          ...day.habits,
          waterMl: Math.max(0, day.habits.waterMl + deltaMl),
          updatedAt: ts,
        },
      }));
    },
    [selectedDate, updateDay]
  );

  // ---- Weight Logs ----
  const logWeight = useCallback(
    (weightKg: number, date = selectedDate) => {
      const clean = Math.round(weightKg * 10) / 10;
      if (!Number.isFinite(clean) || clean < 25 || clean > 300) return;
      touchLocalTimestamp();
      setWeightLogs((prev) => {
        const filtered = prev.filter((w) => w.date !== date);
        return [...filtered, { date, weightKg: clean }].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
      });
      setProfile((prev) => ({ ...prev, currentWeightKg: clean }));
      showToast(`Logged weight: ${clean} kg`);
    },
    [selectedDate, showToast, touchLocalTimestamp]
  );

  // ---- Cloud Sync Payload Builders ----
  const buildSyncPayload = useCallback((): SyncStatePayload => {
    return {
      version: 1,
      dayLogs,
      customFoods,
      presets,
      targets,
      weightLogs,
      profile,
      theme,
      deletedReceiptIds,
      deletedPresetIds,
      clientUpdatedAt: clientUpdatedAt || undefined,
    };
  }, [
    clientUpdatedAt,
    customFoods,
    dayLogs,
    deletedPresetIds,
    deletedReceiptIds,
    presets,
    profile,
    targets,
    theme,
    weightLogs,
  ]);

  const applyCloudPayload = useCallback(
    (data: SyncStatePayload) => {
      if (data.dayLogs && typeof data.dayLogs === 'object') {
        try {
          const toRemove: string[] = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(KEYS.dayPrefix)) toRemove.push(k);
          }
          toRemove.forEach((k) => localStorage.removeItem(k));
        } catch {
          // ignore
        }
        Object.values(data.dayLogs).forEach((d) => {
          if (d && d.date) storageAdapter.saveDay(d);
        });
        setDayLogs(data.dayLogs);
      }
      if (Array.isArray(data.customFoods)) setCustomFoods(data.customFoods);
      if (Array.isArray(data.presets)) setPresets(data.presets);
      if (data.targets) setTargets({ ...DEFAULT_TARGETS, ...data.targets });
      if (Array.isArray(data.weightLogs)) setWeightLogs(data.weightLogs);
      if (data.profile) setProfile({ ...DEFAULT_PROFILE, ...data.profile });
      if (data.theme === 'dark' || data.theme === 'light') setTheme(data.theme);
      if (data.deletedReceiptIds) setDeletedReceiptIds(data.deletedReceiptIds);
      if (data.deletedPresetIds) setDeletedPresetIds(data.deletedPresetIds);
      if (data.clientUpdatedAt) touchLocalTimestamp(data.clientUpdatedAt);
    },
    [touchLocalTimestamp]
  );

  const stateRevision = useMemo(
    () =>
      canonicalStateHash({
        version: 1,
        dayLogs,
        customFoods,
        presets,
        targets,
        weightLogs,
        profile,
        theme,
        deletedReceiptIds,
        deletedPresetIds,
      }),
    [customFoods, dayLogs, deletedPresetIds, deletedReceiptIds, presets, profile, targets, theme, weightLogs]
  );

  // ---- Export / Import JSON ----
  const exportBackupJSON = useCallback((): string => {
    const payload: AppBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      dayLogs,
      customFoods,
      presets,
      targets,
      weightLogs,
      profile,
      theme,
    };
    return JSON.stringify(payload, null, 2);
  }, [customFoods, dayLogs, presets, profile, targets, theme, weightLogs]);

  const importBackupJSON = useCallback(
    (jsonText: string): boolean => {
      try {
        const data = JSON.parse(jsonText) as Partial<AppBackupPayload>;
        if (!data || typeof data !== 'object') return false;
        if (data.dayLogs && typeof data.dayLogs === 'object') {
          Object.values(data.dayLogs).forEach((d) => {
            if (d && d.date) storageAdapter.saveDay(d);
          });
          setDayLogs(data.dayLogs);
        }
        if (Array.isArray(data.customFoods)) setCustomFoods(data.customFoods);
        if (Array.isArray(data.presets)) setPresets(data.presets);
        if (data.targets) setTargets({ ...DEFAULT_TARGETS, ...data.targets });
        if (Array.isArray(data.weightLogs)) setWeightLogs(data.weightLogs);
        if (data.profile) setProfile({ ...DEFAULT_PROFILE, ...data.profile });
        if (data.theme === 'dark' || data.theme === 'light') setTheme(data.theme);
        touchLocalTimestamp();
        showToast('Backup imported successfully!');
        return true;
      } catch {
        showToast('Invalid JSON backup file');
        return false;
      }
    },
    [showToast, touchLocalTimestamp]
  );

  const updateTargets = useCallback(
    (next: MacroTargets) => {
      touchLocalTimestamp();
      setTargets(next);
    },
    [touchLocalTimestamp]
  );

  const updateProfile = useCallback(
    (next: UserProfile) => {
      touchLocalTimestamp();
      setProfile(next);
    },
    [touchLocalTimestamp]
  );

  const toggleTheme = useCallback(() => {
    touchLocalTimestamp();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [touchLocalTimestamp]);

  return {
    selectedDate,
    setSelectedDate,
    dayLogs,
    currentDay,
    dayTotals,
    allFoods,
    customFoods,
    presets,
    targets,
    setTargets: updateTargets,
    weightLogs,
    logWeight,
    profile,
    setProfile: updateProfile,
    theme,
    toggleTheme,
    toast,
    showToast,
    logChatMessage,
    logFoodItem,
    logRecipe,
    logPreset,
    scaleReceiptItem,
    scaleEntireReceipt,
    deleteReceipt,
    deleteReceiptItem,
    swapReceiptItem,
    editReceiptItem,
    teachCustomFood,
    saveReceiptAsPreset,
    deletePreset,
    toggleCreatine,
    addWater,
    exportBackupJSON,
    importBackupJSON,
    buildSyncPayload,
    applyCloudPayload,
    stateRevision,
  };
}
