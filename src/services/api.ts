import { AuthUser, SyncStatePayload } from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      cache: 'no-store',
      headers,
    });
  } catch {
    throw new ApiError('Network unavailable. Changes saved locally.', 0);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response (e.g. dev proxy offline)
  }

  if (!response.ok) {
    const msg =
      typeof data.error === 'string' && data.error
        ? data.error
        : response.status >= 500
        ? 'Cloud service temporarily unavailable.'
        : `Request failed (${response.status})`;
    throw new ApiError(msg, response.status);
  }

  return data as T;
}

export async function apiRegister(input: {
  name?: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function apiLogin(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function apiGetMe(token: string): Promise<{ user: AuthUser }> {
  return requestJson('/api/auth/me', { method: 'GET' }, token);
}

export async function apiPullSync(
  token: string
): Promise<{ payload: SyncStatePayload | null; updatedAt: string | null }> {
  return requestJson('/api/sync', { method: 'GET' }, token);
}

export async function apiPushSync(
  token: string,
  payload: SyncStatePayload
): Promise<{ ok: boolean; updatedAt: string }> {
  const body = JSON.stringify({ payload });
  // Use keepalive for payloads under ~60KB so iOS Safari completes uploads on app switch / screen lock
  const canKeepAlive = body.length < 60_000;
  return requestJson(
    '/api/sync',
    {
      method: 'PUT',
      body,
      keepalive: canKeepAlive,
    },
    token
  );
}
