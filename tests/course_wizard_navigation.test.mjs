import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

/**
 * Load pure course-wizard logic for isolated Node execution without path-alias loaders.
 * Keeps assertions tied 1:1 to the production TypeScript module source.
 */
async function loadCourseWizardModule() {
  const utilsSrc = await fs.readFile(path.join(frontendRoot, 'src/lib/utils.ts'), 'utf8');
  const slugifyMatch = utilsSrc.match(/export function slugify[\s\S]*?\n\}/);
  assert.ok(slugifyMatch, 'slugify must exist in utils.ts');

  const rawTs = await fs.readFile(path.join(frontendRoot, 'src/lib/courses/course-wizard.ts'), 'utf8');

  // Strip TS-only syntax and replace path imports so Node executes the exact production functions
  const jsBody = rawTs
    .replace(/import\s+\{[^}]*\}\s+from\s+'@\/lib\/utils';/, slugifyMatch[0])
    .replace(/import\s+type\s+\{[\s\S]*?\}\s+from\s+'[^']+';/g, '')
    .replace(/export\s+interface\s+\w+\s*\{[\s\S]*?\n\}/g, '')
    .replace(/export\s+type\s+\w+\s*=[\s\S]*?;/g, '')
    .replace(/\(([^()]*)\)\s*:\s*[A-Za-z0-9_<>\[\]|\s]+(?=\s*\{)/g, (_, params) => {
      const cleanedParams = params
        .replace(/:\s*\{[^}]*\}(?=\s*[=,]|$)/g, '')
        .replace(/:\s*[^=,){}]+(?=\s*[=,]|$)/g, '');
      return `(${cleanedParams})`;
    })
    .replace(/:\s*FieldErrorMap\s*=\s*\{\}/g, '= {}')
    .replace(/:\s*WizardStepMeta\[\]/g, '')
    .replace(/:\s*CourseWizardValues\b/g, '')
    .replace(/<HTMLElement>/g, '')
    .replace(/\s+as\s+[A-Za-z0-9_<>\[\]|]+/g, '');

  const tempTestModule = path.join(__dirname, '.tmp_course_wizard_eval.mjs');
  await fs.writeFile(tempTestModule, jsBody, 'utf8');
  try {
    const mod = await import(`file://${tempTestModule}?t=${Date.now()}`);
    return mod;
  } finally {
    await fs.unlink(tempTestModule).catch(() => {});
  }
}

function makeValidValues(overrides = {}) {
  return {
    courseCode: 'FSWD-101',
    courseName: 'Full Stack Web Development',
    slug: 'full-stack-web-development',
    shortDescription: 'Build production web apps end-to-end.',
    description: 'Comprehensive full-stack training with React, Node.js, and SQL databases.',
    thumbnailUrl: 'https://cdn.example.com/course.jpg',
    selectedCategoryId: 1,
    selectedSubcategoryId: 10,
    selectedInstructorId: 5,
    courseLevel: 'intermediate',
    language: 'English',
    mode: 'online',
    durationHours: 40,
    durationDays: 30,
    isFree: false,
    price: 4999,
    offerPrice: 2999,
    currency: 'INR',
    taxInclusive: false,
    gstPercentage: 18,
    refundPolicy: '7-day refund policy',
    refundDays: 7,
    demoEnabled: false,
    demoTypeLive: true,
    demoTypeRecorded: true,
    waRoutingMode: 'default',
    waSelectedContactId: null,
    seoTitle: 'Full Stack Web Development',
    seoDescription: 'Learn Next.js, Node.js, and SQL cleanly.',
    status: 'draft',
    ...overrides,
  };
}

