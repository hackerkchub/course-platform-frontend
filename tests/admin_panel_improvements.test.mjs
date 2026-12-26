import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

async function loadPermissionsModule() {
  const rawTs = await fs.readFile(path.join(frontendRoot, 'src/lib/admin/permissions.ts'), 'utf8');
  const jsBody = rawTs
    .replace(/import\s+type\s+\{[^}]+\}\s+from\s+'[^']+';/g, '')
    .replace(/export\s+type\s+\w+\s*=[\s\S]*?;/g, '')
    .replace(/export\s+interface\s+\w+\s*\{[\s\S]*?\n\}/g, '')
    .replace(/export\s+const\s+(\w+):\s*[^=]+=/g, 'export const $1 =')
    .replace(
      /export\s+function\s+canUserAccessAdminModule\([^)]*\):\s*boolean/g,
      'export function canUserAccessAdminModule(user, moduleKey)'
    );

  const tmpPath = path.join(__dirname, '.tmp_admin_permissions_eval.mjs');
  await fs.writeFile(tmpPath, jsBody, 'utf8');
  try {
    return await import(`${pathToFileURL(tmpPath).href}?t=${Date.now()}`);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

describe('Frontend Admin Panel Improvements — Contacts, Notifications & Admin Management', () => {
  it('enforces module permission gating strictly across roles', async () => {
    const perms = await loadPermissionsModule();

    // Super Admin accesses every module including admin_management
    assert.equal(
      perms.canUserAccessAdminModule({ role: 'super_admin', permissions: null }, 'admin_management'),
      true
    );

    // Standard admin cannot access admin_management even if array claims it
    assert.equal(
      perms.canUserAccessAdminModule(
        { role: 'admin', permissions: ['dashboard', 'admin_management'] },
        'admin_management'
      ),
      false
    );

    // Scoped admin only sees allowed modules
    assert.equal(
      perms.canUserAccessAdminModule(
        { role: 'admin', permissions: ['dashboard', 'contacts'] },
        'contacts'
      ),
      true
    );
    assert.equal(
      perms.canUserAccessAdminModule(
        { role: 'admin', permissions: ['dashboard', 'contacts'] },
        'notifications'
      ),
      false
    );

    // Legacy unrestricted admin (permissions === null) retains standard modules, still barred from admin_management
    assert.equal(
      perms.canUserAccessAdminModule({ role: 'admin', permissions: null }, 'notifications'),
      true
    );
    assert.equal(
      perms.canUserAccessAdminModule({ role: 'admin', permissions: null }, 'admin_management'),
      false
    );

    // Certificates permission descriptor exists and is strictly enforced for scoped admins
    assert.ok(
      perms.ADMIN_PERMISSION_DESCRIPTORS.some((d) => d.key === 'certificates'),
      'Expected certificates permission descriptor'
    );
    assert.equal(
      perms.canUserAccessAdminModule(
        { role: 'admin', permissions: ['dashboard', 'certificates'] },
        'certificates'
      ),
      true
    );
    assert.equal(
      perms.canUserAccessAdminModule(
        { role: 'admin', permissions: ['dashboard', 'courses'] },
        'certificates'
      ),
      false
    );
    assert.equal(
      perms.canUserAccessAdminModule({ role: 'super_admin', permissions: null }, 'certificates'),
      true
    );
  });

  it('contacts/page.tsx uses proper Dialog/ConfirmDialog overlay and dynamic staff fetch', async () => {
    const contactsSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/admin/contacts/page.tsx'),
      'utf8'
    );
    assert.match(contactsSrc, /from '@\/components\/ui\/dialog'/);
    assert.match(contactsSrc, /from '@\/components\/ui\/confirm-dialog'/);
    assert.match(contactsSrc, /fetchAdminContactStaff/);
    assert.match(contactsSrc, /<Dialog[\s\S]*isOpen=\{Boolean\(activeContact\)\}/);
    assert.match(contactsSrc, /<ConfirmDialog[\s\S]*isOpen=\{confirmDiscardOpen\}/);
  });

  it('notifications/page.tsx exposes real DB summary cards, multi-filters, and sanitized details', async () => {
    const notifSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/admin/notifications/page.tsx'),
      'utf8'
    );
    assert.match(notifSrc, /summary\.delivered/);
    assert.match(notifSrc, /summary\.skipped/);
    assert.match(notifSrc, /Filter by event type/);
    assert.match(notifSrc, /Filter by recipient role/);
    assert.match(notifSrc, /status === 'failed' \|\| .*status === 'skipped'/);
    assert.match(notifSrc, /Sanitized diagnostic/);
  });

  it('admin sidebar and administrators route enforce Super Admin isolation cleanly', async () => {
    const layoutSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/layout.tsx'),
      'utf8'
    );
    assert.match(layoutSrc, /href:\s*'\/admin\/administrators'/);
    assert.match(layoutSrc, /canUserAccessAdminModule\(user,\s*permissionKey\)/);

    const adminPageSrc = await fs.readFile(
      path.join(frontendRoot, 'src/app/(admin)/admin/administrators/page.tsx'),
      'utf8'
    );
    assert.match(adminPageSrc, /requireRole\(\['super_admin'\]\)/);

    const clientSrc = await fs.readFile(
      path.join(frontendRoot, 'src/components/admin/AdministratorsManagementClient.tsx'),
      'utf8'
    );
    assert.match(clientSrc, /Add Admin/);
    assert.match(clientSrc, /Manage Permissions/);
    assert.match(clientSrc, /Create Administrator/);
    assert.match(clientSrc, /Send Invitation/);
  });
});
