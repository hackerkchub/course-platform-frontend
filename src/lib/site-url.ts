/**
 * Resolves the canonical base URL for SEO metadata, sitemaps, robots.txt, and canonical links.
 * 
 * Production Safety Rules:
 * 1. If NEXT_PUBLIC_SITE_URL is explicitly set to a valid non-localhost domain, use it (stripping trailing slash).
 * 2. In production (NODE_ENV === 'production'):
 *    - Strictly enforces canonical production domain 'https://guidexa.in' if NEXT_PUBLIC_SITE_URL is missing
 *      or contains localhost, ensuring no localhost URL can ever appear in production metadata or sitemaps.
 * 3. In local development / test (NODE_ENV !== 'production'):
 *    - Uses configured value or falls back to 'http://localhost:3000'.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (configured && !configured.includes('localhost')) {
    return configured.replace(/\/+$/, '');
  }

  if (isProd) {
    return 'https://guidexa.in';
  }

  return (configured || 'http://localhost:3000').replace(/\/+$/, '');
}

export default getSiteUrl;
