import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { pathToFileURL } from 'node:url';

const FRONTEND_ROOT = fs.existsSync('frontend')
  ? path.resolve('frontend')
  : path.resolve('.');

async function loadConfigModule() {
  const srcPath = path.join(FRONTEND_ROOT, 'src/lib/api/config.ts');
  const source = fs.readFileSync(srcPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const tmpFile = path.join(FRONTEND_ROOT, 'tests/.tmp-api-config.mjs');
  fs.writeFileSync(tmpFile, transpiled.outputText, 'utf8');
  try {
    return await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
}

describe('Vidyarthiwala Production API Routing & Rewrites', () => {
  test('1. Production browser requests resolve directly to https://api.vidyarthiwala.live (never frontend origin or localhost)', async () => {
    const { getClientApiBaseUrl } = await loadConfigModule();

    assert.equal(
      getClientApiBaseUrl(
        { NODE_ENV: 'production', BACKEND_URL: 'https://api.vidyarthiwala.live' },
        true
      ),
      'https://api.vidyarthiwala.live'
    );

    // Even if localhost accidentally leaks into env during prod build, prod browser enforces api.vidyarthiwala.live
    assert.equal(
      getClientApiBaseUrl(
        { NODE_ENV: 'production', BACKEND_URL: 'http://localhost:5000' },
        true
      ),
      'https://api.vidyarthiwala.live'
    );

    // Trailing slash and /api suffix normalization
    assert.equal(
      getClientApiBaseUrl(
        { NODE_ENV: 'production', BACKEND_URL: 'https://api.vidyarthiwala.live/api/' },
        true
      ),
      'https://api.vidyarthiwala.live'
    );
  });

  test('2. Development browser preserves localhost same-origin proxy configuration', async () => {
    const { getClientApiBaseUrl, getServerBackendUrl } = await loadConfigModule();

    assert.equal(
      getClientApiBaseUrl(
        { NODE_ENV: 'development', BACKEND_URL: 'http://localhost:5000' },
        true
      ),
      ''
    );

    assert.equal(
      getServerBackendUrl({ NODE_ENV: 'development', BACKEND_URL: 'http://localhost:5000' }),
      'http://localhost:5000'
    );
  });

  test('3. apiClient uses withCredentials: true and Accept header, and client.ts/server.ts use centralized config', () => {
    const clientSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/lib/api/client.ts'), 'utf8');
    const serverSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/lib/api/server.ts'), 'utf8');
    const authSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/lib/auth/server-auth.ts'), 'utf8');

    assert.ok(clientSrc.includes('getClientApiBaseUrl()'));
    assert.ok(clientSrc.includes('withCredentials: true'));
    assert.ok(clientSrc.includes("Accept: 'application/json'"));
    assert.ok(serverSrc.includes('getServerBackendUrl()'));
    assert.ok(authSrc.includes('getServerBackendUrl()'));
  });

  test('4. next.config.ts exposes BACKEND_URL and disables /api proxy in production while preserving dev rewrite', () => {
    const nextCfg = fs.readFileSync(path.join(FRONTEND_ROOT, 'next.config.ts'), 'utf8');
    assert.ok(nextCfg.includes('NEXT_PUBLIC_API_BASE_URL: backendUrl'));
    assert.ok(nextCfg.includes('if (!isProd)'));
    assert.ok(nextCfg.includes("source: '/api/:path*'"));
    assert.ok(nextCfg.includes("source: '/files/:path*'"));
  });
});
