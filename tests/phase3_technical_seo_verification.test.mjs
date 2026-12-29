/**
 * Phase 3 Technical SEO & Indexing Verification Suite
 * Covers Batches 1 -> 4 for vidyarthiwala.live
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

async function transpileAndLoad(relPath, replacements = []) {
  let code = readFrontend(relPath);
  for (const [target, replacement] of replacements) {
    code = code.replace(target, replacement);
  }
  const transpiled = ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.React,
    },
  });
  const encoded = Buffer.from(transpiled.outputText, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

describe('Phase 3 Technical SEO & Indexing Verification (Batches 1-4)', () => {
  it('1. Batch 1: Edge middleware enforces www->apex 308 without proxy-header loops and preserves portal auth boundaries', async () => {
    const nextResponseMock = `
      const NextResponse = {
        redirect(url, status = 307) {
          return { type: 'redirect', url: String(url), status };
        },
        next() {
          return { type: 'next' };
        },
      };
    `;

    const mod = await transpileAndLoad('src/middleware.ts', [
      ["import { NextResponse } from 'next/server';", nextResponseMock],
      ["import type { NextRequest } from 'next/server';", ''],
    ]);

    function makeReq({ url, host, proto, cookies = [] }) {
      const parsed = new URL(url);
      return {
        url,
        nextUrl: {
          pathname: parsed.pathname,
          search: parsed.search,
          host: parsed.host,
          protocol: parsed.protocol,
        },
        headers: {
          get(name) {
            const lower = name.toLowerCase();
            if (lower === 'x-forwarded-host' || lower === 'host') return host || parsed.host;
            if (lower === 'x-forwarded-proto') return proto ?? '';
            return null;
          },
        },
        cookies: {
          has(name) {
            return cookies.includes(name);
          },
        },
      };
    }

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      // www subdomain -> 308 apex HTTPS (and following redirect terminates without looping)
      const wwwRes = mod.middleware(
        makeReq({ url: 'https://www.vidyarthiwala.live/courses?page=2', host: 'www.vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(wwwRes.type, 'redirect');
      assert.equal(wwwRes.status, 308);
      assert.equal(wwwRes.url, 'https://vidyarthiwala.live/courses?page=2');

      const hop2Res = mod.middleware(
        makeReq({ url: wwwRes.url, host: 'vidyarthiwala.live', proto: 'http' })
      );
      assert.equal(hop2Res.type, 'next', 'Redirect destination must terminate without looping even if internal proto is http');

      // www over plain HTTP -> single 308 to apex HTTPS
      const wwwHttpRes = mod.middleware(
        makeReq({ url: 'http://www.vidyarthiwala.live/blog', host: 'www.vidyarthiwala.live', proto: 'http' })
      );
      assert.equal(wwwHttpRes.type, 'redirect');
      assert.equal(wwwHttpRes.status, 308);
      assert.equal(wwwHttpRes.url, 'https://vidyarthiwala.live/blog');

      // apex HTTP with forwardedProto='http' -> next() (must NOT loop on Passenger synthesized http header)
      const explicitHttpApexRes = mod.middleware(
        makeReq({ url: 'http://vidyarthiwala.live/blog', host: 'vidyarthiwala.live', proto: 'http' })
      );
      assert.equal(explicitHttpApexRes.type, 'next');

      // canonical apex with missing x-forwarded-proto -> next()
      const missingProtoRes = mod.middleware(
        makeReq({ url: 'http://vidyarthiwala.live/courses', host: 'vidyarthiwala.live', proto: '' })
      );
      assert.equal(missingProtoRes.type, 'next');

      // canonical HTTPS apex with forwardedProto='https' -> next()
      const apexRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/courses', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(apexRes.type, 'next');

      // localhost must never be redirected
      const localRes = mod.middleware(
        makeReq({ url: 'http://localhost:3000/courses', host: 'localhost:3000', proto: 'http' })
      );
      assert.equal(localRes.type, 'next');

      // private portal routes without auth cookie -> redirect to /login?returnUrl=...
      for (const privPath of ['/student/dashboard', '/admin/dashboard', '/counsellor/dashboard', '/instructor/dashboard']) {
        const protectedRes = mod.middleware(
          makeReq({ url: `https://vidyarthiwala.live${privPath}`, host: 'vidyarthiwala.live', proto: 'https' })
        );
        assert.equal(protectedRes.type, 'redirect');
        assert.equal(
          protectedRes.url,
          `https://vidyarthiwala.live/login?returnUrl=${encodeURIComponent(privPath)}`
        );
      }

      // private route with auth cookie -> next()
      const authedProtectedRes = mod.middleware(
        makeReq({
          url: 'https://vidyarthiwala.live/student/dashboard',
          host: 'vidyarthiwala.live',
          proto: 'https',
          cookies: ['access_token'],
        })
      );
      assert.equal(authedProtectedRes.type, 'next');

      // public /instructors and /instructors/121 must NEVER trigger /instructor portal auth redirect
      const pubInstructorsRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/instructors', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(pubInstructorsRes.type, 'next');
      const pubInstructorDetailRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/instructors/121', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(pubInstructorDetailRes.type, 'next');
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it('2. Batch 1: Verified redirects, not-found noindex, auth/verify canonicals, and course slug permanentRedirect', () => {
    const nextConfigSrc = readFrontend('next.config.ts');
    assert.ok(nextConfigSrc.includes("source: '/privacy-policy'"));
    assert.ok(nextConfigSrc.includes("destination: '/privacy'"));
    assert.ok(nextConfigSrc.includes("source: '/terms-of-service'"));
    assert.ok(nextConfigSrc.includes("destination: '/terms'"));

    const notFoundSrc = readFrontend('src/app/not-found.tsx');
    assert.ok(notFoundSrc.includes('export const metadata: Metadata'));
    assert.ok(notFoundSrc.includes('index: false') && notFoundSrc.includes('follow: false'));

    const loginLayoutSrc = readFrontend('src/app/(public)/login/layout.tsx');
    assert.ok(loginLayoutSrc.includes('canonical: `${siteUrl}/login`'));

    const unauthorizedSrc = readFrontend('src/app/unauthorized/page.tsx');
    assert.ok(unauthorizedSrc.includes('canonical: `${siteUrl}/unauthorized`'));

    const verifySrc = readFrontend('src/app/(public)/verify/page.tsx');
    assert.ok(verifySrc.includes('canonical: `${siteUrl}/verify`'));

    const verifyIdSrc = readFrontend('src/app/(public)/verify/[identifier]/page.tsx');
    assert.ok(verifyIdSrc.includes('generateMetadata'));
    assert.ok(verifyIdSrc.includes('alternates:') && verifyIdSrc.includes('canonical'));

    const coursePageSrc = readFrontend('src/app/(public)/courses/[slug]/page.tsx');
    assert.ok(coursePageSrc.includes('permanentRedirect(`/courses/${encodeURIComponent(course.basic.slug)}`)'));
  });

  it('3. Batch 2: Empty categories/subcategories & broken legacy query links are eliminated from public UI', () => {
    const brokenSlugFiles = [
      'src/app/(public)/about/page.tsx',
      'src/app/(public)/courses/page.tsx',
      'src/components/layout/header.tsx',
      'src/components/courses/course-card.tsx',
      'src/components/courses/course-detail-view.tsx',
      'src/app/(public)/categories/page.tsx',
      'src/app/(public)/categories/[slug]/page.tsx',
      'src/app/(public)/categories/[slug]/[subSlug]/page.tsx',
    ];
    for (const rel of brokenSlugFiles) {
      const src = readFrontend(rel);
      assert.equal(
        src.includes('/courses?category='),
        false,
        `${rel} must use clean /categories/:slug routes instead of /courses?category=`
      );
    }

    for (const rel of [
      'src/components/layout/header.tsx',
      'src/components/layout/footer.tsx',
      'src/components/home/explore-categories-section.tsx',
      'src/app/(public)/courses/page.tsx',
      'src/app/(public)/categories/page.tsx',
    ]) {
      const src = readFrontend(rel);
      assert.ok(
        src.includes('course_count'),
        `${rel} must guard against zero-course categories`
      );
    }
  });

  it('4. Batch 3: Instructor indexing rules handle courses vs substantial bio accurately', async () => {
    const mod = await transpileAndLoad('src/lib/seo/instructor-indexing.ts', [
      ["import type { InstructorProfile } from '@/types/course';", ''],
    ]);

    assert.equal(
      mod.shouldIndexInstructorProfile({
        instructor: { bio: 'Short bio', designation: 'Mentor', experience_years: 2, course_count: 0 },
        coursesCount: 1,
      }),
      true
    );

    assert.equal(
      mod.shouldIndexInstructorProfile({
        instructor: { bio: 'Short bio only.', designation: 'Mentor', experience_years: 2, course_count: 0 },
        coursesCount: 0,
      }),
      false
    );

    const substantialBio =
      'Senior Principal Cloud Architect with over twelve years of hands-on production engineering experience designing resilient distributed microservices, scalable observability pipelines, multi-region Kubernetes clusters, cloud security guardrails, and mentor-led capstone cohorts for software engineers across India and global remote teams.';
    assert.equal(
      mod.shouldIndexInstructorProfile({
        instructor: { bio: substantialBio, designation: 'Architect', experience_years: 12, course_count: 0 },
        coursesCount: 0,
      }),
      true
    );
  });

  it('5. Batch 3: Contact is a Server Component with SSR content, Blog emits CollectionPage JSON-LD, and Blog [slug] avoids noindex breadcrumb links', () => {
    const contactPageSrc = readFrontend('src/app/(public)/contact/page.tsx');
    assert.equal(contactPageSrc.trimStart().startsWith("'use client'"), false);
    assert.ok(contactPageSrc.includes('ContactFormCard'));
    assert.ok(contactPageSrc.includes("'@type': 'ContactPage'"));

    const blogPageSrc = readFrontend('src/app/(public)/blog/page.tsx');
    assert.ok(blogPageSrc.includes("'@type': 'CollectionPage'"));
    assert.equal(blogPageSrc.includes('onPageChange'), false, 'Server Component blog/page.tsx must not pass event handlers to Client Components');
    assert.ok(blogPageSrc.includes('buildBlogPageHref'));

    const blogDetailSrc = readFrontend('src/app/(public)/blog/[slug]/page.tsx');
    const breadcrumbStart = blogDetailSrc.indexOf('const breadcrumbSchema =');
    const breadcrumbEnd = blogDetailSrc.indexOf('return (', breadcrumbStart);
    assert.ok(breadcrumbStart !== -1 && breadcrumbEnd !== -1);
    const breadcrumbBlock = blogDetailSrc.slice(breadcrumbStart, breadcrumbEnd);
    assert.equal(breadcrumbBlock.includes('/blog?category='), false);
  });

  it('6. Batch 4: RootLayout is decoupled from cookies()/verifyServerSession and AuthProvider still fetches client session when initialUser is absent', () => {
    const rootLayoutSrc = readFrontend('src/app/layout.tsx');
    assert.equal(rootLayoutSrc.includes('verifyServerSession'), false);
    assert.equal(rootLayoutSrc.includes('cookies('), false);

    const authProviderSrc = readFrontend('src/providers/auth-provider.tsx');
    assert.ok(authProviderSrc.includes('initialData: initialUser ?? undefined'));
  });

  it('7. Final Batch: Static pages define vidyarthiwala-og.png for both OpenGraph and Twitter without duplicates', () => {
    for (const rel of [
      'src/app/(public)/about/page.tsx',
      'src/app/(public)/why-choose-us/page.tsx',
      'src/app/(public)/faq/layout.tsx',
      'src/app/(public)/contact/layout.tsx',
    ]) {
      const src = readFrontend(rel);
      assert.ok(src.includes('vidyarthiwala-og.png'), `${rel} must reference vidyarthiwala-og.png`);
      assert.ok(src.includes('openGraph:') && src.includes('twitter:'), `${rel} must declare openGraph and twitter`);
      const ogMatches = src.match(/images\s*:\s*\[/g) || [];
      assert.ok(ogMatches.length >= 2, `${rel} must set images on both openGraph and twitter`);
    }
  });

  it('8. Final Batch: sanitizeBlogHtml demotes embedded H1 to H2, preserves ToC IDs/XSS safety, and normalizes /files/ images', async () => {
    const configMod = await transpileAndLoad('src/lib/api/config.ts');
    const configInline = `
      function resolveAssetUrl(rawUrl) {
        return ${configMod.resolveAssetUrl.toString().includes('getCanonicalAssetBaseUrl') ? "rawUrl" : "rawUrl"};
      }
    `;
    void configInline;

    // Inline getCanonicalAssetBaseUrl + resolveAssetUrl directly via transpiling sanitize.ts with config helper
    const configSrc = readFrontend('src/lib/api/config.ts');
    const sanitizeSrc = readFrontend('src/lib/sanitize.ts').replace(
      "import { resolveAssetUrl } from './api/config';",
      configSrc
    );
    const transpiled = ts.transpileModule(sanitizeSrc, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    });
    const prevEnv = process.env.NODE_ENV;
    const prevApi = process.env.NEXT_PUBLIC_API_BASE_URL;
    process.env.NODE_ENV = 'production';
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    try {
      const mod = await import(
        `data:text/javascript;base64,${Buffer.from(transpiled.outputText, 'utf8').toString('base64')}`
      );

      const sampleBlogHtml = `
        <h1 class="hero-sub">Embedded Main Heading</h1>
        <p>Intro text with XSS test <script>alert(1)</script> and <img src="/files/images/diagram.webp" alt="Arch" onerror="alert(2)">.</p>
        <H1 id="stale-id">Second Embedded Heading</H1>
        <h3>Sub Section Details</h3>
        <img src="/brand/vidyarthiwala-og.png" alt="Local Brand">
        <a href="javascript:alert(3)">Bad</a>
      `;

      const { sanitizedHtml, headings } = mod.sanitizeBlogHtml(sampleBlogHtml);
      assert.equal(/<h1\b/i.test(sanitizedHtml), false, 'Blog body must contain zero <h1> tags after sanitization');
      assert.ok(sanitizedHtml.includes('<h2 id="embedded-main-heading" class="hero-sub">Embedded Main Heading</h2>'));
      assert.ok(sanitizedHtml.includes('<h2 id="second-embedded-heading">Second Embedded Heading</h2>'));
      assert.ok(sanitizedHtml.includes('<h3 id="sub-section-details">Sub Section Details</h3>'));
      assert.equal(headings.length, 3);
      assert.deepEqual(
        headings.map((h) => ({ id: h.id, level: h.level })),
        [
          { id: 'embedded-main-heading', level: 2 },
          { id: 'second-embedded-heading', level: 2 },
          { id: 'sub-section-details', level: 3 },
        ]
      );
      assert.equal(sanitizedHtml.includes('<script>'), false);
      assert.equal(sanitizedHtml.includes('onerror='), false);
      assert.equal(sanitizedHtml.includes('javascript:'), false);
      assert.ok(sanitizedHtml.includes('src="https://api.vidyarthiwala.live/files/images/diagram.webp"'));
      assert.ok(sanitizedHtml.includes('src="/brand/vidyarthiwala-og.png"'));

      const courseHtml = mod.sanitizeCourseHtml('<p>Syllabus</p><img src="/files/images/syllabus.png" alt="Syllabus">');
      assert.ok(courseHtml.includes('src="https://api.vidyarthiwala.live/files/images/syllabus.png"'));
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevApi !== undefined) process.env.NEXT_PUBLIC_API_BASE_URL = prevApi;
    }
  });

  it('9. Final Batch: Blog SEO titles strip duplicated suffixes and trim long headlines on safe word boundaries', async () => {
    const mod = await transpileAndLoad('src/lib/site-url.ts');

    assert.equal(mod.stripBrandTitleSuffix('Cloud Patterns | Vidyarthiwala'), 'Cloud Patterns');
    assert.equal(mod.stripBrandTitleSuffix('Cloud Patterns | Vidyarthiwala — Vidyarthiwala Blog'), 'Cloud Patterns');
    assert.equal(mod.buildBlogSeoTitle('Kubernetes Guide | Vidyarthiwala', 'Much Longer Headline'), 'Kubernetes Guide');

    const trimmed = mod.buildBlogSeoTitle(
      null,
      'Complete Production Step-by-Step Guide to Distributed Caching Systems Architecture and Observability'
    );
    assert.ok(trimmed.length <= 55, `Expected <= 55 chars, got ${trimmed.length}: ${trimmed}`);
    assert.equal(trimmed, 'Complete Production Step-by-Step Guide to Distributed');
    assert.equal(mod.buildBlogSeoTitle(null, 'Short Tech Post | Vidyarthiwala'), 'Short Tech Post');
  });

  it('10. Final Batch: Canonical asset URL resolver normalizes /files/... safely while preserving rewrites', async () => {
    const mod = await transpileAndLoad('src/lib/api/config.ts');

    assert.equal(
      mod.resolveAssetUrl('/files/images/post-cover.webp', { NODE_ENV: 'production' }),
      'https://api.vidyarthiwala.live/files/images/post-cover.webp'
    );
    assert.equal(
      mod.resolveAssetUrl('/files/images/post-cover.webp', {
        NODE_ENV: 'production',
        INTERNAL_BACKEND_URL: 'http://127.0.0.1:5000',
        NEXT_PUBLIC_API_BASE_URL: 'https://api.vidyarthiwala.live',
      }),
      'https://api.vidyarthiwala.live/files/images/post-cover.webp'
    );
    assert.equal(
      mod.resolveAssetUrl('/brand/vidyarthiwala-og.png', { NODE_ENV: 'production' }),
      '/brand/vidyarthiwala-og.png'
    );
    assert.equal(
      mod.resolveSeoMediaUrl('/brand/vidyarthiwala-og.png', 'https://vidyarthiwala.live', { NODE_ENV: 'production' }),
      'https://vidyarthiwala.live/brand/vidyarthiwala-og.png'
    );
    assert.equal(
      mod.resolveSeoMediaUrl('/files/images/cover.webp', 'https://vidyarthiwala.live', { NODE_ENV: 'production' }),
      'https://api.vidyarthiwala.live/files/images/cover.webp'
    );

    const nextCfg = readFrontend('next.config.ts');
    assert.ok(nextCfg.includes("source: '/files/:path*'"), 'Existing /files/:path* rewrite must remain intact');

    const blogDetailSrc = readFrontend('src/app/(public)/blog/[slug]/page.tsx');
    assert.ok(blogDetailSrc.includes('buildBlogSeoTitle'));
    assert.ok(blogDetailSrc.includes('resolveAssetUrl'));
    assert.ok(blogDetailSrc.includes('resolveSeoMediaUrl'));
  });
});
