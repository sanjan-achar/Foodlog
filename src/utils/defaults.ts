import { DayLog, MacroTargets, SavedPreset, UserProfile, WeightEntry } from '../types';

export const DEFAULT_TARGETS: MacroTargets = {
  kcal: 2100,
  protein: 160,
  carbs: 215,
  fat: 65,
  waterGoalMl: 3500,
  creatineGoalG: 5,
};

export const DEFAULT_PROFILE: UserProfile = {
  heightCm: 185,
  currentWeightKg: 106,
  goalWeightKg: 98,
  age: 28,
  sex: 'male',
  activityFactor: 1.45,
  dailyDeficit: 550,
};

export const DEFAULT_PRESETS: SavedPreset[] = [
  {
    id: 'preset-morning-whey',
    name: 'Whey + Filter Kaapi',
    diet: 'veg',
    totalKcal: 198,
    totalProtein: 28,
    items: [
      {
        foodId: 'sn-whey-protein',
        name: 'Whey Protein Isolate (1 Scoop)',
        diet: 'veg',
        servingLabel: '1 scoop (32g)',
        multiplier: 1,
        baseKcal: 120,
        baseProtein: 25,
        baseCarbs: 2.5,
        baseFat: 1,
      },
      {
        foodId: 'sn-filter-coffee',
        name: 'South Indian Filter Coffee',
        diet: 'veg',
        servingLabel: '1 cup (150ml)',
        multiplier: 1,
        baseKcal: 78,
        baseProtein: 3,
        baseCarbs: 10,
        baseFat: 3,
      },
    ],
  },
  {
    id: 'preset-egg-breakfast',
    name: '3 Boiled Eggs + 2 Whites',
    diet: 'egg',
    totalKcal: 268,
    totalProtein: 26.1,
    items: [
      {
        foodId: 'egg-boiled-whole',
        name: 'Boiled Whole Egg',
        diet: 'egg',
        servingLabel: '3 × 1 large egg',
        multiplier: 3,
        baseKcal: 78,
        baseProtein: 6.3,
        baseCarbs: 0.6,
        baseFat: 5.3,
      },
      {
        foodId: 'egg-white',
        name: 'Boiled Egg White',
        diet: 'egg',
        servingLabel: '2 × 1 white',
        multiplier: 2,
        baseKcal: 17,
        baseProtein: 3.6,
        baseCarbs: 0.2,
        baseFat: 0.1,
      },
    ],
  },
  {
    id: 'preset-soya-roti',
    name: '50g Soya + 2 Roti',
    diet: 'veg',
    totalKcal: 352,
    totalProtein: 32,
    items: [
      {
        foodId: 'ps-soya-chunks-dry',
        name: 'Soya Chunks (Dry Weight)',
        diet: 'veg',
        servingLabel: '50g',
        multiplier: 1,
        baseKcal: 172,
        baseProtein: 26,
        baseCarbs: 16.5,
        baseFat: 0.3,
      },
      {
        foodId: 'br-roti',
        name: 'Whole Wheat Roti (Phulka)',
        diet: 'veg',
        servingLabel: '2 × 1 roti',
        multiplier: 2,
        baseKcal: 90,
        baseProtein: 3,
        baseCarbs: 18,
        baseFat: 0.6,
      },
    ],
  },
  {
    id: 'preset-paneer-soya-bowl',
    name: 'Soya Pulao + Raita',
    diet: 'veg',
    totalKcal: 480,
    totalProtein: 28.5,
    items: [
      {
        foodId: 'rice-soya-pulao',
        name: 'Soya Pulao',
        diet: 'veg',
        servingLabel: '1 plate (280g)',
        multiplier: 1,
        baseKcal: 385,
        baseProtein: 24,
        baseCarbs: 54,
        baseFat: 8,
      },
      {
        foodId: 'cd-boondi-raita',
        name: 'Boondi / Cucumber Raita',
        diet: 'veg',
        servingLabel: '1 katori (120g)',
        multiplier: 1,
        baseKcal: 95,
        baseProtein: 4.5,
        baseCarbs: 8,
        baseFat: 4.5,
      },
    ],
  },
];

export function createSeedWeightLogs(): WeightEntry[] {
  return [];
}

/**
 * Start completely fresh with zero pre-populated meal history.
 */
export function createSeedDayLogs(): Record<string, DayLog> {
  return {};
}
