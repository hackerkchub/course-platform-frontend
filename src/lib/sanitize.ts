import { resolveAssetUrl } from './api/config';

/**
 * Secure Isomorphic HTML Sanitizer & Heading Extractor for Vidyarthiwala Articles and Courses
 * Runs safely on both Node.js (RSC) and browser client without DOM dependencies.
 */

export interface TableOfContentsItem {
  id: string;
  text: string;
  level: number;
}

const ALLOWED_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'span', 'div', 'blockquote', 'pre', 'code',
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'mark',
  'ul', 'ol', 'li',
  'a', 'img',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'hr', 'br', 'figure', 'figcaption',
]);

const DANGEROUS_PATTERNS = [
  /<script\b[\s\S]*?<\/script>/gi,
  /<style\b[\s\S]*?<\/style>/gi,
  /<iframe\b[\s\S]*?<\/iframe>/gi,
  /<object\b[\s\S]*?<\/object>/gi,
  /<svg\b[\s\S]*?<\/svg>/gi,
  /<math\b[\s\S]*?<\/math>/gi,
  /<form\b[\s\S]*?<\/form>/gi,
  /<(?:iframe|object|embed|applet|meta|link|base)\b[^>]*\/?>/gi,
  /\s+on[a-z]+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, // Event handlers like onerror, onclick, onload
  /\s+(?:srcdoc|formaction)\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi,
  /javascript\s*:/gi,                          // javascript: pseudo-protocols
  /vbscript\s*:/gi,                            // vbscript: pseudo-protocols
];

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '') // remove inner tags
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function sanitizeCommonHtml(rawHtml: string): string {
  let cleaned = rawHtml;
  for (const pattern of DANGEROUS_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  // Enforce safe link attributes and reject dangerous URL schemes
  cleaned = cleaned.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_match, attrs, content) => {
    const hrefMatch = attrs.match(/href\s*=\s*(?:'([^']*)'|"([^"]*)"|([^\s>]+))/i);
    const href = (hrefMatch ? hrefMatch[1] || hrefMatch[2] || hrefMatch[3] : '').trim();

    if (/^(?:javascript|data|vbscript)\s*:/i.test(href)) {
      return content;
    }

    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    let cleanAttrs = attrs.replace(/\b(?:target|rel)\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();

    if (isExternal) {
      cleanAttrs += ' target="_blank" rel="noopener noreferrer"';
    }

    return `<a${cleanAttrs ? ' ' + cleanAttrs : ''}>${content}</a>`;
  });

  // Enforce safe image URLs, canonical /files/... absolute resolution, and responsive styling
  cleaned = cleaned.replace(/<img\b([^>]*)>/gi, (_match, attrs) => {
    const srcMatch = attrs.match(/src\s*=\s*(?:'([^']*)'|"([^"]*)"|([^\s>]+))/i);
    const src = (srcMatch ? srcMatch[1] || srcMatch[2] || srcMatch[3] : '').trim();

    if (/^(?:javascript|vbscript)\s*:/i.test(src) || (src.startsWith('data:') && !src.startsWith('data:image/'))) {
      return '';
    }

    const resolvedSrc = resolveAssetUrl(src);
    let cleanAttrs = attrs.replace(/\bloading\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();
    if (resolvedSrc && resolvedSrc !== src) {
      const safeEscapedSrc = resolvedSrc.replace(/"/g, '&quot;');
      cleanAttrs = cleanAttrs.replace(
        /\bsrc\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/i,
        `src="${safeEscapedSrc}"`
      );
    }
    cleanAttrs += ' loading="lazy" class="rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 my-4 max-w-full h-auto"';

    return `<img ${cleanAttrs}>`;
  });

  // Final tag allowlist check (strips any remaining unapproved tags)
  cleaned = cleaned.replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi, (match, tagName) => {
    const lowerTag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(lowerTag)) {
      return '';
    }
    return match;
  });

  return cleaned.trim();
}

export function sanitizeCourseHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return '';
  }
  return sanitizeCommonHtml(rawHtml);
}

export function sanitizeBlogHtml(rawHtml: string): {
  sanitizedHtml: string;
  headings: TableOfContentsItem[];
} {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return { sanitizedHtml: '', headings: [] };
  }

  let cleaned = sanitizeCommonHtml(rawHtml);

  // Demote embedded article-body <h1> tags to <h2> so each blog page preserves a single semantic <h1>
  // while still including demoted headings in the Table of Contents with clean anchor IDs.
  cleaned = cleaned.replace(/<h1(\b[^>]*)>([\s\S]*?)<\/h1>/gi, '<h2$1>$2</h2>');

  // Extract headings and inject IDs for Table of Contents
  const headings: TableOfContentsItem[] = [];
  const headingCounts: Record<string, number> = {};

  cleaned = cleaned.replace(/<(h[2-4])(\b[^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, content) => {
    const normalizedTag = tag.toLowerCase();
    const level = parseInt(normalizedTag[1], 10);
    const plainText = content.replace(/<[^>]*>/g, '').trim();
    if (!plainText) return match;

    let id = slugifyHeading(plainText);
    if (!id) id = `section-${headings.length + 1}`;

    if (headingCounts[id]) {
      headingCounts[id] += 1;
      id = `${id}-${headingCounts[id]}`;
    } else {
      headingCounts[id] = 1;
    }

    headings.push({ id, text: plainText, level });

    const cleanAttrs = attrs.replace(/\bid\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();
    return `<${normalizedTag} id="${id}"${cleanAttrs ? ' ' + cleanAttrs : ''}>${content}</${normalizedTag}>`;
  });

  return {
    sanitizedHtml: cleaned,
    headings,
  };
}
