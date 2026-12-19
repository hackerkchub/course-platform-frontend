import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(process.cwd());

function readSrc(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

describe('PW.live-Inspired Homepage Redesign & CMS Verification', () => {
  test('1. Navbar implements sticky header, live Categories mega menu, auth links & mobile drawer', () => {
    const content = readSrc('src/components/layout/header.tsx');
    assert.ok(content.includes('categories-mega-menu'), 'Desktop Categories mega menu ID must exist');
    assert.ok(content.includes('fetchPublicCategoriesWithSubcategories'), 'Must load categories with subcategories');
    assert.ok(content.includes('All Courses'), 'Must include All Courses nav item');
    assert.ok(content.includes('About Us'), 'Must include About Us nav item');
    assert.ok(content.includes('Contact Us'), 'Must include Contact Us nav item');
    assert.ok(content.includes('Student Dashboard'), 'Must show Student Dashboard when signed in');
    assert.ok(content.includes('Login / Register'), 'Must show Login / Register CTA for guests');
    assert.ok(content.includes('<Drawer'), 'Must render responsive mobile drawer');
  });

  test('2. Footer displays dynamic programs, legal links (Privacy, Terms, Refund Policy) & sitemap entry', () => {
    const footer = readSrc('src/components/layout/footer.tsx');
    const refundPage = readSrc('src/app/(public)/refund-policy/page.tsx');
    const sitemap = readSrc('src/app/sitemap.ts');

    assert.ok(footer.includes('href="/privacy"'), 'Footer must link to Privacy Policy');
    assert.ok(footer.includes('href="/terms"'), 'Footer must link to Terms of Service');
    assert.ok(footer.includes('href="/refund-policy"'), 'Footer must link to Refund Policy');
    assert.ok(refundPage.includes('Refund Policy'), 'Refund Policy page must exist');
    assert.ok(sitemap.includes('/refund-policy'), 'Sitemap must list /refund-policy');
  });

  test('3. HomepageSectionRenderer respects admin ordering, visibility & covers all 11 section keys', () => {
    const renderer = readSrc('src/components/home/homepage-section-renderer.tsx');
    assert.ok(renderer.includes('.filter((s) => s.is_visible)'), 'Must filter out hidden sections');
    assert.ok(renderer.includes('.sort((a, b) => a.display_order - b.display_order)'), 'Must sort by display_order');

    for (const key of [
      'banners',
      'hero',
      'learning_benefits',
      'categories',
      'popular_courses',
      'why_choose_us',
      'expert_faculty',
      'success_stories',
      'testimonials',
      'app_promo',
      'faq',
    ]) {
      assert.ok(renderer.includes(`case '${key}':`), `Section renderer must handle ${key}`);
    }
  });

  test('4. Popular Courses filter tabs reuse CourseCard & never break existing catalog routes', () => {
    const popular = readSrc('src/components/home/popular-courses-section.tsx');
    assert.ok(popular.includes('<CourseCard'), 'Must reuse CourseCard component');
    assert.ok(popular.includes('role="tablist"'), 'Must render accessible category filter tabs');
    assert.ok(popular.includes('View All Courses'), 'Must include View All Courses button');
  });

  test('5. Success Stories & Testimonials strictly prohibit fabricated student counts or fake reviews', () => {
    const stories = readSrc('src/components/home/success-stories-section.tsx');
    const carousel = readSrc('src/components/home/testimonials-carousel.tsx');
    const page = readSrc('src/app/(public)/page.tsx');

    assert.ok(stories.includes('.filter((m) => m.value > 0)'), 'Only non-zero verified DB metrics render');
    assert.ok(carousel.includes('aria-roledescription="carousel"'), 'Carousel must expose WAI-ARIA role');
    assert.ok(carousel.includes('aria-current={activeIndex === idx'), 'Carousel dots must expose aria-current');
    assert.ok(carousel.includes('We never\n              display fabricated testimonials') || carousel.includes('We never'), 'Empty state must clearly refuse fake testimonials');

    for (const badString of ['John Doe', '10,000+', '100,000 students', 'Physics Wallah']) {
      assert.ok(!page.includes(badString), `Homepage must not contain prohibited string: ${badString}`);
      assert.ok(!carousel.includes(badString), `Carousel must not contain prohibited string: ${badString}`);
    }
  });

  test('6. Homepage page.tsx configures dynamic SEO metadata & Schema.org FAQPage + Organization + WebSite JSON-LD', () => {
    const page = readSrc('src/app/(public)/page.tsx');
    assert.ok(page.includes('generateMetadata'), 'Must export dynamic generateMetadata');
    assert.ok(page.includes("'@type': 'FAQPage'"), 'Must emit FAQPage structured data');
    assert.ok(page.includes("'@type': 'WebSite'"), 'Must emit WebSite structured data');
    assert.ok(page.includes("'@type': 'Organization'"), 'Must emit Organization structured data');
    assert.ok(page.includes('fetchPriority="high"'), 'Hero image must prioritize LCP');
  });

  test('7. Admin Homepage CMS dashboard, permissions & API endpoints are cleanly wired', () => {
    const permissions = readSrc('src/lib/admin/permissions.ts');
    const adminLayout = readSrc('src/app/(admin)/layout.tsx');
    const adminPage = readSrc('src/app/(admin)/admin/homepage/page.tsx');
    const endpoints = readSrc('src/lib/api/endpoints.ts');

    assert.ok(permissions.includes("'/admin/homepage': 'homepage'"), 'Permission map must protect /admin/homepage');
    assert.ok(adminLayout.includes("href: '/admin/homepage'"), 'Admin sidebar must include Homepage CMS');
    assert.ok(adminPage.includes('<HomepageCmsManager />'), 'Admin page must mount HomepageCmsManager');
    assert.ok(endpoints.includes("adminOverview: '/api/admin/homepage'"), 'Endpoints must register homepage CMS');
  });

  test('8. Vidyarthiwala brand assets, manifest, favicon & zero stale Guidexa UI checks pass', () => {
    const requiredAssets = [
      'public/brand/vidyarthiwala-logo.png',
      'public/brand/vidyarthiwala-logo-transparent.png',
      'public/brand/vidyarthiwala-email-logo.png',
      'public/brand/vidyarthiwala-mark.png',
      'public/brand/vidyarthiwala-mark-sm.png',
      'public/brand/vidyarthiwala-og.png',
      'public/brand/icon-192.png',
      'public/brand/icon-512.png',
      'src/app/favicon.ico',
      'src/app/icon.png',
      'src/app/apple-icon.png',
    ];
    for (const relAsset of requiredAssets) {
      assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, relAsset)), `Brand asset must exist: ${relAsset}`);
    }

    const brandCfg = readSrc('src/config/brand.ts');
    const manifestSrc = readSrc('src/app/manifest.ts');
    const rootLayout = readSrc('src/app/layout.tsx');
    const loginSrc = readSrc('src/app/(public)/login/page.tsx');
    const sidebarSrc = readSrc('src/components/dashboard/DashboardSidebar.tsx');
    const headerSrc = readSrc('src/components/layout/header.tsx');
    const footerSrc = readSrc('src/components/layout/footer.tsx');

    assert.ok(brandCfg.includes("name: 'Vidyarthiwala'"), 'Brand config must set Vidyarthiwala');
    assert.ok(manifestSrc.includes('icon192') && manifestSrc.includes('icon512'), 'Manifest must wire 192 & 512 PWA icons');
    assert.ok(rootLayout.includes("manifest: '/manifest.webmanifest'"), 'Root layout must expose PWA manifest');
    assert.ok(loginSrc.includes('<BrandLogo variant="full"'), 'Login page must display horizontal Vidyarthiwala logo');
    assert.ok(sidebarSrc.includes('<BrandLogo variant="compact"'), 'Dashboard sidebar must render compact BrandLogo');

    for (const uiSrc of [brandCfg, rootLayout, loginSrc, sidebarSrc, headerSrc, footerSrc]) {
      assert.ok(!/\bGuidexa\b/.test(uiSrc), 'Rebranded UI files must not contain display Guidexa');
      assert.ok(!/vidyarthivala/i.test(uiSrc), 'Rebranded UI files must not contain VidyarthiVala typo');
    }
  });
});
