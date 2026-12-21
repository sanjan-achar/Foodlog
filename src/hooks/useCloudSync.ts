import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthUser, SyncStatePayload, SyncStatus } from '../types';
import { ApiError, apiGetMe, apiLogin, apiPullSync, apiPushSync, apiRegister } from '../services/api';

const AUTH_KEYS = {
  token: 'bitelog_auth_token',
  user: 'bitelog_auth_user',
  lastSyncedAt: 'bitelog_last_synced_at',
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

function hasMeaningfulLocalData(payload: SyncStatePayload): boolean {
  const hasEntries = Object.values(payload.dayLogs).some(
    (d) =>
      d.entries.length > 0 ||
      d.habits.creatineGrams > 0 ||
      d.habits.waterMl > 0
  );
  return (
    hasEntries ||
    payload.customFoods.length > 0 ||
    payload.weightLogs.length > 0 ||
    payload.presets.length > 4
  );
}

interface UseCloudSyncOptions {
  buildPayload: () => SyncStatePayload;
  applyCloudPayload: (payload: SyncStatePayload) => void;
  stateRevision: string;
  showToast: (msg: string) => void;
}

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
    return typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced';
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    localStorage.getItem(AUTH_KEYS.lastSyncedAt)
  );
  const [authLoading, setAuthLoading] = useState(false);

  // Prevent echo-push immediately after applying a cloud pull
  const suppressNextPushRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const lastPushedRevisionRef = useRef<string>(stateRevision);

  const persistSession = useCallback((nextToken: string | null, nextUser: AuthUser | null) => {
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

  const pushNow = useCallback(
    async (activeToken: string, payloadOverride?: SyncStatePayload) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      try {
        const res = await apiPushSync(activeToken, payloadOverride ?? buildPayload());
        updateLastSynced(res.updatedAt);
        setSyncStatus('synced');
        lastPushedRevisionRef.current = stateRevision;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          persistSession(null, null);
          setSyncStatus('local');
          showToast('Session expired. Please sign in again.');
          return;
        }
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'offline');
      }
    },
    [buildPayload, persistSession, showToast, stateRevision, updateLastSynced]
  );

  const pullAndReconcile = useCallback(
    async (activeToken: string, allowMigration = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      try {
        const { payload: cloudPayload, updatedAt } = await apiPullSync(activeToken);
        const localPayload = buildPayload();

        if (!cloudPayload) {
          // Smart first-time migration: push local data to D1 if device has data
          if (allowMigration && hasMeaningfulLocalData(localPayload)) {
            const res = await apiPushSync(activeToken, localPayload);
            updateLastSynced(res.updatedAt);
            showToast('Local meals migrated to cloud!');
          }
          setSyncStatus('synced');
          return;
        }

        // Cloud data exists — apply cloud snapshot cleanly
        suppressNextPushRef.current = true;
        applyCloudPayload(cloudPayload);
        if (updatedAt) updateLastSynced(updatedAt);
        setSyncStatus('synced');
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          persistSession(null, null);
          setSyncStatus('local');
          return;
        }
        setSyncStatus('offline');
      }
    },
    [applyCloudPayload, buildPayload, persistSession, showToast, updateLastSynced]
  );

  // Validate stored token & pull latest cloud state on initial load
  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (active) setSyncStatus('offline');
        return;
      }
      try {
        const { user: verified } = await apiGetMe(token);
        if (!active) return;
        setUser(verified);
        localStorage.setItem(AUTH_KEYS.user, JSON.stringify(verified));
        await pullAndReconcile(token, false);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          persistSession(null, null);
          setSyncStatus('local');
        } else {
          setSyncStatus('offline');
        }
      }
    })();
    return () => {
      active = false;
    };
    // Only run on mount when token exists
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Online / Offline & visibilitychange sync listeners
  useEffect(() => {
    const handleOnline = () => {
      if (!token) return;
      void pullAndReconcile(token, false);
    };
    const handleOffline = () => {
      if (token) setSyncStatus('offline');
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && token) {
        void pullAndReconcile(token, false);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [pullAndReconcile, token]);

  // Debounced auto-push (1.5s) whenever local state changes while signed in
  useEffect(() => {
    if (!token) return;
    if (suppressNextPushRef.current) {
      suppressNextPushRef.current = false;
      lastPushedRevisionRef.current = stateRevision;
      return;
    }
    if (stateRevision === lastPushedRevisionRef.current) return;

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('syncing');
    debounceTimerRef.current = window.setTimeout(() => {
      void pushNow(token);
    }, 1500);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [pushNow, stateRevision, token]);

  const register = useCallback(
    async (input: { name?: string; email: string; password: string }) => {
      setAuthLoading(true);
      try {
        const { token: nextToken, user: nextUser } = await apiRegister(input);
        persistSession(nextToken, nextUser);
        await pullAndReconcile(nextToken, true);
        showToast(`Welcome, ${nextUser.name}!`);
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession, pullAndReconcile, showToast]
  );

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      setAuthLoading(true);
      try {
        const { token: nextToken, user: nextUser } = await apiLogin(input);
        persistSession(nextToken, nextUser);
        await pullAndReconcile(nextToken, true);
        showToast(`Signed in as ${nextUser.name}`);
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession, pullAndReconcile, showToast]
  );

  const logout = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    persistSession(null, null);
    updateLastSynced(null);
    setSyncStatus('local');
    showToast('Signed out (local cache preserved)');
  }, [persistSession, showToast, updateLastSynced]);

  const manualSync = useCallback(async () => {
    if (!token) return;
    await pushNow(token);
    showToast('Cloud sync complete!');
  }, [pushNow, showToast, token]);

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
