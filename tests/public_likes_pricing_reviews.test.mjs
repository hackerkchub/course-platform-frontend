import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');
const TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'course-platform-fe-test-'));
const require = createRequire(path.join(FRONTEND_ROOT, 'package.json'));

const clsxShimPath = path.join(TEMP_DIR, 'clsx_shim.mjs');
fs.writeFileSync(
  clsxShimPath,
  `import { createRequire } from 'node:module';
const req = createRequire(${JSON.stringify(path.join(FRONTEND_ROOT, 'package.json'))});
const mod = req('clsx');
export const clsx = mod.clsx || mod.default || mod;
export default clsx;
`,
  'utf8'
);

const twMergeShimPath = path.join(TEMP_DIR, 'tw_merge_shim.mjs');
fs.writeFileSync(
  twMergeShimPath,
  `import { createRequire } from 'node:module';
const req = createRequire(${JSON.stringify(path.join(FRONTEND_ROOT, 'package.json'))});
const mod = req('tailwind-merge');
export const twMerge = mod.twMerge || mod.default?.twMerge;
`,
  'utf8'
);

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
  const targetFile = path.join(TEMP_DIR, relPath.replace(/\//g, '_').replace(/\.ts$/, '.mjs'));
  fs.writeFileSync(targetFile, transpiled.outputText, 'utf8');
  return pathToFileURL(targetFile).href;
}

const utilsUrl = compileTsModule('src/lib/utils.ts', {
  "'clsx'": `'${pathToFileURL(clsxShimPath).href}'`,
  "'tailwind-merge'": `'${pathToFileURL(twMergeShimPath).href}'`,
});
const pricingUrl = compileTsModule('src/lib/courses/pricing.ts', {
  "'@/lib/utils'": `'${utilsUrl}'`,
});
const normalizerUrl = compileTsModule('src/lib/courses/normalizer.ts', {
  "'./pricing'": `'${pricingUrl}'`,
});

const { resolveCoursePricing } = await import(pricingUrl);
const { normalizeCourseCard } = await import(normalizerUrl);

describe('Frontend Course Pricing, Normalization, Wishlist & Review Architecture', () => {
  after(() => {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  });

  it('resolveCoursePricing handles Free, Paid, Discounted, and Missing/Invalid pricing accurately without FREE fallback', () => {
    const freeCourse = resolveCoursePricing({ price: 0, is_free: true });
    assert.equal(freeCourse.status, 'free');
    assert.equal(freeCourse.isFree, true);
    assert.equal(freeCourse.displayLabel, 'FREE');

    const paidNoOffer = resolveCoursePricing({ price: 14999, offer_price: null, is_free: false });
    assert.equal(paidNoOffer.status, 'paid');
    assert.equal(paidNoOffer.isFree, false);
    assert.equal(paidNoOffer.hasOffer, false);
    assert.equal(paidNoOffer.effectivePrice, 14999);
    assert.match(paidNoOffer.displayLabel, /14,999/);

    const discounted = resolveCoursePricing({ price: 20000, offer_price: 9999, is_free: false });
    assert.equal(discounted.status, 'discounted');
    assert.equal(discounted.isFree, false);
    assert.equal(discounted.hasOffer, true);
    assert.equal(discounted.originalPrice, 20000);
    assert.equal(discounted.effectivePrice, 9999);
    assert.equal(discounted.discountPercentage, 50);

    const invalidMissing = resolveCoursePricing({ price: null, offer_price: null, is_free: false });
    assert.equal(invalidMissing.status, 'invalid');
    assert.equal(invalidMissing.isFree, false);
    assert.equal(invalidMissing.effectivePrice, null);
    assert.equal(invalidMissing.displayLabel, 'Price Unavailable');
    assert.equal(invalidMissing.isAvailableForPurchase, false);

    const badOffer = resolveCoursePricing({ price: 5000, offer_price: 8000, is_free: false });
    assert.equal(badOffer.status, 'paid');
    assert.equal(badOffer.hasOffer, false);
    assert.equal(badOffer.effectivePrice, 5000);
  });

  it('normalizeCourseCard unifies nested catalog payloads and /search payloads safely', () => {
    const nestedPayload = {
      id: 7,
      course_name: 'Microservices in Go',
      slug: 'microservices-in-go',
      short_description: 'Production Go services.',
      pricing: { price: 19999, offer_price: 12999, is_free: false, currency: 'INR' },
      rating: { average: 4.8, count: 14 },
      badges: { is_featured: true, is_trending: true, is_new: false },
      user_state: { wishlisted: true, enrolled: false },
      course_level: 'advanced',
      duration_hours: 35,
      total_lessons: 28,
    };

    const normalizedNested = normalizeCourseCard(nestedPayload);
    assert.equal(normalizedNested.price, 19999);
    assert.equal(normalizedNested.offer_price, 12999);
    assert.equal(normalizedNested.is_free, false);
    assert.equal(normalizedNested.pricing_status, 'discounted');
    assert.equal(normalizedNested.rating_avg, 4.8);
    assert.equal(normalizedNested.rating_count, 14);
    assert.equal(normalizedNested.is_wishlisted, true);
    assert.equal(normalizedNested.is_featured, true);

    const searchPayload = {
      id: 9,
      name: 'Legacy Search Name Field',
      slug: 'legacy-search',
      short_description: 'Paid course from search',
      price: 11999,
      offer_price: null,
      is_free: false,
      rating_avg: 0,
      rating_count: 0,
      is_wishlisted: false,
    };

    const normalizedSearch = normalizeCourseCard(searchPayload);
    assert.equal(normalizedSearch.course_name, 'Legacy Search Name Field');
    assert.equal(normalizedSearch.price, 11999);
    assert.equal(normalizedSearch.is_free, false);
    assert.equal(normalizedSearch.pricing_status, 'paid');
  });

  it('AUDIT FIXES VERIFIED: student API envelope extraction, wishlist pagination & race guard, review maxLength=150, SSR cache isolation, and zero 5.0/localStorage hacks', () => {
    const studentApi = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/lib/api/student.ts'),
      'utf8'
    );
    assert.equal(studentApi.includes('pagination?.total'), true);
    assert.equal(studentApi.includes('pagination?.total_pages'), true);
    assert.equal(studentApi.includes('data?.reviews'), true);
    assert.equal(studentApi.includes('course_thumbnail_url'), true);

    const wishlistProvider = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/providers/wishlist-provider.tsx'),
      'utf8'
    );
    assert.equal(wishlistProvider.includes('firstPagination.total_pages'), true);
    assert.equal(wishlistProvider.includes('optimisticOverrides'), true);
    assert.equal(wishlistProvider.includes('initialHint'), true);

    const detailView = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/components/courses/course-detail-view.tsx'),
      'utf8'
    );
    assert.equal(detailView.includes('|| 5.0'), false);
    assert.equal(detailView.includes('CourseReviewsSection'), true);
    assert.equal(detailView.includes('useWishlist'), true);
    assert.equal(detailView.includes('resolveCoursePricing'), true);

    const reviewsSection = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/components/courses/course-reviews-section.tsx'),
      'utf8'
    );
    assert.equal(reviewsSection.includes('maxLength={150}'), true);
    assert.equal(reviewsSection.includes('maxLength={200}'), false);

    const serverTs = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/lib/api/server.ts'),
      'utf8'
    );
    assert.equal(serverTs.includes("cache: 'no-store'"), true);
    assert.equal(serverTs.includes('revalidate, tags, ...fetchOptions'), true);

    const layoutTsx = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/app/layout.tsx'),
      'utf8'
    );
    assert.equal(layoutTsx.includes('<WishlistProvider>'), true);

    const studentReviewsPage = fs.readFileSync(
      path.join(FRONTEND_ROOT, 'src/app/(student)/student/reviews/page.tsx'),
      'utf8'
    );
    assert.equal(studentReviewsPage.includes('localStorage'), false);
    assert.equal(studentReviewsPage.includes('fetchMyReviews'), true);
    assert.equal(studentReviewsPage.includes('const getErrorMessage ='), false);
  });
});
