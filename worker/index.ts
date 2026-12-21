/// Edge-compatible Cloudflare Worker backend for BiteLog
/// Uses native Web Crypto API (crypto.subtle) — zero Node-only dependencies.

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: AssetsBinding;
  JWT_SECRET?: string;
}

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  password_hash: string;
  salt: string;
  created_at: string;
}

interface PublicUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
}

interface UserStateRow {
  payload_json: string;
  updated_at: string;
}

const PBKDF2_ITERATIONS = 100_000;
const JWT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// ---------------------------------------------------------------------------
// Base64URL & Byte helpers
// ---------------------------------------------------------------------------
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const pad = b64url.length % 4 === 0 ? '' : '='.repeat(4 - (b64url.length % 4));
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return base64ToBytes(b64);
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// Password Hashing (PBKDF2 SHA-256, 100k iterations, 16-byte random salt)
// ---------------------------------------------------------------------------
async function hashPassword(password: string, saltBytes: Uint8Array): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToBase64(new Uint8Array(derivedBits));
}

async function verifyPassword(
  password: string,
  storedHashB64: string,
  saltB64: string
): Promise<boolean> {
  try {
    const saltBytes = base64ToBytes(saltB64);
    const computedB64 = await hashPassword(password, saltBytes);
    return timingSafeEqual(base64ToBytes(computedB64), base64ToBytes(storedHashB64));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// JWT (HMAC-SHA256 via Web Crypto)
// ---------------------------------------------------------------------------
async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signJwt(payload: JwtPayload, secret: string): Promise<string> {
  const headerB64 = bytesToBase64Url(textEncoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadB64 = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, textEncoder.encode(signingInput));
  const sigB64 = bytesToBase64Url(new Uint8Array(signature));
  return `${signingInput}.${sigB64}`;
}

async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const key = await importHmacKey(secret);
    const sigBytes = base64UrlToBytes(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      textEncoder.encode(signingInput)
    );
    if (!valid) return null;
    const decoded = JSON.parse(textDecoder.decode(base64UrlToBytes(payloadB64))) as JwtPayload;
    if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp < now) return null;
    return decoded;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// HTTP Helpers
// ---------------------------------------------------------------------------
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name || row.email.split('@')[0],
    createdAt: row.created_at,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

async function authenticateRequest(
  request: Request,
  env: Env
): Promise<{ user: PublicUser } | { error: Response }> {
  if (!env.JWT_SECRET) {
    return {
      error: jsonResponse(
        { error: 'Server missing JWT_SECRET configuration.' },
        500
      ),
    };
  }
  const authHeader = request.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return { error: jsonResponse({ error: 'Authentication required.' }, 401) };
  }
  const token = authHeader.slice(7).trim();
  const payload = await verifyJwt(token, env.JWT_SECRET);
  if (!payload) {
    return { error: jsonResponse({ error: 'Invalid or expired session token.' }, 401) };
  }
  const row = await env.DB.prepare(
    'SELECT id, email, name, password_hash, salt, created_at FROM users WHERE id = ?'
  )
    .bind(payload.sub)
    .first<UserRow>();
  if (!row) {
    return { error: jsonResponse({ error: 'Account not found.' }, 401) };
  }
  return { user: toPublicUser(row) };
}

