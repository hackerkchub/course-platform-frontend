const LOCALHOST_URL_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

// Literal process.env reads ensure Next.js client bundler inlines values at build time
const STATIC_NODE_ENV = process.env.NODE_ENV;
const STATIC_PUBLIC_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.BACKEND_URL;

export interface ApiUrlEnv {
  NODE_ENV?: string;
  BACKEND_URL?: string;
  INTERNAL_BACKEND_URL?: string;
  NEXT_PUBLIC_API_BASE_URL?: string;
  NEXT_PUBLIC_BACKEND_URL?: string;
}

export function normalizeBackendUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/, '');
}

export function getServerBackendUrl(envInput?: ApiUrlEnv): string {
  const isProd = (envInput ? envInput.NODE_ENV : STATIC_NODE_ENV) === 'production';
  const candidate = normalizeBackendUrl(
    envInput
      ? envInput.BACKEND_URL ||
          envInput.INTERNAL_BACKEND_URL ||
          envInput.NEXT_PUBLIC_API_BASE_URL ||
          envInput.NEXT_PUBLIC_BACKEND_URL
      : process.env.BACKEND_URL ||
          process.env.INTERNAL_BACKEND_URL ||
          STATIC_PUBLIC_API_BASE_URL
  );

  if (candidate && !(isProd && LOCALHOST_URL_RE.test(candidate))) {
    return candidate;
  }

  return isProd ? 'https://api.vidyarthiwala.live' : 'http://localhost:5000';
}

export function getClientApiBaseUrl(
  envInput?: ApiUrlEnv,
  isBrowser: boolean = typeof window !== 'undefined'
): string {
  if (!isBrowser) {
    return getServerBackendUrl(envInput);
  }

  const isProd = (envInput ? envInput.NODE_ENV : STATIC_NODE_ENV) === 'production';
  const publicBase = normalizeBackendUrl(
    envInput
      ? envInput.NEXT_PUBLIC_API_BASE_URL ||
          envInput.NEXT_PUBLIC_BACKEND_URL ||
          envInput.BACKEND_URL
      : STATIC_PUBLIC_API_BASE_URL
  );

  if (isProd) {
    if (publicBase && !LOCALHOST_URL_RE.test(publicBase)) {
      return publicBase;
    }
    return 'https://api.vidyarthiwala.live';
  }

  // Local development keeps same-origin /api/* Next.js rewrite proxy to localhost:5000
  if (publicBase && !LOCALHOST_URL_RE.test(publicBase)) {
    return publicBase;
  }

  return '';
}

/**
 * Resolves the canonical public backend origin used for uploaded /files/... assets.
 * Never returns INTERNAL_BACKEND_URL (loopback SSR-only) or localhost in production.
 */
export function getCanonicalAssetBaseUrl(envInput?: ApiUrlEnv): string {
  const isProd = (envInput ? envInput.NODE_ENV : STATIC_NODE_ENV) === 'production';
  const candidate = normalizeBackendUrl(
    envInput
      ? envInput.NEXT_PUBLIC_API_BASE_URL ||
          envInput.NEXT_PUBLIC_BACKEND_URL ||
          envInput.BACKEND_URL
      : STATIC_PUBLIC_API_BASE_URL || process.env.BACKEND_URL
  );

  if (candidate && !(isProd && LOCALHOST_URL_RE.test(candidate))) {
    return candidate;
  }

  return isProd ? 'https://api.vidyarthiwala.live' : 'http://localhost:5000';
}

/**
 * Normalizes relative /files/... upload paths to canonical absolute URLs rooted at the
 * configured backend asset host, leaving absolute URLs, data URIs, and non-/files paths untouched.
 */
export function resolveAssetUrl(rawUrl?: string | null, envInput?: ApiUrlEnv): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(?:https?:)?\/\//i.test(trimmed) || /^data:/i.test(trimmed)) {
    return trimmed;
  }
  const normalizedRel = trimmed.startsWith('files/') ? `/${trimmed}` : trimmed;
  if (normalizedRel.startsWith('/files/')) {
    const assetBase = getCanonicalAssetBaseUrl(envInput);
    return assetBase ? `${assetBase}${normalizedRel}` : normalizedRel;
  }
  return trimmed;
}

/**
 * Resolves a media URL for SEO metadata (OG/Twitter) and JSON-LD so both /files/...
 * backend uploads and /brand/... static frontend assets become valid absolute URLs.
 */
export function resolveSeoMediaUrl(
  rawUrl: string | null | undefined,
  siteUrl: string,
  envInput?: ApiUrlEnv
): string {
  const assetResolved = resolveAssetUrl(rawUrl, envInput);
  if (!assetResolved) return '';
  if (/^https?:\/\//i.test(assetResolved)) {
    return assetResolved;
  }
  if (assetResolved.startsWith('//')) {
    return `https:${assetResolved}`;
  }
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
  return assetResolved.startsWith('/') ? `${cleanSiteUrl}${assetResolved}` : `${cleanSiteUrl}/${assetResolved}`;
}
