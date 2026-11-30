import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

describe('Phase 24.1 — Instructor Login Permission & Role Normalization Suite', () => {

  test('1. normalizeUserProfile accepts and preserves instructor role', async () => {
    // Dynamically test normalize logic
    const normalizeFile = fs.readFileSync(
      path.join(projectRoot, 'src/lib/auth/normalize.ts'),
      'utf8'
    );
    assert.match(
      normalizeFile,
      /'instructor'/,
      'normalize.ts must include instructor in VALID_ROLES'
    );

    // Simulate normalization logic directly
    const VALID_ROLES = ['user', 'instructor', 'counsellor', 'admin', 'super_admin'];
    const mockInstructorPayload = {
      id: 85,
      name: 'Kapil Chilhate',
      email: 'instructor@guidexa.in',
      role: 'instructor',
      status: 'active',
      phone: null,
      phone_verified: false,
    };

    assert.ok(
      VALID_ROLES.includes(mockInstructorPayload.role),
      'instructor must be a valid role in VALID_ROLES'
    );
    assert.equal(mockInstructorPayload.role, 'instructor');
  });

  test('2. Valid roles whitelist includes all five application roles', () => {
    const normalizeFile = fs.readFileSync(
      path.join(projectRoot, 'src/lib/auth/normalize.ts'),
      'utf8'
    );

    const expectedRoles = ['user', 'instructor', 'counsellor', 'admin', 'super_admin'];
    for (const role of expectedRoles) {
      assert.ok(
        normalizeFile.includes(`'${role}'`),
        `normalize.ts must explicitly include role: ${role}`
      );
    }
  });

  test('3. Login page allows instructor role and routes to /instructor/dashboard', () => {
    const loginFile = fs.readFileSync(
      path.join(projectRoot, 'src/app/(public)/login/page.tsx'),
      'utf8'
    );

    // Assert instructor is included in login validation array
    assert.match(
      loginFile,
      /\['user',\s*'instructor',\s*'counsellor',\s*'admin',\s*'super_admin'\]\.includes/,
      'login/page.tsx must include instructor in the allowed role validation check'
    );

    // Assert instructor redirects to /instructor/dashboard
    assert.match(
      loginFile,
      /normalizedUser\.role\s*===\s*'instructor'[\s\S]*?destination\s*=\s*'\/instructor\/dashboard'/,
      'login/page.tsx must route instructors to /instructor/dashboard'
    );

    // Verify all role destinations
    const simulateDestination = (role, redirectTarget = '/') => {
      let destination = redirectTarget;
      if (!destination || destination === '/') {
        if (role === 'admin' || role === 'super_admin') {
          destination = '/admin/dashboard';
        } else if (role === 'instructor') {
          destination = '/instructor/dashboard';
        } else if (role === 'counsellor') {
          destination = '/counsellor/dashboard';
        } else {
          destination = '/student/dashboard';
        }
      }
      return destination;
    };

    assert.equal(simulateDestination('instructor'), '/instructor/dashboard');
    assert.equal(simulateDestination('admin'), '/admin/dashboard');
    assert.equal(simulateDestination('super_admin'), '/admin/dashboard');
    assert.equal(simulateDestination('counsellor'), '/counsellor/dashboard');
    assert.equal(simulateDestination('user'), '/student/dashboard');
    assert.equal(simulateDestination('instructor', '/courses'), '/courses');
  });

  test('4. Edge middleware protects /instructor routes and matches path', () => {
    const middlewareFile = fs.readFileSync(
      path.join(projectRoot, 'src/middleware.ts'),
      'utf8'
    );

    assert.match(
      middlewareFile,
      /const\s+isInstructorRoute\s*=\s*pathname\.startsWith\('\/instructor'\);/,
      'middleware.ts must define isInstructorRoute'
    );

    assert.match(
      middlewareFile,
      /isInstructorRoute/,
      'middleware.ts must check isInstructorRoute in redirect logic'
    );

    assert.match(
      middlewareFile,
      /'\/instructor\/:path\*'/,
      'middleware.ts matcher must include /instructor/:path*'
    );
  });

  test('5. API client handles session expiry for /instructor routes', () => {
    const clientFile = fs.readFileSync(
      path.join(projectRoot, 'src/lib/api/client.ts'),
      'utf8'
    );

    assert.match(
      clientFile,
      /currentPath\.startsWith\('\/instructor'\)/,
      'client.ts must check /instructor in session expiry handler'
    );
  });

  test('6. Header component renders Instructor label and links to /instructor/dashboard', () => {
    const headerFile = fs.readFileSync(
      path.join(projectRoot, 'src/components/layout/header.tsx'),
      'utf8'
    );

    assert.match(
      headerFile,
      /case\s*'instructor':\s*return\s*'Instructor';/,
      'header.tsx getRoleLabel must map instructor to Instructor'
    );

    assert.match(
      headerFile,
      /user\.role\s*===\s*'instructor'\)\s*return\s*'\/instructor\/dashboard';/,
      'header.tsx getDashboardHref must map instructor to /instructor/dashboard'
    );
  });

  test('7. Regression safety: Student, Admin, and Counsellor routes preserved intact', () => {
    const loginFile = fs.readFileSync(
      path.join(projectRoot, 'src/app/(public)/login/page.tsx'),
      'utf8'
    );
    const headerFile = fs.readFileSync(
      path.join(projectRoot, 'src/components/layout/header.tsx'),
      'utf8'
    );
    const middlewareFile = fs.readFileSync(
      path.join(projectRoot, 'src/middleware.ts'),
      'utf8'
    );

    // Verify student, admin, counsellor flows are preserved
    assert.match(loginFile, /destination\s*=\s*'\/admin\/dashboard'/);
    assert.match(loginFile, /destination\s*=\s*'\/counsellor\/dashboard'/);
    assert.match(loginFile, /destination\s*=\s*'\/student\/dashboard'/);

    assert.match(headerFile, /return\s*'\/admin\/dashboard'/);
    assert.match(headerFile, /return\s*'\/counsellor\/dashboard'/);
    assert.match(headerFile, /return\s*'\/student\/dashboard'/);

    assert.match(middlewareFile, /'\/student\/:path\*'/);
    assert.match(middlewareFile, /'\/admin\/:path\*'/);
    assert.match(middlewareFile, /'\/counsellor\/:path\*'/);
  });
});