// ---------------------------------------------------------------------------
// Route Handlers
// ---------------------------------------------------------------------------
async function handleRegister(request: Request, env: Env): Promise<Response> {
  if (!env.JWT_SECRET) {
    return jsonResponse({ error: 'Server missing JWT_SECRET configuration.' }, 500);
  }
  const body = await readJsonBody<{ email?: string; password?: string; name?: string }>(request);
  const email = (body?.email ?? '').trim().toLowerCase();
  const password = body?.password ?? '';
  const name = (body?.name ?? '').trim().slice(0, 80);

  if (!isValidEmail(email)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }
  if (password.length < 6) {
    return jsonResponse({ error: 'Password must be at least 6 characters.' }, 400);
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>();
  if (existing) {
    return jsonResponse({ error: 'An account with this email already exists.' }, 409);
  }

  const userId = crypto.randomUUID();
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltB64 = bytesToBase64(saltBytes);
  const passwordHash = await hashPassword(password, saltBytes);
  const createdAt = new Date().toISOString();
  const displayName = name || email.split('@')[0];

  await env.DB.prepare(
    'INSERT INTO users (id, email, name, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(userId, email, displayName, passwordHash, saltB64, createdAt)
    .run();

  const now = Math.floor(Date.now() / 1000);
  const token = await signJwt(
    { sub: userId, email, name: displayName, iat: now, exp: now + JWT_TTL_SECONDS },
    env.JWT_SECRET
  );

  return jsonResponse(
    {
      token,
      user: { id: userId, email, name: displayName, createdAt },
    },
    201
  );
}

async function handleLogin(request: Request, env: Env): Promise<Response> {
  if (!env.JWT_SECRET) {
    return jsonResponse({ error: 'Server missing JWT_SECRET configuration.' }, 500);
  }
  const body = await readJsonBody<{ email?: string; password?: string }>(request);
  const email = (body?.email ?? '').trim().toLowerCase();
  const password = body?.password ?? '';

  if (!isValidEmail(email) || !password) {
    return jsonResponse({ error: 'Email and password are required.' }, 400);
  }

  const row = await env.DB.prepare(
    'SELECT id, email, name, password_hash, salt, created_at FROM users WHERE email = ?'
  )
    .bind(email)
    .first<UserRow>();

  if (!row) {
    return jsonResponse({ error: 'Invalid email or password.' }, 401);
  }

  const valid = await verifyPassword(password, row.password_hash, row.salt);
  if (!valid) {
    return jsonResponse({ error: 'Invalid email or password.' }, 401);
  }

  const user = toPublicUser(row);
  const now = Math.floor(Date.now() / 1000);
  const token = await signJwt(
    { sub: user.id, email: user.email, name: user.name, iat: now, exp: now + JWT_TTL_SECONDS },
    env.JWT_SECRET
  );

  return jsonResponse({ token, user });
}

async function handleGetMe(request: Request, env: Env): Promise<Response> {
  const auth = await authenticateRequest(request, env);
  if ('error' in auth) return auth.error;
  return jsonResponse({ user: auth.user });
}

async function handleGetSync(request: Request, env: Env): Promise<Response> {
  const auth = await authenticateRequest(request, env);
  if ('error' in auth) return auth.error;

  const row = await env.DB.prepare(
    'SELECT payload_json, updated_at FROM user_state WHERE user_id = ?'
  )
    .bind(auth.user.id)
    .first<UserStateRow>();

  if (!row) {
    return jsonResponse({ payload: null, updatedAt: null });
  }

  try {
    const payload = JSON.parse(row.payload_json) as unknown;
    return jsonResponse({ payload, updatedAt: row.updated_at });
  } catch {
    return jsonResponse({ payload: null, updatedAt: null });
  }
}

async function handlePutSync(request: Request, env: Env): Promise<Response> {
  const auth = await authenticateRequest(request, env);
  if ('error' in auth) return auth.error;

  const body = await readJsonBody<{ payload?: unknown; updatedAt?: string }>(request);
  if (!body || typeof body.payload !== 'object' || body.payload === null) {
    return jsonResponse({ error: 'Missing sync payload object.' }, 400);
  }

  const updatedAt = new Date().toISOString();
  const payloadJson = JSON.stringify(body.payload);

  // Guard against excessively large payloads (~4MB)
  if (payloadJson.length > 4_000_000) {
    return jsonResponse({ error: 'Sync payload exceeds maximum size.' }, 413);
  }

  await env.DB.prepare(
    `INSERT INTO user_state (user_id, payload_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`
  )
    .bind(auth.user.id, payloadJson, updatedAt)
    .run();

  return jsonResponse({ ok: true, updatedAt });
}

// ---------------------------------------------------------------------------
// Main Worker Entrypoint
// ---------------------------------------------------------------------------
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (pathname.startsWith('/api/')) {
      if (method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      try {
        if (pathname === '/api/auth/register' && method === 'POST') {
          return await handleRegister(request, env);
        }
        if (pathname === '/api/auth/login' && method === 'POST') {
          return await handleLogin(request, env);
        }
        if (pathname === '/api/auth/me' && method === 'GET') {
          return await handleGetMe(request, env);
        }
        if (pathname === '/api/sync' && method === 'GET') {
          return await handleGetSync(request, env);
        }
        if (pathname === '/api/sync' && method === 'PUT') {
          return await handlePutSync(request, env);
        }
        return jsonResponse({ error: 'API route not found.' }, 404);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Internal server error.';
        return jsonResponse({ error: message }, 500);
      }
    }

    // Serve Vite React SPA & static assets for all non-/api/* routes
    return env.ASSETS.fetch(request);
  },
};
