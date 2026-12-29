/**
 * Resolves the canonical base URL for SEO metadata, sitemaps, robots.txt, and canonical links.
 * 
 * Production Safety Rules:
 * 1. If NEXT_PUBLIC_SITE_URL is explicitly set to a valid non-localhost domain, use it (stripping trailing slash).
 * 2. In production (NODE_ENV === 'production'):
 *    - Strictly enforces canonical production domain 'https://vidyarthiwala.live' if NEXT_PUBLIC_SITE_URL is missing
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
    return 'https://vidyarthiwala.live';
  }

  return (configured || 'http://localhost:3000').replace(/\/+$/, '');
}

/**
 * Strips trailing "| Vidyarthiwala" (or dash variants / repeated suffixes) from child/CMS titles
 * so the RootLayout title.template ("%s | Vidyarthiwala") never doubles it.
 */
export function stripBrandTitleSuffix(rawTitle?: string | null): string {
  if (!rawTitle || typeof rawTitle !== 'string') return '';
  return rawTitle
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/(?:\s*(?:\||—|–|-)\s*Vidyarthiwala(?:\s+(?:Blog|Platform|LMS))?)+$/i, '')
    .replace(/\s*(?:\||—|–|-)\s*Blog$/i, '')
    .trim();
}

/**
 * Safely trims an overly long SEO title on a clean word boundary without cutting mid-word
 * or leaving trailing punctuation connectors.
 */
export function trimTitleAtWordBoundary(rawTitle: string, maxLength = 55): string {
  const clean = rawTitle.replace(/\s+/g, ' ').trim();
  if (!clean || clean.length <= maxLength) {
    return clean;
  }

  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut =
    lastSpace >= Math.floor(maxLength * 0.5) ? sliced.slice(0, lastSpace) : sliced;

  return cut.replace(/[\s\-–—:|,;]+$/g, '').trim() || sliced.trim();
}

/**
 * Builds a concise blog SEO title (before RootLayout's "| Vidyarthiwala" template):
 * prefers explicit CMS seo.title when provided, falls back to article headline without
 * redundant suffix bloat, removes duplicate brand suffixes, and word-trims long titles.
 */
export function buildBlogSeoTitle(
  seoTitle?: string | null,
  articleTitle?: string | null,
  maxLength = 55
): string {
  const cleanSeo = stripBrandTitleSuffix(seoTitle);
  const cleanArticle = stripBrandTitleSuffix(articleTitle);
  const chosen = cleanSeo || cleanArticle || 'Engineering Insights';
  return trimTitleAtWordBoundary(chosen, maxLength);
}

export default getSiteUrl;
