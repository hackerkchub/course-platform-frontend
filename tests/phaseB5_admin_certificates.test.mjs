/**
 * Phase B Batch B5: Admin Certificate Management Dashboard & Visual Layout Editor Tests
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

async function transpileToTempEsm(relPath, replacerFn = null) {
  const fullPath = path.join(frontendRoot, relPath);
  let src = await fs.readFile(fullPath, 'utf8');
  if (replacerFn) src = replacerFn(src);
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.React,
    },
  }).outputText;

  const tmpFile = path.join(
    __dirname,
    `.tmp_b5_${path.basename(relPath).replace(/[^A-Za-z0-9]/g, '_')}_${Date.now()}_${Math.random().toString(36).slice(2)}.mjs`
  );
  await fs.writeFile(tmpFile, transpiled, 'utf8');
  return tmpFile;
}

async function loadLayoutEditorModule() {
  const tmpFile = await transpileToTempEsm('src/lib/certificates/layout-editor.ts');
  try {
    return await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

async function loadAdminCertificatesApiWithMocks(mockApiClient) {
  const helperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');
  const clientTmp = path.join(__dirname, `.tmp_b5_client_${Date.now()}.mjs`);
  await fs.writeFile(
    clientTmp,
    `export const apiClient = globalThis.__B5_MOCK_API_CLIENT; export default apiClient;`,
    'utf8'
  );

  const apiTmp = await transpileToTempEsm('src/lib/api/admin-certificates.ts', (src) =>
    src
      .replace(`'./client'`, JSON.stringify(pathToFileURL(clientTmp).href))
      .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(helperTmp).href))
  );

  globalThis.__B5_MOCK_API_CLIENT = mockApiClient;
  return {
    mod: await import(`${pathToFileURL(apiTmp).href}?t=${Date.now()}`),
    cleanup: async () => {
      delete globalThis.__B5_MOCK_API_CLIENT;
      for (const f of [apiTmp, clientTmp, endpointsTmp, helperTmp]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

async function loadDashboardClientComponent() {
  const utilsTmp = await transpileToTempEsm('src/lib/utils.ts');
  const permTmp = await transpileToTempEsm('src/lib/admin/permissions.ts');
  const layoutHelperTmp = await transpileToTempEsm('src/lib/certificates/layout-editor.ts');
  const verifyHelperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');

  const clientStubTmp = path.join(__dirname, `.tmp_b5_dc_${Date.now()}.mjs`);
  await fs.writeFile(
    clientStubTmp,
    `export const apiClient = { get: async () => ({ data: { data: [], pagination: { total: 0 } } }) }; export default apiClient;`,
    'utf8'
  );
  const adminCertApiTmp = await transpileToTempEsm('src/lib/api/admin-certificates.ts', (src) =>
    src
      .replace(`'./client'`, JSON.stringify(pathToFileURL(clientStubTmp).href))
      .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(verifyHelperTmp).href))
  );

  const badgeTmp = await transpileToTempEsm('src/components/ui/badge.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const buttonTmp = await transpileToTempEsm('src/components/ui/button.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const errorStateTmp = await transpileToTempEsm('src/components/ui/error-state.tsx', (s) =>
    s
      .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
      .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
  );
  const tabsTmp = await transpileToTempEsm('src/components/ui/tabs.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );

  const stubDashTmp = path.join(__dirname, `.tmp_b5_dash_${Date.now()}.mjs`);
  await fs.writeFile(
    stubDashTmp,
    `import React from 'react';
     export const DashboardHeading = ({ title, description, action }) => React.createElement('div', null, React.createElement('h1', null, title), description ? React.createElement('p', null, description) : null, action || null);
     export const DashboardSection = ({ title, children }) => React.createElement('section', null, React.createElement('h2', null, title), children);
     export const StatsGrid = ({ children }) => React.createElement('div', null, children);
     export const StatCard = ({ title, value }) => React.createElement('div', null, title, ': ', String(value));`,
    'utf8'
  );
  const stubBcTmp = path.join(__dirname, `.tmp_b5_bc_${Date.now()}.mjs`);
  await fs.writeFile(stubBcTmp, `import React from 'react'; export const Breadcrumbs = () => React.createElement('nav', null);`, 'utf8');
  const stubLinkTmp = path.join(__dirname, `.tmp_b5_link_${Date.now()}.mjs`);
  await fs.writeFile(stubLinkTmp, `import React from 'react'; export default function Link({ href, children }) { return React.createElement('a', { href: String(href) }, children); }`, 'utf8');
  const stubChildTabTmp = path.join(__dirname, `.tmp_b5_child_${Date.now()}.mjs`);
  await fs.writeFile(
    stubChildTabTmp,
    `import React from 'react';
     export const CertificateLedgerTab = () => React.createElement('div', null, 'Ledger');
     export const CourseMappingsTab = () => React.createElement('div', null, 'Mappings');
     export const TemplatesTab = () => React.createElement('div', null, 'Templates');
     export const CreateManualCertificateModal = () => null;`,
    'utf8'
  );

  const dashClientTmp = await transpileToTempEsm(
    'src/components/admin/certificates/AdminCertificatesDashboardClient.tsx',
    (src) =>
      `import React from 'react';\n` +
      src
        .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
        .replace(`'next/link'`, JSON.stringify(pathToFileURL(stubLinkTmp).href))
        .replace(`'@/components/dashboard'`, JSON.stringify(pathToFileURL(stubDashTmp).href))
        .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
        .replace(`'@/components/ui/breadcrumbs'`, JSON.stringify(pathToFileURL(stubBcTmp).href))
        .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
        .replace(`'@/components/ui/error-state'`, JSON.stringify(pathToFileURL(errorStateTmp).href))
        .replace(`'@/components/ui/tabs'`, JSON.stringify(pathToFileURL(tabsTmp).href))
        .replace(`'@/components/admin/certificates/CertificateLedgerTab'`, JSON.stringify(pathToFileURL(stubChildTabTmp).href))
        .replace(`'@/components/admin/certificates/CourseMappingsTab'`, JSON.stringify(pathToFileURL(stubChildTabTmp).href))
        .replace(`'@/components/admin/certificates/CreateManualCertificateModal'`, JSON.stringify(pathToFileURL(stubChildTabTmp).href))
        .replace(`'@/components/admin/certificates/TemplatesTab'`, JSON.stringify(pathToFileURL(stubChildTabTmp).href))
        .replace(`'@/lib/admin/permissions'`, JSON.stringify(pathToFileURL(permTmp).href))
        .replace(`'@/lib/api/admin-certificates'`, JSON.stringify(pathToFileURL(adminCertApiTmp).href))
        .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );

  const mod = await import(`${pathToFileURL(dashClientTmp).href}?t=${Date.now()}`);
  return {
    AdminCertificatesDashboardClient: mod.AdminCertificatesDashboardClient,
    cleanup: async () => {
      for (const f of [
        dashClientTmp,
        stubChildTabTmp,
        stubLinkTmp,
        stubBcTmp,
        stubDashTmp,
        tabsTmp,
        errorStateTmp,
        buttonTmp,
        badgeTmp,
        adminCertApiTmp,
        clientStubTmp,
        endpointsTmp,
        verifyHelperTmp,
        layoutHelperTmp,
        permTmp,
        utilsTmp,
      ]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

async function loadLayoutEditorComponent() {
  const utilsTmp = await transpileToTempEsm('src/lib/utils.ts');
  const layoutHelperTmp = await transpileToTempEsm('src/lib/certificates/layout-editor.ts');
  const verifyHelperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');
  const clientStubTmp = path.join(__dirname, `.tmp_b5_ec_${Date.now()}.mjs`);
  await fs.writeFile(clientStubTmp, `export const apiClient = {}; export default apiClient;`, 'utf8');
  const adminCertApiTmp = await transpileToTempEsm('src/lib/api/admin-certificates.ts', (src) =>
    src
      .replace(`'./client'`, JSON.stringify(pathToFileURL(clientStubTmp).href))
      .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(verifyHelperTmp).href))
  );

  const badgeTmp = await transpileToTempEsm('src/components/ui/badge.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const buttonTmp = await transpileToTempEsm('src/components/ui/button.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const cardTmp = await transpileToTempEsm('src/components/ui/card.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const inputTmp = await transpileToTempEsm('src/components/ui/input.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const toastStubTmp = path.join(__dirname, `.tmp_b5_toast_${Date.now()}.mjs`);
  await fs.writeFile(toastStubTmp, `export function useToast() { return { toast() {} }; }`, 'utf8');
  const confirmStubTmp = path.join(__dirname, `.tmp_b5_conf_${Date.now()}.mjs`);
  await fs.writeFile(confirmStubTmp, `import React from 'react'; export function ConfirmDialog() { return null; }`, 'utf8');
  const nextImgTmp = path.join(__dirname, `.tmp_b5_img_${Date.now()}.mjs`);
  await fs.writeFile(nextImgTmp, `import React from 'react'; export default function Image({ src, alt }) { return React.createElement('img', { src, alt }); }`, 'utf8');
  const sigCardStubTmp = path.join(__dirname, `.tmp_b5_sig_${Date.now()}.mjs`);
  await fs.writeFile(
    sigCardStubTmp,
    `import React from 'react'; export function DirectorSignatureCard() { return React.createElement('div', { 'data-testid': 'director-signature-card-stub' }); }`,
    'utf8'
  );

  const editorTmp = await transpileToTempEsm(
    'src/components/admin/certificates/CertificateLayoutEditor.tsx',
    (src) =>
      `import React from 'react';\n` +
      src
        .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
        .replace(`'next/image'`, JSON.stringify(pathToFileURL(nextImgTmp).href))
        .replace(`'@/components/admin/certificates/DirectorSignatureCard'`, JSON.stringify(pathToFileURL(sigCardStubTmp).href))
        .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
        .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
        .replace(`'@/components/ui/card'`, JSON.stringify(pathToFileURL(cardTmp).href))
        .replace(`'@/components/ui/confirm-dialog'`, JSON.stringify(pathToFileURL(confirmStubTmp).href))
        .replace(`'@/components/ui/input'`, JSON.stringify(pathToFileURL(inputTmp).href))
        .replace(`'@/components/ui/toast'`, JSON.stringify(pathToFileURL(toastStubTmp).href))
        .replace(`'@/lib/api/admin-certificates'`, JSON.stringify(pathToFileURL(adminCertApiTmp).href))
        .replace(`'@/lib/certificates/layout-editor'`, JSON.stringify(pathToFileURL(layoutHelperTmp).href))
        .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );

  const mod = await import(`${pathToFileURL(editorTmp).href}?t=${Date.now()}`);
  return {
    CertificateLayoutEditor: mod.CertificateLayoutEditor,
    cleanup: async () => {
      for (const f of [
        editorTmp,
        sigCardStubTmp,
        nextImgTmp,
        confirmStubTmp,
        toastStubTmp,
        inputTmp,
        cardTmp,
        buttonTmp,
        badgeTmp,
        adminCertApiTmp,
        clientStubTmp,
        endpointsTmp,
        verifyHelperTmp,
        layoutHelperTmp,
        utilsTmp,
      ]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

describe('Phase B Batch B5: Admin Certificate Management & Visual Editor Suite', () => {
  describe('1. Layout Schema, Orientation & PDF-Compatible Asset Rules', () => {
    it('1.1 starter layouts pass validation cleanly and toggle portrait/landscape inside bounds', async () => {
      const m = await loadLayoutEditorModule();
      const landscape = m.createStarterLayout('landscape');
      assert.equal(m.validateLayoutConfig(landscape).valid, true);

      const portrait = m.switchLayoutOrientation(landscape, 'portrait');
      assert.equal(portrait.orientation, 'portrait');
      assert.equal(m.validateLayoutConfig(portrait).valid, true);
      assert.ok(portrait.qr.x + portrait.qr.size <= 595);
    });

    it('1.2 rejects out-of-bounds coordinates, invalid hex color, unsupported placeholders, and WebP/external assets', async () => {
      const m = await loadLayoutEditorModule();

      const badCoords = m.createStarterLayout('portrait');
      badCoords.elements[1].x = 700; // exceeds 595 width
      assert.equal(m.validateLayoutConfig(badCoords).valid, false);

      const badWebp = m.createStarterLayout('landscape');
      badWebp.background = { asset_path: '/files/certificate-assets/bg.webp', opacity: 1 };
      assert.equal(m.validateLayoutConfig(badWebp).valid, false);

      const badExt = m.createStarterLayout('landscape');
      badExt.elements.push({
        id: 'ext',
        type: 'image',
        x: 50,
        y: 50,
        width: 80,
        height: 40,
        asset_path: 'https://evil.example/logo.png',
        fit: 'contain',
        opacity: 1,
      });
      assert.equal(m.validateLayoutConfig(badExt).valid, false);
      assert.equal(
        m.isApprovedPdfRasterAssetPath('/files/certificate-assets/system/director-signature'),
        true
      );
      const withDirectorSig = m.createStarterLayout('landscape');
      withDirectorSig.elements.push({
        id: 'director-signature',
        type: 'image',
        x: 528,
        y: 434,
        width: 160,
        height: 48,
        asset_path: '/files/certificate-assets/system/director-signature',
        fit: 'contain',
        opacity: 1,
      });
      assert.equal(m.validateLayoutConfig(withDirectorSig).valid, true);
    });

    it('1.3 asset upload validator accepts PNG/JPEG <= 5MB and rejects WebP, SVG, HTML, and >5MB', async () => {
      const m = await loadLayoutEditorModule();

      assert.equal(m.validateCertificateAssetFile({ name: 'seal.png', size: 102400, type: 'image/png' }).valid, true);
      assert.equal(m.validateCertificateAssetFile({ name: 'bg.jpg', size: 204800, type: 'image/jpeg' }).valid, true);

      const webpRes = m.validateCertificateAssetFile({ name: 'bg.webp', size: 50000, type: 'image/webp' });
      assert.equal(webpRes.valid, false);
      assert.match(webpRes.error, /PNG or JPEG/i);

      assert.equal(m.validateCertificateAssetFile({ name: 'logo.svg', size: 2048, type: 'image/svg+xml' }).valid, false);
      assert.equal(m.validateCertificateAssetFile({ name: 'huge.png', size: 6 * 1024 * 1024, type: 'image/png' }).valid, false);
    });

    it('1.4 manages background fill rectangle and placeholder canvas interpolation', async () => {
      const m = await loadLayoutEditorModule();
      const base = m.createStarterLayout('landscape');
      const tinted = m.setCanvasBackgroundColor(base, '#FFFDF7');
      assert.equal(m.getCanvasBackgroundColor(tinted), '#FFFDF7');
      assert.equal(m.validateLayoutConfig(tinted).valid, true);

      const textPreview = m.resolveSampleTextForCanvas({
        type: 'text',
        text: 'Cert #{{certificate_number}} - {{student_name}}',
        x: 50,
        y: 50,
        width: 300,
        font_family: 'NotoSans',
        font_weight: 'normal',
        font_size: 12,
        color: '#0F172A',
        align: 'left',
        line_gap: 2,
        date_format: 'long',
      });
      assert.match(textPreview, /VW-2026-AB12-CD34-EF - Aarav Sharma/);

      const durationPreview = m.resolveSampleTextForCanvas({
        type: 'placeholder',
        placeholder_key: 'duration_or_grade',
        x: 50,
        y: 80,
        width: 240,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 10,
        color: '#8A6414',
        align: 'center',
        line_gap: 1,
        date_format: 'short',
      });
      assert.match(durationPreview, /Hours/);
    });
  });

  describe('2. Admin Certificate API Client Integration (Mocked)', () => {
    let origWindow;
    beforeEach(() => {
      origWindow = globalThis.window;
      globalThis.window = {
        URL: { createObjectURL: () => 'blob:mock-preview-pdf', revokeObjectURL: () => {} },
      };
    });
    afterEach(() => {
      globalThis.window = origWindow;
    });

    it('2.1 aggregates real stats without fabricating when partial endpoints fail', async () => {
      const { mod, cleanup } = await loadAdminCertificatesApiWithMocks({
        get: async (url, cfg) => {
          if (url === '/api/admin/certificates' && cfg?.params?.status === 'revoked') {
            throw new Error('Transient failure');
          }
          if (url === '/api/admin/certificates') return { data: { pagination: { total: 42 } } };
          if (url === '/api/admin/certificates/templates') return { data: { pagination: { total: 3 } } };
          if (url === '/api/admin/certificates/mappings') return { data: { pagination: { total: 5 } } };
          throw new Error('Unexpected URL');
        },
      });
      try {
        const stats = await mod.fetchAdminCertificateStats();
        assert.equal(stats.totalIssued, 42);
        assert.equal(stats.revokedCount, null);
        assert.equal(stats.templatesCount, 3);
        assert.equal(stats.activeMappingsCount, 5);
      } finally {
        await cleanup();
      }
    });

    it('2.1b calls canonical director-signature GET, POST, and DELETE endpoints cleanly', async () => {
      const calls = [];
      const { mod, cleanup } = await loadAdminCertificatesApiWithMocks({
        get: async (url) => {
          calls.push(['GET', url]);
          return {
            data: {
              data: {
                exists: false,
                asset_path: '/files/certificate-assets/system/director-signature',
                mime_type: null,
                file_size_bytes: 0,
                updated_at: null,
              },
            },
          };
        },
        post: async (url) => {
          calls.push(['POST', url]);
          return {
            data: {
              data: {
                exists: true,
                asset_path: '/files/certificate-assets/system/director-signature',
                mime_type: 'image/png',
                file_size_bytes: 1234,
                updated_at: '2026-12-25T18:00:00Z',
              },
            },
          };
        },
        delete: async (url) => {
          calls.push(['DELETE', url]);
          return {
            data: {
              data: {
                exists: false,
                asset_path: '/files/certificate-assets/system/director-signature',
                mime_type: null,
                file_size_bytes: 0,
                updated_at: null,
              },
            },
          };
        },
      });
      try {
        const initial = await mod.fetchDirectorSignatureStatus();
        assert.equal(initial.exists, false);

        const uploaded = await mod.uploadDirectorSignatureAsset(new Blob(['png'], { type: 'image/png' }));
        assert.equal(uploaded.exists, true);
        assert.equal(uploaded.mime_type, 'image/png');

        const removed = await mod.removeDirectorSignatureAsset();
        assert.equal(removed.exists, false);

        assert.deepEqual(calls, [
          ['GET', '/api/admin/certificates/system-assets/director-signature'],
          ['POST', '/api/admin/certificates/system-assets/director-signature'],
          ['DELETE', '/api/admin/certificates/system-assets/director-signature'],
        ]);
      } finally {
        await cleanup();
      }
    });

    it('2.2 calls B3 endpoints for template lifecycle, preview, mapping, ledger filters, reissue, and revoke', async () => {
      const calls = [];
      const { mod, cleanup } = await loadAdminCertificatesApiWithMocks({
        get: async (url, cfg) => {
          calls.push({ method: 'GET', url, params: cfg?.params });
          return { data: { data: [], pagination: { page: 1, limit: 20, total: 0 } } };
        },
        post: async (url, body) => {
          calls.push({ method: 'POST', url, body });
          if (url.endsWith('/preview')) return { data: new Blob(['%PDF-1.7\n%%EOF']) };
          return { data: { data: { id: 10, certificate_number: 'VW-2026-1' } } };
        },
        patch: async (url, body) => {
          calls.push({ method: 'PATCH', url, body });
          return { data: { data: { id: 1, version_number: 1 } } };
        },
        put: async (url, body) => {
          calls.push({ method: 'PUT', url, body });
          return { data: { data: { course_id: 5 } } };
        },
        delete: async (url) => {
          calls.push({ method: 'DELETE', url });
          return { data: { data: { deleted: true } } };
        },
      });

      try {
        const m = await loadLayoutEditorModule();
        const layout = m.createStarterLayout('landscape');

        await mod.updateTemplateDraftVersion(1, 2, { layout_config_json: layout });
        const preview = await mod.previewTemplateVersionPdf(1, 2, {
          student_name: 'Demo',
          layout_config_json: layout,
        });
        assert.equal(preview.objectUrl, 'blob:mock-preview-pdf');
        await mod.publishTemplateVersion(1, 2, true);
        await mod.upsertCourseCertificateMapping(5, {
          template_id: 1,
          active_template_version_id: 2,
          issuance_policy: 'auto',
          mapping_status: 'active',
        });
        await mod.fetchAdminCertificatesLedger({
          certificate_number: 'VW-2026-1',
          template_id: 1,
          status: 'active',
          issuance_mode: 'reissue',
          issued_from: '2026-01-01',
          issued_to: '2026-12-31',
        });
        await mod.reissueCertificateAdmin(10, {
          reason: 'Updated learner legal name',
          template_version_id: 2,
          refresh_snapshots: true,
        });
        await mod.revokeCertificateAdmin(10, 'Invalidated');

        assert.ok(calls.some((c) => c.method === 'PATCH' && c.url === '/api/admin/certificates/templates/1/versions/2'));
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/templates/1/versions/2/preview' && Boolean(c.body.layout_config_json)));
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/templates/1/versions/2/publish'));
        assert.ok(calls.some((c) => c.method === 'PUT' && c.url === '/api/admin/certificates/mappings/5'));
        assert.ok(calls.some((c) => c.method === 'GET' && c.url === '/api/admin/certificates' && c.params.template_id === 1 && c.params.issued_from === '2026-01-01'));
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/10/reissue'));
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/10/revoke'));
      } finally {
        await cleanup();
      }
    });
  });

  describe('3. Actual React Component Rendering & RBAC Enforcement', () => {
    it('3.1 AdminCertificatesDashboardClient blocks admins lacking certificates permission and renders full portal for authorized admins', async () => {
      const { AdminCertificatesDashboardClient, cleanup } = await loadDashboardClientComponent();
      try {
        const deniedHtml = renderToStaticMarkup(
          React.createElement(AdminCertificatesDashboardClient, {
            user: { id: 88, role: 'admin', permissions: ['dashboard', 'courses'] },
          })
        );
        assert.match(deniedHtml, /Access Restricted/);
        assert.doesNotMatch(deniedHtml, /Certificate Templates/);

        const allowedHtml = renderToStaticMarkup(
          React.createElement(AdminCertificatesDashboardClient, {
            user: { id: 1, role: 'super_admin', permissions: null },
          })
        );
        assert.match(allowedHtml, /Dynamic Certificate Operations/);
        assert.match(allowedHtml, /\+ Create Certificate/);
        assert.match(allowedHtml, /Certificate Templates/);
        assert.match(allowedHtml, /Course Mappings/);
        assert.match(allowedHtml, /Certificate Ledger/);
      } finally {
        await cleanup();
      }
    });

    it('3.2 CertificateLayoutEditor renders editable controls for drafts and enforces immutable mode for published versions', async () => {
      const m = await loadLayoutEditorModule();
      const { CertificateLayoutEditor, cleanup } = await loadLayoutEditorComponent();
      const baseLayout = m.createStarterLayout('landscape');

      const tpl = {
        id: 5,
        name: 'Executive Template',
        slug: 'executive-template',
        status: 'active',
        is_default: true,
        active_version_id: 11,
        created_at: '2026-09-01T00:00:00Z',
        versions: [],
      };

      try {
        const draftHtml = renderToStaticMarkup(
          React.createElement(CertificateLayoutEditor, {
            template: tpl,
            version: {
              id: 12,
              template_id: 5,
              version_number: 2,
              publication_status: 'draft',
              schema_version: 1,
              page_size: 'A4',
              orientation: 'landscape',
              page_width_pt: 842,
              page_height_pt: 595,
              layout_config_json: baseLayout,
              created_at: '2026-09-02T00:00:00Z',
            },
            onBack: () => {},
            onVersionSaved: () => {},
            onVersionCloned: () => {},
            onVersionPublished: () => {},
          })
        );
        assert.match(draftHtml, /Save Draft/);
        assert.match(draftHtml, /Publish v2/);
        assert.match(draftHtml, /Preview PDF/);
        assert.match(draftHtml, /NotoSansDevanagari/);
        assert.doesNotMatch(draftHtml, /Immutable Version Snapshot/);
        assert.doesNotMatch(draftHtml, /accept="[^"]*webp/i, 'Editor must never accept .webp inputs');

        const publishedHtml = renderToStaticMarkup(
          React.createElement(CertificateLayoutEditor, {
            template: tpl,
            version: {
              id: 11,
              template_id: 5,
              version_number: 1,
              publication_status: 'published',
              schema_version: 1,
              page_size: 'A4',
              orientation: 'landscape',
              page_width_pt: 842,
              page_height_pt: 595,
              layout_config_json: baseLayout,
              published_at: '2026-09-01T00:00:00Z',
              created_at: '2026-09-01T00:00:00Z',
            },
            onBack: () => {},
            onVersionSaved: () => {},
            onVersionCloned: () => {},
            onVersionPublished: () => {},
          })
        );
        assert.match(publishedHtml, /Immutable Version Snapshot/);
        assert.match(publishedHtml, /Clone to Editable Draft/);
        assert.doesNotMatch(publishedHtml, /Save Draft/);
        assert.doesNotMatch(publishedHtml, /Publish v1/);
      } finally {
        await cleanup();
      }
    });
  });

  describe('4. Navigation, Read-Only Instructor Guard & Security Contracts', () => {
    it('4.1 admin and instructor layouts link certificates routes and map permissions cleanly', async () => {
      const adminLayout = await fs.readFile(path.join(frontendRoot, 'src/app/(admin)/layout.tsx'), 'utf8');
      const instrLayout = await fs.readFile(path.join(frontendRoot, 'src/app/(instructor)/layout.tsx'), 'utf8');
      const instrPage = await fs.readFile(
        path.join(frontendRoot, 'src/app/(instructor)/instructor/certificates/page.tsx'),
        'utf8'
      );
      const perms = await fs.readFile(path.join(frontendRoot, 'src/lib/admin/permissions.ts'), 'utf8');

      assert.match(adminLayout, /\/admin\/certificates/);
      assert.match(perms, /'\/admin\/certificates':\s*'certificates'/);
      assert.match(instrLayout, /\/instructor\/certificates/);
      assert.match(instrPage, /isReadOnly=\{true\}/);
      assert.doesNotMatch(instrPage, /TemplatesTab|CourseMappingsTab/);
    });

    it('4.2 admin UI files never read localStorage/sessionStorage or display pdf_storage_path', async () => {
      const files = [
        'src/components/admin/certificates/AdminCertificatesDashboardClient.tsx',
        'src/components/admin/certificates/CreateManualCertificateModal.tsx',
        'src/components/admin/certificates/CertificateLayoutEditor.tsx',
        'src/components/admin/certificates/TemplatesTab.tsx',
        'src/components/admin/certificates/CourseMappingsTab.tsx',
        'src/components/admin/certificates/CertificateLedgerTab.tsx',
        'src/components/admin/certificates/AdminCertificateDetailModal.tsx',
      ];
      for (const rel of files) {
        const src = await fs.readFile(path.join(frontendRoot, rel), 'utf8');
        assert.doesNotMatch(src, /localStorage|sessionStorage/, `${rel} must not use browser storage`);
        assert.doesNotMatch(src, /pdf_storage_path|previous_pdf_storage_path/, `${rel} must not reference private filesystem paths`);
      }
    });

    it('4.3 manual certificate API client & helper contract work cleanly with student search, blob preview, and manual issue', async () => {
      const calls = [];
      const { mod, cleanup } = await loadAdminCertificatesApiWithMocks({
        get: async (url, cfg) => {
          calls.push({ method: 'GET', url, params: cfg?.params });
          return { data: { data: [{ id: 42, name: 'Aarav', email: 'a@example.com', status: 'active' }], pagination: { page: 1, limit: 15, total: 1 } } };
        },
        post: async (url, body, cfg) => {
          calls.push({ method: 'POST', url, body, responseType: cfg?.responseType });
          if (url.endsWith('/manual-preview')) {
            return { data: new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }) };
          }
          return { data: { data: { id: 901, certificate_number: 'VW-2026-MANU-0001', issuance_mode: 'manual' } } };
        },
        patch: async () => ({ data: {} }),
        put: async () => ({ data: {} }),
        delete: async () => ({ data: {} }),
      });

      try {
        const stuRes = await mod.searchStudentsForCertificate({ search: 'Aarav', course_id: 9 });
        assert.equal(stuRes.items.length, 1);
        assert.ok(calls.some((c) => c.method === 'GET' && c.url === '/api/admin/users/students' && c.params.search === 'Aarav' && c.params.course_id === 9));

        const prevRes = await mod.previewManualCertificatePdf({ user_id: 42, course_id: 9 });
        assert.ok(prevRes.blob instanceof Blob);
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/manual-preview' && c.responseType === 'blob'));

        const issueRes = await mod.manualIssueCertificateAdmin({
          user_id: 42,
          course_id: 9,
          reason: 'Offline workshop recognition',
        });
        assert.equal(issueRes.issuance_mode, 'manual');
        assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/certificates/manual-issue' && c.body.reason === 'Offline workshop recognition'));
      } finally {
        await cleanup();
      }
    });

    it('4.4 CertificateLedgerTab and AdminCertificateDetailModal render Automatic/Manual controls and manual provenance cleanly', async () => {
      const ledgerSrc = await fs.readFile(
        path.join(frontendRoot, 'src/components/admin/certificates/CertificateLedgerTab.tsx'),
        'utf8'
      );
      const modalSrc = await fs.readFile(
        path.join(frontendRoot, 'src/components/admin/certificates/AdminCertificateDetailModal.tsx'),
        'utf8'
      );
      const createModalSrc = await fs.readFile(
        path.join(frontendRoot, 'src/components/admin/certificates/CreateManualCertificateModal.tsx'),
        'utf8'
      );

      assert.match(ledgerSrc, /\+ Create Certificate/);
      assert.match(ledgerSrc, /Automatic/);
      assert.match(ledgerSrc, /Manual/);
      assert.match(modalSrc, /Manual Issuance Record/);
      assert.match(modalSrc, /Manual \/ Non-Enrolled Record/);
      assert.match(createModalSrc, /ConfirmDialog/);
      assert.match(createModalSrc, /revokeObjectURL/);
      assert.match(createModalSrc, /inFlightSubmitRef/);
      assert.match(createModalSrc, /adminCoursesApi\.getCourses/);
      assert.match(createModalSrc, /courseReqSeqRef/);
      assert.match(createModalSrc, /Retry/);
    });

    it('4.5 CreateManualCertificateModal helpers filter active/published templates, preselect default, build payload, and render modal safely', async () => {
      const utilsTmp = await transpileToTempEsm('src/lib/utils.ts');
      const brandTmp = await transpileToTempEsm('src/config/brand.ts');
      const verifyHelperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
      const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');
      const clientStubTmp = path.join(__dirname, `.tmp_b5_mc_c_${Date.now()}.mjs`);
      await fs.writeFile(clientStubTmp, `export const apiClient = { get: async () => ({ data: { data: [] } }), post: async () => ({ data: {} }) }; export default apiClient;`, 'utf8');
      const adminCertApiTmp = await transpileToTempEsm('src/lib/api/admin-certificates.ts', (src) =>
        src
          .replace(`'./client'`, JSON.stringify(pathToFileURL(clientStubTmp).href))
          .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
          .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(verifyHelperTmp).href))
      );
      const adminCourseApiTmp = await transpileToTempEsm('src/lib/api/admin-courses.ts', (src) =>
        src
          .replace(`'./client'`, JSON.stringify(pathToFileURL(clientStubTmp).href))
          .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      );
      const badgeTmp = await transpileToTempEsm('src/components/ui/badge.tsx', (s) =>
        s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
      );
      const buttonTmp = await transpileToTempEsm('src/components/ui/button.tsx', (s) =>
        s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
      );
      const inputTmp = await transpileToTempEsm('src/components/ui/input.tsx', (s) =>
        s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
      );
      const dialogTmp = path.join(__dirname, `.tmp_b5_mc_dlg_${Date.now()}.mjs`);
      await fs.writeFile(
        dialogTmp,
        `import React from 'react';
         export function Dialog({ isOpen, title, children }) {
           return isOpen ? React.createElement('div', { role: 'dialog' }, title ? React.createElement('h2', null, title) : null, children) : null;
         }`,
        'utf8'
      );
      const confirmTmp = path.join(__dirname, `.tmp_b5_mc_cf_${Date.now()}.mjs`);
      await fs.writeFile(confirmTmp, `export function ConfirmDialog() { return null; }`, 'utf8');
      const toastTmp = path.join(__dirname, `.tmp_b5_mc_ts_${Date.now()}.mjs`);
      await fs.writeFile(toastTmp, `export function useToast() { return { toast() {} }; }`, 'utf8');

      const modalTmp = await transpileToTempEsm(
        'src/components/admin/certificates/CreateManualCertificateModal.tsx',
        (src) =>
          `import React from 'react';\n` +
          src
            .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
            .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
            .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
            .replace(`'@/components/ui/confirm-dialog'`, JSON.stringify(pathToFileURL(confirmTmp).href))
            .replace(`'@/components/ui/dialog'`, JSON.stringify(pathToFileURL(dialogTmp).href))
            .replace(`'@/components/ui/input'`, JSON.stringify(pathToFileURL(inputTmp).href))
            .replace(`'@/components/ui/toast'`, JSON.stringify(pathToFileURL(toastTmp).href))
            .replace(`'@/config/brand'`, JSON.stringify(pathToFileURL(brandTmp).href))
            .replace(`'@/lib/api/admin-certificates'`, JSON.stringify(pathToFileURL(adminCertApiTmp).href))
            .replace(`'@/lib/api/admin-courses'`, JSON.stringify(pathToFileURL(adminCourseApiTmp).href))
      );

      try {
        const mod = await import(`${pathToFileURL(modalTmp).href}?t=${Date.now()}`);

        const sampleTemplates = [
          {
            id: 59,
            name: 'Vidyarthiwala Official Navy & Gold',
            slug: 'vidyarthiwala-navy-gold-default',
            status: 'active',
            is_default: true,
            active_version_id: 84,
            active_version_number: 1,
            active_version_status: 'published',
            created_at: '2026-12-25',
          },
          {
            id: 60,
            name: 'Custom Honors Track',
            slug: 'custom-honors',
            status: 'active',
            is_default: false,
            active_version_id: 85,
            active_version_number: 2,
            active_version_status: 'published',
            created_at: '2026-12-25',
          },
          {
            id: 61,
            name: 'Draft Template',
            slug: 'draft-template',
            status: 'draft',
            is_default: false,
            active_version_id: null,
            active_version_status: 'draft',
            created_at: '2026-12-25',
          },
          {
            id: 62,
            name: 'Archived Template',
            slug: 'archived-template',
            status: 'archived',
            is_default: false,
            active_version_id: 86,
            active_version_status: 'published',
            created_at: '2026-12-25',
          },
        ];

        const selectable = mod.filterSelectableTemplates(sampleTemplates);
        assert.deepEqual(selectable.map((t) => t.id), [59, 60]);
        assert.equal(mod.resolveDefaultTemplateId(selectable, null), '59');
        assert.equal(mod.resolveDefaultTemplateId(selectable, 60), '60');
        assert.equal(mod.resolveDefaultTemplateId(selectable, 999), '59');
        assert.equal(mod.formatCourseDurationLabel(40), '40 Hours');

        const payload = mod.buildManualCertificateSubmissionPayload({
          studentId: 12,
          courseId: 505,
          templateId: 59,
          studentName: 'Aarav Sharma',
          courseName: 'DATA Science Internship',
          completionDate: '2026-12-24',
          issueDate: '2026-12-25',
          durationOrGrade: '40 Hours | A+',
          organizationName: 'Vidyarthiwala',
          instructorName: 'Dr. Rao',
          certificateType: 'Certificate of Completion',
          reason: 'Offline cohort verified',
        });
        assert.equal(payload.user_id, 12);
        assert.equal(payload.course_id, 505);
        assert.equal(payload.template_id, 59);
        assert.equal(payload.course_name, 'DATA Science Internship');

        const html = renderToStaticMarkup(
          React.createElement(mod.CreateManualCertificateModal, {
            isOpen: true,
            onClose: () => {},
          })
        );
        assert.match(html, /Create &amp; Issue Manual Certificate/);
        assert.match(html, /Select student, course, and template to enable preview\./);
        assert.match(html, /No active courses found in catalog\./);
        assert.match(html, /No active published templates found/);
      } finally {
        for (const f of [
          modalTmp,
          toastTmp,
          confirmTmp,
          dialogTmp,
          inputTmp,
          buttonTmp,
          badgeTmp,
          adminCourseApiTmp,
          adminCertApiTmp,
          clientStubTmp,
          endpointsTmp,
          verifyHelperTmp,
          brandTmp,
          utilsTmp,
        ]) {
          await fs.unlink(f).catch(() => {});
        }
      }
    });
  });
});
