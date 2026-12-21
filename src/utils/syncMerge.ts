import {
  ChatReceiptEntry,
  DayLog,
  FoodItem,
  SavedPreset,
  SyncStatePayload,
  WeightEntry,
} from '../types';

const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function hasMeaningfulData(payload: SyncStatePayload): boolean {
  const hasEntries = Object.values(payload.dayLogs ?? {}).some(
    (d) =>
      (d.entries?.length ?? 0) > 0 ||
      (d.habits?.creatineGrams ?? 0) > 0 ||
      (d.habits?.waterMl ?? 0) > 0
  );
  return (
    hasEntries ||
    (payload.customFoods?.length ?? 0) > 0 ||
    (payload.weightLogs?.length ?? 0) > 0 ||
    Object.keys(payload.deletedReceiptIds ?? {}).length > 0 ||
    (payload.presets?.length ?? 0) > 4
  );
}

function parseMs(iso?: string | null): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

function pruneTombstones(map: Record<string, string>): Record<string, string> {
  const cutoff = Date.now() - TOMBSTONE_TTL_MS;
  const out: Record<string, string> = {};
  for (const [id, iso] of Object.entries(map)) {
    if (parseMs(iso) >= cutoff) {
      out[id] = iso;
    }
  }
  return out;
}

function mergeTombstones(
  a?: Record<string, string>,
  b?: Record<string, string>
): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const src of [a ?? {}, b ?? {}]) {
    for (const [id, iso] of Object.entries(src)) {
      if (!merged[id] || parseMs(iso) > parseMs(merged[id])) {
        merged[id] = iso;
      }
    }
  }
  return pruneTombstones(merged);
}

function pickNewerEntry(a: ChatReceiptEntry, b: ChatReceiptEntry): ChatReceiptEntry {
  const ta = parseMs(a.updatedAt);
  const tb = parseMs(b.updatedAt);
  if (ta !== tb) return ta > tb ? a : b;
  // Tie-breaker: prefer entry with more resolved (non-unknown) items
  const resolvedA = a.items.filter((i) => !i.isUnknown).length;
  const resolvedB = b.items.filter((i) => !i.isUnknown).length;
  return resolvedB > resolvedA ? b : a;
}

function mergeDayLog(
  local: DayLog | undefined,
  cloud: DayLog | undefined,
  deletedReceiptIds: Record<string, string>
): DayLog | null {
  if (!local && !cloud) return null;
  const date = local?.date ?? cloud!.date;

  const entryMap = new Map<string, ChatReceiptEntry>();
  for (const list of [cloud?.entries ?? [], local?.entries ?? []]) {
    for (const entry of list) {
      if (deletedReceiptIds[entry.id]) continue;
      const existing = entryMap.get(entry.id);
      entryMap.set(entry.id, existing ? pickNewerEntry(existing, entry) : entry);
    }
  }

  const entries = Array.from(entryMap.values());

  // Merge habits safely: if one side has a newer explicit timestamp use it,
  // otherwise keep the higher logged value so water/creatine never drops to 0 during sync.
  const localHT = parseMs(local?.habits?.updatedAt);
  const cloudHT = parseMs(cloud?.habits?.updatedAt);
  let habits: { creatineGrams: number; waterMl: number; updatedAt?: string } = {
    creatineGrams: 0,
    waterMl: 0,
  };

  if (localHT > cloudHT && local) {
    habits = { ...local.habits };
  } else if (cloudHT > localHT && cloud) {
    habits = { ...cloud.habits };
  } else {
    habits = {
      creatineGrams: Math.max(local?.habits?.creatineGrams ?? 0, cloud?.habits?.creatineGrams ?? 0),
      waterMl: Math.max(local?.habits?.waterMl ?? 0, cloud?.habits?.waterMl ?? 0),
      updatedAt: local?.habits?.updatedAt ?? cloud?.habits?.updatedAt,
    };
  }

  const latestUpdatedAt =
    parseMs(local?.updatedAt) >= parseMs(cloud?.updatedAt)
      ? local?.updatedAt
      : cloud?.updatedAt;

  // Omit completely empty days if they have no entries or habits
  if (entries.length === 0 && habits.creatineGrams === 0 && habits.waterMl === 0) {
    return null;
  }

  return {
    date,
    entries,
    habits,
    updatedAt: latestUpdatedAt,
  };
}

function mergeCustomFoods(local: FoodItem[], cloud: FoodItem[]): FoodItem[] {
  const map = new Map<string, FoodItem>();
  for (const f of cloud) map.set(f.id, f);
  for (const f of local) map.set(f.id, f);
  return Array.from(map.values());
}

