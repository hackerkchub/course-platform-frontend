/**
 * Secure Isomorphic HTML Sanitizer & Heading Extractor for Guidexa Blog Articles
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
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi,
  /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
  /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
  /<embed\b[^>]*>/gi,
  /<applet\b[^>]*>/gi,
  /<meta\b[^>]*>/gi,
  /<link\b[^>]*>/gi,
  /<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi,
  /on\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, // Event handlers like onerror, onclick, onload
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

export function sanitizeBlogHtml(rawHtml: string): {
  sanitizedHtml: string;
  headings: TableOfContentsItem[];
} {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return { sanitizedHtml: '', headings: [] };
  }

  // 1. Strip dangerous tags and inline event handlers
  let cleaned = rawHtml;
  for (const pattern of DANGEROUS_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  // 2. Extract headings and inject IDs for Table of Contents
  const headings: TableOfContentsItem[] = [];
  const headingCounts: Record<string, number> = {};

  cleaned = cleaned.replace(/<(h[2-4])([^>]*)>(.*?)<\/\1>/gi, (match, tag, attrs, content) => {
    const level = parseInt(tag[1], 10);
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

    // Clean existing id from attrs if any, then prepend new id
    const cleanAttrs = attrs.replace(/\bid\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();
    return `<${tag} id="${id}"${cleanAttrs ? ' ' + cleanAttrs : ''}>${content}</${tag}>`;
  });

  // 3. Process links to enforce safe external link attributes (noopener noreferrer target="_blank")
  cleaned = cleaned.replace(/<a\b([^>]*)>(.*?)<\/a>/gi, (match, attrs, content) => {
    // Extract href
    const hrefMatch = attrs.match(/href\s*=\s*(?:'([^']*)'|"([^"]*)"|([^\s>]+))/i);
    const href = (hrefMatch ? hrefMatch[1] || hrefMatch[2] || hrefMatch[3] : '').trim();

    // Reject dangerous schemes
    if (href.startsWith('javascript:') || href.startsWith('data:') || href.startsWith('vbscript:')) {
      return content; // Strip the link, keep text
    }

    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    let cleanAttrs = attrs.replace(/\b(?:target|rel)\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();

    if (isExternal) {
      cleanAttrs += ' target="_blank" rel="noopener noreferrer"';
    }

    return `<a ${cleanAttrs}>${content}</a>`;
  });

  // 4. Process images to ensure fallback and safe attributes
  cleaned = cleaned.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    const srcMatch = attrs.match(/src\s*=\s*(?:'([^']*)'|"([^"]*)"|([^\s>]+))/i);
    const src = (srcMatch ? srcMatch[1] || srcMatch[2] || srcMatch[3] : '').trim();

    // Reject javascript or unsafe data URIs
    if (src.startsWith('javascript:') || (src.startsWith('data:') && !src.startsWith('data:image/'))) {
      return '';
    }

    // Ensure loading="lazy" and add responsive styling classes
    let cleanAttrs = attrs.replace(/\bloading\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();
    cleanAttrs += ' loading="lazy" class="rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 my-4 max-w-full h-auto"';

    return `<img ${cleanAttrs}>`;
  });

  // 5. Final tag allowlist check (strips any remaining unapproved tags)
  cleaned = cleaned.replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi, (match, tagName, _attrs) => {
    const lowerTag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(lowerTag)) {
      return ''; // Strip tag
    }
    return match;
  });

  return {
    sanitizedHtml: cleaned,
    headings,
  };
}
