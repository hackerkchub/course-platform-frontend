# Phase B — Batch B5: Admin Certificate Management Dashboard & Template Visual Editor

**Frontend Workspace:** `D:\Course_plateform\frontend` (`Next.js 15.5.28 / React 19 / TypeScript`)  
**Backend Integration:** Existing Express Certificate Template, Mapping, Issuance, Reissue, Revocation, History, Audit & Upload APIs (`Phase A / B1 / B2 / B3`)

---

## 1. Routes & Navigation Added
- **Admin Portal Route:** `/admin/certificates` ([page.tsx](file:///D:/Course_plateform/frontend/src/app/(admin)/admin/certificates/page.tsx))
  - Protected server-side by `requireRole(['admin', 'super_admin'])` inside [AdminLayout](file:///D:/Course_plateform/frontend/src/app/(admin)/layout.tsx).
  - Registered in sidebar navigation under `Certificates` mapped cleanly to `'certificates'` in [permissions.ts](file:///D:/Course_plateform/frontend/src/lib/admin/permissions.ts) (`ADMIN_NAV_PERMISSION_BY_HREF['/admin/certificates'] = 'certificates'`), so admins without the `'certificates'` permission neither see the nav link nor can invoke admin actions.
- **Instructor Portal Read-Only Route:** `/instructor/certificates` ([page.tsx](file:///D:/Course_plateform/frontend/src/app/(instructor)/instructor/certificates/page.tsx))
  - Protected server-side by `requireRole(['instructor', 'admin', 'super_admin'])` inside [InstructorLayout](file:///D:/Course_plateform/frontend/src/app/(instructor)/layout.tsx).
  - Mounts `CertificateLedgerTab` strictly in `isReadOnly={true}` mode (no templates, mappings, issue, reissue, or revocation actions).

---

## 2. Files Created & Modified
- **Created (Frontend):**
  - `src/types/admin-certificate.ts` — B5 TypeScript interfaces matching B2/B3 schemas
  - `src/lib/certificates/layout-editor.ts` — `pdfkit-qr-v1` layout schema validator, A4 portrait/landscape bounds scaler, canvas background color helper, and PNG/JPEG asset file checks
  - `src/lib/api/admin-certificates.ts` — centralized API client covering B3 template CRUD/versioning/preview/publishing, mappings, ledger, reissue, revocation, histories, audits, stats, and `certificate_asset` uploads
  - `src/components/admin/certificates/CertificateLayoutEditor.tsx` — responsive side-by-side layout workbench & backend PDFKit preview iframe
  - `src/components/admin/certificates/TemplatesTab.tsx` — template CRUD, search/status filtering, default template confirmation, archive confirmation, and immutable version history viewer
  - `src/components/admin/certificates/CourseMappingsTab.tsx` — course-to-template mapping assignment, pinned/latest active version selection, pause/activate toggle, revert-to-default confirmation, and resolution rule callouts
  - `src/components/admin/certificates/AdminCertificateDetailModal.tsx` — native `<dialog>` record detail view with snapshot metadata, Reissue History tab, and Audit Logs tab
  - `src/components/admin/certificates/CertificateLedgerTab.tsx` — searchable/filterable issuance ledger with PDF download, reissue dialog, and revocation dialog
  - `src/components/admin/certificates/AdminCertificatesDashboardClient.tsx` — B5 overview dashboard, live backend KPI cards, and tabbed operations hub
  - `src/app/(admin)/admin/certificates/page.tsx` and `src/app/(instructor)/instructor/certificates/page.tsx`
  - `tests/phaseB5_admin_certificates.test.mjs` — B5 unit, API-contract, React SSR component rendering, and RBAC test suite
- **Modified (Frontend):**
  - `src/lib/admin/permissions.ts`, `src/lib/api/endpoints.ts`, `src/app/(admin)/layout.tsx`, `src/app/(instructor)/layout.tsx`
- **Modified (Narrow Backend B5 Alignment):**
  - `backend/src/modules/certificates/certificate.validation.js` (`previewDraftVersionSchema` optional draft `layout_config_json`; `reissueCertificateSchema` `reason` min 5 + `template_id` + `refresh_snapshots`; `certificateAdminQuerySchema` `template_id`, `issued_from`, `issued_to`)
  - `backend/src/modules/certificates/certificate-template.service.js` (`previewDraftVersion` renders draft `layout_config_json` override non-destructively while rejecting overrides on immutable versions with `409`)
  - `backend/src/modules/certificates/certificate.repository.js` (`findCertificates` SQL filter support for `template_id`, `issued_from`, `issued_to`)

---

## 3. Editor Capabilities, Asset Constraints & Workflows
- **A4 Portrait & Landscape (`pdfkit-qr-v1`):** Supports toggling A4 dimensions (`842×595 pt` landscape / `595×842 pt` portrait), background fill color, safe margins, background images, PNG/JPEG image elements (logos, seals, signatures), borders (`rect`), dividers (`line`), static text, QR verification block positioning/sizing/colors, typography (`NotoSans` / `NotoSansDevanagari`), weights, sizes, alignment, and the 10 allowlisted placeholders (`student_name`, `course_name`, `certificate_type`, `certificate_number`, `issue_date`, `completion_date`, `institute_name`, `organization_name`, `instructor_name`, `verification_url`).
- **Asset Upload Compatibility:** Calls `POST /api/admin/uploads` (`purpose: 'certificate_asset'`). Although upload middleware allows WebP generically at B1, **B5 enforces PNG/JPEG-only (max 5 MB)** on the client and layout validator because `pdfkit-qr-v1` strictly supports PNG and JPEG embedding and rejects WebP/SVG/external URLs.
- **Draft Preview & Publishing:** Clicking **Preview PDF** invokes `POST .../versions/:versionId/preview` with current unsaved draft JSON and sample placeholder values, rendering the actual backend PDFKit buffer via a managed object URL (`URL.revokeObjectURL` on replace/unmount) without inserting certificates, notifications, or mutating active versions. Publishing requires explicit confirmation summarizing template name, version number, course/default impact, and permanent immutability.
- **Course Mappings & Ledger Actions:** Enforces explicit mapping precedence (default template used **only** when unmapped; inactive/archived/draft states warn cleanly), and enforces confirmed, reason-required **Reissue** and **Revoke** actions preserving historical PDFs and logs.
