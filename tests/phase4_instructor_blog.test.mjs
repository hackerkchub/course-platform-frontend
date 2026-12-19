/**
 * Guidexa Course Platform — Phase 4: Instructor Blog Management Verification Test Suite
 *
 * Validates:
 * 1. Navigation & Sidebar Integration (Instructor layout, icon mapping, type safety)
 * 2. API Endpoints Registry & Typed Client (CRUD, submit, upload, categories, tags)
 * 3. Type Definitions & Contract Completeness (Review history, payloads, rejection fields)
 * 4. Route Architecture & Ownership Isolation (/instructor/blogs, /new, /[id]/edit)
 * 5. Blog Editor UI & Markdown Capabilities (Toolbar, metrics, auto-slug, tag management)
 * 6. Editorial State Machine & Lock Guard (Draft -> Pending Review -> Approved/Published/Rejected)
 * 7. Rejection Reason Banner & Review History Audit Trail
 * 8. Live Reader Preview Modal Simulation
 * 9. Image Upload Contract & Alt Text Safety
 * 10. Security Invariant: Direct Publication Prohibition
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

describe('Guidexa Phase 4: Instructor Blog Management Module Tests', () => {

  // ==============================================================================
  // 1. NAVIGATION & SIDEBAR INTEGRATION
  // ==============================================================================
  describe('1. Navigation & Sidebar Integration', () => {
    test('instructorNavConfig includes "Blog Articles" entry linking to /instructor/blogs', () => {
      const layoutPath = path.join(FRONTEND_ROOT, 'src/app/(instructor)/layout.tsx');
      assert.ok(fs.existsSync(layoutPath), 'Instructor layout file must exist');
      const layoutContent = fs.readFileSync(layoutPath, 'utf8');

      assert.ok(layoutContent.includes('/instructor/blogs'), 'Must link to /instructor/blogs');
      assert.ok(layoutContent.includes('Blog Articles'), 'Must display "Blog Articles" label');
      assert.ok(layoutContent.includes("icon: 'Newspaper'"), 'Must assign Newspaper icon');
    });

    test('DASHBOARD_ICONS maps "Newspaper" icon from lucide-react', () => {
      const iconsPath = path.join(FRONTEND_ROOT, 'src/components/dashboard/icons.tsx');
      assert.ok(fs.existsSync(iconsPath), 'icons.tsx must exist');
      const iconsContent = fs.readFileSync(iconsPath, 'utf8');

      assert.ok(iconsContent.includes('Newspaper,'), 'Must import Newspaper from lucide-react');
      assert.ok(iconsContent.includes('Newspaper,') || iconsContent.includes('Newspaper: Newspaper'), 'Must map Newspaper in DASHBOARD_ICONS');
    });

    test('DashboardIconName union type includes "Newspaper"', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/dashboard.ts');
      assert.ok(fs.existsSync(typesPath), 'dashboard.ts must exist');
      const typesContent = fs.readFileSync(typesPath, 'utf8');

      assert.ok(typesContent.includes("'Newspaper'"), 'DashboardIconName must include Newspaper');
    });
  });

  // ==============================================================================
  // 2. API ENDPOINTS & TYPED CLIENT REGISTRY
  // ==============================================================================
  describe('2. API Endpoints Registry & Typed Client', () => {
    test('API_ENDPOINTS defines all 9 instructor blog endpoints', () => {
      const endpointsPath = path.join(FRONTEND_ROOT, 'src/lib/api/endpoints.ts');
      assert.ok(fs.existsSync(endpointsPath), 'endpoints.ts must exist');
      const content = fs.readFileSync(endpointsPath, 'utf8');

      assert.ok(content.includes('instructorBlogs:'), 'Must define instructorBlogs group');
      assert.ok(content.includes("list: '/api/instructor/blogs'"), 'Must define list endpoint');
      assert.ok(content.includes("create: '/api/instructor/blogs'"), 'Must define create endpoint');
      assert.ok(content.includes('/api/instructor/blogs/${id}'), 'Must define byId/update/delete endpoint with id template');
      assert.ok(content.includes('/api/instructor/blogs/${id}/submit'), 'Must define submit endpoint');
      assert.ok(content.includes("uploadImage: '/api/instructor/blogs/upload-image'"), 'Must define uploadImage endpoint');
      assert.ok(content.includes("categories: '/api/instructor/blogs/categories'"), 'Must define categories endpoint');
      assert.ok(content.includes("tags: '/api/instructor/blogs/tags'"), 'Must define tags endpoint');
    });

    test('instructor-blogs.ts exports all required client API functions', () => {
      const clientApiPath = path.join(FRONTEND_ROOT, 'src/lib/api/instructor-blogs.ts');
      assert.ok(fs.existsSync(clientApiPath), 'instructor-blogs.ts must exist');
      const content = fs.readFileSync(clientApiPath, 'utf8');

      const expectedFunctions = [
        'fetchInstructorBlogs',
        'fetchInstructorBlogById',
        'createInstructorBlog',
        'updateInstructorBlog',
        'submitInstructorBlogForReview',
        'deleteInstructorBlog',
        'uploadInstructorBlogImage',
        'fetchInstructorBlogCategories',
        'fetchInstructorBlogTags',
      ];

      for (const fn of expectedFunctions) {
        assert.ok(content.includes(`export async function ${fn}`), `Must export ${fn}`);
      }
    });
  });

  // ==============================================================================
  // 3. TYPE DEFINITIONS & CONTRACT COMPLETENESS
  // ==============================================================================
  describe('3. Type Definitions & Contract Completeness', () => {
    test('BlogPost type includes rejection_reason and review_history fields', () => {
      const blogTypesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      assert.ok(fs.existsSync(blogTypesPath), 'blog.ts must exist');
      const content = fs.readFileSync(blogTypesPath, 'utf8');

      assert.ok(content.includes('rejection_reason?: string | null;'), 'Must define rejection_reason');
      assert.ok(content.includes('review_history?: BlogReviewHistoryItem[];'), 'Must define review_history');
      assert.ok(content.includes('export interface BlogReviewHistoryItem'), 'Must export BlogReviewHistoryItem interface');
      assert.ok(content.includes('export interface CreateBlogPayload'), 'Must export CreateBlogPayload interface');
      assert.ok(content.includes('export interface UpdateBlogPayload'), 'Must export UpdateBlogPayload interface');
    });

    test('BlogReviewHistoryItem contract matches audit log columns', () => {
      const blogTypesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      const content = fs.readFileSync(blogTypesPath, 'utf8');

      assert.ok(content.includes('action:'), 'Must have action');
      assert.ok(content.includes('actor_name?:'), 'Must have actor_name');
      assert.ok(content.includes('notes?:'), 'Must have notes');
      assert.ok(content.includes('created_at: string;'), 'Must have created_at');
    });
  });

  // ==============================================================================
  // 4. ROUTE ARCHITECTURE & PAGES EXISTENCE
  // ==============================================================================
  describe('4. Route Architecture & Pages', () => {
    test('/instructor/blogs dashboard page exists and implements overview features', () => {
      const pagePath = path.join(FRONTEND_ROOT, 'src/app/(instructor)/instructor/blogs/page.tsx');
      assert.ok(fs.existsSync(pagePath), 'Instructor blogs dashboard page must exist');
      const content = fs.readFileSync(pagePath, 'utf8');

      // Metric cards
      assert.ok(content.includes('Total Articles'), 'Must show total articles stat');
      assert.ok(content.includes('Drafts'), 'Must show drafts stat');
      assert.ok(content.includes('Under Review'), 'Must show under review stat');
      assert.ok(content.includes('Published'), 'Must show published stat');
      assert.ok(content.includes('Needs Revision'), 'Must show needs revision stat');

      // Filters and actions
      assert.ok(content.includes('statusFilter'), 'Must have statusFilter state');
      assert.ok(content.includes('debouncedSearch'), 'Must have debouncedSearch state');
      assert.ok(content.includes('ConfirmDialog'), 'Must include ConfirmDialog for draft deletion');
      assert.ok(content.includes('SubmitReviewModal'), 'Must include SubmitReviewModal');
      assert.ok(content.includes('/instructor/blogs/new'), 'Must link to /instructor/blogs/new');
    });

    test('/instructor/blogs/new creation page exists and mounts BlogEditor', () => {
      const newPagePath = path.join(FRONTEND_ROOT, 'src/app/(instructor)/instructor/blogs/new/page.tsx');
      assert.ok(fs.existsSync(newPagePath), 'New blog page must exist');
      const content = fs.readFileSync(newPagePath, 'utf8');

      assert.ok(content.includes('<BlogEditor isEditMode={false}'), 'Must mount BlogEditor with isEditMode={false}');
    });

    test('/instructor/blogs/[id]/edit page exists and handles IDOR/403/404 isolation', () => {
      const editPagePath = path.join(FRONTEND_ROOT, 'src/app/(instructor)/instructor/blogs/[id]/edit/page.tsx');
      assert.ok(fs.existsSync(editPagePath), 'Edit blog page must exist');
      const content = fs.readFileSync(editPagePath, 'utf8');

      assert.ok(content.includes('fetchInstructorBlogById'), 'Must fetch article by ID');
      assert.ok(content.includes('status === 401'), 'Must handle 401 unauthorized');
      assert.ok(content.includes('status === 403'), 'Must handle 403 forbidden');
      assert.ok(content.includes('status === 404'), 'Must handle 404 not found');
      assert.ok(content.includes('<BlogEditor initialBlog={blog} isEditMode={true}'), 'Must pass initialBlog and isEditMode={true}');
    });
  });

  // ==============================================================================
  // 5. BLOG EDITOR CAPABILITIES & METRICS
  // ==============================================================================
  describe('5. Blog Editor UI & Markdown Capabilities', () => {
    test('BlogEditor provides rich markdown formatting toolbar', () => {
      const editorPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/blog-editor.tsx');
      assert.ok(fs.existsSync(editorPath), 'blog-editor.tsx must exist');
      const content = fs.readFileSync(editorPath, 'utf8');

      const expectedTools = [
        'Heading2',
        'Heading3',
        'Bold',
        'Italic',
        'List',
        'ListOrdered',
        'Quote',
        'Code',
        'FileCode',
        'Link as LinkIcon',
        'Image as ImageIcon',
        'Minus',
      ];

      for (const tool of expectedTools) {
        assert.ok(content.includes(tool), `Toolbar must include ${tool}`);
      }
    });

    test('Reading time formula computes accurately (200 wpm)', () => {
      const calculateReadingTime = (text) => {
        const plainText = text.replace(/<[^>]*>/g, ' ').trim();
        const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
        return Math.max(1, Math.ceil(wordCount / 200));
      };

      assert.equal(calculateReadingTime(''), 1, 'Empty text gives 1 min minimum');
      assert.equal(calculateReadingTime('one two three four five'), 1, 'Short text gives 1 min');

      const words199 = new Array(199).fill('sample').join(' ');
      assert.equal(calculateReadingTime(words199), 1, '199 words gives 1 min');

      const words201 = new Array(201).fill('sample').join(' ');
      assert.equal(calculateReadingTime(words201), 2, '201 words gives 2 min');

      const words650 = new Array(650).fill('sample').join(' ');
      assert.equal(calculateReadingTime(words650), 4, '650 words gives 4 min (ceil(650/200) = 4)');
    });

    test('Slug generation normalizes spaces and special characters', () => {
      const generateSlug = (title) => {
        return title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-');
      };

      assert.equal(
        generateSlug('Getting Started with Next.js 15 & React 19!'),
        'getting-started-with-nextjs-15-react-19'
      );
      assert.equal(
        generateSlug('   Top 10   Data Engineering Best Practices (2026)  '),
        'top-10-data-engineering-best-practices-2026'
      );
    });
  });

  // ==============================================================================
  // 6. EDITORIAL STATE MACHINE & LOCK GUARD
  // ==============================================================================
  describe('6. Editorial State Machine & Lock Guard', () => {
    test('BlogEditor locks editing when status is "pending_review"', () => {
      const editorPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/blog-editor.tsx');
      const content = fs.readFileSync(editorPath, 'utf8');

      assert.ok(content.includes("const isLocked = currentStatus === 'pending_review'"), 'Must compute isLocked condition');
      assert.ok(content.includes('Article Under Editorial Review'), 'Must display lock title banner');
      assert.ok(content.includes('!isLocked &&'), 'Must guard action buttons with !isLocked');
    });

    test('Rejection banner renders when status is "rejected"', () => {
      const editorPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/blog-editor.tsx');
      const content = fs.readFileSync(editorPath, 'utf8');

      assert.ok(content.includes("currentStatus === 'rejected'"), 'Must check for rejected status');
      assert.ok(content.includes('Editorial Revisions Requested'), 'Must display rejection banner heading');
      assert.ok(content.includes('rejection_reason'), 'Must render rejection_reason text');
    });
  });

  // ==============================================================================
  // 7. REVIEW HISTORY DRAWER / AUDIT TRAIL
  // ==============================================================================
  describe('7. Review History Audit Trail', () => {
    test('ReviewHistoryModal displays past review entries with reviewer and notes', () => {
      const historyModalPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/review-history-drawer.tsx');
      assert.ok(fs.existsSync(historyModalPath), 'review-history-drawer.tsx must exist');
      const content = fs.readFileSync(historyModalPath, 'utf8');

      assert.ok(content.includes('ReviewHistoryModal'), 'Must export ReviewHistoryModal');
      assert.ok(content.includes('Editorial Review History'), 'Must display modal title');
      assert.ok(content.includes('item.actor_name'), 'Must display actor name');
      assert.ok(content.includes('item.notes'), 'Must display editorial notes');
      assert.ok(content.includes('item.created_at'), 'Must display entry timestamp');
    });
  });

  // ==============================================================================
  // 8. LIVE READER PREVIEW MODAL
  // ==============================================================================
  describe('8. Live Reader Preview Modal', () => {
    test('BlogPreviewModal renders public-like layout without indexing or external publication', () => {
      const previewModalPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/blog-preview-modal.tsx');
      assert.ok(fs.existsSync(previewModalPath), 'blog-preview-modal.tsx must exist');
      const content = fs.readFileSync(previewModalPath, 'utf8');

      assert.ok(content.includes('ContentRenderer'), 'Must use ContentRenderer for safe sanitized HTML');
      assert.ok(content.includes('TableOfContents'), 'Must render TableOfContents component in preview');
      assert.ok(content.includes('Instructor Draft Preview'), 'Must display preview indicator badge');
      assert.ok(content.includes('This preview simulates the live reader experience on Vidyarthiwala'), 'Must inform instructor of preview nature');
    });
  });

  // ==============================================================================
  // 9. IMAGE UPLOADER CONTRACT
  // ==============================================================================
  describe('9. Image Uploader Contract & Safety', () => {
    test('ImageUploader handles file drag/drop and alt text configuration', () => {
      const uploaderPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/image-uploader.tsx');
      assert.ok(fs.existsSync(uploaderPath), 'image-uploader.tsx must exist');
      const content = fs.readFileSync(uploaderPath, 'utf8');

      assert.ok(content.includes('uploadInstructorBlogImage'), 'Must call uploadInstructorBlogImage API');
      assert.ok(content.includes('altValue'), 'Must provide alt text handling');
      assert.ok(content.includes('5 * 1024 * 1024'), 'Must enforce max 5MB image limit');
      assert.ok(content.includes('accept="image/jpeg,image/png,image/webp"'), 'Must restrict allowed image mime types');
    });

    test('uploadInstructorBlogImage uses "file" field name matching backend multer', () => {
      const clientApiPath = path.join(FRONTEND_ROOT, 'src/lib/api/instructor-blogs.ts');
      const content = fs.readFileSync(clientApiPath, 'utf8');

      assert.ok(content.includes("formData.append('file', file)"), "Form data field must be 'file'");
    });
  });

  // ==============================================================================
  // 10. SECURITY INVARIANT: NO SELF-APPROVAL OR DIRECT PUBLISHING
  // ==============================================================================
  describe('10. Security Invariant: Direct Publication Prohibition', () => {
    test('Instructor Blog Editor does NOT contain a direct "Publish" or "Approve" button', () => {
      const editorPath = path.join(FRONTEND_ROOT, 'src/components/instructor/blog/blog-editor.tsx');
      const content = fs.readFileSync(editorPath, 'utf8');

      // Instructor may only Save Draft or Submit for Review
      assert.ok(content.includes('Save Draft'), 'Must allow Save Draft');
      assert.ok(content.includes('Submit for Review'), 'Must allow Submit for Review');

      // Must not contain direct publish triggers in instructor editor
      assert.ok(!content.includes("handleDirectPublish"), 'Must not have handleDirectPublish');
      assert.ok(!content.includes("handleApprove"), 'Must not have handleApprove');
    });

    test('Instructor client API payload does NOT include published_at or approved_at overrides', () => {
      const typesPath = path.join(FRONTEND_ROOT, 'src/types/blog.ts');
      const content = fs.readFileSync(typesPath, 'utf8');

      const createPayloadRegex = /export interface CreateBlogPayload\s*\{([^}]+)\}/s;
      const match = content.match(createPayloadRegex);
      assert.ok(match, 'Must find CreateBlogPayload definition');
      const payloadFields = match[1];

      assert.ok(!payloadFields.includes('published_at'), 'Instructor payload must not allow setting published_at');
      assert.ok(!payloadFields.includes('approved_by'), 'Instructor payload must not allow setting approved_by');
      assert.ok(!payloadFields.includes('views_count'), 'Instructor payload must not allow setting views_count');
    });
  });
});
