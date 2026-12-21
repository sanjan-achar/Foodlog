import { FoodItem, LoggedMealItem } from '../types';
import { makeId } from './dateUtils';

/**
 * Normalize Indian regional spelling & phonetic variants so
 * e.g. "soya pulav" -> "soya pulao", "paneer biriyani" -> "paneer biryani".
 */
export function normalizeIndianText(raw: string): string {
  let s = raw.toLowerCase().trim();
  // Remove punctuation except digits, letters, spaces, dots, slashes
  s = s.replace(/[’'`]/g, '').replace(/[^a-z0-9.\s/-]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();

  // Multi-word replacements first
  const phraseRules: Array<[RegExp, string]> = [
    [/\bmeal\s+maker\b/g, 'soya'],
    [/\bmealmaker\b/g, 'soya'],
    [/\bsoyabean\s+chunks?\b/g, 'soya chunks'],
    [/\bsoybean\s+chunks?\b/g, 'soya chunks'],
    [/\begg\s+whites\b/g, 'egg white'],
    [/\bfilter\s+kaapi\b/g, 'filter coffee'],
    [/\bmasala\s+dose\b/g, 'masala dosa'],
    [/\bset\s+dose\b/g, 'set dosa'],
    [/\bplain\s+dose\b/g, 'plain dosa'],
    [/\bblack\s+chana\b/g, 'kala chana'],
    [/\bhung\s+curd\b/g, 'greek yogurt'],
  ];

  for (const [pattern, replacement] of phraseRules) {
    s = s.replace(pattern, replacement);
  }

  // Single-word phonetic / regional normalizations
  const wordRules: Array<[RegExp, string]> = [
    [/\b(pulav|palav|pulau|pulaav|pulaov)\b/g, 'pulao'],
    [/\b(biriyani|briyani|beriyani|biriani|biryani)\b/g, 'biryani'],
    [/\b(chapathi|chappathi|chappati|chapaati|chapati)\b/g, 'chapati'],
    [/\b(daal|dhal|dhaal)\b/g, 'dal'],
    [/\b(sambhar|sambaar|saambar)\b/g, 'sambar'],
    [/\b(idly|idlee|idli)\b/g, 'idli'],
    [/\b(parota|porotta|porota)\b/g, 'parotta'],
    [/\b(omlette|omelet|omlet|omlete)\b/g, 'omelette'],
    [/\b(uppittu|sajjige|uppuma|upama)\b/g, 'upma'],
    [/\b(avalakki|pohaa)\b/g, 'poha'],
    [/\b(dosai|dose)\b/g, 'dosa'],
    [/\b(panir|panner)\b/g, 'paneer'],
    [/\b(chhole|choley)\b/g, 'chole'],
    [/\b(sabji|subzi|subji)\b/g, 'sabzi'],
    [/\b(fulka|phulke|phulkas)\b/g, 'phulka'],
    [/\b(rotis)\b/g, 'roti'],
    [/\b(idlis)\b/g, 'idli'],
    [/\b(dosas)\b/g, 'dosa'],
    [/\b(scoops)\b/g, 'scoop'],
    [/\b(plates)\b/g, 'plate'],
    [/\b(bowls)\b/g, 'bowl'],
    [/\b(katoris)\b/g, 'katori'],
    [/\b(glasses)\b/g, 'glass'],
    [/\b(cups)\b/g, 'cup'],
    [/\b(slices)\b/g, 'slice'],
    [/\b(pieces|pcs|pc)\b/g, 'piece'],
    [/\b(eggs)\b/g, 'egg'],
    [/\b(whites)\b/g, 'white'],
    [/\b(gms|gm|grams|gram)\b/g, 'g'],
  ];

  for (const [pattern, replacement] of wordRules) {
    s = s.replace(pattern, replacement);
  }

  return s.replace(/\s+/g, ' ').trim();
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  half: 0.5,
  quarter: 0.25,
  double: 2,
  triple: 3,
};

interface ExtractedQuantity {
  amount: number;
  unit?: 'g' | 'ml' | 'scoop' | 'plate' | 'bowl' | 'katori' | 'cup' | 'glass' | 'piece' | 'slice';
  rawPrefix: string;
  remainder: string;
}

const UNIT_MAP: Record<string, ExtractedQuantity['unit']> = {
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  ml: 'ml',
  scoop: 'scoop',
  scoops: 'scoop',
  plate: 'plate',
  plates: 'plate',
  bowl: 'bowl',
  bowls: 'bowl',
  katori: 'katori',
  katoris: 'katori',
  cup: 'cup',
  cups: 'cup',
  glass: 'glass',
  glasses: 'glass',
  piece: 'piece',
  pieces: 'piece',
  pc: 'piece',
  pcs: 'piece',
  slice: 'slice',
  slices: 'slice',
};

function extractQuantityPrefix(rawSegment: string): ExtractedQuantity {
  const trimmed = rawSegment.trim();

  // Case 1: e.g. "50g soya chunks", "150 ml milk", "1.5 scoops whey", "2 plates paneer biryani"
  const numUnitMatch = trimmed.match(
    /^(\d+(?:\.\d+)?|\d+\s*\/\s*\d+)\s*(g|gm|gms|grams|gram|ml|scoops?|plates?|bowls?|katoris?|cups?|glasses?|pieces?|pcs?|slices?)\b(?:\s+of)?\s*(.*)$/i
  );
  if (numUnitMatch) {
    const qty = parseFractionOrNumber(numUnitMatch[1]);
    const unitKey = numUnitMatch[2].toLowerCase();
    const remainder = numUnitMatch[3].trim();
    const rawPrefix = trimmed.slice(0, trimmed.length - remainder.length);
    return { amount: qty, unit: UNIT_MAP[unitKey], rawPrefix, remainder };
  }

  // Case 2: e.g. "half plate paneer biryani", "quarter bowl rice", "two scoops whey"
  const wordUnitMatch = trimmed.match(
    /^(a|an|one|two|three|four|five|six|seven|eight|half|quarter|double|triple)\s+(g|gm|gms|grams|gram|ml|scoops?|plates?|bowls?|katoris?|cups?|glasses?|pieces?|pcs?|slices?)\b(?:\s+of)?\s*(.*)$/i
  );
  if (wordUnitMatch) {
    const qty = NUMBER_WORDS[wordUnitMatch[1].toLowerCase()] ?? 1;
    const unitKey = wordUnitMatch[2].toLowerCase();
    const remainder = wordUnitMatch[3].trim();
    const rawPrefix = trimmed.slice(0, trimmed.length - remainder.length);
    return { amount: qty, unit: UNIT_MAP[unitKey], rawPrefix, remainder };
  }

  // Case 3: e.g. "2 roti", "1.5 paneer dosa", "1/2 masala dosa"
  const numOnlyMatch = trimmed.match(/^(\d+(?:\.\d+)?|\d+\s*\/\s*\d+)\s+(.*)$/);
  if (numOnlyMatch) {
    const qty = parseFractionOrNumber(numOnlyMatch[1]);
    const remainder = numOnlyMatch[2].trim();
    const rawPrefix = trimmed.slice(0, trimmed.length - remainder.length);
    return { amount: qty, rawPrefix, remainder };
  }

  // Case 4: e.g. "half paneer biryani", "two idli"
  const wordOnlyMatch = trimmed.match(
    /^(a|an|one|two|three|four|five|six|seven|eight|half|quarter|double|triple)\s+(.*)$/i
  );
  if (wordOnlyMatch) {
    const qty = NUMBER_WORDS[wordOnlyMatch[1].toLowerCase()] ?? 1;
    const remainder = wordOnlyMatch[2].trim();
    const rawPrefix = trimmed.slice(0, trimmed.length - remainder.length);
    return { amount: qty, rawPrefix, remainder };
  }

  return { amount: 1, rawPrefix: '', remainder: trimmed };
}

function parseFractionOrNumber(token: string): number {
  const cleaned = token.replace(/\s+/g, '');
  if (cleaned.includes('/')) {
    const [n, d] = cleaned.split('/').map(Number);
    if (d && !Number.isNaN(n) && !Number.isNaN(d)) {
      return n / d;
    }
  }
  const v = parseFloat(cleaned);
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/**
 * Split multi-item user chat input by `,`, `+`, `&`, `and`, `with`, `;`, newlines.
 */
export function splitMealSegments(input: string): string[] {
  if (!input.trim()) return [];
  const rawParts = input
    .split(/(?:\s*(?:,|\+|&|;|\n)\s*|\s+(?:and|with)\s+)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return rawParts;
}

/**
 * Parse inline custom macros such as:
 * "biriyani 480 kcal 16p 60c 15f"
 * "home curry 320cal 18g protein 25 carbs 12 fat"
 */
export function tryParseInlineMacros(segment: string): LoggedMealItem | null {
  const kcalMatch = segment.match(/(\d+(?:\.\d+)?)\s*(?:kcal|k?cals?|calories?)\b/i);
  const pMatch = segment.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:p|prot|protein)\b/i);
  const cMatch = segment.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:c|carb|carbs|carbohydrates?)\b/i);
  const fMatch = segment.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:f|fat|fats)\b/i);

  if (!kcalMatch) return null;

  const hasAnyMacro = Boolean(pMatch || cMatch || fMatch);
  if (!hasAnyMacro && segment.trim().split(/\s+/).length < 2) return null;

  const kcal = Math.round(parseFloat(kcalMatch[1]));
  const protein = pMatch ? round1(parseFloat(pMatch[1])) : 0;
  const carbs = cMatch ? round1(parseFloat(cMatch[1])) : 0;
  const fat = fMatch ? round1(parseFloat(fMatch[1])) : 0;

  let name = segment
    .replace(/(\d+(?:\.\d+)?)\s*(?:kcal|k?cals?|calories?)\b/gi, '')
    .replace(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:p|prot|protein)\b/gi, '')
    .replace(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:c|carb|carbs|carbohydrates?)\b/gi, '')
    .replace(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:f|fat|fats)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!name) name = 'Custom Logged Meal';
  name = titleCase(name);

  const eggRegex = /\b(egg|anda|muttai|motte|omelette|omlette|shakshuka|kalaki)\b/i;
  const diet = eggRegex.test(segment) ? 'egg' : 'veg';

  return {
    id: makeId('item'),
    name,
    diet,
    servingLabel: '1 custom entry',
    multiplier: 1,
    baseKcal: kcal,
    baseProtein: protein,
    baseCarbs: carbs,
    baseFat: fat,
    kcal,
    protein,
    carbs,
    fat,
    isInlineCustom: true,
    rawText: segment,
  };
}

