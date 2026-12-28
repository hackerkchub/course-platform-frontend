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

async function transpileAndLoad(relPath, extraReplacements = []) {
  let src = readFrontend(relPath);
  for (const [pattern, replacement] of extraReplacements) {
    src = src.replace(pattern, replacement);
  }
  const jsBody = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  }).outputText;

  const tmpPath = path.join(import.meta.dirname, `.tmp_b1_${path.basename(relPath)}_${Date.now()}.mjs`);
  fs.writeFileSync(tmpPath, jsBody, 'utf8');
  try {
    return await import(`${pathToFileURL(tmpPath).href}?t=${Date.now()}`);
  } finally {
    fs.unlinkSync(tmpPath);
  }
}

describe('Phase 2 Batch 1: Course Metrics, Taxonomy, Query Canonicals & Sitemap', () => {
  it('1. Task 1 (P1-1): Course metrics helpers format hours correctly, hide zeros, and omit zero courseWorkload in JSON-LD', async () => {
    const metrics = await transpileAndLoad('src/lib/courses/metrics.ts', [
      ["import type { CourseDetailPayload } from '@/types/course';", ''],
    ]);

    // 0 hours & 0 lessons & 0 ratings
    assert.equal(metrics.formatCourseHoursLabel(0), null);
    assert.equal(metrics.formatCourseHoursLabel(-5), null);
    assert.equal(metrics.formatCourseHoursLabel(null), null);
    assert.equal(metrics.hasPositiveLessons(0), false);
    assert.equal(metrics.shouldShowCourseRating(0, 0), false);
    assert.equal(metrics.shouldShowCourseRating(4.8, 0), false);
    assert.equal(metrics.shouldShowCourseRating(0, 10), false);

    // Positive hours, lessons & ratings
    assert.equal(metrics.formatCourseHoursLabel(1), '1 Hour');
    assert.equal(metrics.formatCourseHoursLabel(20), '20 Hours');
    assert.equal(metrics.formatCourseHoursLabel(12.5), '12.5 Hours');
    assert.equal(metrics.hasPositiveLessons(18), true);
    assert.equal(metrics.shouldShowCourseRating(4.7, 25), true);

    // Days & composite composite duration helpers (Hours & Days independently, proper singular/plural)
    assert.equal(metrics.formatCourseDaysLabel(0), null);
    assert.equal(metrics.formatCourseDaysLabel(-2), null);
    assert.equal(metrics.formatCourseDaysLabel(null), null);
    assert.equal(metrics.formatCourseDaysLabel(1), '1 Day');
    assert.equal(metrics.formatCourseDaysLabel(30), '30 Days');

    assert.equal(metrics.formatCourseDurationLabel(120, 30), '120 Hours · 30 Days');
    assert.equal(metrics.formatCourseDurationLabel(60, 15), '60 Hours · 15 Days');
    assert.equal(metrics.formatCourseDurationLabel(40, null), '40 Hours');
    assert.equal(metrics.formatCourseDurationLabel(0, 10), '10 Days');
    assert.equal(metrics.formatCourseDurationLabel(1, 1), '1 Hour · 1 Day');
    assert.equal(metrics.formatCourseDurationLabel(0, null), null);

    // Curriculum summary preserves non-zero modules while omitting 0 lessons/hours/days
    assert.equal(metrics.buildCourseCurriculumSummary(10, 0, 0), '10 Modules');
    assert.equal(
      metrics.buildCourseCurriculumSummary(10, 42, 18),
      '10 Modules • 42 Lessons • 18 Hours total length'
    );
    assert.equal(
      metrics.buildCourseCurriculumSummary(6, 25, 120, 30),
      '6 Modules • 25 Lessons • 120 Hours · 30 Days total length'
    );
    assert.equal(
      metrics.buildCourseCurriculumSummary(4, 0, 0, 10),
      '4 Modules • 10 Days total length'
    );

    // Course JSON-LD: 0 hours & 0 reviews -> omits courseWorkload and aggregateRating
    const zeroJsonLd = metrics.buildCourseJsonLd(
      {
        basic: {
          course_name: 'AI Agents',
          short_description: 'Learn AI agents',
          description: 'Full description',
          slug: 'ai-agents',
          mode: 'online',
          duration_hours: 0,
        },
        social_proof: { reviews_summary: { review_count: 0, average_rating: 0 } },
      },
      'https://vidyarthiwala.live'
    );
    assert.equal('courseWorkload' in zeroJsonLd.hasCourseInstance, false);
    assert.equal('aggregateRating' in zeroJsonLd, false);

    // Course JSON-LD: positive hours & positive reviews -> emits valid workload and rating
    const richJsonLd = metrics.buildCourseJsonLd(
      {
        basic: {
          course_name: 'System Design',
          short_description: 'Scalable architecture',
          description: 'Full description',
          slug: 'system-design',
          mode: 'online',
          duration_hours: 24,
        },
        social_proof: { reviews_summary: { review_count: 14, average_rating: 4.86 } },
      },
      'https://vidyarthiwala.live'
    );
    assert.equal(richJsonLd.hasCourseInstance.courseWorkload, '24 Hours');
    assert.deepEqual(richJsonLd.aggregateRating, {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: 14,
      bestRating: '5',
      worstRating: '1',
    });

    // Ensure CourseCard and CourseDetailView no longer pass duration_hours to seconds-based formatDuration
    const cardSrc = readFrontend('src/components/courses/course-card.tsx');
    const detailSrc = readFrontend('src/components/courses/course-detail-view.tsx');
    assert.equal(cardSrc.includes('formatDuration'), false);
    assert.equal(detailSrc.includes('formatDuration'), false);
    assert.equal(cardSrc.includes('formatCourseDurationLabel'), true);
    assert.ok(cardSrc.includes('shouldShowCourseRating'));
  });

  it('2. Task 2 (P1-2): Empty categories & subcategories emit noindex, follow and keep HTTP 200', () => {
    const catPage = readFrontend('src/app/(public)/categories/[slug]/page.tsx');
    const subPage = readFrontend('src/app/(public)/categories/[slug]/[subSlug]/page.tsx');

    assert.ok(catPage.includes('getServerCategoryCourses(slug, 24)'));
    assert.ok(catPage.includes('{ index: false, follow: true }'));
    assert.ok(catPage.includes('{ index: true, follow: true }'));
    assert.ok(subPage.includes('getServerSubcategoryCourses(slug, subSlug, 24)'));
    assert.ok(subPage.includes('{ index: false, follow: true }'));
    assert.ok(subPage.includes('{ index: true, follow: true }'));
  });

  it('3. Task 3 (P1-3): No legacy broken category filter slugs remain in public pages', () => {
    const aboutSrc = readFrontend('src/app/(public)/about/page.tsx');
    const whySrc = readFrontend('src/app/(public)/why-choose-us/page.tsx');
    const coursesSrc = readFrontend('src/app/(public)/courses/page.tsx');

    for (const badSlug of ['computer-science', 'backend-systems', 'data-science-ai']) {
      assert.equal(aboutSrc.includes(badSlug), false, `about/page.tsx must not contain ${badSlug}`);
      assert.equal(whySrc.includes(badSlug), false, `why-choose-us/page.tsx must not contain ${badSlug}`);
      assert.equal(coursesSrc.includes(badSlug), false, `courses/page.tsx must not contain ${badSlug}`);
    }

    assert.ok(aboutSrc.includes('/categories/data-structures-algorithms'));
    assert.ok(aboutSrc.includes('/categories/artificial-intelligence'));
    assert.ok(aboutSrc.includes('/categories/software-engineering'));
    assert.ok(whySrc.includes("categoryParam: 'data-structures-algorithms'"));
    assert.ok(whySrc.includes("categoryParam: 'software-engineering'"));
    assert.ok(whySrc.includes("categoryParam: 'artificial-intelligence'"));
    assert.ok(coursesSrc.includes('/categories/software-engineering'));
    assert.ok(coursesSrc.includes('/categories/artificial-intelligence'));
  });

  it('4. Task 4 (P1-7): Courses & blog query metadata handles page 1, valid page 2, empty page, invalid filters, search & category filters', async () => {
    const listingSeo = await transpileAndLoad('src/lib/seo/listing-metadata.ts');
    const siteUrl = 'https://vidyarthiwala.live';
    const validCategories = ['web-development', 'artificial-intelligence'];

    // Courses page 1
    const cPage1 = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      coursesCount: 12,
      totalPages: 2,
      validCategorySlugs: validCategories,
    });
    assert.equal(cPage1.canonical, 'https://vidyarthiwala.live/courses');
    assert.equal(cPage1.index, true);
    assert.equal(cPage1.follow, true);

    // Courses valid page 2 -> self-canonical & indexable
    const cPage2 = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      page: '2',
      coursesCount: 3,
      totalPages: 2,
      validCategorySlugs: validCategories,
    });
    assert.equal(cPage2.canonical, 'https://vidyarthiwala.live/courses?page=2');
    assert.equal(cPage2.index, true);

    // Courses empty out-of-range page 5 -> noindex, follow
    const cPageEmpty = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      page: '5',
      coursesCount: 0,
      totalPages: 2,
      validCategorySlugs: validCategories,
    });
    assert.equal(cPageEmpty.index, false);
    assert.equal(cPageEmpty.follow, true);
    assert.equal(cPageEmpty.canonical, 'https://vidyarthiwala.live/courses');

    // Courses search query -> noindex, follow
    const cSearch = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      search: 'python',
      coursesCount: 2,
      totalPages: 1,
      validCategorySlugs: validCategories,
    });
    assert.equal(cSearch.index, false);
    assert.equal(cSearch.follow, true);
    assert.equal(cSearch.canonical, 'https://vidyarthiwala.live/courses');

    // Courses clean valid category filter -> points canonical to /categories/[slug], noindex duplicate query
    const cCat = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      category: 'web-development',
      coursesCount: 5,
      totalPages: 1,
      validCategorySlugs: validCategories,
    });
    assert.equal(cCat.canonical, 'https://vidyarthiwala.live/categories/web-development');
    assert.equal(cCat.index, false);
    assert.equal(cCat.follow, true);

    // Courses invalid category filter -> noindex, canonical /courses
    const cInvalidCat = listingSeo.resolveCoursesQuerySeo({
      siteUrl,
      category: 'unknown-slug',
      coursesCount: 0,
      totalPages: 1,
      validCategorySlugs: validCategories,
    });
    assert.equal(cInvalidCat.canonical, 'https://vidyarthiwala.live/courses');
    assert.equal(cInvalidCat.index, false);

    // Blog page 1
    const bPage1 = listingSeo.resolveBlogQuerySeo({
      siteUrl,
      blogsCount: 9,
      totalPages: 2,
    });
    assert.equal(bPage1.canonical, 'https://vidyarthiwala.live/blog');
    assert.equal(bPage1.index, true);

    // Blog valid page 2 -> self-canonical & indexable
    const bPage2 = listingSeo.resolveBlogQuerySeo({
      siteUrl,
      page: '2',
      blogsCount: 4,
      totalPages: 2,
    });
    assert.equal(bPage2.canonical, 'https://vidyarthiwala.live/blog?page=2');
    assert.equal(bPage2.index, true);

    // Blog empty page 2 -> noindex, follow
    const bPageEmpty = listingSeo.resolveBlogQuerySeo({
      siteUrl,
      page: '2',
      blogsCount: 0,
      totalPages: 1,
    });
    assert.equal(bPageEmpty.canonical, 'https://vidyarthiwala.live/blog');
    assert.equal(bPageEmpty.index, false);
    assert.equal(bPageEmpty.follow, true);

    // Blog category/tag/search filter -> noindex, follow
    for (const filterArg of [
      { category: 'engineering' },
      { tag: 'nextjs' },
      { search: 'react' },
    ]) {
      const bFiltered = listingSeo.resolveBlogQuerySeo({
        siteUrl,
        ...filterArg,
        blogsCount: 1,
        totalPages: 1,
      });
      assert.equal(bFiltered.canonical, 'https://vidyarthiwala.live/blog');
      assert.equal(bFiltered.index, false);
      assert.equal(bFiltered.follow, true);
    }
  });

  it('5. Task 2 & 5 (P1-2 & P2-1): Sitemap uses stable/real timestamps and excludes empty categories/subcategories', async () => {
    const siteUrlSrc = readFrontend('src/lib/site-url.ts').replace('export default getSiteUrl;', '');
    const endpointsSrc = readFrontend('src/lib/api/endpoints.ts');
    const instructorIndexingSrc = readFrontend('src/lib/seo/instructor-indexing.ts')
      .replace("import type { InstructorProfile } from '@/types/course';", '')
      .replace('export interface InstructorIndexingInput {', 'interface InstructorIndexingInput {')
      .replace('export function shouldIndexInstructorProfile(', 'function shouldIndexInstructorProfile(');

    const substantialBio =
      'Senior Principal Cloud Architect with over twelve years of hands-on production engineering experience designing resilient distributed microservices, scalable observability pipelines, multi-region Kubernetes clusters, cloud security guardrails, and mentor-led capstone cohorts for software engineers across India and global remote teams.';

    const mockServerFetchStub = `
      ${siteUrlSrc}
      ${endpointsSrc}
      ${instructorIndexingSrc}
      async function serverFetch(url) {
        if (String(url).includes('/api/courses')) {
          return {
            data: [
              { id: 1, slug: 'react-pro', category_slug: 'web-dev', subcategory_slug: 'react', instructor: { id: 121, name: 'Mentor' }, updated_at: '2026-12-15T10:00:00.000Z' },
              { id: 2, slug: 'node-api', category_slug: 'web-dev', subcategory_slug: 'backend' },
            ],
          };
        }
        if (String(url).includes('/api/categories')) {
          return {
            data: [
              {
                id: 10,
                slug: 'web-dev',
                total_courses: 2,
                subcategories: [
                  { id: 101, slug: 'react', total_courses: 1, updated_at: '2026-12-18T00:00:00.000Z' },
                  { id: 102, slug: 'vue-empty', total_courses: 0 },
                ],
              },
              {
                id: 20,
                slug: 'empty-career',
                total_courses: 0,
                subcategories: [{ id: 201, slug: 'resume-empty', total_courses: 0 }],
              },
            ],
          };
        }
        if (String(url).includes('/api/instructors')) {
          return {
            data: [
              { id: 121, name: 'Mentor', courses_count: 0, bio: 'Short bio' },
              { id: 129, name: 'Thin Zero Course Instructor', courses_count: 0, bio: 'Placeholder short bio only.' },
              { id: 130, name: 'Detailed Zero Course Mentor', courses_count: 0, bio: ${JSON.stringify(substantialBio)} },
            ],
          };
        }
        if (String(url).includes('/api/blogs')) {
          return {
            data: [{ id: 1, slug: 'first-post', status: 'published', updated_at: '2026-12-19T05:30:00.000Z' }],
          };
        }
        return { data: [] };
      }
    `;

    const sitemapMod = await transpileAndLoad('src/app/sitemap.ts', [
      ["import { MetadataRoute } from 'next';", ''],
      ["import { serverFetch } from '@/lib/api/server';", mockServerFetchStub],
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
    const entries = await sitemapMod.default();
    process.env.NODE_ENV = prevEnv;

    const byUrl = new Map(entries.map((e) => [e.url, e]));

    // Empty category and empty subcategories excluded
    assert.equal(byUrl.has('https://vidyarthiwala.live/categories/empty-career'), false);
    assert.equal(byUrl.has('https://vidyarthiwala.live/categories/empty-career/resume-empty'), false);
    assert.equal(byUrl.has('https://vidyarthiwala.live/categories/web-dev/vue-empty'), false);

    // Zero-course thin instructor excluded; active-course and substantial-bio instructors included
    assert.ok(byUrl.has('https://vidyarthiwala.live/instructors/121'));
    assert.equal(byUrl.has('https://vidyarthiwala.live/instructors/129'), false);
    assert.ok(byUrl.has('https://vidyarthiwala.live/instructors/130'));

    // Populated categories, subcategories, courses, blogs included
    assert.ok(byUrl.has('https://vidyarthiwala.live/categories/web-dev'));
    assert.ok(byUrl.has('https://vidyarthiwala.live/categories/web-dev/react'));
    assert.ok(byUrl.has('https://vidyarthiwala.live/courses/react-pro'));
    assert.ok(byUrl.has('https://vidyarthiwala.live/blog/first-post'));

    // Real timestamps preserved when present, stable constant fallback when absent (never request timestamp)
    assert.equal(byUrl.get('https://vidyarthiwala.live/courses/react-pro').lastModified, '2026-12-15T10:00:00.000Z');
    assert.equal(byUrl.get('https://vidyarthiwala.live/courses/node-api').lastModified, '2026-12-20T00:00:00.000Z');
    assert.equal(byUrl.get('https://vidyarthiwala.live/categories/web-dev/react').lastModified, '2026-12-18T00:00:00.000Z');
    assert.equal(byUrl.get('https://vidyarthiwala.live/instructors/121').lastModified, '2026-12-20T00:00:00.000Z');
    assert.equal(byUrl.get('https://vidyarthiwala.live/blog/first-post').lastModified, '2026-12-19T05:30:00.000Z');
  });
});
