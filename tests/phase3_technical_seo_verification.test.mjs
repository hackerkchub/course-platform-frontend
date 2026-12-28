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
  it('1. Batch 1: Edge middleware enforces https://vidyarthiwala.live 308 canonical origin in production and preserves auth redirects', async () => {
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
      // www subdomain -> 308 apex HTTPS
      const wwwRes = mod.middleware(
        makeReq({ url: 'https://www.vidyarthiwala.live/courses?page=2', host: 'www.vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(wwwRes.type, 'redirect');
      assert.equal(wwwRes.status, 308);
      assert.equal(wwwRes.url, 'https://vidyarthiwala.live/courses?page=2');

      // explicit plain HTTP apex -> 308 HTTPS apex
      const httpRes = mod.middleware(
        makeReq({ url: 'http://vidyarthiwala.live/blog', host: 'vidyarthiwala.live', proto: 'http' })
      );
      assert.equal(httpRes.type, 'redirect');
      assert.equal(httpRes.status, 308);
      assert.equal(httpRes.url, 'https://vidyarthiwala.live/blog');

      // canonical apex with missing x-forwarded-proto (internal Apache/Passenger HTTP proxy) -> next()
      const missingProtoRes = mod.middleware(
        makeReq({ url: 'http://vidyarthiwala.live/courses', host: 'vidyarthiwala.live', proto: '' })
      );
      assert.equal(missingProtoRes.type, 'next');

      // canonical HTTPS apex -> next()
      const apexRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/courses', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(apexRes.type, 'next');

      // localhost must never be redirected
      const localRes = mod.middleware(
        makeReq({ url: 'http://localhost:3000/courses', host: 'localhost:3000', proto: 'http' })
      );
      assert.equal(localRes.type, 'next');

      // private route without auth cookie -> redirect to /login?returnUrl=...
      const protectedRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/student/dashboard', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(protectedRes.type, 'redirect');
      assert.equal(protectedRes.url, 'https://vidyarthiwala.live/login?returnUrl=%2Fstudent%2Fdashboard');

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

      // private /instructor/dashboard without cookie MUST still redirect
      const privInstructorRes = mod.middleware(
        makeReq({ url: 'https://vidyarthiwala.live/instructor/dashboard', host: 'vidyarthiwala.live', proto: 'https' })
      );
      assert.equal(privInstructorRes.type, 'redirect');
      assert.equal(privInstructorRes.url, 'https://vidyarthiwala.live/login?returnUrl=%2Finstructor%2Fdashboard');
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
});
