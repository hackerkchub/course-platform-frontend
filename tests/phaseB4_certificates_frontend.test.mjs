/**
 * Phase B Batch B4: Student Certificate Dashboard & Public Certificate Verification Tests
 *
 * Uses TypeScript transpilation (`typescript.transpileModule`) and `react-dom/server`
 * to exercise real production helper modules, API client functions (with mocked fetch/apiClient),
 * and actual React component rendering without external test frameworks.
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
  if (replacerFn) {
    src = replacerFn(src);
  }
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
    `.tmp_b4_${path.basename(relPath).replace(/[^A-Za-z0-9]/g, '_')}_${Date.now()}_${Math.random().toString(36).slice(2)}.mjs`
  );
  await fs.writeFile(tmpFile, transpiled, 'utf8');
  return tmpFile;
}

async function loadVerificationHelperModule() {
  const tmpFile = await transpileToTempEsm('src/lib/certificates/verification.ts');
  try {
    return await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

async function loadCertificatesApiWithMocks({ mockApiClient, mockConfigUrl = 'https://api.vidyarthiwala.live' }) {
  const helperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');

  const clientStub = `
    export const apiClient = globalThis.__B4_MOCK_API_CLIENT;
    export default apiClient;
  `;
  const clientTmp = path.join(__dirname, `.tmp_b4_client_${Date.now()}.mjs`);
  await fs.writeFile(clientTmp, clientStub, 'utf8');

  const configStub = `
    export function getClientApiBaseUrl() { return ${JSON.stringify(mockConfigUrl)}; }
  `;
  const configTmp = path.join(__dirname, `.tmp_b4_config_${Date.now()}.mjs`);
  await fs.writeFile(configTmp, configStub, 'utf8');

  const apiTmp = await transpileToTempEsm('src/lib/api/certificates.ts', (src) =>
    src
      .replace(`'./client'`, JSON.stringify(pathToFileURL(clientTmp).href))
      .replace(`'./config'`, JSON.stringify(pathToFileURL(configTmp).href))
      .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(helperTmp).href))
  );

  globalThis.__B4_MOCK_API_CLIENT = mockApiClient;

  return {
    mod: await import(`${pathToFileURL(apiTmp).href}?t=${Date.now()}`),
    cleanup: async () => {
      delete globalThis.__B4_MOCK_API_CLIENT;
      for (const f of [apiTmp, helperTmp, endpointsTmp, clientTmp, configTmp]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

async function loadCertificateDetailModalComponent() {
  const helperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const brandTmp = await transpileToTempEsm('src/config/brand.ts');
  const utilsTmp = await transpileToTempEsm('src/lib/utils.ts');
  const badgeTmp = await transpileToTempEsm('src/components/ui/badge.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const buttonTmp = await transpileToTempEsm('src/components/ui/button.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const nextLinkTmp = path.join(__dirname, `.tmp_b4_link_${Date.now()}.mjs`);
  await fs.writeFile(
    nextLinkTmp,
    `import React from 'react'; export default function Link({ href, children, ...props }) { return React.createElement('a', { href: String(href), ...props }, children); }`,
    'utf8'
  );

  const modalTmp = await transpileToTempEsm('src/components/student/CertificateDetailModal.tsx', (src) =>
    `import React from 'react';\n` +
    src
      .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
      .replace(`'next/link'`, JSON.stringify(pathToFileURL(nextLinkTmp).href))
      .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
      .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
      .replace(`'@/config/brand'`, JSON.stringify(pathToFileURL(brandTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(helperTmp).href))
      .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );

  const mod = await import(`${pathToFileURL(modalTmp).href}?t=${Date.now()}`);
  return {
    CertificateDetailModal: mod.CertificateDetailModal,
    cleanup: async () => {
      for (const f of [modalTmp, badgeTmp, buttonTmp, utilsTmp, brandTmp, helperTmp, nextLinkTmp]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

async function loadVerifyClientComponent() {
  const helperTmp = await transpileToTempEsm('src/lib/certificates/verification.ts');
  const brandTmp = await transpileToTempEsm('src/config/brand.ts');
  const utilsTmp = await transpileToTempEsm('src/lib/utils.ts');
  const endpointsTmp = await transpileToTempEsm('src/lib/api/endpoints.ts');

  const configStubTmp = path.join(__dirname, `.tmp_b4_vcfg_${Date.now()}.mjs`);
  await fs.writeFile(configStubTmp, `export function getClientApiBaseUrl() { return 'https://api.vidyarthiwala.live'; }`, 'utf8');
  const clientStubTmp = path.join(__dirname, `.tmp_b4_vc_${Date.now()}.mjs`);
  await fs.writeFile(clientStubTmp, `export const apiClient = {}; export default apiClient;`, 'utf8');

  const apiTmp = await transpileToTempEsm('src/lib/api/certificates.ts', (src) =>
    src
      .replace(`'./client'`, JSON.stringify(pathToFileURL(clientStubTmp).href))
      .replace(`'./config'`, JSON.stringify(pathToFileURL(configStubTmp).href))
      .replace(`'./endpoints'`, JSON.stringify(pathToFileURL(endpointsTmp).href))
      .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(helperTmp).href))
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
  const errorStateTmp = await transpileToTempEsm('src/components/ui/error-state.tsx', (s) =>
    s
      .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
      .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
  );
  const inputTmp = await transpileToTempEsm('src/components/ui/input.tsx', (s) =>
    s.replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );
  const nextLinkTmp = path.join(__dirname, `.tmp_b4_vlink_${Date.now()}.mjs`);
  await fs.writeFile(
    nextLinkTmp,
    `import React from 'react'; export default function Link({ href, children, ...props }) { return React.createElement('a', { href: String(href), ...props }, children); }`,
    'utf8'
  );
  const nextNavTmp = path.join(__dirname, `.tmp_b4_vnav_${Date.now()}.mjs`);
  await fs.writeFile(
    nextNavTmp,
    `export function useRouter() { return { push() {} }; }`,
    'utf8'
  );

  const verifyCompTmp = await transpileToTempEsm(
    'src/components/certificates/CertificateVerificationClient.tsx',
    (src) =>
      `import React from 'react';\n` +
      src
        .replace(/^import React,\s*\{([^}]*)\}\s+from\s+'react';/m, `const {$1} = React;`)
        .replace(`'next/link'`, JSON.stringify(pathToFileURL(nextLinkTmp).href))
        .replace(`'next/navigation'`, JSON.stringify(pathToFileURL(nextNavTmp).href))
        .replace(`'@/components/ui/badge'`, JSON.stringify(pathToFileURL(badgeTmp).href))
        .replace(`'@/components/ui/button'`, JSON.stringify(pathToFileURL(buttonTmp).href))
        .replace(`'@/components/ui/card'`, JSON.stringify(pathToFileURL(cardTmp).href))
        .replace(`'@/components/ui/error-state'`, JSON.stringify(pathToFileURL(errorStateTmp).href))
        .replace(`'@/components/ui/input'`, JSON.stringify(pathToFileURL(inputTmp).href))
        .replace(`'@/config/brand'`, JSON.stringify(pathToFileURL(brandTmp).href))
        .replace(`'@/lib/api/certificates'`, JSON.stringify(pathToFileURL(apiTmp).href))
        .replace(`'@/lib/certificates/verification'`, JSON.stringify(pathToFileURL(helperTmp).href))
        .replace(`'@/lib/utils'`, JSON.stringify(pathToFileURL(utilsTmp).href))
  );

  const mod = await import(`${pathToFileURL(verifyCompTmp).href}?t=${Date.now()}`);
  return {
    CertificateVerificationClient: mod.CertificateVerificationClient,
    cleanup: async () => {
      for (const f of [
        verifyCompTmp,
        nextNavTmp,
        nextLinkTmp,
        inputTmp,
        errorStateTmp,
        cardTmp,
        buttonTmp,
        badgeTmp,
        apiTmp,
        clientStubTmp,
        configStubTmp,
        endpointsTmp,
        utilsTmp,
        brandTmp,
        helperTmp,
      ]) {
        await fs.unlink(f).catch(() => {});
      }
    },
  };
}

describe('Phase B Batch B4: Student & Public Certificate Verification Frontend Suite', () => {
  const sampleActiveCert = {
    id: 401,
    certificate_number: 'VW-2026-AB12-CD34-EF',
    course_id: 12,
    course_slug: 'full-stack-engineering',
    course_name_snapshot: 'Full Stack Web Engineering',
    student_name_snapshot: 'Aarav Mehta',
    organization_snapshot: 'Vidyarthiwala',
    instructor_name_snapshot: 'Dr. Priya Nair',
    certificate_type: 'Master Certification',
    course_completed_at: '2026-08-10T10:00:00Z',
    issued_at: '2026-08-11T10:00:00Z',
    status: 'active',
    issuance_mode: 'auto',
    reissue_count: 0,
    last_reissued_at: null,
    revoked_at: null,
    template_id: 2,
    template_version_id: 4,
    template_name: 'Executive Dark Navy',
    template_version_number: 2,
    has_pdf: true,
    verification_url: 'https://vidyarthiwala.live/verify/tok123456789abcdef',
  };

  describe('1. Pure Verification Helpers & Validation', () => {
    it('1.1 normalizes whitespace and validates identifier characters safely', async () => {
      const h = await loadVerificationHelperModule();

      assert.deepEqual(h.normalizeCertificateIdentifier('  VW-2026-AB12-CD34-EF  '), {
        valid: true,
        normalized: 'VW-2026-AB12-CD34-EF',
      });
      assert.equal(h.normalizeCertificateIdentifier('  GDX-2025-1111  ').valid, true);

      assert.equal(h.normalizeCertificateIdentifier('ab').valid, false);
      assert.equal(h.normalizeCertificateIdentifier('VW<script>').valid, false);
      assert.equal(h.normalizeCertificateIdentifier('-bad-leading-dash').valid, false);
    });

    it('1.2 derives distinct status metadata for active, reissued, and revoked certificates', async () => {
      const h = await loadVerificationHelperModule();

      const active = h.getCertificateStatusMeta({ status: 'active', issuance_mode: 'auto', reissue_count: 0 });
      assert.equal(active.state, 'active');
      assert.equal(active.canDownload, true);

      const reissued = h.getCertificateStatusMeta({ status: 'active', issuance_mode: 'reissue', reissue_count: 1 });
      assert.equal(reissued.state, 'reissued');
      assert.equal(reissued.label, 'Active (Reissued)');
      assert.equal(reissued.canDownload, true);

      const revoked = h.getCertificateStatusMeta({ status: 'revoked', issuance_mode: 'reissue', reissue_count: 1 });
      assert.equal(revoked.state, 'revoked');
      assert.equal(revoked.canDownload, false);
    });

    it('1.3 extracts and sanitizes backend Content-Disposition filenames with safe fallback', async () => {
      const h = await loadVerificationHelperModule();

      assert.equal(
        h.extractDownloadFilename('attachment; filename="certificate-VW-2026-ABCD.pdf"', 'VW-2026-ABCD'),
        'certificate-VW-2026-ABCD.pdf'
      );
      assert.equal(
        h.extractDownloadFilename("attachment; filename*=UTF-8''custom%20cert.pdf", 'VW-1'),
        'custom cert.pdf'
      );
      assert.equal(
        h.extractDownloadFilename('attachment; filename="../../etc/passwd"', 'VW-99'),
        '____etc_passwd.pdf'
      );
      assert.equal(h.extractDownloadFilename(undefined, 'VW-2026-XYZ'), 'certificate-VW-2026-XYZ.pdf');
    });

    it('1.4 converts verification_url to active app-relative /verify/<token> path without hardcoding origin', async () => {
      const h = await loadVerificationHelperModule();

      assert.equal(
        h.getVerifyPathForCertificate({
          certificate_number: 'VW-1',
          verification_url: 'https://vidyarthiwala.live/verify/opaqueToken99',
        }),
        '/verify/opaqueToken99'
      );
    });
  });

  describe('2. Student Certificates API Client & Binary PDF Download (Mocked)', () => {
    let origFetch;
    let origWindow;
    let origDocument;

    beforeEach(() => {
      origFetch = globalThis.fetch;
      origWindow = globalThis.window;
      origDocument = globalThis.document;
    });

    afterEach(() => {
      globalThis.fetch = origFetch;
      globalThis.window = origWindow;
      globalThis.document = origDocument;
    });

    it('2.1 fetches paginated student certificates, eligible list, and certificate detail cleanly', async () => {
      const { mod, cleanup } = await loadCertificatesApiWithMocks({
        mockApiClient: {
          get: async (url) => {
            if (url === '/api/certificates/me') {
              return {
                data: {
                  success: true,
                  data: [sampleActiveCert],
                  pagination: { page: 1, limit: 12, total: 1 },
                },
              };
            }
            if (url === '/api/certificates/me/eligible') {
              return {
                data: {
                  success: true,
                  data: { eligible_count: 0, eligible_courses: [] },
                },
              };
            }
            if (url === '/api/certificates/401') {
              return { data: { success: true, data: sampleActiveCert } };
            }
            throw new Error(`Unexpected GET ${url}`);
          },
          post: async () => ({ data: { success: true, data: sampleActiveCert } }),
        },
      });

      try {
        const list = await mod.fetchStudentCertificates({ page: 1, limit: 12 });
        assert.equal(list.items.length, 1);
        assert.equal(list.total, 1);
        assert.equal(list.items[0].certificate_number, 'VW-2026-AB12-CD34-EF');

        const eligible = await mod.fetchStudentEligibleCertificates();
        assert.equal(eligible.eligible_count, 0);

        const detail = await mod.fetchStudentCertificateDetail(401);
        assert.equal(detail.template_name, 'Executive Dark Navy');
      } finally {
        await cleanup();
      }
    });

    it('2.2 preserves backend Content-Disposition PDF filename on download and rejects empty blobs', async () => {
      const clickedDownloads = [];
      let revokedUrls = [];
      globalThis.window = {
        URL: {
          createObjectURL: () => 'blob:mock-cert-pdf',
          revokeObjectURL: (u) => revokedUrls.push(u),
        },
        setTimeout: (fn) => {
          fn();
          return 0;
        },
      };
      globalThis.document = {
        createElement: () => ({
          href: '',
          download: '',
          style: {},
          click() {
            clickedDownloads.push({ href: this.href, download: this.download });
          },
        }),
        body: {
          appendChild() {},
          removeChild() {},
        },
      };

      const { mod, cleanup } = await loadCertificatesApiWithMocks({
        mockApiClient: {
          get: async () => ({
            data: new Blob(['%PDF-1.4\n%MOCKPDF\n%%EOF'], { type: 'application/pdf' }),
            headers: {
              'content-disposition': 'attachment; filename="certificate-VW-2026-AB12-CD34-EF.pdf"',
            },
          }),
        },
      });

      try {
        const dl = await mod.downloadStudentCertificatePdf(401, 'VW-2026-AB12-CD34-EF');
        assert.equal(dl.filename, 'certificate-VW-2026-AB12-CD34-EF.pdf');
        assert.equal(clickedDownloads.length, 1);
        assert.equal(clickedDownloads[0].download, 'certificate-VW-2026-AB12-CD34-EF.pdf');
        assert.deepEqual(revokedUrls, ['blob:mock-cert-pdf']);
      } finally {
        await cleanup();
      }
    });

    it('2.3 handles 401 session expiration, 403 unauthorized, and empty/corrupt download failures safely', async () => {
      const { mod, cleanup } = await loadCertificatesApiWithMocks({
        mockApiClient: {
          get: async (url) => {
            if (url === '/api/certificates/999/download') {
              const err = new Error('Forbidden');
              err.isAxiosError = true;
              err.response = {
                status: 403,
                data: new Blob([JSON.stringify({ success: false, message: 'C:\\secret\\path leak' })]),
              };
              throw err;
            }
            const err = new Error('Unauthorized');
            err.isAxiosError = true;
            err.response = { status: 401, data: new Blob([JSON.stringify({ success: false })]) };
            throw err;
          },
        },
      });

      try {
        await assert.rejects(
          () => mod.downloadStudentCertificatePdf(999, 'VW-999'),
          (err) => {
            assert.equal(err.statusCode, 403);
            assert.equal(err.message.includes('C:\\secret'), false, 'Must never expose filesystem path');
            return true;
          }
        );

        await assert.rejects(
          () => mod.downloadStudentCertificatePdf(100, 'VW-100'),
          (err) => {
            assert.equal(err.statusCode, 401);
            assert.match(err.message, /session has expired/i);
            return true;
          }
        );
      } finally {
        await cleanup();
      }
    });

    it('2.4 distinguishes valid, revoked, superseded, 404 invalid, and 429/500 retryable errors on public verify', async () => {
      const { mod, cleanup } = await loadCertificatesApiWithMocks({ mockApiClient: {} });

      try {
        // Active
        globalThis.fetch = async (url) => {
          assert.ok(url.startsWith('https://api.vidyarthiwala.live/api/certificates/verify/'));
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                is_valid: true,
                status: 'active',
                certificate_number: 'VW-2026-AB12-CD34-EF',
                student_name: 'Aarav Mehta',
                course_name: 'Full Stack Web Engineering',
                organization: 'Vidyarthiwala',
                message: 'Certificate is authentic.',
              },
            }),
            { status: 200 }
          );
        };
        const activeOutcome = await mod.verifyCertificatePublic('tok_valid_123');
        assert.equal(activeOutcome.kind, 'result');
        assert.equal(activeOutcome.data.status, 'active');
        assert.equal(activeOutcome.data.is_valid, true);
        assert.ok(activeOutcome.data.verified_at);

        // Revoked (no revocation reason exposed)
        globalThis.fetch = async () =>
          new Response(
            JSON.stringify({
              success: true,
              data: {
                is_valid: false,
                status: 'revoked',
                certificate_number: 'VW-2026-REVOKED-01',
                course_name: 'Full Stack Web Engineering',
                revoked_at: '2026-09-01T00:00:00Z',
                message: 'This certificate has been revoked and is no longer valid.',
              },
            }),
            { status: 200 }
          );
        const revokedOutcome = await mod.verifyCertificatePublic('tok_revoked');
        assert.equal(revokedOutcome.kind, 'result');
        assert.equal(revokedOutcome.data.status, 'revoked');
        assert.equal(revokedOutcome.data.is_valid, false);

        // Superseded
        globalThis.fetch = async () =>
          new Response(
            JSON.stringify({
              success: true,
              data: {
                is_valid: false,
                status: 'superseded',
                certificate_number: 'VW-2026-AB12-CD34-EF',
                course_name: 'Full Stack Web Engineering',
                superseded_at: '2026-09-02T00:00:00Z',
                message: 'This verification token has been superseded.',
              },
            }),
            { status: 200 }
          );
        const supersededOutcome = await mod.verifyCertificatePublic('tok_old');
        assert.equal(supersededOutcome.kind, 'result');
        assert.equal(supersededOutcome.data.status, 'superseded');

        // 404 Not Found
        globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status: 404 });
        const notFoundOutcome = await mod.verifyCertificatePublic('VW-UNKNOWN-123');
        assert.equal(notFoundOutcome.kind, 'result');
        assert.equal(notFoundOutcome.data.status, 'not_found');

        // 500 Server Error -> must return retryable error, NEVER not_found
        globalThis.fetch = async () => new Response('Internal Server Error', { status: 500 });
        const serverErrOutcome = await mod.verifyCertificatePublic('VW-2026-AB12-CD34-EF');
        assert.equal(serverErrOutcome.kind, 'error');
        assert.equal(serverErrOutcome.retryable, true);
        assert.equal(serverErrOutcome.statusCode, 500);

        // 429 Rate Limit -> retryable error
        globalThis.fetch = async () => new Response('Too Many Requests', { status: 429 });
        const rateLimitOutcome = await mod.verifyCertificatePublic('VW-2026-AB12-CD34-EF');
        assert.equal(rateLimitOutcome.kind, 'error');
        assert.equal(rateLimitOutcome.statusCode, 429);
        assert.equal(rateLimitOutcome.retryable, true);
      } finally {
        await cleanup();
      }
    });
  });

  describe('3. Actual React Component Rendering (CertificateDetailModal)', () => {
    it('3.1 renders native <dialog> for active, reissued, and revoked certificates without exposing internal secrets', async () => {
      const { CertificateDetailModal, cleanup } = await loadCertificateDetailModalComponent();

      try {
        const activeHtml = renderToStaticMarkup(
          React.createElement(CertificateDetailModal, {
            certificate: sampleActiveCert,
            isOpen: true,
            onClose: () => {},
            onDownload: () => {},
          })
        );
        assert.match(activeHtml, /<dialog\b/);
        assert.match(activeHtml, /aria-labelledby="/);
        assert.match(activeHtml, /Aarav Mehta/);
        assert.match(activeHtml, /Full Stack Web Engineering/);
        assert.match(activeHtml, /VW-2026-AB12-CD34-EF/);
        assert.match(activeHtml, /Executive Dark Navy · v2/);
        assert.match(activeHtml, /Download PDF/);
        assert.equal(activeHtml.includes('tok123456789abcdef'), true); // only inside verify href

        const reissuedHtml = renderToStaticMarkup(
          React.createElement(CertificateDetailModal, {
            certificate: {
              ...sampleActiveCert,
              issuance_mode: 'reissue',
              reissue_count: 2,
              last_reissued_at: '2026-09-05T10:00:00Z',
            },
            isOpen: true,
            onClose: () => {},
            onDownload: () => {},
          })
        );
        assert.match(reissuedHtml, /Active \(Reissued\)/);
        assert.match(reissuedHtml, /2 revisions/);

        const revokedHtml = renderToStaticMarkup(
          React.createElement(CertificateDetailModal, {
            certificate: {
              ...sampleActiveCert,
              status: 'revoked',
              revoked_at: '2026-09-10T10:00:00Z',
              revocation_reason: 'CONFIDENTIAL_INTERNAL_AUDIT_NOTE',
              pdf_storage_path: '/var/private/certs/secret.pdf',
            },
            isOpen: true,
            onClose: () => {},
            onDownload: () => {},
          })
        );
        assert.match(revokedHtml, /Certificate Revoked/);
        assert.doesNotMatch(revokedHtml, /Download PDF/, 'Revoked modal must not expose PDF download button');
        assert.doesNotMatch(revokedHtml, /CONFIDENTIAL_INTERNAL_AUDIT_NOTE/, 'Never render internal revocation reason');
        assert.doesNotMatch(revokedHtml, /secret\.pdf/, 'Never render private filesystem path');
      } finally {
        await cleanup();
      }
    });

    it('3.2 renders CertificateVerificationClient lookup form & loading state with accessible labels and hints', async () => {
      const { CertificateVerificationClient, cleanup } = await loadVerifyClientComponent();
      try {
        const lookupHtml = renderToStaticMarkup(
          React.createElement(CertificateVerificationClient, { initialIdentifier: '' })
        );
        assert.match(lookupHtml, /Verify a Certificate/);
        assert.match(lookupHtml, /<label[^>]*for="[^"]+"/);
        assert.match(lookupHtml, /aria-describedby="/);
        assert.match(lookupHtml, /Verify Certificate/);
        assert.doesNotMatch(lookupHtml, /Checking credential registry/);

        const loadingHtml = renderToStaticMarkup(
          React.createElement(CertificateVerificationClient, { initialIdentifier: 'VW-2026-AB12-CD34-EF' })
        );
        assert.match(loadingHtml, /Checking credential registry/);
        assert.match(loadingHtml, /value="VW-2026-AB12-CD34-EF"/);
      } finally {
        await cleanup();
      }
    });
  });

  describe('4. Navigation, Accessibility, SEO & Security Wiring', () => {
    it('4.1 student portal navigation and dashboard link to /student/certificates', async () => {
      const studentLayoutSrc = await fs.readFile(path.join(frontendRoot, 'src/app/(student)/layout.tsx'), 'utf8');
      const dashboardSrc = await fs.readFile(path.join(frontendRoot, 'src/app/(student)/student/dashboard/page.tsx'), 'utf8');

      assert.match(studentLayoutSrc, /\/student\/certificates/);
      assert.match(studentLayoutSrc, /Certificates/);
      assert.match(dashboardSrc, /\/student\/certificates/);
    });

    it('4.2 public /verify routes declare noindex and omit PII from metadata/OpenGraph', async () => {
      const verifyIndexPage = await fs.readFile(path.join(frontendRoot, 'src/app/(public)/verify/page.tsx'), 'utf8');
      const verifyParamPage = await fs.readFile(path.join(frontendRoot, 'src/app/(public)/verify/[identifier]/page.tsx'), 'utf8');

      for (const pageSrc of [verifyIndexPage, verifyParamPage]) {
        assert.match(pageSrc, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
      }
      // Must NOT fetch backend certificate record inside generateMetadata
      assert.doesNotMatch(verifyParamPage, /generateMetadata/);
    });

    it('4.3 student and verification components avoid localStorage tokens and localhost hardcoding', async () => {
      const clientSrc = await fs.readFile(path.join(frontendRoot, 'src/components/student/StudentCertificatesClient.tsx'), 'utf8');
      const verifyClientSrc = await fs.readFile(path.join(frontendRoot, 'src/components/certificates/CertificateVerificationClient.tsx'), 'utf8');
      const apiSrc = await fs.readFile(path.join(frontendRoot, 'src/lib/api/certificates.ts'), 'utf8');

      for (const src of [clientSrc, verifyClientSrc, apiSrc]) {
        assert.doesNotMatch(src, /localStorage|sessionStorage/);
        assert.doesNotMatch(src, /localhost:5000|127\.0\.0\.1:5000/);
      }

      // Duplicate download protection & accessible retry controls present
      assert.match(clientSrc, /downloadingIds\[cert\.id\]/);
      assert.match(verifyClientSrc, /Retry Verification/);
      assert.match(verifyClientSrc, /aria-describedby/);
    });
  });
});
