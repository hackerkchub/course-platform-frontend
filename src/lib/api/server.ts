import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { ApiResponse } from '@/types/api';
import { getServerBackendUrl } from './config';

interface ServerFetchOptions extends RequestInit {
  tags?: string[];
  revalidate?: number | false;
  /**
   * Opt-in ONLY for strictly unauthenticated public read endpoints.
   * Never reads/forwards user cookies and uses coalesced TTL + stale-if-error caching.
   */
  publicCache?: boolean;
}

export interface ServerCustomError extends Error {
  status?: number;
  data?: unknown;
  isRateLimited?: boolean;
  retryAfterSeconds?: number;
}

interface CachedPublicEntry {
  data: ApiResponse<unknown>;
  fetchedAt: number;
  expiresAt: number;
  staleUntil: number;
}

const MAX_PUBLIC_CACHE_ENTRIES = 250;
const DEFAULT_PUBLIC_REVALIDATE_SECONDS = 60;
const STALE_IF_ERROR_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const MAX_RETRY_AFTER_WAIT_MS = 1500;

const publicResponseCache = new Map<string, CachedPublicEntry>();
const inFlightPublicRequests = new Map<string, Promise<ApiResponse<unknown>>>();

export function clearPublicServerCacheForTesting(): void {
  publicResponseCache.clear();
  inFlightPublicRequests.clear();
}

/**
 * Generates server-only HMAC-SHA256 authentication headers when INTERNAL_SSR_SECRET is configured.
 * Strictly for unauthenticated public GET/HEAD catalog SSR requests.
 */
