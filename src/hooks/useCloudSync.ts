import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthUser, SyncStatePayload, SyncStatus } from '../types';
import { ApiError, apiGetMe, apiLogin, apiPullSync, apiPushSync, apiRegister } from '../services/api';
import { canonicalStateHash, hasMeaningfulData, mergeSyncPayloads } from '../utils/syncMerge';

const AUTH_KEYS = {
  token: 'bitelog_auth_token',
  user: 'bitelog_auth_user',
  lastSyncedAt: 'bitelog_last_synced_at',
  dirty: 'bitelog_sync_dirty',
};

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEYS.user);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_KEYS.token);
  } catch {
    return null;
  }
}

function readDirtyFlag(): boolean {
  try {
    return localStorage.getItem(AUTH_KEYS.dirty) === '1';
  } catch {
    return false;
  }
}

function writeDirtyFlag(dirty: boolean): void {
  try {
    if (dirty) localStorage.setItem(AUTH_KEYS.dirty, '1');
    else localStorage.removeItem(AUTH_KEYS.dirty);
  } catch {
    // ignore
  }
}

interface UseCloudSyncOptions {
  buildPayload: () => SyncStatePayload;
  applyCloudPayload: (payload: SyncStatePayload) => void;
  stateRevision: string;
  showToast: (msg: string) => void;
}

/**
 * Zero-data-loss offline-first cloud sync hook for Cloudflare D1.
 *
 * Guarantees:
 * 1. Never blindly overwrites cloud D1 with an empty or stale device snapshot.
 * 2. Both `manualSync` ("Sync Now") and debounced auto-sync perform a safe
 *    Pull -> Union Merge -> Conditional Push (only pushing if merged differs from cloud).
 * 3. Uses refs for `buildPayload` & `applyCloudPayload` to eliminate stale closure bugs.
 * 4. Gates auto-push behind `hydratedRef` so signing in on a fresh PC pulls Phone data FIRST.
 */