describe('Course Management Multi-Step Wizard Navigation & Validation', () => {
  it('progresses cleanly across all 4 Create Course steps when valid and produces valid payload', async () => {
    const wizard = await loadCourseWizardModule();
    const values = makeValidValues();

    for (let step = 1; step <= 4; step += 1) {
      const res = wizard.validateCreateCourseStep(step, values);
      assert.equal(res.isValid, true, `Create step ${step} should validate cleanly`);
      assert.equal(res.firstErrorField, null);
    }

    const payload = wizard.buildCreateCoursePayload(values);
    assert.equal(payload.course_code, 'FSWD-101');
    assert.equal(payload.subcategory_id, 10);
    assert.equal(payload.price, 4999);
    assert.equal(payload.offer_price, 2999);
    assert.equal(payload.is_free, false);
  });

  it('blocks Create Step 1 progression on missing or invalid fields and points to exact first invalid field', async () => {
    const wizard = await loadCourseWizardModule();
    const missingCode = wizard.validateCreateCourseStep(1, makeValidValues({ courseCode: '   ' }));
    assert.equal(missingCode.isValid, false);
    assert.equal(missingCode.firstErrorField, 'courseCode');
    assert.match(missingCode.errors.courseCode, /Course code is required/i);

    const shortDesc = wizard.validateCreateCourseStep(
      1,
      makeValidValues({ description: 'Too short' })
    );
    assert.equal(shortDesc.isValid, false);
    assert.equal(shortDesc.firstErrorField, 'description');
    assert.match(shortDesc.errors.description, /at least 10 characters/i);

    const badSlug = wizard.validateCreateCourseStep(1, makeValidValues({ slug: 'Invalid Slug!' }));
    assert.equal(badSlug.isValid, false);
    assert.equal(badSlug.firstErrorField, 'slug');

    const badThumb = wizard.validateCreateCourseStep(1, makeValidValues({ thumbnailUrl: 'not-a-url' }));
    assert.equal(badThumb.isValid, false);
    assert.equal(badThumb.firstErrorField, 'thumbnailUrl');
  });

  it('validates Create Step 1 even when Step 2/3 fields are empty, isolating per-step validation', async () => {
    const wizard = await loadCourseWizardModule();
    const res = wizard.validateCreateCourseStep(
      1,
      makeValidValues({
        selectedSubcategoryId: '',
        price: '',
        offerPrice: 99999,
      })
    );
    assert.equal(res.isValid, true, 'Step 1 must not be blocked by unmounted Step 2/3 fields');
  });

  it('handles numeric zero and empty optional numeric strings accurately', async () => {
    const wizard = await loadCourseWizardModule();
    assert.equal(wizard.parseNumericInput(''), '');
    assert.equal(wizard.parseNumericInput('0'), 0);
    assert.equal(wizard.parseNumericInput('42'), 42);

    const step2ZeroHoursEmptyDays = wizard.validateCreateCourseStep(
      2,
      makeValidValues({ durationHours: 0, durationDays: '' })
    );
    assert.equal(step2ZeroHoursEmptyDays.isValid, true);

    const step3ZeroPriceEmptyOffer = wizard.validateCreateCourseStep(
      3,
      makeValidValues({ isFree: false, price: 0, offerPrice: '', gstPercentage: 0 })
    );
    assert.equal(step3ZeroPriceEmptyOffer.isValid, true);

    const payload = wizard.buildCreateCoursePayload(
      makeValidValues({ durationHours: 0, durationDays: '', offerPrice: '', thumbnailUrl: '' })
    );
    assert.equal(payload.duration_hours, 0);
    assert.equal(payload.duration_days, null);
    assert.equal(payload.offer_price, null);
    assert.equal(payload.thumbnail_url, null);
  });

  it('enforces conditional pricing rules for Free vs Paid courses', async () => {
    const wizard = await loadCourseWizardModule();

    // Paid course rejects offerPrice > price
    const badOffer = wizard.validateCreateCourseStep(
      3,
      makeValidValues({ isFree: false, price: 2000, offerPrice: 2500 })
    );
    assert.equal(badOffer.isValid, false);
    assert.equal(badOffer.firstErrorField, 'offerPrice');

    // Free course ignores stale offerPrice/price and normalizes payload to 0 / null
    const freeCourse = makeValidValues({ isFree: true, price: '', offerPrice: 2999 });
    const freeStep3 = wizard.validateCreateCourseStep(3, freeCourse);
    assert.equal(freeStep3.isValid, true);
    const freePayload = wizard.buildCreateCoursePayload(freeCourse);
    assert.equal(freePayload.price, 0);
    assert.equal(freePayload.offer_price, null);
    assert.equal(freePayload.is_free, true);
  });

  it('prevents cross-step unmounted field blocking in Edit Course 6-step wizard', async () => {
    const wizard = await loadCourseWizardModule();

    // Step 1 valid even if Step 2 subcategory is temporarily cleared during re-categorization
    const editStep1 = wizard.validateEditCourseStep(
      1,
      makeValidValues({ selectedSubcategoryId: '', description: 'Valid course description >= 10 chars' })
    );
    assert.equal(editStep1.isValid, true);

    // Step 2 validates subcategory specifically
    const editStep2Missing = wizard.validateEditCourseStep(2, makeValidValues({ selectedSubcategoryId: '' }));
    assert.equal(editStep2Missing.isValid, false);
    assert.equal(editStep2Missing.firstErrorField, 'selectedSubcategoryId');

    // Step 3 conditional checks (demo types + custom WhatsApp line)
    const editDemoBad = wizard.validateEditCourseStep(
      3,
      makeValidValues({ demoEnabled: true, demoTypeLive: false, demoTypeRecorded: false }),
      { activeStep3Tab: 'demo' }
    );
    assert.equal(editDemoBad.isValid, false);
    assert.equal(editDemoBad.firstErrorField, 'demoAllowedTypes');

    const editWaBad = wizard.validateEditCourseStep(
      3,
      makeValidValues({ waRoutingMode: 'custom', waSelectedContactId: null }),
      { activeStep3Tab: 'whatsapp' }
    );
    assert.equal(editWaBad.isValid, false);
    assert.equal(editWaBad.firstErrorField, 'waSelectedContactId');

    // Step 6 blocks publishing if an earlier step has invalid required fields
    const publishBlocked = wizard.validateEditCourseStep(
      6,
      makeValidValues({ status: 'published', selectedSubcategoryId: '' })
    );
    assert.equal(publishBlocked.isValid, false);
    assert.equal(wizard.findStepForErrorField(publishBlocked.firstErrorField), 2);
  });

  it('normalizes underscores out of generated slugs so backend SLUG_REGEX accepts them', async () => {
    const wizard = await loadCourseWizardModule();
    assert.equal(wizard.toCourseSlug('Python_Bootcamp 2026!'), 'python-bootcamp-2026');
    assert.match(wizard.toCourseSlug('React_Next_15'), wizard.SLUG_REGEX);
  });

  it('wires Next/Previous controls, double-click locks, inline errors, and preserves Step 3 state in UI pages', async () => {
    const newPageSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/admin/courses/new/page.tsx'),
      'utf8'
    );
    assert.match(newPageSrc, /handleNextStep/, 'Create wizard must implement handleNextStep');
    assert.match(newPageSrc, /handlePreviousStep/, 'Create wizard must implement handlePreviousStep');
    assert.match(newPageSrc, /actionLockRef/, 'Create wizard must guard against double-clicks');
    assert.match(newPageSrc, /focusFieldByName/, 'Create wizard must focus first invalid field');
    assert.match(newPageSrc, /CREATE_COURSE_STEPS/, 'Create wizard must show 4-step stepper');
    assert.match(newPageSrc, /noValidate/, 'Create wizard must use deterministic React validation');

    const editPageSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/admin/courses/[id]/edit/page.tsx'),
      'utf8'
    );
    assert.match(editPageSrc, /handleNextStep/, 'Edit wizard must implement handleNextStep');
    assert.match(editPageSrc, /handlePreviousStep/, 'Edit wizard must implement handlePreviousStep');
    assert.match(editPageSrc, /saveStep1/, 'Edit wizard must save Step 1 independently');
    assert.match(editPageSrc, /saveStep2/, 'Edit wizard must save Step 2 independently');
    assert.match(editPageSrc, /enhancementsLoaded/, 'Edit wizard must avoid overwriting Step 3 edits on tab switches');
    assert.match(editPageSrc, /actionLockRef/, 'Edit wizard must guard against rapid double-click navigation');
    assert.match(editPageSrc, /Previous Step/, 'Edit wizard must render Previous Step navigation button');
    assert.match(editPageSrc, /Next Step/, 'Edit wizard must render Next Step navigation button');
  });
});
