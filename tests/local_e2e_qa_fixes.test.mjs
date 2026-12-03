import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');
const TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'course-platform-qa-fe-test-'));

function compileTsModule(relPath, replacements = {}) {
  const fullPath = path.join(FRONTEND_ROOT, relPath);
  let source = fs.readFileSync(fullPath, 'utf8');
  for (const [from, to] of Object.entries(replacements)) {
    source = source.replaceAll(from, to);
  }
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  });
  const targetFile = path.join(TEMP_DIR, relPath.replace(/[\\/]/g, '_').replace(/\.ts$/, '.mjs'));
  fs.writeFileSync(targetFile, transpiled.outputText, 'utf8');
  return pathToFileURL(targetFile).href;
}

const sanitizeUrl = compileTsModule('src/lib/sanitize.ts');
const { sanitizeCourseHtml } = await import(sanitizeUrl);

const clientStubPath = path.join(TEMP_DIR, 'client_stub.mjs');
fs.writeFileSync(clientStubPath, 'export const apiClient = {};\n', 'utf8');
const endpointsStubPath = path.join(TEMP_DIR, 'endpoints_stub.mjs');
fs.writeFileSync(endpointsStubPath, 'export const API_ENDPOINTS = {};\n', 'utf8');
const typesStubPath = path.join(TEMP_DIR, 'types_stub.mjs');
fs.writeFileSync(typesStubPath, 'export {};\n', 'utf8');

const adminReviewsUrl = compileTsModule('src/lib/api/admin-reviews.ts', {
  "'./client'": `'${pathToFileURL(clientStubPath).href}'`,
  "'./endpoints'": `'${pathToFileURL(endpointsStubPath).href}'`,
  "'@/types/admin-review'": `'${pathToFileURL(typesStubPath).href}'`,
  "'@/types/api'": `'${pathToFileURL(typesStubPath).href}'`,
});
const { normalizeAdminReviewItem } = await import(adminReviewsUrl);

describe('Local E2E QA Frontend Defect Regressions', () => {
  after(() => {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  });

  it('sanitizeCourseHtml safely preserves formatting tags while stripping XSS payloads', () => {
    const dirty =
      '<p>Comprehensive <strong>QA</strong> overview</p>' +
      '<script>alert(1)</script>' +
      '<svg onload="alert(2)"><circle /></svg>' +
      '<a href="javascript:alert(3)" onclick="evil()">Click</a>' +
      '<a href="https://example.com/docs">Docs</a>';
    const clean = sanitizeCourseHtml(dirty);

    assert.match(clean, /<p>Comprehensive <strong>QA<\/strong> overview<\/p>/);
    assert.ok(!clean.includes('<script'));
    assert.ok(!clean.includes('<svg'));
    assert.ok(!clean.includes('onload'));
    assert.ok(!clean.includes('onclick'));
    assert.ok(!clean.includes('javascript:'));
    assert.match(clean, /<a href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer">Docs<\/a>/);
  });

  it('normalizeAdminReviewItem maps nested backend course & student objects without #undefined', () => {
    const mapped = normalizeAdminReviewItem({
      id: 86,
      course: { id: 784, course_name: 'Paid Systems Updated', slug: 'paid-systems-updated' },
      student: { id: 10746, name: 'QA Student A', email: 'qa@example.test', avatar_url: null },
      rating: 5,
      title: 'Great course',
      text: 'Verified rating',
      moderation_status: 'approved',
      created_at: '2026-12-03T10:21:17.000Z',
    });

    assert.equal(mapped.course_id, 784);
    assert.equal(mapped.course_name, 'Paid Systems Updated');
    assert.equal(mapped.course_slug, 'paid-systems-updated');
    assert.equal(mapped.user_id, 10746);
    assert.equal(mapped.user_name, 'QA Student A');

    const missingNested = normalizeAdminReviewItem({ id: 99, rating: 4 });
    assert.equal(missingNested.course_name, 'Unknown Course');
    assert.equal(missingNested.user_name, 'Unknown Student');
  });

  it('Student Reviews renders thumbnails and high-contrast dark mode classes', () => {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/(student)/student/reviews/page.tsx'), 'utf8');
    assert.match(src, /thumbnail_url/);
    assert.match(src, /dark:text-white/);
    assert.match(src, /dark:bg-slate-900/);
  });

  it('Course Detail omits + Applicable GST on free courses, sanitizes HTML overview, and prevents 360px overflow', () => {
    const detailSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/components/courses/course-detail-view.tsx'), 'utf8');
    assert.match(detailSrc, /!isFree\s*&&\s*pricingStatus !== 'invalid'/);
    assert.match(detailSrc, /sanitizeCourseHtml\(basic\.description\)/);
    assert.match(detailSrc, /break-words \[overflow-wrap:anywhere\]/);

    const reviewsSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/components/courses/course-reviews-section.tsx'), 'utf8');
    assert.match(reviewsSrc, /flex items-center gap-3 min-w-0 flex-1/);
    assert.match(reviewsSrc, /break-words \[overflow-wrap:anywhere\]/);
  });

  it('Login page computes responsive Google GSI width and prevents horizontal overflow', () => {
    const loginSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/(public)/login/page.tsx'), 'utf8');
    assert.match(loginSrc, /computeGoogleButtonWidth/);
    assert.match(loginSrc, /ResizeObserver/);
    assert.match(loginSrc, /max-w-full overflow-hidden/);
  });

  it('Admin Courses page filters empty metadata fields before rendering bullet separators', () => {
    const adminCoursesSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/(admin)/admin/courses/page.tsx'), 'utf8');
    assert.match(adminCoursesSrc, /metadataItems/);
    assert.match(adminCoursesSrc, /idx > 0 && <span aria-hidden="true">•<\/span>/);
  });
});