function mergePresets(
  local: SavedPreset[],
  cloud: SavedPreset[],
  deletedPresetIds: Record<string, string>
): SavedPreset[] {
  const map = new Map<string, SavedPreset>();
  for (const p of cloud) {
    if (!deletedPresetIds[p.id]) map.set(p.id, p);
  }
  for (const p of local) {
    if (!deletedPresetIds[p.id]) map.set(p.id, p);
  }
  return Array.from(map.values());
}

function mergeWeightLogs(
  local: WeightEntry[],
  cloud: WeightEntry[],
  localIsNewer: boolean
): WeightEntry[] {
  const map = new Map<string, WeightEntry>();
  const first = localIsNewer ? cloud : local;
  const second = localIsNewer ? local : cloud;
  for (const w of first) map.set(w.date, w);
  for (const w of second) map.set(w.date, w);
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Safe canonical serialization ignoring `clientUpdatedAt` so we can detect
 * whether a merged payload actually contains new data that needs pushing to D1.
 */
export function canonicalStateHash(payload: SyncStatePayload): string {
  const sortedDayKeys = Object.keys(payload.dayLogs ?? {}).sort();
  const normalizedDays: Record<string, DayLog> = {};
  for (const k of sortedDayKeys) {
    const d = payload.dayLogs[k];
    if (!d) continue;
    if (
      (d.entries?.length ?? 0) === 0 &&
      (d.habits?.creatineGrams ?? 0) === 0 &&
      (d.habits?.waterMl ?? 0) === 0
    ) {
      continue;
    }
    normalizedDays[k] = {
      date: d.date,
      entries: [...(d.entries ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
      habits: {
        creatineGrams: d.habits?.creatineGrams ?? 0,
        waterMl: d.habits?.waterMl ?? 0,
      },
    };
  }

  return JSON.stringify({
    dayLogs: normalizedDays,
    customFoods: [...(payload.customFoods ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
    presets: [...(payload.presets ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
    targets: payload.targets,
    weightLogs: [...(payload.weightLogs ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    profile: payload.profile,
    theme: payload.theme,
    deletedReceiptIds: Object.keys(payload.deletedReceiptIds ?? {}).sort(),
    deletedPresetIds: Object.keys(payload.deletedPresetIds ?? {}).sort(),
  });
}

/**
 * Zero-data-loss bidirectional merge between local device state and D1 cloud state.
 * - Meals logged on Phone + meals logged on PC are BOTH preserved (union by receipt ID).
 * - Explicitly deleted receipts/presets stay deleted via tombstones.
 * - Scalar settings (targets, profile, theme) pick whichever side was modified more recently.
 */
export function mergeSyncPayloads(
  local: SyncStatePayload,
  cloud: SyncStatePayload,
  cloudServerUpdatedAt?: string | null
): SyncStatePayload {
  const deletedReceiptIds = mergeTombstones(local.deletedReceiptIds, cloud.deletedReceiptIds);
  const deletedPresetIds = mergeTombstones(local.deletedPresetIds, cloud.deletedPresetIds);

  const localTime = parseMs(local.clientUpdatedAt);
  const cloudTime = Math.max(parseMs(cloud.clientUpdatedAt), parseMs(cloudServerUpdatedAt));
  const localHasData = hasMeaningfulData(local);
  const cloudHasData = hasMeaningfulData(cloud);
  // If local is empty and cloud has data, cloud ALWAYS wins scalar settings too
  const localIsNewer = localHasData && (!cloudHasData || localTime > cloudTime);

  const allDates = new Set<string>([
    ...Object.keys(local.dayLogs ?? {}),
    ...Object.keys(cloud.dayLogs ?? {}),
  ]);
  const dayLogs: Record<string, DayLog> = {};
  for (const date of allDates) {
    const merged = mergeDayLog(local.dayLogs?.[date], cloud.dayLogs?.[date], deletedReceiptIds);
    if (merged) {
      dayLogs[date] = merged;
    }
  }

  return {
    version: 1,
    dayLogs,
    customFoods: mergeCustomFoods(local.customFoods ?? [], cloud.customFoods ?? []),
    presets: mergePresets(local.presets ?? [], cloud.presets ?? [], deletedPresetIds),
    targets: localIsNewer ? local.targets : cloud.targets ?? local.targets,
    weightLogs: mergeWeightLogs(local.weightLogs ?? [], cloud.weightLogs ?? [], localIsNewer),
    profile: localIsNewer ? local.profile : cloud.profile ?? local.profile,
    theme: localIsNewer ? local.theme : cloud.theme ?? local.theme,
    deletedReceiptIds,
    deletedPresetIds,
    clientUpdatedAt: new Date(Math.max(localTime, cloudTime, Date.now())).toISOString(),
  };
}