export function buildInternalSsrHeaders(method: string, targetUrl: string): Record<string, string> {
  const secret = String(process.env.INTERNAL_SSR_SECRET || '').trim();
  if (secret.length < 32) {
    return {};
  }

  let pathWithQuery = targetUrl;
  try {
    const parsed = new URL(targetUrl);
    pathWithQuery = `${parsed.pathname}${parsed.search}`;
  } catch {
    // Use raw relative path if passed as relative URL
  }

  const normalizedMethod = String(method || 'GET').toUpperCase();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = `${timestamp}:${normalizedMethod}:${pathWithQuery}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  return {
    'x-ssr-timestamp': timestamp,
    'x-ssr-signature': signature,
  };
}

function parseRetryAfterSeconds(rawRetryAfter: string | null): number | undefined {
  if (!rawRetryAfter) return undefined;
  const seconds = Number(rawRetryAfter.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds;
  }
  const parsedDate = Date.parse(rawRetryAfter);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, Math.ceil((parsedDate - Date.now()) / 1000));
  }
  return undefined;
}

function setBoundedPublicCache(key: string, data: ApiResponse<unknown>, revalidateSeconds: number): void {
  if (publicResponseCache.size >= MAX_PUBLIC_CACHE_ENTRIES && !publicResponseCache.has(key)) {
    const oldestKey = publicResponseCache.keys().next().value;
    if (oldestKey !== undefined) {
      publicResponseCache.delete(oldestKey);
    }
  }
  const now = Date.now();
  const ttlMs = Math.max(1, revalidateSeconds) * 1000;
  publicResponseCache.set(key, {
    data,
    fetchedAt: now,
    expiresAt: now + ttlMs,
    staleUntil: now + STALE_IF_ERROR_WINDOW_MS,
  });
}

function buildCustomError(
  status: number,
  data: Record<string, unknown>,
  retryAfterSeconds?: number
): ServerCustomError {
  const errorMsg =
    typeof data.message === 'string' && data.message.trim()
      ? data.message
      : `Backend request failed with HTTP ${status}`;
  const error: ServerCustomError = new Error(errorMsg);
  error.status = status;
  error.data = data;
  error.isRateLimited = status === 429;
  error.retryAfterSeconds = retryAfterSeconds;
  return error;
}

async function fetchPublicWithResilience<T>(
  url: string,
  method: string,
  fetchOptions: RequestInit,
  revalidateSeconds: number,
  allowCache: boolean
): Promise<ApiResponse<T>> {
  const now = Date.now();
  const existingEntry = allowCache ? publicResponseCache.get(url) : undefined;
  if (existingEntry && now < existingEntry.expiresAt) {
    return existingEntry.data as ApiResponse<T>;
  }

  if (allowCache) {
    const existingInFlight = inFlightPublicRequests.get(url);
    if (existingInFlight) {
      return (await existingInFlight) as ApiResponse<T>;
    }
  }

  const execute = async (): Promise<ApiResponse<unknown>> => {
    const performFetch = async () => {
      const headers = new Headers(fetchOptions.headers || {});
      headers.set('Content-Type', 'application/json');
      const ssrHeaders = buildInternalSsrHeaders(method, url);
      for (const [k, v] of Object.entries(ssrHeaders)) {
        headers.set(k, v);
      }

      return fetch(url, {
        ...fetchOptions,
        method,
        headers,
        ...(allowCache
          ? { next: { revalidate: Math.max(1, Math.round(revalidateSeconds)) } }
          : { cache: 'no-store' as RequestCache }),
      });
    };

    try {
      let response = await performFetch();

      if (response.status === 429) {
        const retryAfterSec = parseRetryAfterSeconds(response.headers.get('retry-after'));
        if (retryAfterSec !== undefined && retryAfterSec * 1000 <= MAX_RETRY_AFTER_WAIT_MS) {
          await new Promise((resolve) => setTimeout(resolve, Math.max(100, retryAfterSec * 1000)));
          response = await performFetch();
        }
      }

      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

      if (!response.ok) {
        const retryAfterSec = parseRetryAfterSeconds(response.headers.get('retry-after'));
        const isTransient = response.status === 429 || response.status >= 500;
        const staleEntry = allowCache ? publicResponseCache.get(url) : undefined;

        if (isTransient && staleEntry && Date.now() < staleEntry.staleUntil) {
          console.warn(
            `[serverFetch] Serving stale public cache for ${url} after HTTP ${response.status}`
          );
          return staleEntry.data;
        }

        throw buildCustomError(response.status, data, retryAfterSec);
      }

      const typed = data as unknown as ApiResponse<unknown>;
      if (allowCache) {
        setBoundedPublicCache(url, typed, revalidateSeconds);
      }
      return typed;
    } catch (err: unknown) {
      const status = (err as ServerCustomError)?.status;
      // Never serve stale cache when backend authoritatively returns 4xx (except 429)
      const isNon429ClientError = typeof status === 'number' && status >= 400 && status < 500 && status !== 429;
      if (!isNon429ClientError && allowCache) {
        const staleEntry = publicResponseCache.get(url);
        if (staleEntry && Date.now() < staleEntry.staleUntil) {
          console.warn(`[serverFetch] Serving stale public cache for ${url} after fetch error`);
          return staleEntry.data;
        }
      }
      throw err;
    } finally {
      if (allowCache) {
        inFlightPublicRequests.delete(url);
      }
    }
  };

  const promise = execute();
  if (allowCache) {
    inFlightPublicRequests.set(url, promise);
  }
  return (await promise) as ApiResponse<T>;
}

/**
 * Server-side native fetch wrapper for React Server Components (RSC).
 * - Public catalog requests (`publicCache: true`, GET/HEAD): zero cookies, in-flight coalescing,
 *   ISR TTL + 30m stale-if-error resilience on 429/5xx, and server-only HMAC SSR headers.
 * - Authenticated / private requests: forwards auth cookies (`access_token` / `refresh_token`),
 *   enforces `cache: 'no-store'`, and never shares/caches responses across users.
 */
export async function serverFetch<T = unknown>(
  endpoint: string,
  options: ServerFetchOptions = {}
): Promise<ApiResponse<T>> {
  const backendUrl = getServerBackendUrl();
  const url = endpoint.startsWith('http') ? endpoint : `${backendUrl}${endpoint}`;
  const { revalidate, tags, publicCache, ...fetchOptions } = options;
  const method = String(fetchOptions.method || 'GET').toUpperCase();

  // Strictly read-only public path: never reads cookies, never leaks auth state
  if (publicCache === true && (method === 'GET' || method === 'HEAD')) {
    const allowCache =
      fetchOptions.cache !== 'no-store' && revalidate !== false;
    const revalidateSeconds =
      typeof revalidate === 'number' && revalidate > 0
        ? revalidate
        : DEFAULT_PUBLIC_REVALIDATE_SECONDS;

    return fetchPublicWithResilience<T>(
      url,
      method,
      fetchOptions,
      revalidateSeconds,
      allowCache
    );
  }

  let cookieHeader = '';
  let hasAuthCookie = false;
  try {
    const cookieStore = await cookies();
    hasAuthCookie = cookieStore.has('access_token') || cookieStore.has('refresh_token');
    if (hasAuthCookie) {
      cookieHeader = cookieStore.toString();
    }
  } catch {
    // In static rendering or sitemap/robots, cookies() may not be available
  }

  const headers = new Headers(fetchOptions.headers || {});
  headers.set('Content-Type', 'application/json');
  if (cookieHeader) {
    headers.set('Cookie', cookieHeader);
  }

  const nextOptions: Record<string, unknown> = {};
  const forceNoStore = fetchOptions.cache === 'no-store' || hasAuthCookie;

  if (!forceNoStore) {
    if (tags) {
      nextOptions.tags = tags;
    }
    if (revalidate !== undefined) {
      nextOptions.revalidate = revalidate;
    }
  }

  const response = await fetch(url, {
    ...fetchOptions,
    method,
    headers,
    ...(forceNoStore ? { cache: 'no-store' as RequestCache } : {}),
    ...(Object.keys(nextOptions).length > 0 ? { next: nextOptions } : {}),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    const retryAfterSec = parseRetryAfterSeconds(response.headers.get('retry-after'));
    throw buildCustomError(response.status, data, retryAfterSec);
  }

  return data as unknown as ApiResponse<T>;
}

export default serverFetch;
