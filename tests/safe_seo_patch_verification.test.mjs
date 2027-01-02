import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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
  const jsBody = ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  }).outputText;

  const tmpPath = path.join(
    import.meta.dirname,
    `.tmp_seo_patch_${path.basename(relPath)}_${process.pid}_${Date.now()}.mjs`
  );
  fs.writeFileSync(tmpPath, jsBody, 'utf8');
  try {
    return await import(`${pathToFileURL(tmpPath).href}?t=${Date.now()}`);
  } finally {
    fs.unlinkSync(tmpPath);
  }
}

describe('Safe SEO Patch Verification Suite', () => {
  it('1. Organization schema emits approved identity, parentOrganization, Indore PostalAddress without street/PIN, and exact 2 approved sameAs URLs', async () => {
    const orgMod = await transpileAndLoad('src/lib/seo/organization-schema.ts');

    const schemaNoContact = orgMod.buildOrganizationSchema({
      siteUrl: 'https://vidyarthiwala.live',
      description: 'Structured technical learning.',
      contactPhone: '',
      supportEmail: '   ',
    });

    assert.deepEqual(schemaNoContact['@type'], ['Organization', 'EducationalOrganization']);
    assert.equal(schemaNoContact.name, 'Vidyarthiwala');
    assert.equal(schemaNoContact.alternateName, 'Vidyarthiwala by Softmaxs Solution LLP');
    assert.deepEqual(schemaNoContact.parentOrganization, {
      '@type': 'Organization',
      name: 'Softmaxs Solution LLP',
      url: 'https://softmaxs.com',
    });
    assert.deepEqual(schemaNoContact.sameAs, [
      'https://www.linkedin.com/company/vidyarthiwala-live',
      'https://www.instagram.com/vidyarthiwala.live/',
    ]);
    assert.deepEqual(schemaNoContact.address, {
      '@type': 'PostalAddress',
      addressLocality: 'Indore',
      addressRegion: 'Madhya Pradesh',
      addressCountry: 'IN',
    });
    assert.equal('streetAddress' in schemaNoContact.address, false);
    assert.equal('postalCode' in schemaNoContact.address, false);
    assert.equal('contactPoint' in schemaNoContact, false, 'Empty CMS contact values must omit contactPoint completely');

    const schemaPartialContact = orgMod.buildOrganizationSchema({
      siteUrl: 'https://vidyarthiwala.live',
      contactPhone: '  ',
      supportEmail: 'support@vidyarthiwala.live',
    });
    assert.deepEqual(schemaPartialContact.contactPoint, {
      '@type': 'ContactPoint',
      contactType: 'admissions and student support',
      url: 'https://vidyarthiwala.live/contact',
      email: 'support@vidyarthiwala.live',
    });
    assert.equal('telephone' in schemaPartialContact.contactPoint, false);

    const schemaFullContact = orgMod.buildOrganizationSchema({
      siteUrl: 'https://vidyarthiwala.live',
      contactPhone: '+91 7310000000',
      supportEmail: 'support@vidyarthiwala.live',
    });
    assert.deepEqual(schemaFullContact.contactPoint, {
      '@type': 'ContactPoint',
      contactType: 'admissions and student support',
      url: 'https://vidyarthiwala.live/contact',
      telephone: '+91 7310000000',
      email: 'support@vidyarthiwala.live',
    });
  });

  it('2. Homepage, About, Contact, and Footer share consistent Indore operating identity without walk-in claims or unapproved profiles', () => {
    const homeSrc = readFrontend('src/app/(public)/page.tsx');
    const aboutSrc = readFrontend('src/app/(public)/about/page.tsx');
    const contactSrc = readFrontend('src/app/(public)/contact/page.tsx');
    const footerSrc = readFrontend('src/components/layout/footer.tsx');
    const orgSrc = readFrontend('src/lib/seo/organization-schema.ts');

    assert.ok(homeSrc.includes('buildOrganizationSchema('));
    assert.ok(aboutSrc.includes('APPROVED_BUSINESS_IDENTITY.alternateName'));
    assert.ok(aboutSrc.includes('Indore, Madhya Pradesh, India'));
    assert.ok(aboutSrc.includes('conducted online'));
    assert.ok(contactSrc.includes('APPROVED_BUSINESS_IDENTITY.operatingOfficeSummary'));
    assert.ok(footerSrc.includes('APPROVED_BUSINESS_IDENTITY.operatingOfficeSummary'));
    assert.ok(footerSrc.includes('APPROVED_BUSINESS_IDENTITY.approvedSameAs[0]'));
    assert.ok(footerSrc.includes('APPROVED_BUSINESS_IDENTITY.approvedSameAs[1]'));

    for (const [label, src] of [
      ['organization-schema.ts', orgSrc],
      ['about/page.tsx', aboutSrc],
      ['contact/page.tsx', contactSrc],
      ['footer.tsx', footerSrc],
    ]) {
      assert.equal(/walk-?in/i.test(src), false, `${label} must not claim walk-in availability`);
      assert.equal(/streetAddress|postalCode/i.test(src), false, `${label} must not invent street address or PIN code`);
    }
  });

  it('3. Instructor profile page avoids double title pipes and aligns OpenGraph/Twitter titles', () => {
    const instructorDetailSrc = readFrontend('src/app/(public)/instructors/[id]/page.tsx');
    assert.equal(
      instructorDetailSrc.includes('${instructor.name} | Faculty & Mentor Profile'),
      false,
      'Instructor metadata title must not use pipe before RootLayout template'
    );
    assert.ok(
      instructorDetailSrc.includes('${instructor.name} — Faculty & Mentor Profile'),
      'Instructor metadata title should use em dash separator'
    );
    assert.ok(instructorDetailSrc.includes('const socialTitle = `${title} | Vidyarthiwala`;'));
  });

  it('4. Public pages preserve PublicLayout as the single <main> landmark without nested <main> elements', () => {
    const publicLayoutSrc = readFrontend('src/app/(public)/layout.tsx');
    assert.equal((publicLayoutSrc.match(/<main\b/g) || []).length, 1, 'PublicLayout must define single <main>');

    for (const rel of [
      'src/app/(public)/courses/page.tsx',
      'src/app/(public)/blog/page.tsx',
      'src/app/(public)/blog/[slug]/page.tsx',
      'src/app/(public)/privacy/page.tsx',
      'src/app/(public)/terms/page.tsx',
      'src/app/(public)/refund-policy/page.tsx',
    ]) {
      const src = readFrontend(rel);
      assert.equal(/<main\b/i.test(src), false, `${rel} must not render a nested <main> inside PublicLayout`);
      assert.equal(/<\/main>/i.test(src), false, `${rel} must not contain a closing </main> tag`);
    }
  });

  it('5. Blog detail avoids links to noindex /blog?category= URLs and falls back author schema to Organization', () => {
    const blogDetailSrc = readFrontend('src/app/(public)/blog/[slug]/page.tsx');
    assert.equal(
      /href=\{?`?\/blog\?category=/i.test(blogDetailSrc),
      false,
      'Blog detail must not render clickable links to noindex /blog?category= URLs'
    );
    assert.ok(
      blogDetailSrc.includes("'@type': 'Organization'") && blogDetailSrc.includes('individualAuthorName'),
      'BlogPosting schema must use Organization author fallback when no individual author exists'
    );
  });

  it('6. Courses pagination links page 1 cleanly to /courses while preserving other query filters', () => {
    const coursesSrc = readFrontend('src/app/(public)/courses/page.tsx');
    assert.ok(coursesSrc.includes('buildCoursesPageHref'), 'CoursesPage must use buildCoursesPageHref');
    assert.equal(
      coursesSrc.includes('...resolvedParams,\n                          page: String(page - 1)'),
      false,
      'Old raw spread emitting ?page=1 must be removed'
    );
    assert.ok(
      coursesSrc.includes('if (targetPage > 1) params.set(\'page\', String(targetPage));'),
      'Pagination builder must omit page=1 cleanly'
    );
  });

  it('7. Sitemap paginates beyond 100 courses and blogs using totalPages and logs structured errors safely', async () => {
    const siteUrlSrc = readFrontend('src/lib/site-url.ts').replace('export default getSiteUrl;', '');
    const endpointsSrc = readFrontend('src/lib/api/endpoints.ts');
    const instructorIndexingSrc = readFrontend('src/lib/seo/instructor-indexing.ts')
      .replace("import type { InstructorProfile } from '@/types/course';", '')
      .replace('export interface InstructorIndexingInput {', 'interface InstructorIndexingInput {')
      .replace('export function shouldIndexInstructorProfile(', 'function shouldIndexInstructorProfile(');

    const coursesPage1 = Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      slug: `course-${i + 1}`,
      category_slug: 'web-dev',
      updated_at: '2026-12-20T00:00:00.000Z',
    }));
    const coursesPage2 = Array.from({ length: 25 }, (_, i) => ({
      id: 101 + i,
      slug: `course-${101 + i}`,
      category_slug: 'web-dev',
      updated_at: '2026-12-21T00:00:00.000Z',
    }));
    const blogsPage1 = Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      slug: `post-${i + 1}`,
      status: 'published',
      updated_at: '2026-12-22T00:00:00.000Z',
    }));
    const blogsPage2 = Array.from({ length: 10 }, (_, i) => ({
      id: 101 + i,
      slug: `post-${101 + i}`,
      status: 'published',
      updated_at: '2026-12-23T00:00:00.000Z',
    }));

    const mockFetchOk = `
      ${siteUrlSrc}
      ${endpointsSrc}
      ${instructorIndexingSrc}
      async function serverFetch(url) {
        const s = String(url);
        if (s.includes('/api/courses')) {
          const isPage2 = s.includes('page=2');
          return {
            data: isPage2 ? ${JSON.stringify(coursesPage2)} : ${JSON.stringify(coursesPage1)},
            pagination: { total: 125, totalPages: 2 },
          };
        }
        if (s.includes('/api/categories')) {
          return { data: [{ id: 1, slug: 'web-dev', total_courses: 125, subcategories: [] }] };
        }
        if (s.includes('/api/instructors')) {
          return { data: [] };
        }
        if (s.includes('/api/blogs')) {
          const isPage2 = s.includes('page=2');
          return {
            data: isPage2 ? ${JSON.stringify(blogsPage2)} : ${JSON.stringify(blogsPage1)},
            pagination: { total: 110, total_pages: 2 },
          };
        }
        return { data: [] };
      }
    `;

    const sitemapModOk = await transpileAndLoad('src/app/sitemap.ts', [
      ["import { MetadataRoute } from 'next';", ''],
      ["import { serverFetch } from '@/lib/api/server';", mockFetchOk],
      ["import { API_ENDPOINTS } from '@/lib/api/endpoints';", ''],
      ["import { CourseCard, InstructorProfile } from '@/types/course';", ''],
      ["import type { HomepageCategory } from '@/types/homepage';", ''],
      ["import { BlogPost } from '@/types/blog';", ''],
      ["import { PaginatedResponse, ApiResponse } from '@/types/api';", ''],
      ["import { getSiteUrl } from '@/lib/site-url';", ''],
      ["import { shouldIndexInstructorProfile } from '@/lib/seo/instructor-indexing';", ''],
      ['Promise<MetadataRoute.Sitemap>', 'Promise<any[]>'],
      [': MetadataRoute.Sitemap', ''],
    ]);

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const entries = await sitemapModOk.default();
    process.env.NODE_ENV = prevEnv;

    const urls = new Set(entries.map((e) => e.url));
    assert.ok(urls.has('https://vidyarthiwala.live/courses/course-1'));
    assert.ok(urls.has('https://vidyarthiwala.live/courses/course-125'), 'Course #125 on page 2 must appear in sitemap');
    assert.ok(urls.has('https://vidyarthiwala.live/blog/post-1'));
    assert.ok(urls.has('https://vidyarthiwala.live/blog/post-110'), 'Blog #110 on page 2 must appear in sitemap');

    // Error handling test: backend outage logs structured JSON error without throwing
    const mockFetchErr = `
      ${siteUrlSrc}
      ${endpointsSrc}
      ${instructorIndexingSrc}
      async function serverFetch() {
        const err = new Error('Simulated backend outage');
        err.status = 503;
        throw err;
      }
    `;
    const sitemapModErr = await transpileAndLoad('src/app/sitemap.ts', [
      ["import { MetadataRoute } from 'next';", ''],
      ["import { serverFetch } from '@/lib/api/server';", mockFetchErr],
      ["import { API_ENDPOINTS } from '@/lib/api/endpoints';", ''],
      ["import { CourseCard, InstructorProfile } from '@/types/course';", ''],
      ["import type { HomepageCategory } from '@/types/homepage';", ''],
      ["import { BlogPost } from '@/types/blog';", ''],
      ["import { PaginatedResponse, ApiResponse } from '@/types/api';", ''],
      ["import { getSiteUrl } from '@/lib/site-url';", ''],
      ["import { shouldIndexInstructorProfile } from '@/lib/seo/instructor-indexing';", ''],
      ['Promise<MetadataRoute.Sitemap>', 'Promise<any[]>'],
      [': MetadataRoute.Sitemap', ''],
    ]);

    const loggedErrors = [];
    const origConsoleError = console.error;
    console.error = (msg) => loggedErrors.push(String(msg));
    process.env.NODE_ENV = 'production';
    let fallbackEntries = [];
    try {
      fallbackEntries = await sitemapModErr.default();
    } finally {
      console.error = origConsoleError;
      process.env.NODE_ENV = prevEnv;
    }

    assert.ok(fallbackEntries.some((e) => e.url === 'https://vidyarthiwala.live'), 'Static routes must survive backend outage');
    assert.ok(loggedErrors.length >= 4, 'All failing sitemap resources must log structured errors');
    const parsedLog = JSON.parse(loggedErrors[0]);
    assert.equal(parsedLog.event, 'sitemap_fetch_error');
    assert.equal(parsedLog.status, 503);
  });
});