interface PhraseEntry {
  phrase: string; // normalized
  food: FoodItem;
}

function buildPhraseIndex(foods: FoodItem[]): PhraseEntry[] {
  const entries: PhraseEntry[] = [];
  for (const food of foods) {
    const candidates = new Set<string>();
    candidates.add(normalizeIndianText(food.name));
    if (food.aliases) {
      for (const alias of food.aliases) {
        const norm = normalizeIndianText(alias);
        if (norm) candidates.add(norm);
      }
    }
    // Strip parenthetical hints from name for matching e.g. "Kanda Poha (Avalakki)" -> "kanda poha"
    const stripped = normalizeIndianText(food.name.replace(/\(.*?\)/g, ''));
    if (stripped) candidates.add(stripped);

    for (const phrase of candidates) {
      if (phrase.length >= 2) {
        entries.push({ phrase, food });
      }
    }
  }

  // Sort strictly longest-phrase-first, then highest token count
  entries.sort((a, b) => {
    if (b.phrase.length !== a.phrase.length) return b.phrase.length - a.phrase.length;
    const aWords = a.phrase.split(' ').length;
    const bWords = b.phrase.split(' ').length;
    if (bWords !== aWords) return bWords - aWords;
    return (b.food.isCustom ? 1 : 0) - (a.food.isCustom ? 1 : 0);
  });

  return entries;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findBestFoodMatch(normText: string, index: PhraseEntry[]): FoodItem | null {
  if (!normText) return null;

  // 1. Exact phrase match
  for (const entry of index) {
    if (entry.phrase === normText) {
      return entry.food;
    }
  }

  // 2. Longest-phrase-first word-boundary match
  for (const entry of index) {
    const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(entry.phrase)}(?:\\s|$)`);
    if (pattern.test(normText)) {
      return entry.food;
    }
  }

  // 3. Fallback: high token overlap (all query tokens present in food phrase)
  const queryTokens = normText.split(' ').filter((t) => t.length >= 3);
  if (queryTokens.length >= 1) {
    let best: { food: FoodItem; score: number } | null = null;
    for (const entry of index) {
      const phraseTokens = entry.phrase.split(' ');
      const matched = queryTokens.filter((qt) =>
        phraseTokens.some((pt) => pt === qt || (qt.length >= 4 && pt.startsWith(qt)))
      ).length;
      if (matched === queryTokens.length) {
        const score = matched * 10 - Math.abs(phraseTokens.length - queryTokens.length);
        if (!best || score > best.score) {
          best = { food: entry.food, score };
        }
      }
    }
    if (best) return best.food;
  }

  return null;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function computeMultiplierAndLabel(
  food: FoodItem,
  qty: ExtractedQuantity
): { multiplier: number; servingLabel: string } {
  const { amount, unit } = qty;

  // If user typed grams or ml and food has servingGrams
  if ((unit === 'g' || unit === 'ml') && food.servingGrams && food.servingGrams > 0) {
    const mult = amount / food.servingGrams;
    const labelUnit = unit === 'ml' ? 'ml' : 'g';
    return {
      multiplier: round1(mult * 10) / 10, // preserve precision below
      servingLabel: `${amount}${labelUnit} (${food.name.includes('Dry') ? 'dry' : 'scaled'})`,
    };
  }

  if (amount === 1 && !unit) {
    return { multiplier: 1, servingLabel: food.servingLabel };
  }

  const unitLabel = unit
    ? unit === 'piece'
      ? amount === 1
        ? 'pc'
        : 'pcs'
      : amount === 1
      ? unit
      : `${unit}s`
    : food.servingLabel.replace(/^\d+(?:\.\d+)?\s*/, '');

  if (amount === 0.5 && unit) {
    return { multiplier: 0.5, servingLabel: `½ ${unit}` };
  }

  return {
    multiplier: amount,
    servingLabel: `${formatQty(amount)} × ${food.servingLabel.split('(')[0].trim()}${
      unit && !food.servingLabel.toLowerCase().includes(unit) ? ` (${unitLabel})` : ''
    }`,
  };
}

export function formatQty(q: number): string {
  if (Math.abs(q - 0.5) < 0.01) return '0.5';
  if (Math.abs(q - Math.round(q)) < 0.01) return String(Math.round(q));
  return String(round1(q));
}

export function createLoggedItemFromFood(
  food: FoodItem,
  multiplier = 1,
  customServingLabel?: string
): LoggedMealItem {
  const cleanMult = Math.max(0.1, multiplier);
  return {
    id: makeId('item'),
    foodId: food.id,
    name: food.name,
    diet: food.diet,
    servingLabel: customServingLabel ?? (cleanMult === 1 ? food.servingLabel : `${formatQty(cleanMult)} × ${food.servingLabel.split('(')[0].trim()}`),
    multiplier: cleanMult,
    baseKcal: food.kcal,
    baseProtein: food.protein,
    baseCarbs: food.carbs,
    baseFat: food.fat,
    kcal: Math.round(food.kcal * cleanMult),
    protein: round1(food.protein * cleanMult),
    carbs: round1(food.carbs * cleanMult),
    fat: round1(food.fat * cleanMult),
  };
}

export function rescaleLoggedItem(item: LoggedMealItem, delta: number): LoggedMealItem {
  const nextMult = Math.max(0.5, Math.round((item.multiplier + delta) * 10) / 10);
  const baseLabel = item.servingLabel
    .replace(/^[0-9.½]+\s*×\s*/, '')
    .trim();
  return {
    ...item,
    multiplier: nextMult,
    servingLabel: nextMult === 1 ? baseLabel : `${formatQty(nextMult)} × ${baseLabel}`,
    kcal: Math.round(item.baseKcal * nextMult),
    protein: round1(item.baseProtein * nextMult),
    carbs: round1(item.baseCarbs * nextMult),
    fat: round1(item.baseFat * nextMult),
  };
}

export function parseMealInput(input: string, foods: FoodItem[]): LoggedMealItem[] {
  const segments = splitMealSegments(input);
  if (segments.length === 0) return [];

  const index = buildPhraseIndex(foods);
  const results: LoggedMealItem[] = [];

  for (const segment of segments) {
    // 1. Check inline custom macros first
    const inline = tryParseInlineMacros(segment);
    if (inline) {
      results.push(inline);
      continue;
    }

    // 2. Extract quantity + unit prefix
    const qty = extractQuantityPrefix(segment);
    const normRemainder = normalizeIndianText(qty.remainder);

    // Try matching the remainder first (e.g., "soya pulav" from "half plate soya pulav")
    let matched = findBestFoodMatch(normRemainder, index);
    // Fallback: match the full normalized segment (in case a number is part of the dish name)
    if (!matched) {
      matched = findBestFoodMatch(normalizeIndianText(segment), index);
    }

    if (matched) {
      const { multiplier, servingLabel } = computeMultiplierAndLabel(matched, qty);
      // Precise scaling when grams/ml specified
      const exactMult =
        (qty.unit === 'g' || qty.unit === 'ml') && matched.servingGrams
          ? qty.amount / matched.servingGrams
          : multiplier;

      const label =
        (qty.unit === 'g' || qty.unit === 'ml') && matched.servingGrams
          ? `${qty.amount}${qty.unit}`
          : servingLabel;

      results.push({
        id: makeId('item'),
        foodId: matched.id,
        name: matched.name,
        diet: matched.diet,
        servingLabel: label,
        multiplier: round1(exactMult),
        baseKcal: matched.kcal,
        baseProtein: matched.protein,
        baseCarbs: matched.carbs,
        baseFat: matched.fat,
        kcal: Math.round(matched.kcal * exactMult),
        protein: round1(matched.protein * exactMult),
        carbs: round1(matched.carbs * exactMult),
        fat: round1(matched.fat * exactMult),
        rawText: segment,
      });
    } else {
      // Unknown dish -> allow "+ Teach BiteLog"
      results.push({
        id: makeId('item'),
        name: titleCase(qty.remainder || segment),
        diet: /\b(egg|anda|muttai|omelette|omlette)\b/i.test(segment) ? 'egg' : 'veg',
        servingLabel: 'Unknown dish — tap Teach',
        multiplier: 1,
        baseKcal: 0,
        baseProtein: 0,
        baseCarbs: 0,
        baseFat: 0,
        kcal: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        isUnknown: true,
        rawText: segment,
      });
    }
  }

  return results;
}

export interface AutocompleteContext {
  suggestions: FoodItem[];
  applySuggestion: (food: FoodItem) => string;
  activeSegment: string;
}

/**
 * Compute live horizontal autocomplete suggestions for the *current* (last) segment
 * in the chat input, preserving any typed quantity prefix when tapped!
 */
export function getAutocompleteContext(input: string, foods: FoodItem[]): AutocompleteContext {
  if (!input.trim()) {
    return {
      suggestions: [],
      activeSegment: '',
      applySuggestion: (food) => food.name,
    };
  }

  // Find last delimiter position
  const delimRegex = /(?:,|\+|&|;|\n|\s+(?:and|with)\s+)/gi;
  let lastEnd = 0;
  let m: RegExpExecArray | null;
  while ((m = delimRegex.exec(input)) !== null) {
    lastEnd = m.index + m[0].length;
  }

  const beforeSegment = input.slice(0, lastEnd);
  const currentSegment = input.slice(lastEnd);
  const trimmedLeading = currentSegment.length - currentSegment.trimStart().length;
  const leadingWs = currentSegment.slice(0, trimmedLeading);
  const activeRaw = currentSegment.trimStart();

  if (!activeRaw) {
    return {
      suggestions: [],
      activeSegment: '',
      applySuggestion: (food) => `${beforeSegment}${leadingWs}${food.name}`,
    };
  }

  const qty = extractQuantityPrefix(activeRaw);
  const queryNorm = normalizeIndianText(qty.remainder);

  if (queryNorm.length < 1) {
    return {
      suggestions: [],
      activeSegment: activeRaw,
      applySuggestion: (food) => `${beforeSegment}${leadingWs}${qty.rawPrefix}${food.name}`,
    };
  }

  const scored: Array<{ food: FoodItem; score: number }> = [];
  for (const food of foods) {
    const nameNorm = normalizeIndianText(food.name);
    const aliasesNorm = (food.aliases ?? []).map(normalizeIndianText);
    const allTerms = [nameNorm, ...aliasesNorm];

    let bestScore = -1;
    for (const term of allTerms) {
      if (term === queryNorm) bestScore = Math.max(bestScore, 100);
      else if (term.startsWith(queryNorm)) bestScore = Math.max(bestScore, 80);
      else if (term.includes(queryNorm)) bestScore = Math.max(bestScore, 55);
      else {
        const tokens = queryNorm.split(' ').filter(Boolean);
        if (tokens.length > 0 && tokens.every((tk) => term.includes(tk))) {
          bestScore = Math.max(bestScore, 45);
        }
      }
    }

    if (bestScore > 0) {
      // Slight preference for higher-protein staples & custom foods
      const bonus = (food.isCustom ? 5 : 0) + Math.min(food.protein / 10, 3);
      scored.push({ food, score: bestScore + bonus });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    suggestions: scored.slice(0, 8).map((s) => s.food),
    activeSegment: activeRaw,
    applySuggestion: (food) => `${beforeSegment}${leadingWs}${qty.rawPrefix}${food.name}`,
  };
}