export function useCloudSync({
  buildPayload,
  applyCloudPayload,
  stateRevision,
  showToast,
}: UseCloudSyncOptions) {
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    if (!readStoredToken()) return 'local';
    return typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'syncing';
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    localStorage.getItem(AUTH_KEYS.lastSyncedAt)
  );
  const [authLoading, setAuthLoading] = useState(false);

  // Always point to latest callbacks & revision without triggering effect churn
  const buildPayloadRef = useRef(buildPayload);
  const applyCloudPayloadRef = useRef(applyCloudPayload);
  const stateRevisionRef = useRef(stateRevision);
  buildPayloadRef.current = buildPayload;
  applyCloudPayloadRef.current = applyCloudPayload;
  stateRevisionRef.current = stateRevision;

  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const hydratedRef = useRef<boolean>(false);
  const suppressNextPushHashRef = useRef<string | null>(null);
  const lastObservedRevisionRef = useRef<string>(stateRevision);
  const debounceTimerRef = useRef<number | null>(null);

  const persistSession = useCallback((nextToken: string | null, nextUser: AuthUser | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    try {
      if (nextToken && nextUser) {
        localStorage.setItem(AUTH_KEYS.token, nextToken);
        localStorage.setItem(AUTH_KEYS.user, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(AUTH_KEYS.token);
        localStorage.removeItem(AUTH_KEYS.user);
        localStorage.removeItem(AUTH_KEYS.lastSyncedAt);
        localStorage.removeItem(AUTH_KEYS.dirty);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateLastSynced = useCallback((iso: string | null) => {
    setLastSyncedAt(iso);
    try {
      if (iso) localStorage.setItem(AUTH_KEYS.lastSyncedAt, iso);
      else localStorage.removeItem(AUTH_KEYS.lastSyncedAt);
    } catch {
      // ignore
    }
  }, []);

  /**
   * Core safe sync: ALWAYS pulls from D1 first, merges cleanly with local state,
   * updates local UI if cloud had newer/additional data, and ONLY pushes to D1
   * when the merged snapshot actually contains data D1 didn't already have.
   */
  const syncWithCloud = useCallback(
    async (
      activeToken: string,
      opts?: { notify?: boolean; isInitialMigration?: boolean }
    ): Promise<boolean> => {
      // Serialize concurrent sync calls so two requests never race
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const run = (async (): Promise<boolean> => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncStatus('offline');
          if (opts?.notify) showToast('Offline — changes saved locally.');
          return false;
        }

        setSyncStatus('syncing');
        try {
          const { payload: cloudPayload, updatedAt: cloudUpdatedAt } =
            await apiPullSync(activeToken);
          const localPayload = buildPayloadRef.current();

          // Case 1: Cloud D1 has NO data yet for this user
          if (!cloudPayload) {
            if (hasMeaningfulData(localPayload)) {
              const res = await apiPushSync(activeToken, localPayload);
              updateLastSynced(res.updatedAt);
              writeDirtyFlag(false);
              if (opts?.isInitialMigration || opts?.notify) {
                showToast('Local meals backed up to cloud!');
              }
            } else {
              // Both empty — do NOT write unnecessary blank snapshot
              if (cloudUpdatedAt) updateLastSynced(cloudUpdatedAt);
              writeDirtyFlag(false);
            }
            hydratedRef.current = true;
            setSyncStatus('synced');
            return true;
          }

          // Case 2: Cloud D1 has data — safely union-merge local + cloud
          const merged = mergeSyncPayloads(localPayload, cloudPayload, cloudUpdatedAt);
          const localHash = canonicalStateHash(localPayload);
          const cloudHash = canonicalStateHash(cloudPayload);
          const mergedHash = canonicalStateHash(merged);

          // Apply merged state locally if cloud contributed anything new
          if (mergedHash !== localHash) {
            suppressNextPushHashRef.current = mergedHash;
            lastObservedRevisionRef.current = mergedHash;
            applyCloudPayloadRef.current(merged);
          }

          // ONLY push to D1 if merged state actually differs from what D1 already stores
          // (Prevents an empty PC from EVER overwriting phone meals!)
          if (mergedHash !== cloudHash) {
            const res = await apiPushSync(activeToken, merged);
            updateLastSynced(res.updatedAt);
            writeDirtyFlag(false);
            if (opts?.notify) showToast('Cloud synced & merged!');
          } else {
            if (cloudUpdatedAt) updateLastSynced(cloudUpdatedAt);
            writeDirtyFlag(false);
            if (opts?.notify) showToast('Synced with cloud!');
          }

          hydratedRef.current = true;
          setSyncStatus('synced');
          return true;
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            persistSession(null, null);
            hydratedRef.current = false;
            setSyncStatus('local');
            showToast('Session expired. Please sign in again.');
            return false;
          }
          const isOffline =
            (typeof navigator !== 'undefined' && !navigator.onLine) ||
            (err instanceof ApiError && err.status === 0);
          setSyncStatus(isOffline ? 'offline' : 'error');
          if (opts?.notify) {
            showToast(
              err instanceof Error ? err.message : 'Sync failed — local data is safe.'
            );
          }
          return false;
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [persistSession, showToast, updateLastSynced]
  );

  // Initial mount: verify stored JWT and perform safe pull-merge
  useEffect(() => {
    const activeToken = tokenRef.current;
    if (!activeToken) return;
    let active = true;

    (async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (active) setSyncStatus('offline');
        return;
      }
      try {
        const { user: verified } = await apiGetMe(activeToken);
        if (!active) return;
        setUser(verified);
        localStorage.setItem(AUTH_KEYS.user, JSON.stringify(verified));
        await syncWithCloud(activeToken);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          persistSession(null, null);
          hydratedRef.current = false;
          setSyncStatus('local');
        } else {
          const isOffline =
            (typeof navigator !== 'undefined' && !navigator.onLine) ||
            (err instanceof ApiError && err.status === 0);
          setSyncStatus(isOffline ? 'offline' : 'error');
        }
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Online / Offline / visibilitychange / pagehide listeners
  useEffect(() => {
    const flushIfDirty = () => {
      const activeToken = tokenRef.current;
      if (!activeToken || !hydratedRef.current || !readDirtyFlag()) return;
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      // Best-effort keepalive push before iOS Safari suspends the tab
      void apiPushSync(activeToken, buildPayloadRef.current())
        .then((res) => {
          updateLastSynced(res.updatedAt);
          writeDirtyFlag(false);
        })
        .catch(() => {
          // Will retry safely via syncWithCloud on next foreground
        });
    };

    const handleOnline = () => {
      if (!tokenRef.current) return;
      void syncWithCloud(tokenRef.current);
    };
    const handleOffline = () => {
      if (tokenRef.current) setSyncStatus('offline');
    };
    const handleVisibility = () => {
      const activeToken = tokenRef.current;
      if (!activeToken) return;
      if (document.visibilityState === 'hidden') {
        flushIfDirty();
      } else if (document.visibilityState === 'visible') {
        void syncWithCloud(activeToken);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('pagehide', flushIfDirty);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pagehide', flushIfDirty);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncWithCloud, updateLastSynced]);

  // Debounced auto-sync (700ms) whenever local state changes while signed in & hydrated
  useEffect(() => {
    if (!token) return;

    // Ignore state updates caused by applying a cloud pull
    if (suppressNextPushHashRef.current !== null) {
      if (stateRevision === suppressNextPushHashRef.current) {
        suppressNextPushHashRef.current = null;
        lastObservedRevisionRef.current = stateRevision;
        return;
      }
      suppressNextPushHashRef.current = null;
    }

    if (stateRevision === lastObservedRevisionRef.current) return;
    lastObservedRevisionRef.current = stateRevision;
    writeDirtyFlag(true);

    // Wait until initial pull-and-merge finishes before pushing anything!
    if (!hydratedRef.current) return;

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('syncing');
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      const activeToken = tokenRef.current;
      if (activeToken) {
        void syncWithCloud(activeToken);
      }
    }, 700);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [stateRevision, syncWithCloud, token]);

  const register = useCallback(
    async (input: { name?: string; email: string; password: string }) => {
      setAuthLoading(true);
      try {
        hydratedRef.current = false;
        const { token: nextToken, user: nextUser } = await apiRegister(input);
        persistSession(nextToken, nextUser);
        await syncWithCloud(nextToken, { isInitialMigration: true });
        showToast(`Welcome, ${nextUser.name}!`);
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession, showToast, syncWithCloud]
  );

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      setAuthLoading(true);
      try {
        hydratedRef.current = false;
        const { token: nextToken, user: nextUser } = await apiLogin(input);
        persistSession(nextToken, nextUser);
        await syncWithCloud(nextToken, { isInitialMigration: true });
        showToast(`Signed in as ${nextUser.name}`);
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession, showToast, syncWithCloud]
  );

  const logout = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    hydratedRef.current = false;
    persistSession(null, null);
    updateLastSynced(null);
    setSyncStatus('local');
    showToast('Signed out (local cache preserved)');
  }, [persistSession, showToast, updateLastSynced]);

  const manualSync = useCallback(async () => {
    const activeToken = tokenRef.current;
    if (!activeToken) return;
    await syncWithCloud(activeToken, { notify: true });
  }, [syncWithCloud]);

  return {
    user,
    token,
    syncStatus,
    lastSyncedAt,
    authLoading,
    register,
    login,
    logout,
    manualSync,
  };
}
