import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

async function transpileToTempEsm(relPath, replacerFn = null) {
  let src = await fs.readFile(path.join(frontendRoot, relPath), 'utf8');
  if (replacerFn) src = replacerFn(src);
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.React,
    },
  }).outputText;

  const tmpFile = path.join(
    __dirname,
    `.tmp_dur_${path.basename(relPath).replace(/[^A-Za-z0-9]/g, '_')}_${Date.now()}_${Math.random().toString(36).slice(2)}.mjs`
  );
  await fs.writeFile(tmpFile, transpiled, 'utf8');
  return tmpFile;
}

async function loadCourseDetailViewWithStubs() {
  const utilsStubTmp = path.join(__dirname, `.tmp_dur_utils_${Date.now()}.mjs`);
  await fs.writeFile(
    utilsStubTmp,
    `export function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
     export function formatCurrency(v, c = 'INR') { return c + ' ' + Number(v || 0); }`,
    'utf8'
  );
  const pricingTmp = await transpileToTempEsm('src/lib/courses/pricing.ts', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsStubTmp).href))
  );
  const metricsTmp = await transpileToTempEsm('src/lib/courses/metrics.ts', (s) =>
    s.replace(`import type { CourseDetailPayload } from '@/types/course';`, '')
  );
  const normalizerTmp = await transpileToTempEsm('src/lib/courses/normalizer.ts', (s) =>
    s
      .replace(`import type { CourseCard, CourseLevel, CourseMode } from '@/types/course';`, '')
      .replace(`'./pricing'`, JSON.stringify(pathToFileURL(pricingTmp).href))
  );
  const badgeTmp = await transpileToTempEsm('src/components/ui/badge.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsStubTmp).href))
  );
  const buttonTmp = await transpileToTempEsm('src/components/ui/button.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsStubTmp).href))
  );
  const cardTmp = await transpileToTempEsm('src/components/ui/card.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsStubTmp).href))
  );

  const navStubTmp = path.join(__dirname, `.tmp_dur_nav_${Date.now()}.mjs`);
  await fs.writeFile(
    navStubTmp,
    `export function useRouter() { return { push() {}, replace() {}, prefetch() {} }; }`,
    'utf8'
  );
  const linkStubTmp = path.join(__dirname, `.tmp_dur_link_${Date.now()}.mjs`);
  await fs.writeFile(
    linkStubTmp,
    `import React from 'react'; export default function Link({ href, children, ...props }) { return React.createElement('a', { href: String(href), ...props }, children); }`,
    'utf8'
  );
  const authStubTmp = path.join(__dirname, `.tmp_dur_auth_${Date.now()}.mjs`);
  await fs.writeFile(authStubTmp, `export function useAuth() { return { user: null }; }`, 'utf8');
  const wishStubTmp = path.join(__dirname, `.tmp_dur_wish_${Date.now()}.mjs`);
  await fs.writeFile(
    wishStubTmp,
    `export function useWishlist() { return { isWishlisted: () => false, isToggling: () => false, toggleWishlist: async () => {} }; }`,
    'utf8'
  );
  const sanitizeStubTmp = path.join(__dirname, `.tmp_dur_san_${Date.now()}.mjs`);
  await fs.writeFile(
    sanitizeStubTmp,
    `export function sanitizeCourseHtml(s) { return String(s || ''); }`,
    'utf8'
  );
  const configStubTmp = path.join(__dirname, `.tmp_dur_cfg_${Date.now()}.mjs`);
  await fs.writeFile(
    configStubTmp,
    `export function resolveAssetUrl(s) { return String(s || ''); }`,
    'utf8'
  );
  const subCompStubTmp = path.join(__dirname, `.tmp_dur_sub_${Date.now()}.mjs`);
  await fs.writeFile(
    subCompStubTmp,
    `import React from 'react';
     export const CourseCard = () => React.createElement('div', null, 'CourseCard');
     export const CourseReviewsSection = () => null;
     export const DemoBookingModal = () => null;
     export const EligibilityCheckModal = () => null;
     export const FreeEnrollButton = () => null;
     export const ShareButton = () => null;
     export const WhatsAppEnquiryButton = () => null;
     export const CourseTelemetry = () => null;`,
    'utf8'
  );

  const detailTmp = await transpileToTempEsm('src/components/courses/course-detail-view.tsx', (src) =>
    `import React from 'react';\n` +
    src
      .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
      .replace(`'next/link'`, JSON.stringify(pathToFileURL(linkStubTmp).href))
      .replace(`'next/navigation'`, JSON.stringify(pathToFileURL(navStubTmp).href))
      .replace(`'@/providers/auth-provider'`, JSON.stringify(pathToFileURL(authStubTmp).href))
      .replace(`'@/providers/wishlist-provider'`, JSON.stringify(pathToFileURL(wishStubTmp).href))
      .replace(`'@/components/courses/course-card'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/course-reviews-section'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/demo-booking-modal'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/eligibility-check-modal'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/free-enroll-button'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/social-actions'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/components/courses/course-telemetry'`, JSON.stringify(pathToFileURL(subCompStubTmp).href))
      .replace(`'@/lib/courses/pricing'`, JSON.stringify(pathToFileURL(pricingTmp).href))
      .replace(`'@/lib/api/config'`, JSON.stringify(pathToFileURL(configStubTmp).href))
      .replace(`'@/lib/sanitize'`, JSON.stringify(pathToFileURL(sanitizeStubTmp).href))
      .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
      .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
      .replace(`'@/components/ui/card'`, JSON.stringify(pathToFileURL(cardTmp).href))
      .replace(`'@/lib/courses/metrics'`, JSON.stringify(pathToFileURL(metricsTmp).href))
  );

  const mod = await import(`${pathToFileURL(detailTmp).href}?t=${Date.now()}`);
  const normalizerMod = await import(`${pathToFileURL(normalizerTmp).href}?t=${Date.now()}`);
  return {
    CourseDetailView: mod.CourseDetailView,
    normalizeCourseCard: normalizerMod.normalizeCourseCard,
    cleanup: async () => {
      for (const f of [
        detailTmp,
        subCompStubTmp,
        configStubTmp,
        sanitizeStubTmp,
        wishStubTmp,
        authStubTmp,
        linkStubTmp,
        navStubTmp,
        cardTmp,
        buttonTmp,
        badgeTmp,
        normalizerTmp,
        metricsTmp,
        pricingTmp,
        utilsStubTmp,
      ]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

function makeCoursePayload(overrides = {}) {
  return {
    basic: {
      id: 999,
      course_code: 'MC-101',
      course_name: 'Professional US Medical Coding Beginner to Advanced',
      slug: 'professional-us-medical-coding-beginner-to-advanced',
      short_description: 'Structured medical coding training',
      description: '<p>Full medical coding syllabus.</p>',
      category: { id: 1, name: 'Healthcare', slug: 'healthcare' },
      subcategory: { id: 2, name: 'Medical Coding', slug: 'medical-coding' },
      tags: ['ICD-10'],
      course_level: 'beginner',
      language: 'English',
      mode: 'online',
      duration_hours: 120,
      duration_days: 30,
      total_modules: 6,
      total_lessons: 25,
      status: 'published',
      badges: { is_featured: false, is_new: false, is_trending: false },
      ...(overrides.basic || {}),
    },
    url: '/courses/healthcare/medical-coding/professional-us-medical-coding-beginner-to-advanced',
    breadcrumbs: [],
    media: { thumbnail_url: null, banner_url: null, gallery_images: [] },
    instructor: null,
    pricing: {
      price: 15000,
      offer_price: 9999,
      currency: 'INR',
      is_free: false,
      refund_days: 0,
      ...(overrides.pricing || {}),
    },
    benefits: {
      certificate_enabled: true,
      placement_assistance: true,
      internship_support: false,
      mock_interviews: false,
      resume_support: false,
      project_count: 0,
      ...(overrides.benefits || {}),
    },
    enrollment: {
      lifetime_access: true,
      access_duration_days: 0,
      ...(overrides.enrollment || {}),
    },
    demo: { demo_enabled: true, demo_request_enabled: true },
    stats: {
      total_views: 0,
      enrollment_count: 0,
      demo_request_count: 0,
      wishlist_count: 0,
      ...(overrides.stats || {}),
    },
    learning: { what_you_will_learn: [], tools_covered: [], prerequisites: [] },
    batches: [],
    curriculum: [],
    social_proof: {
      faqs: [],
      testimonials: [],
      reviews_summary: { average_rating: 0, review_count: 0 },
    },
    user_state: { is_wishlisted: false, is_enrolled: false, has_demo_request: false },
  };
}

describe('Course Duration (Hours & Days) & Cohort Inclusions Card Regression Suite', () => {
  it('1. Displays hours and days together cleanly and omits standalone extra zero when project_count = 0', async () => {
    const { CourseDetailView, cleanup } = await loadCourseDetailViewWithStubs();
    try {
      const html = renderToStaticMarkup(
        React.createElement(CourseDetailView, {
          course: makeCoursePayload({
            basic: { duration_hours: 120, duration_days: 30, total_modules: 6, total_lessons: 25 },
            benefits: { certificate_enabled: true, placement_assistance: true, project_count: 0 },
          }),
        })
      );

      assert.match(html, /120 Hours · 30 Days Curriculum/);
      assert.match(html, /120 hours structured curriculum/);
      assert.match(html, /25 lessons &amp; guided modules/);
      assert.match(html, /30 days course duration/);
      assert.doesNotMatch(html, /\b0 Hours Curriculum/);
      assert.doesNotMatch(html, /\b0 hours structured curriculum/);
      assert.doesNotMatch(html, /\b0 lessons &amp; guided modules/);

      const cohortCardSlice = html.slice(
        html.indexOf('This cohort includes:'),
        html.indexOf('This cohort includes:') + 1600
      );
      assert.doesNotMatch(cohortCardSlice, />0</, 'Must never render a standalone zero in This cohort includes');
      assert.doesNotMatch(cohortCardSlice, /0<!--\s*-->\s*$/);
    } finally {
      await cleanup();
    }
  });

  it('2. Supports Hours-only, Days-only, Missing duration, and Singular/Plural formatting without calculating one from the other', async () => {
    const { CourseDetailView, cleanup } = await loadCourseDetailViewWithStubs();
    try {
      // Hours-only (40 hrs, null days, 0 lessons)
      const hoursOnlyHtml = renderToStaticMarkup(
        React.createElement(CourseDetailView, {
          course: makeCoursePayload({
            basic: { duration_hours: 40, duration_days: null, total_modules: 0, total_lessons: 0 },
          }),
        })
      );
      assert.match(hoursOnlyHtml, /40 Hours Curriculum/);
      assert.match(hoursOnlyHtml, /40 hours structured curriculum/);
      assert.doesNotMatch(hoursOnlyHtml, /course duration/);
      assert.doesNotMatch(hoursOnlyHtml, /0 lessons/);

      // Days-only (0 hrs, 10 days, 0 lessons)
      const daysOnlyHtml = renderToStaticMarkup(
        React.createElement(CourseDetailView, {
          course: makeCoursePayload({
            basic: { duration_hours: 0, duration_days: 10, total_modules: 0, total_lessons: 0 },
          }),
        })
      );
      assert.match(daysOnlyHtml, /10 Days Curriculum/);
      assert.match(daysOnlyHtml, /10 days course duration/);
      assert.doesNotMatch(daysOnlyHtml, /0 Hours/);
      assert.doesNotMatch(daysOnlyHtml, /structured curriculum/);

      // Singular (1 Hour, 1 Day, 1 Lesson)
      const singularHtml = renderToStaticMarkup(
        React.createElement(CourseDetailView, {
          course: makeCoursePayload({
            basic: { duration_hours: 1, duration_days: 1, total_modules: 1, total_lessons: 1 },
          }),
        })
      );
      assert.match(singularHtml, /1 Hour · 1 Day Curriculum/);
      assert.match(singularHtml, /1 hour structured curriculum/);
      assert.match(singularHtml, /1 lesson &amp; guided modules/);
      assert.match(singularHtml, /1 day course duration/);

      // Missing duration (0 hrs, null days, 0 lessons, 0 projects)
      const emptyHtml = renderToStaticMarkup(
        React.createElement(CourseDetailView, {
          course: makeCoursePayload({
            basic: { duration_hours: 0, duration_days: null, total_modules: 0, total_lessons: 0 },
            benefits: { certificate_enabled: true, project_count: 0 },
          }),
        })
      );
      assert.doesNotMatch(emptyHtml, /0 Hours/);
      assert.doesNotMatch(emptyHtml, /0 Days/);
      assert.doesNotMatch(emptyHtml, /structured curriculum/);
      assert.doesNotMatch(emptyHtml, /course duration/);
      const emptyCohortSlice = emptyHtml.slice(
        emptyHtml.indexOf('This cohort includes:'),
        emptyHtml.indexOf('This cohort includes:') + 1200
      );
      assert.doesNotMatch(emptyCohortSlice, />0</);
    } finally {
      await cleanup();
    }
  });

  it('3. Normalizer preserves duration_hours and duration_days independently across course cards', async () => {
    const { normalizeCourseCard, cleanup } = await loadCourseDetailViewWithStubs();
    try {
      const cardBoth = normalizeCourseCard({
        id: 10,
        course_name: 'Course Both',
        slug: 'course-both',
        duration_hours: 60,
        duration_days: 15,
        total_lessons: 18,
      });
      assert.equal(cardBoth.duration_hours, 60);
      assert.equal(cardBoth.duration_days, 15);
      assert.equal(cardBoth.total_lessons, 18);

      const cardDaysOnly = normalizeCourseCard({
        id: 11,
        course_name: 'Days Only',
        slug: 'days-only',
        duration_hours: 0,
        duration_days: 10,
        total_lessons: 0,
      });
      assert.equal(cardDaysOnly.duration_hours, 0);
      assert.equal(cardDaysOnly.duration_days, 10);

      const cardMissing = normalizeCourseCard({
        id: 12,
        course_name: 'Missing Duration',
        slug: 'missing-duration',
        duration_hours: null,
        duration_days: null,
      });
      assert.equal(cardMissing.duration_hours, 0);
      assert.equal(cardMissing.duration_days, null);
    } finally {
      await cleanup();
    }
  });
});
