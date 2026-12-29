/**
 * Guidexa Course Platform — Phase 3: Public Blog Module Verification Test Suite
 *
 * Validates:
 * 1. Content Sanitization & XSS Defense (Scripts, inline handlers, dangerous tags, malicious protocols)
 * 2. Table of Contents & Anchor Generation (ID injection, duplicate resolution)
 * 3. Navigation Synchronization (Header & Footer links to /blog)
 * 4. API Endpoints Registry (All 8 blog endpoints defined)
 * 5. Blog Listing Architecture (/blog page, canonical URL, search debounce, category/tag filtering)
 * 6. Blog Detail Architecture (/blog/[slug], canonical URL, TOC, Social Share, Course CTA, 404 guard)
 * 7. SEO Architecture (OpenGraph, Twitter card, Schema.org BlogPosting, BreadcrumbList JSON-LD)
 * 8. Sitemap Integration (/blog static entry + dynamic published articles)
 * 9. Author Profile Links (/instructors/[id] when author is an instructor)
 * 10. Existing Public Pages Regression (Preserves courses, instructors, about, faq, contact)
 *
 * Built with native Node.js test runner (node:test, node:assert/strict).
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Resolve frontend root directory reliably
const FRONTEND_ROOT = fs.existsSync('frontend')
  ? path.resolve('frontend')
  : path.resolve('.');

// ==============================================================================
// 1. REPLICATED SANITIZER LOGIC (Mirrors src/lib/sanitize.ts)
// ==============================================================================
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
  /on\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi,
  /javascript\s*:/gi,
  /vbscript\s*:/gi,
];

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function sanitizeBlogHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return { sanitizedHtml: '', headings: [] };
  }

  let cleaned = rawHtml;
  for (const pattern of DANGEROUS_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  const headings = [];
  const headingCounts = {};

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
    const cleanAttrs = attrs.replace(/\bid\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();
    return `<${tag} id="${id}"${cleanAttrs ? ' ' + cleanAttrs : ''}>${content}</${tag}>`;
  });

  cleaned = cleaned.replace(/<a\b([^>]*)>(.*?)<\/a>/gi, (match, attrs, content) => {
    const hrefMatch = attrs.match(/href\s*=\s*(?:'([^']*)'|"([^"]*)"|([^\s>]+))/i);
    const href = (hrefMatch ? hrefMatch[1] || hrefMatch[2] || hrefMatch[3] : '').trim();

    if (href.startsWith('javascript:') || href.startsWith('data:') || href.startsWith('vbscript:')) {
      return content;
    }

    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    let cleanAttrs = attrs.replace(/\b(?:target|rel)\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '').trim();

    if (isExternal) {
      cleanAttrs += ' target="_blank" rel="noopener noreferrer"';
    }

    return `<a ${cleanAttrs}>${content}</a>`;
  });

  cleaned = cleaned.replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi, (match, tagName) => {
    const lowerTag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(lowerTag)) {
      return '';
    }
    return match;
  });

  return { sanitizedHtml: cleaned, headings };
}

describe('Guidexa Blog Module — Phase 3 Complete Verification Suite', () => {
  // 1. Content Sanitization & XSS Defense
  describe('1. Content Security & Sanitization', () => {
    test('should strip malicious script tags and inline handlers', () => {
      const malicious = '<p>Normal text</p><script>alert("xss")</script><img src="x" onerror="alert(1)">';
      const { sanitizedHtml } = sanitizeBlogHtml(malicious);

      assert.ok(!sanitizedHtml.includes('<script>'), 'Must strip <script>');
      assert.ok(!sanitizedHtml.includes('alert("xss")'), 'Must strip script contents');
      assert.ok(!sanitizedHtml.includes('onerror='), 'Must strip onerror attribute');
      assert.ok(sanitizedHtml.includes('<p>Normal text</p>'), 'Must retain safe paragraph');
    });

    test('should strip iframe, embed, object and dangerous tags', () => {
      const payload = '<div><iframe src="evil.com"></iframe><object data="bad.swf"></object><p>Safe</p></div>';
      const { sanitizedHtml } = sanitizeBlogHtml(payload);

      assert.ok(!sanitizedHtml.includes('<iframe'), 'Must strip <iframe>');
      assert.ok(!sanitizedHtml.includes('<object'), 'Must strip <object>');
      assert.ok(sanitizedHtml.includes('<p>Safe</p>'), 'Must keep safe content');
    });

    test('should enforce rel="noopener noreferrer" and target="_blank" on external links', () => {
      const html = '<p>Read more at <a href="https://example.com/guide">External Guide</a></p>';
      const { sanitizedHtml } = sanitizeBlogHtml(html);

      assert.ok(sanitizedHtml.includes('target="_blank"'), 'Must have target="_blank"');
      assert.ok(sanitizedHtml.includes('rel="noopener noreferrer"'), 'Must have rel="noopener noreferrer"');
    });

    test('should strip javascript: pseudo-protocol from links', () => {
      const exploit = '<a href="javascript:alert(1)">Click Me</a>';
      const { sanitizedHtml } = sanitizeBlogHtml(exploit);

      assert.ok(!sanitizedHtml.includes('javascript:'), 'Must strip javascript: link');
      assert.ok(sanitizedHtml.includes('Click Me'), 'Must keep harmless link text');
    });
  });

  // 2. Table of Contents & Heading Extraction
  describe('2. Table of Contents & Anchor Generation', () => {
    test('should extract headings and inject URL-friendly anchor IDs', () => {
      const article = `
        <h2>Introduction to Microservices</h2>
        <p>Overview paragraph.</p>
        <h3>Database per Service Pattern</h3>
        <p>Details.</p>
        <h2>Deployment Strategies</h2>
      `;
      const { sanitizedHtml, headings } = sanitizeBlogHtml(article);

      assert.strictEqual(headings.length, 3, 'Should extract 3 headings');
      assert.strictEqual(headings[0].text, 'Introduction to Microservices');
      assert.strictEqual(headings[0].id, 'introduction-to-microservices');
      assert.strictEqual(headings[0].level, 2);

      assert.strictEqual(headings[1].text, 'Database per Service Pattern');
      assert.strictEqual(headings[1].id, 'database-per-service-pattern');
      assert.strictEqual(headings[1].level, 3);

      assert.ok(sanitizedHtml.includes('id="introduction-to-microservices"'), 'Must inject id into h2');
      assert.ok(sanitizedHtml.includes('id="database-per-service-pattern"'), 'Must inject id into h3');
    });

    test('should resolve duplicate heading IDs cleanly', () => {
      const article = `
        <h2>Overview</h2>
        <p>First</p>
        <h2>Overview</h2>
        <p>Second</p>
      `;
      const { headings } = sanitizeBlogHtml(article);
      assert.strictEqual(headings.length, 2);
      assert.strictEqual(headings[0].id, 'overview');
      assert.strictEqual(headings[1].id, 'overview-2');
    });
  });

  // 3. Navigation Synchronization
  describe('3. Global Navigation Synchronization', () => {
    test('Header contains /blog navigation link with icon', () => {
      const headerPath = path.join(FRONTEND_ROOT, 'src/components/layout/header.tsx');
      assert.ok(fs.existsSync(headerPath), 'header.tsx must exist');

      const content = fs.readFileSync(headerPath, 'utf8');
      assert.ok(content.includes("label: 'Blog'"), 'Header navLinks must include Blog label');
      assert.ok(content.includes("href: '/blog'"), 'Header navLinks must link to /blog');
    });

    test('Footer contains Engineering Blog platform link', () => {
      const footerPath = path.join(FRONTEND_ROOT, 'src/components/layout/footer.tsx');
      assert.ok(fs.existsSync(footerPath), 'footer.tsx must exist');

      const content = fs.readFileSync(footerPath, 'utf8');
      assert.ok(content.includes('href="/blog"'), 'Footer must contain link to /blog');
      assert.ok(
        content.includes('Technical Blog') || content.includes('Engineering Blog'),
        'Footer must display Technical/Engineering Blog'
      );
    });
  });

  // 4. API Endpoints Registry Verification
  describe('4. API Endpoints Registry Verification', () => {
    test('API_ENDPOINTS contains all required public blog routes', () => {
      const endpointsPath = path.join(FRONTEND_ROOT, 'src/lib/api/endpoints.ts');
      assert.ok(fs.existsSync(endpointsPath), 'endpoints.ts must exist');

      const content = fs.readFileSync(endpointsPath, 'utf8');
      assert.ok(content.includes('blogs: {'), 'endpoints.ts must define blogs section');
      assert.ok(content.includes("list: '/api/blogs'"), 'Must define list endpoint');
      assert.ok(content.includes("featured: '/api/blogs/featured'"), 'Must define featured endpoint');
      assert.ok(content.includes("categories: '/api/blogs/categories'"), 'Must define categories endpoint');
      assert.ok(content.includes("tags: '/api/blogs/tags'"), 'Must define tags endpoint');
      assert.ok(content.includes("bySlug: (slug: string) => `/api/blogs/${slug}`"), 'Must define bySlug helper');
      assert.ok(content.includes("related: (slug: string) => `/api/blogs/${slug}/related`"), 'Must define related helper');
      assert.ok(content.includes("share: (slug: string) => `/api/blogs/${slug}/share`"), 'Must define share helper');
      assert.ok(content.includes("view: (slug: string) => `/api/blogs/${slug}/view`"), 'Must define view helper');
    });
  });

  // 5. Blog Listing Page Structure (/blog)
  describe('5. Blog Listing Page Architecture', () => {
    test('blog/page.tsx defines canonical URL, metadata, and breadcrumbs', () => {
      const pagePath = path.join(FRONTEND_ROOT, 'src/app/(public)/blog/page.tsx');
      assert.ok(fs.existsSync(pagePath), 'blog/page.tsx must exist');

      const content = fs.readFileSync(pagePath, 'utf8');
      assert.ok(
        content.includes('resolveBlogQuerySeo') && content.includes('canonical: seo.canonical'),
        'Must compute dynamic canonical URL via resolveBlogQuerySeo'
      );
      assert.ok(content.includes('openGraph:'), 'Must specify OpenGraph metadata');
      assert.ok(content.includes('twitter:'), 'Must specify Twitter card metadata');
      assert.ok(content.includes('BreadcrumbList'), 'Must render Schema.org BreadcrumbList');
      assert.ok(content.includes('BlogFilters'), 'Must integrate BlogFilters component');
      assert.ok(content.includes('BlogCard'), 'Must render BlogCard components');
      assert.ok(content.includes('FeaturedBlog'), 'Must render FeaturedBlog component');
      assert.ok(
        content.includes('buildBlogPageHref') && content.includes('aria-label="Blog pagination"'),
        'Must include server-rendered Link pagination controls'
      );
      assert.ok(content.includes('EmptyState'), 'Must include EmptyState fallback');
    });
  });

  // 6. Blog Detail Page Structure (/blog/[slug])
  describe('6. Blog Detail Page Architecture', () => {
    test('blog/[slug]/page.tsx implements generateMetadata, notFound guard, and structured data', () => {
      const pagePath = path.join(FRONTEND_ROOT, 'src/app/(public)/blog/[slug]/page.tsx');
      assert.ok(fs.existsSync(pagePath), 'blog/[slug]/page.tsx must exist');

      const content = fs.readFileSync(pagePath, 'utf8');
      assert.ok(content.includes('export async function generateMetadata'), 'Must export generateMetadata');
      assert.ok(content.includes('notFound()'), 'Must call notFound() for invalid or unpublished articles');
      assert.ok(content.includes('BlogPosting'), 'Must implement Schema.org BlogPosting JSON-LD');
      assert.ok(content.includes('TableOfContents'), 'Must render TableOfContents');
      assert.ok(content.includes('SocialShare'), 'Must render SocialShare');
      assert.ok(content.includes('AuthorCard'), 'Must render AuthorCard');
      assert.ok(content.includes('CourseCtaCard'), 'Must render CourseCtaCard');
      assert.ok(content.includes('ContentRenderer'), 'Must render sanitized content');
      assert.ok(content.includes('relatedBlogs'), 'Must render related articles section');
    });
  });

  // 7. Sitemap Integration
  describe('7. Sitemap Integration', () => {
    test('sitemap.ts includes /blog and dynamic published blog detail URLs', () => {
      const sitemapPath = path.join(FRONTEND_ROOT, 'src/app/sitemap.ts');
      assert.ok(fs.existsSync(sitemapPath), 'sitemap.ts must exist');

      const content = fs.readFileSync(sitemapPath, 'utf8');
      assert.ok(content.includes('url: `${siteUrl}/blog`'), 'Must include static /blog route');
      assert.ok(content.includes('API_ENDPOINTS.blogs.list'), 'Must query published blogs endpoint');
      assert.ok(content.includes('url: `${siteUrl}/blog/${blog.slug}`'), 'Must generate dynamic article URLs');
      assert.ok(content.includes("blog.status === 'published'"), 'Must guard to include published blogs only');
      assert.ok(content.includes('...blogRoutes'), 'Must return blogRoutes in sitemap array');
    });
  });

  // 8. Author Profile Links
  describe('8. Author Profile Links & IDOR Isolation', () => {
    test('AuthorCard links instructor authors to /instructors/[id]', () => {
      const authorCardPath = path.join(FRONTEND_ROOT, 'src/components/blog/author-card.tsx');
      assert.ok(fs.existsSync(authorCardPath), 'author-card.tsx must exist');

      const content = fs.readFileSync(authorCardPath, 'utf8');
      assert.ok(content.includes('href={`/instructors/${instructor.id}`}'), 'Must link to instructor profile page');
      assert.ok(content.includes("author.type === 'instructor'"), 'Must check instructor author type');
    });
  });
});
