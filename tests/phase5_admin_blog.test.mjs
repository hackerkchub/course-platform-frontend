/**
 * Guidexa Course Platform — Phase 5: Admin Editorial Review & Publishing Dashboard Test Suite
 *
 * Validates:
 * 1. Admin Navigation & Layout Integration (/admin/blogs, Newspaper icon)
 * 2. API Endpoints Registry & Typed Client SDK
 * 3. Type Definitions & Extended Contracts (Review payloads, taxonomies, featured flags)
 * 4. Admin Blog Dashboard Architecture (/admin/blogs, KPI cards, filters, featured toggle)
 * 5. Editorial Review Dossier (/admin/blogs/[id], actions, rejection reason validation, history)
 * 6. Category Management & Safety Guards (/admin/blogs/categories, deletion block)
 * 7. Tag Administration & Safety Guards (/admin/blogs/tags, search, deletion block)
 * 8. Backend Repository & Service Invariants (Taxonomy CRUD, association safety, scheduler)
 * 9. Security & Role Invariants (Admin & Super Admin authorization)
 *
 * Built with native Node.js test runner (node:test, node:assert/strict).
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Resolve frontend root directory reliably
const FRONTEND_ROOT = fs.existsSync('frontend')
  ? path.resolve('frontend')
  : path.resolve('.');

const BACKEND_ROOT = fs.existsSync('backend')
  ? path.resolve('backend')
  : path.resolve('..', 'backend');

describe('Guidexa Phase 5: Admin Editorial Review & Publishing Dashboard Tests', () => {

  // ==============================================================================
  // 1. NAVIGATION & LAYOUT INTEGRATION
  // ==============================================================================
  describe('1. Navigation & Layout Integration', () => {
    test('adminNavConfig includes "Blog & Editorial Hub" linking to /admin/blogs', () => {
      const layoutPath = path.join(FRONTEND_ROOT, 'src/app/(admin)/layout.tsx');
      assert.ok(fs.existsSync(layoutPath), 'Admin layout file must exist');
      const layoutContent = fs.readFileSync(layoutPath, 'utf8');

      assert.ok(layoutContent.includes('/admin/blogs'), 'Must link to /admin/blogs');
      assert.ok(layoutContent.includes('Blog & Editorial Hub'), 'Must display "Blog & Editorial Hub" label');
      assert.ok(layoutContent.includes("icon: 'Newspaper'"), 'Must assign Newspaper icon');
    });

    test('DashboardIconName union type includes "Newspaper"', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/dashboard.ts');
      assert.ok(fs.existsSync(typesPath), 'dashboard.ts must exist');
      const typesContent = fs.readFileSync(typesPath, 'utf8');

      assert.ok(typesContent.includes("'Newspaper'"), 'DashboardIconName must include Newspaper');
    });
  });

  // ==============================================================================
  // 2. API ENDPOINTS REGISTRY & TYPED CLIENT
  // ==============================================================================
  describe('2. API Endpoints Registry & Typed Client', () => {
    test('API_ENDPOINTS contains comprehensive adminBlogs endpoints registry', () => {
      const endpointsPath = path.join(FRONTEND_ROOT, 'src/lib/api/endpoints.ts');
      assert.ok(fs.existsSync(endpointsPath), 'endpoints.ts must exist');
      const endpointsContent = fs.readFileSync(endpointsPath, 'utf8');

      assert.ok(endpointsContent.includes('adminBlogs:'), 'Must register adminBlogs block');
      assert.ok(endpointsContent.includes('/admin/blogs'), 'Must include /admin/blogs base');
      assert.ok(endpointsContent.includes('/review'), 'Must include /review endpoint');
      assert.ok(endpointsContent.includes('/publish'), 'Must include /publish endpoint');
      assert.ok(endpointsContent.includes('/unpublish'), 'Must include /unpublish endpoint');
      assert.ok(endpointsContent.includes('/admin/blogs/categories'), 'Must include /categories endpoints');
      assert.ok(endpointsContent.includes('/admin/blogs/tags'), 'Must include /tags endpoints');
    });

    test('admin-blogs.ts exports complete typed client SDK', () => {
      const clientPath = path.join(FRONTEND_ROOT, 'src/lib/api/admin-blogs.ts');
      assert.ok(fs.existsSync(clientPath), 'admin-blogs.ts must exist');
      const clientContent = fs.readFileSync(clientPath, 'utf8');

      const expectedExports = [
        'fetchAdminBlogs',
        'fetchAdminBlogById',
        'updateAdminBlog',
        'reviewAdminBlog',
        'publishAdminBlog',
        'unpublishAdminBlog',
        'deleteAdminBlog',
        'fetchAdminCategories',
        'createAdminCategory',
        'updateAdminCategory',
        'deleteAdminCategory',
        'fetchAdminTags',
        'createAdminTag',
        'updateAdminTag',
        'deleteAdminTag',
      ];

      for (const fn of expectedExports) {
        assert.ok(clientContent.includes(`export async function ${fn}`), `Must export ${fn}`);
      }
    });
  });

  // ==============================================================================
  // 3. TYPE DEFINITIONS & CONTRACT COMPLETENESS
  // ==============================================================================
  describe('3. Type Definitions & Extended Contracts', () => {
    test('types/blog.ts defines ReviewBlogPayload with status and reason', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      assert.ok(fs.existsSync(typesPath), 'types/blog.ts must exist');
      const typesContent = fs.readFileSync(typesPath, 'utf8');

      assert.ok(typesContent.includes('export interface ReviewBlogPayload'), 'Must define ReviewBlogPayload');
      assert.ok(typesContent.includes("'approve' | 'reject'"), 'Review action must accept approve or reject');
      assert.ok(typesContent.includes('rejection_reason?: string'), 'Review payload must support rejection_reason string');
    });

    test('types/blog.ts defines Category and Tag CRUD payloads', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      const typesContent = fs.readFileSync(typesPath, 'utf8');

      assert.ok(typesContent.includes('CreateCategoryPayload'), 'Must define CreateCategoryPayload');
      assert.ok(typesContent.includes('UpdateCategoryPayload'), 'Must define UpdateCategoryPayload');
      assert.ok(typesContent.includes('CreateTagPayload'), 'Must define CreateTagPayload');
      assert.ok(typesContent.includes('UpdateTagPayload'), 'Must define UpdateTagPayload');
    });

    test('BlogPost type includes is_featured and scheduled_publish_at', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      const typesContent = fs.readFileSync(typesPath, 'utf8');

      assert.ok(typesContent.includes('is_featured?: boolean'), 'BlogPost must include is_featured');
      assert.ok(typesContent.includes('scheduled_publish_at?: string'), 'BlogPost must include scheduled_publish_at');
    });
  });

  // ==============================================================================
  // 4. ADMIN BLOG DASHBOARD ARCHITECTURE (/admin/blogs)
  // ==============================================================================
  describe('4. Admin Blog Dashboard Architecture (/admin/blogs)', () => {
    const pagePath = path.join(FRONTEND_ROOT, 'src/app/(admin)/admin/blogs/page.tsx');

    test('page component exists and renders overview metrics', () => {
      assert.ok(fs.existsSync(pagePath), 'admin/blogs/page.tsx must exist');
      const content = fs.readFileSync(pagePath, 'utf8');

      assert.ok(content.includes('Total Articles'), 'Must render Total Articles stat');
      assert.ok(content.includes('Pending Review'), 'Must render Pending Review stat');
      assert.ok(content.includes('Published'), 'Must render Published stat');
      assert.ok(content.includes('Drafts'), 'Must render Drafts stat');
      assert.ok(content.includes('Needs Revision'), 'Must render Needs Revision stat');
      assert.ok(content.includes('Scheduled'), 'Must render Scheduled stat');
    });

    test('dashboard implements search debounce and multi-dimensional filters', () => {
      const content = fs.readFileSync(pagePath, 'utf8');

      assert.ok(content.includes('debouncedSearch'), 'Must implement debounced search state');
      assert.ok(content.includes('statusFilter'), 'Must support status filtering');
      assert.ok(content.includes('categoryFilter'), 'Must support category filtering');
      assert.ok(content.includes('setPage'), 'Must support pagination');
    });

    test('dashboard supports featured toggle and delete confirmation', () => {
      const content = fs.readFileSync(pagePath, 'utf8');

      assert.ok(content.includes('handleToggleFeatured'), 'Must implement handleToggleFeatured');
      assert.ok(content.includes('is_featured'), 'Must reference is_featured');
      assert.ok(content.includes('handleConfirmDelete'), 'Must implement delete confirmation');
      assert.ok(content.includes('ConfirmDialog'), 'Must use ConfirmDialog');
    });
  });

  // ==============================================================================
  // 5. EDITORIAL REVIEW DOSSIER (/admin/blogs/[id])
  // ==============================================================================
  describe('5. Editorial Review Dossier (/admin/blogs/[id])', () => {
    const reviewPagePath = path.join(FRONTEND_ROOT, 'src/app/(admin)/admin/blogs/[id]/page.tsx');

    test('review page exists and renders full editorial interface', () => {
      assert.ok(fs.existsSync(reviewPagePath), 'admin/blogs/[id]/page.tsx must exist');
      const content = fs.readFileSync(reviewPagePath, 'utf8');

      assert.ok(content.includes('Editorial Review Dossier'), 'Must render Editorial Review Dossier header');
      assert.ok(content.includes('sanitizeBlogHtml'), 'Must sanitize blog HTML content');
      assert.ok(content.includes('TableOfContents'), 'Must render TableOfContents navigator');
      assert.ok(content.includes('SEO & Social Metadata'), 'Must render SEO Metadata inspection card');
      assert.ok(content.includes('Review History Audit Trail'), 'Must render review history audit trail');
    });

    test('review page enforces mandatory rejection reason with minimum length', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');

      assert.ok(content.includes('rejectionReason.trim().length < 3'), 'Must enforce rejection reason >= 3 chars');
      assert.ok(content.includes('A rejection reason of at least 3 characters is mandatory'), 'Must display validation feedback');
    });

    test('review page supports one-click Approve, Publish Now, Schedule, and Unpublish', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');

      assert.ok(content.includes('handleApproveOnly'), 'Must support Approve Only');
      assert.ok(content.includes('handleApproveAndPublish'), 'Must support Approve & Publish Live');
      assert.ok(content.includes('handlePublishNow'), 'Must support Publish Now');
      assert.ok(content.includes('handleSchedulePublication'), 'Must support Schedule Publication');
      assert.ok(content.includes('handleUnpublish'), 'Must support Unpublish to Draft');
      assert.ok(content.includes('handleArchiveArticle'), 'Must support Archive');
    });
  });

  // ==============================================================================
  // 6. CATEGORY MANAGEMENT & SAFETY GUARDS (/admin/blogs/categories)
  // ==============================================================================
  describe('6. Category Management & Safety Guards (/admin/blogs/categories)', () => {
    const categoryPagePath = path.join(FRONTEND_ROOT, 'src/app/(admin)/admin/blogs/categories/page.tsx');

    test('category page exists and implements CRUD operations', () => {
      assert.ok(fs.existsSync(categoryPagePath), 'categories/page.tsx must exist');
      const content = fs.readFileSync(categoryPagePath, 'utf8');

      assert.ok(content.includes('Blog Categories Management'), 'Must display category management header');
      assert.ok(content.includes('handleSaveCategory'), 'Must support category creation and editing');
      assert.ok(content.includes('handleToggleActive'), 'Must support active status toggle');
    });

    test('category deletion blocks when associated articles exist', () => {
      const content = fs.readFileSync(categoryPagePath, 'utf8');

      assert.ok(content.includes('articleCount > 0'), 'Must check articleCount > 0 before deletion');
      assert.ok(content.includes('Category Deletion Blocked'), 'Must display blocking modal');
    });
  });

  // ==============================================================================
  // 7. TAG ADMINISTRATION & SAFETY GUARDS (/admin/blogs/tags)
  // ==============================================================================
  describe('7. Tag Administration & Safety Guards (/admin/blogs/tags)', () => {
    const tagPagePath = path.join(FRONTEND_ROOT, 'src/app/(admin)/admin/blogs/tags/page.tsx');

    test('tag page exists and implements CRUD operations with search and pagination', () => {
      assert.ok(fs.existsSync(tagPagePath), 'tags/page.tsx must exist');
      const content = fs.readFileSync(tagPagePath, 'utf8');

      assert.ok(content.includes('Blog Tags Administration'), 'Must display tag administration header');
      assert.ok(content.includes('handleSaveTag'), 'Must support tag creation and editing');
      assert.ok(content.includes('searchQuery'), 'Must support tag search query');
      assert.ok(content.includes('Pagination'), 'Must support pagination');
    });

    test('tag deletion blocks when associated articles exist', () => {
      const content = fs.readFileSync(tagPagePath, 'utf8');

      assert.ok(content.includes('articleCount > 0'), 'Must check articleCount > 0 before deletion');
      assert.ok(content.includes('Tag Deletion Blocked'), 'Must display blocking modal');
    });
  });

  // ==============================================================================
  // 8. BACKEND REPOSITORY & SERVICE INVARIANTS
  // ==============================================================================
  describe('8. Backend Repository & Service Invariants', () => {
    test('backend repository implements tag management and category deletion safety check', () => {
      const repoPath = path.join(BACKEND_ROOT, 'src/modules/blogs/blog.repository.js');
      assert.ok(fs.existsSync(repoPath), 'blog.repository.js must exist');
      const repoContent = fs.readFileSync(repoPath, 'utf8');

      assert.ok(repoContent.includes('listAdminTags'), 'Repository must implement listAdminTags');
      assert.ok(repoContent.includes('findTagById'), 'Repository must implement findTagById');
      assert.ok(repoContent.includes('createTag'), 'Repository must implement createTag');
      assert.ok(repoContent.includes('updateTag'), 'Repository must implement updateTag');
      assert.ok(repoContent.includes('deleteTag'), 'Repository must implement deleteTag');
    });

    test('backend service protects category and tag deletion if associated blogs exist', () => {
      const servicePath = path.join(BACKEND_ROOT, 'src/modules/blogs/blog.service.js');
      assert.ok(fs.existsSync(servicePath), 'blog.service.js must exist');
      const serviceContent = fs.readFileSync(servicePath, 'utf8');

      assert.ok(serviceContent.includes('Cannot delete category:'), 'Must block category deletion if blogs exist');
      assert.ok(serviceContent.includes('Cannot delete tag:'), 'Must block tag deletion if blogs exist');
    });

    test('backend scheduler runs blog publishing job every 5 minutes in Asia/Kolkata timezone', () => {
      const schedulerPath = path.join(BACKEND_ROOT, 'src/jobs/scheduler.js');
      assert.ok(fs.existsSync(schedulerPath), 'scheduler.js must exist');
      const schedulerContent = fs.readFileSync(schedulerPath, 'utf8');

      assert.ok(schedulerContent.includes('runBlogPublishingJob'), 'Scheduler must register runBlogPublishingJob');
      assert.ok(schedulerContent.includes('Asia/Kolkata'), 'Scheduler must configure Asia/Kolkata timezone');
    });
  });

  // ==============================================================================
  // 9. SECURITY & ROLE AUTHORIZATION INVARIANTS
  // ==============================================================================
  describe('9. Security & Role Authorization Invariants', () => {
    test('admin routes require admin or super_admin authentication', () => {
      const routesPath = path.join(BACKEND_ROOT, 'src/modules/blogs/blog.routes.js');
      assert.ok(fs.existsSync(routesPath), 'blog.routes.js must exist');
      const routesContent = fs.readFileSync(routesPath, 'utf8');

      assert.ok(routesContent.includes("authorize('admin', 'super_admin')"), 'Must protect admin blog routes');
    });
  });
});
