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
