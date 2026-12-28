import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

describe('Vidyarthiwala Header Blog, Hidden Pricing & SEO Audit Verification', () => {
  it('1. Header includes Blog navigation in both desktop and mobile navigation', () => {
    const header = readFrontend('src/components/layout/header.tsx');
    const desktopBlockMatch = header.match(/const desktopNavLinks = \[[\s\S]*?\];/);
    const mobileBlockMatch = header.match(/const mobileNavLinks = \[[\s\S]*?\];/);

    assert.ok(desktopBlockMatch, 'desktopNavLinks must exist');
    assert.ok(mobileBlockMatch, 'mobileNavLinks must exist');
    assert.ok(
      desktopBlockMatch[0].includes("{ href: '/blog', label: 'Blog' }"),
      'Desktop header navigation must include Blog linking to /blog'
    );
    assert.ok(
      mobileBlockMatch[0].includes("href: '/blog'") && mobileBlockMatch[0].includes("label: 'Blog'"),
      'Mobile header navigation must include Blog linking to /blog'
    );
  });

  it('2. Public and student-facing course discovery UI hides all prices, discounts, and Free/Paid badges', () => {
    const courseCard = readFrontend('src/components/courses/course-card.tsx');
    const courseDetail = readFrontend('src/components/courses/course-detail-view.tsx');
    const freeEnrollBtn = readFrontend('src/components/courses/free-enroll-button.tsx');
    const wishlistPage = readFrontend('src/app/(student)/student/wishlist/page.tsx');
    const courseFilters = readFrontend('src/components/courses/course-filters.tsx');
    const filterChips = readFrontend('src/components/courses/active-filter-chips.tsx');
    const mobileDrawer = readFrontend('src/components/courses/mobile-filter-drawer.tsx');
    const courseDetailPage = readFrontend('src/app/(public)/courses/[slug]/page.tsx');

    for (const [name, src] of [
      ['course-card.tsx', courseCard],
      ['course-detail-view.tsx', courseDetail],
      ['free-enroll-button.tsx', freeEnrollBtn],
      ['student/wishlist/page.tsx', wishlistPage],
    ]) {
      assert.equal(src.includes('formatCurrency('), false, `${name} must not call formatCurrency`);
      assert.equal(src.includes('₹'), false, `${name} must not contain currency symbol`);
      assert.equal(src.includes('Price Unavailable'), false, `${name} must not render Price Unavailable`);
      assert.equal(src.includes('% OFF'), false, `${name} must not render % OFF discount badges`);
    }

    assert.equal(courseDetail.includes('100% Free Access'), false, 'Course detail must not show 100% Free Access');
    assert.equal(courseDetail.includes('Contact Admissions for Pricing'), false, 'Course detail must not ask about pricing');
    assert.equal(courseDetail.includes('>Tuition<'), false, 'Mobile floating bar must not render Tuition label');
    assert.equal(freeEnrollBtn.includes('Enroll For Free'), false, 'FreeEnrollButton must not expose Free label');
    assert.ok(freeEnrollBtn.includes('Enroll Now'), 'FreeEnrollButton should show Enroll Now');
    assert.equal(wishlistPage.includes('Free Course'), false, 'Wishlist must not show Free Course badge');
    assert.equal(wishlistPage.includes('Enroll Free'), false, 'Wishlist must not show Enroll Free button');

    assert.equal(courseFilters.includes('Tuition & Fee'), false, 'CourseFilters must not render Tuition & Fee filter');
    assert.equal(courseFilters.includes('price_asc'), false, 'CourseFilters must not render price_asc sort');
    assert.equal(courseFilters.includes('price_desc'), false, 'CourseFilters must not render price_desc sort');
    assert.equal(filterChips.includes('Tuition:'), false, 'ActiveFilterChips must not render Tuition chip');
    assert.equal(mobileDrawer.includes("searchParams.get('price')"), false, 'MobileFilterDrawer must not count price param');

    assert.equal(courseDetailPage.includes("'@type': 'Offer'"), false, 'Course JSON-LD must not emit Offer pricing');
    assert.equal(courseDetailPage.includes('priceCurrency'), false, 'Course JSON-LD must not emit priceCurrency');
  });

  it('3. Admin pricing management & pricing core helpers remain preserved', () => {
    const adminCourses = readFrontend('src/app/(admin)/admin/courses/page.tsx');
    const adminNewCourse = readFrontend('src/app/(admin)/admin/courses/new/page.tsx');
    const pricingHelper = readFrontend('src/lib/courses/pricing.ts');

    assert.ok(adminCourses.includes('course.price.toLocaleString'), 'Admin courses table pricing preserved');
    assert.ok(adminNewCourse.includes('Regular Price'), 'Admin course pricing wizard preserved');
    assert.ok(pricingHelper.includes('export function resolveCoursePricing'), 'Core pricing utility preserved');
  });

  it('4. Technical SEO fixes (/categories directory, canonicals, noindex on auth/search, sitemap, robots, llms.txt)', () => {
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'src/app/(public)/categories/page.tsx')), '/categories page must exist');
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'src/app/(public)/login/layout.tsx')), '/login layout must exist');
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'public/llms.txt')), 'public/llms.txt must exist');

    const catSlug = readFrontend('src/app/(public)/categories/[slug]/page.tsx');
    const subSlug = readFrontend('src/app/(public)/categories/[slug]/[subSlug]/page.tsx');
    const instructorsPage = readFrontend('src/app/(public)/instructors/page.tsx');
    const instructorDetail = readFrontend('src/app/(public)/instructors/[id]/page.tsx');
    const searchPage = readFrontend('src/app/(public)/search/page.tsx');
    const loginLayout = readFrontend('src/app/(public)/login/layout.tsx');
    const unauthorizedPage = readFrontend('src/app/unauthorized/page.tsx');
    const sitemap = readFrontend('src/app/sitemap.ts');
    const robots = readFrontend('src/app/robots.ts');

    assert.ok(catSlug.includes('alternates: { canonical }') && catSlug.includes('BreadcrumbList'), 'Category page must emit canonical & BreadcrumbList');
    assert.ok(subSlug.includes('alternates: { canonical }') && subSlug.includes('BreadcrumbList'), 'Subcategory page must emit canonical & BreadcrumbList');
    assert.ok(instructorsPage.includes('canonical:') && instructorsPage.includes('BreadcrumbList'), 'Instructors page must emit canonical & BreadcrumbList');
    assert.ok(instructorDetail.includes('BreadcrumbList'), 'Instructor detail page must emit BreadcrumbList');

    assert.ok(searchPage.includes('index: false'), 'Search page must set robots noindex');
    assert.ok(loginLayout.includes('index: false'), 'Login layout must set robots noindex');
    assert.ok(unauthorizedPage.includes('index: false'), 'Unauthorized page must set robots noindex');

    assert.ok(sitemap.includes('`${siteUrl}/categories`'), 'Sitemap must include /categories');
    assert.equal(sitemap.includes('`${siteUrl}/search`'), false, 'Sitemap must exclude /search');
    assert.equal(robots.includes("'/search'"), false, 'Robots must allow /search to be crawled so Googlebot sees noindex');
    assert.ok(robots.includes("'/admin/'"), 'Robots must disallow /admin/');
    assert.ok(robots.includes('OAI-SearchBot') && robots.includes('PerplexityBot'), 'Robots must configure AI search bots explicitly');
  });

  it('5. Blocker Fixes: Drawer uses createPortal, no double SEO title suffixes, FAQ/policy updated, headings fixed', () => {
    const drawer = readFrontend('src/components/ui/drawer.tsx');
    assert.ok(drawer.includes('createPortal('), 'Drawer must render via createPortal');
    assert.ok(drawer.includes('document.body'), 'Drawer portal must target document.body');

    const homePage = readFrontend('src/app/(public)/page.tsx');
    const blogPage = readFrontend('src/app/(public)/blog/page.tsx');
    const coursesPage = readFrontend('src/app/(public)/courses/page.tsx');
    const categoriesPage = readFrontend('src/app/(public)/categories/page.tsx');
    const siteUrlLib = readFrontend('src/lib/site-url.ts');

    assert.ok(homePage.includes('absolute: rawTitle'), 'Homepage must use absolute title to prevent duplicate brand suffix');
    assert.ok(siteUrlLib.includes('export function stripBrandTitleSuffix'), 'site-url.ts must export stripBrandTitleSuffix');
    assert.match(blogPage, /export async function generateMetadata/, 'Blog page must compute query-aware metadata dynamically');
    assert.ok(blogPage.includes('resolveBlogQuerySeo'), 'Blog metadata must rely on resolveBlogQuerySeo & root template');
    assert.match(coursesPage, /export async function generateMetadata/, 'Courses page must compute query-aware metadata dynamically');
    assert.ok(coursesPage.includes('resolveCoursesQuerySeo'), 'Courses metadata must rely on resolveCoursesQuerySeo & avoid double brand suffix');
    assert.match(categoriesPage, /export const metadata:\s*Metadata\s*=\s*\{\s*title:\s*'Course Categories & Curriculum Tracks'/, 'Categories metadata title must rely on root template');

    const faqs = readFrontend('src/data/faqs.ts');
    const refund = readFrontend('src/app/(public)/refund-policy/page.tsx');
    assert.equal(faqs.includes('"FREE" badge'), false, 'FAQs must not reference FREE badge');
    assert.equal(faqs.includes('Enroll for Free'), false, 'FAQs must not reference Enroll for Free');
    assert.equal(faqs.includes('pricing card on each course page'), false, 'FAQs must not reference pricing card');
    assert.equal(refund.includes('pricing details prior to enrollment'), false, 'Refund policy must not claim public pricing details');

    const whyChoose = readFrontend('src/app/(public)/why-choose-us/page.tsx');
    const loginPage = readFrontend('src/app/(public)/login/page.tsx');
    assert.ok(whyChoose.includes('<span>More Than Learning. </span>'), 'Why Choose Us H1 must keep explicit space after period');
    assert.ok(loginPage.includes('<h1 '), 'Login page must render a semantic <h1> heading');
  });
});
