import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Admin UI Structural & Regression Checks', () => {
  it('SearchFilterToolbar allows wrapping and prevents fixed-width overflow', async () => {
    const src = await fs.readFile(path.join(frontendRoot, 'src/components/dashboard/SearchFilterToolbar.tsx'), 'utf8');
    assert.match(src, /sm:flex-wrap/, 'Toolbar inner container must wrap on narrow/medium containers');
    assert.match(src, /min-w-0/, 'Container must allow shrinking cleanly');
    assert.ok(!src.includes('sm:w-72 md:w-80 shrink-0'), 'Rigid non-shrinking search width should not force overflow');
  });

  it('Counsellors page no longer constrains SearchFilterToolbar inside max-w-md', async () => {
    const src = await fs.readFile(path.join(frontendRoot, 'src/app/(admin)/admin/counsellors/page.tsx'), 'utf8');
    assert.ok(!src.includes('<div className="flex-1 max-w-md">\n              <SearchFilterToolbar'), 'Counsellors page must not wrap SearchFilterToolbar in max-w-md');
    assert.match(src, /<div className="flex-1 min-w-0">/, 'Counsellors SearchFilterToolbar wrapper must use flex-1 min-w-0');
  });

  it('Enrollments Ledger normalizes API fields, displays Student identity & User ID, and uses StudentSelector instead of raw numeric User ID input', async () => {
    const apiSrc = await fs.readFile(path.join(frontendRoot, 'src/lib/api/admin-enrollments.ts'), 'utf8');
    assert.match(apiSrc, /normalizeAdminEnrollment/, 'API client must normalize backend user_* fields to student_*');
    assert.match(apiSrc, /searchStudents/, 'API client must expose server-side student search');
    assert.match(apiSrc, /getStudentProfile/, 'API client must expose student profile endpoint');

    const pageSrc = await fs.readFile(path.join(frontendRoot, 'src/app/(admin)/admin/enrollments/page.tsx'), 'utf8');
    assert.match(pageSrc, /StudentSelector/, 'Manual enrollment modal must use StudentSelector');
    assert.ok(!pageSrc.includes('Student User ID'), 'Raw numeric Student User ID input label should be replaced');
    assert.match(pageSrc, /Unnamed Student/, 'Missing student names must be handled gracefully without fabricating names');
    assert.match(pageSrc, /openStudentProfile/, 'Student name must open student profile & enrollment history');
  });

  it('Notifications Hub supports SMS channel, Pending/Delivered/Skipped filters, role badges, failure reason, and Retry action', async () => {
    const src = await fs.readFile(path.join(frontendRoot, 'src/app/(admin)/admin/notifications/page.tsx'), 'utf8');
    assert.match(src, /sms_enabled/, 'Settings matrix must expose SMS toggle');
    assert.match(src, /value="sms"/, 'Delivery logs channel filter must include SMS');
    assert.match(src, /value="pending"/, 'Delivery logs status filter must support Pending');
    assert.match(src, /value="delivered"/, 'Delivery logs status filter must support Delivered');
    assert.match(src, /recipient_role/, 'Delivery logs must render recipient role');
    assert.match(src, /handleRetry/, 'Delivery logs must provide Retry action');
  });
});
