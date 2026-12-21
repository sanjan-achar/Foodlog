export type DietType = 'veg' | 'egg';

export type FoodCategory =
  | 'Biryani & Rice'
  | 'South Indian'
  | 'Paneer & Soya'
  | 'Curries & Dal'
  | 'Breads'
  | 'Egg Specials'
  | 'Snacks & Drinks';

export type MealSlot = 'Breakfast' | 'Lunch' | 'Evening Snacks' | 'Dinner';

export type RecipeIllustrationKey =
  | 'biryani-handi'
  | 'paneer-skillet'
  | 'south-indian-thali'
  | 'egg-platter'
  | 'soya-chaat'
  | 'whey-coffee'
  | 'palak-bowl'
  | 'moong-chilla';

export type ActiveTab = 'chat' | 'recipes' | 'foods' | 'stats';

export interface MacroValues {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  diet: DietType;
  servingLabel: string;
  servingGrams?: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  aliases?: string[];
  isCustom?: boolean;
  /** Default unit hint for smart scaling, e.g. 'g', 'ml', 'scoop', 'piece', 'plate', 'bowl' */
  unitType?: 'g' | 'ml' | 'piece' | 'plate' | 'bowl' | 'scoop' | 'glass' | 'cup';
}

export interface LoggedMealItem {
  id: string;
  foodId?: string;
  name: string;
  diet: DietType;
  servingLabel: string;
  multiplier: number;
  baseKcal: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  isUnknown?: boolean;
  rawText?: string;
  isInlineCustom?: boolean;
}

export interface ChatReceiptEntry {
  id: string;
  timestamp: string; // HH:MM or ISO
  rawInput: string;
  items: LoggedMealItem[];
  source: 'chat' | 'recipe' | 'directory' | 'preset';
  note?: string;
  updatedAt?: string; // ISO timestamp for safe multi-device merge
}

export interface HabitState {
  creatineGrams: number; // goal: 5g
  waterMl: number; // goal: 3500ml
  updatedAt?: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  entries: ChatReceiptEntry[];
  habits: HabitState;
  updatedAt?: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  diet: DietType;
  items: Array<{
    foodId?: string;
    name: string;
    diet: DietType;
    servingLabel: string;
    multiplier: number;
    baseKcal: number;
    baseProtein: number;
    baseCarbs: number;
    baseFat: number;
  }>;
  totalKcal: number;
  totalProtein: number;
}

export interface MacroTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterGoalMl: number;
  creatineGoalG: number;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface UserProfile {
  heightCm: number;
  currentWeightKg: number;
  goalWeightKg: number;
  age: number;
  sex: 'male' | 'female';
  activityFactor: number;
  dailyDeficit: number;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  slot: MealSlot;
  diet: DietType;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  servingLabel: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  illustration: RecipeIllustrationKey;
  ingredients: string[];
  steps: string[];
  proTip?: string;
  tags: string[];
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  dayLogs: Record<string, DayLog>;
  customFoods: FoodItem[];
  presets: SavedPreset[];
  targets: MacroTargets;
  weightLogs: WeightEntry[];
  profile: UserProfile;
  theme?: 'dark' | 'light';
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncStatePayload {
  version: number;
  dayLogs: Record<string, DayLog>;
  customFoods: FoodItem[];
  presets: SavedPreset[];
  targets: MacroTargets;
  weightLogs: WeightEntry[];
  profile: UserProfile;
  theme?: 'dark' | 'light';
  /** Local modification timestamp (ISO) for safe multi-device merge */
  clientUpdatedAt?: string;
  /** Receipt IDs explicitly deleted by user (id -> ISO deletedAt) */
  deletedReceiptIds?: Record<string, string>;
  /** Preset IDs explicitly deleted by user (id -> ISO deletedAt) */
  deletedPresetIds?: Record<string, string>;
}

