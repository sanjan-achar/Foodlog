import { DayLog, MacroTargets, SavedPreset, UserProfile, WeightEntry } from '../types';
import { shiftISODate, todayISO } from './dateUtils';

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
  const today = todayISO();
  return [
    { date: shiftISODate(today, -6), weightKg: 106.8 },
    { date: shiftISODate(today, -4), weightKg: 106.5 },
    { date: shiftISODate(today, -2), weightKg: 106.2 },
    { date: today, weightKg: 106.0 },
  ];
}

/**
 * Rich initial sample data on first visit so users immediately see
 * the 7-day adherence chart (Emerald bars at 140g+ protein) and
 * interactive receipt cards — while staying 100% editable/deletable.
 */
export function createSeedDayLogs(): Record<string, DayLog> {
  const today = todayISO();
  const logs: Record<string, DayLog> = {};

  const pastSamples: Array<{
    offset: number;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    label: string;
    creatine: number;
    water: number;
  }> = [
    { offset: -6, kcal: 2040, protein: 158, carbs: 206, fat: 64, label: 'Full Day Log (Seed)', creatine: 5, water: 3250 },
    { offset: -5, kcal: 2180, protein: 132, carbs: 248, fat: 72, label: 'Full Day Log (Seed)', creatine: 5, water: 2750 },
    { offset: -4, kcal: 1995, protein: 162, carbs: 198, fat: 61, label: 'Full Day Log (Seed)', creatine: 5, water: 3500 },
    { offset: -3, kcal: 2085, protein: 149, carbs: 222, fat: 66, label: 'Full Day Log (Seed)', creatine: 5, water: 3000 },
    { offset: -2, kcal: 2240, protein: 128, carbs: 256, fat: 76, label: 'Weekend Biryani Log', creatine: 0, water: 2500 },
    { offset: -1, kcal: 2015, protein: 164, carbs: 202, fat: 60, label: 'Full Day Log (Seed)', creatine: 5, water: 3500 },
  ];

  for (const s of pastSamples) {
    const date = shiftISODate(today, s.offset);
    logs[date] = {
      date,
      habits: { creatineGrams: s.creatine, waterMl: s.water },
      entries: [
        {
          id: `seed-${date}`,
          timestamp: '9:15 PM',
          rawInput: s.label,
          source: 'chat',
          items: [
            {
              id: `seed-item-${date}`,
              name: s.label,
              diet: 'veg',
              servingLabel: 'Summary day entry',
              multiplier: 1,
              baseKcal: s.kcal,
              baseProtein: s.protein,
              baseCarbs: s.carbs,
              baseFat: s.fat,
              kcal: s.kcal,
              protein: s.protein,
              carbs: s.carbs,
              fat: s.fat,
            },
          ],
        },
      ],
    };
  }

  // Today starts with 2 crisp real Indian meal receipts so the user immediately sees BiteLog in action
  logs[today] = {
    date: today,
    habits: { creatineGrams: 5, waterMl: 1750 },
    entries: [
      {
        id: 'seed-today-1',
        timestamp: '8:40 AM',
        rawInput: '2 idli, 1 masala omelette, 1 filter coffee',
        source: 'chat',
        items: [
          {
            id: 'seed-t1-a',
            foodId: 'si-idli',
            name: 'Steamed Idli',
            diet: 'veg',
            servingLabel: '2 × 1 piece',
            multiplier: 2,
            baseKcal: 58,
            baseProtein: 2,
            baseCarbs: 12,
            baseFat: 0.4,
            kcal: 116,
            protein: 4,
            carbs: 24,
            fat: 0.8,
          },
          {
            id: 'seed-t1-b',
            foodId: 'egg-masala-omelette',
            name: 'Masala Omelette (2 Eggs)',
            diet: 'egg',
            servingLabel: '1 omelette (130g)',
            multiplier: 1,
            baseKcal: 215,
            baseProtein: 13,
            baseCarbs: 4,
            baseFat: 16,
            kcal: 215,
            protein: 13,
            carbs: 4,
            fat: 16,
          },
          {
            id: 'seed-t1-c',
            foodId: 'sn-filter-coffee',
            name: 'South Indian Filter Coffee',
            diet: 'veg',
            servingLabel: '1 cup (150ml)',
            multiplier: 1,
            baseKcal: 78,
            baseProtein: 3,
            baseCarbs: 10,
            baseFat: 3,
            kcal: 78,
            protein: 3,
            carbs: 10,
            fat: 3,
          },
        ],
      },
      {
        id: 'seed-today-2',
        timestamp: '1:25 PM',
        rawInput: 'soya pulav and 1 katori raita',
        source: 'chat',
        items: [
          {
            id: 'seed-t2-a',
            foodId: 'rice-soya-pulao',
            name: 'Soya Pulao',
            diet: 'veg',
            servingLabel: '1 plate (280g)',
            multiplier: 1,
            baseKcal: 385,
            baseProtein: 24,
            baseCarbs: 54,
            baseFat: 8,
            kcal: 385,
            protein: 24,
            carbs: 54,
            fat: 8,
          },
          {
            id: 'seed-t2-b',
            foodId: 'cd-boondi-raita',
            name: 'Boondi / Cucumber Raita',
            diet: 'veg',
            servingLabel: '1 katori (120g)',
            multiplier: 1,
            baseKcal: 95,
            baseProtein: 4.5,
            baseCarbs: 8,
            baseFat: 4.5,
            kcal: 95,
            protein: 4.5,
            carbs: 8,
            fat: 4.5,
          },
        ],
      },
    ],
  };

  return logs;
}
