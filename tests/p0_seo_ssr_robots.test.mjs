import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

async function loadTranspiledServerModule(cookiesMockImpl) {
  const siteUrlSrc = readFrontend('src/lib/api/config.ts');
  const cookieFnSrc =
    cookiesMockImpl ||
    "const cookies = async () => ({ has: () => false, toString: () => '' });";
  const serverSrc = readFrontend('src/lib/api/server.ts')
    .replace("import { cookies } from 'next/headers';", cookieFnSrc)
    .replace("import { getServerBackendUrl } from './config';", siteUrlSrc);

  const jsBody = ts.transpileModule(serverSrc, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  }).outputText;

  const tmpPath = path.join(import.meta.dirname, `.tmp_p0_server_${process.pid}_${Date.now()}.mjs`);
  fs.writeFileSync(tmpPath, jsBody, 'utf8');
  try {
    return await import(`${pathToFileURL(tmpPath).href}?t=${Date.now()}`);
  } finally {
    fs.unlinkSync(tmpPath);
  }
}

async function loadTranspiledRobotsFn() {
  const siteUrlSrc = readFrontend('src/lib/site-url.ts').replace('export default getSiteUrl;', '');
  const robotsSrc = readFrontend('src/app/robots.ts')
    .replace("import { MetadataRoute } from 'next';", '')
    .replace("import { getSiteUrl } from '@/lib/site-url';", siteUrlSrc)
    .replace(': MetadataRoute.Robots', '');

  const jsBody = ts.transpileModule(robotsSrc, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  }).outputText;

  const tmpPath = path.join(import.meta.dirname, '.tmp_p0_robots_eval.mjs');
  fs.writeFileSync(tmpPath, jsBody, 'utf8');
  try {
    const mod = await import(`${pathToFileURL(tmpPath).href}?t=${Date.now()}`);
    return mod.default;
  } finally {
    fs.unlinkSync(tmpPath);
  }
}

describe('P0-1 & P0-2 Verification: SSR Resilience, Auth Isolation & Dynamic robots.txt', () => {
  const origFetch = globalThis.fetch;
  const origSecret = process.env.INTERNAL_SSR_SECRET;
  let serverMod = null;

  beforeEach(async () => {
    serverMod = await loadTranspiledServerModule();
    serverMod.clearPublicServerCacheForTesting();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    if (origSecret === undefined) {
      delete process.env.INTERNAL_SSR_SECRET;
    } else {
      process.env.INTERNAL_SSR_SECRET = origSecret;
    }
    if (serverMod) {
      serverMod.clearPublicServerCacheForTesting();
    }
  });

  it('1. P0-2: robots.ts exports dynamic = force-dynamic and produces valid vidyarthiwala.live rules', async () => {
    const robotsSrc = readFrontend('src/app/robots.ts');
    assert.ok(
      robotsSrc.includes("export const dynamic = 'force-dynamic'"),
      'robots.ts must opt out of stale build-time static caching'
    );

    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const robotsFn = await loadTranspiledRobotsFn();
    const rules = robotsFn();
    process.env.NODE_ENV = prevNodeEnv;

    assert.equal(rules.sitemap, 'https://vidyarthiwala.live/sitemap.xml');
    assert.equal(JSON.stringify(rules).includes('guidexa.in'), false);

    const wildcardRule = Array.isArray(rules.rules) ? rules.rules[0] : rules.rules;
    assert.equal(wildcardRule.disallow.includes('/search'), false, '/search should be crawlable so Googlebot can read its noindex tag');
    assert.equal(wildcardRule.disallow.includes('/login'), false, '/login should be crawlable so Googlebot can read its noindex tag');
    assert.equal(wildcardRule.disallow.includes('/unauthorized'), false, '/unauthorized should be crawlable so Googlebot can read its noindex tag');
    for (const disallowed of ['/api/', '/admin/', '/instructor/', '/student/', '/dashboard/', '/counsellor/']) {
      assert.ok(wildcardRule.disallow.includes(disallowed), `Private route ${disallowed} must remain disallowed`);
    }
    for (const allowed of ['/courses', '/categories', '/instructors', '/blog']) {
      assert.ok(wildcardRule.allow.includes(allowed), `Public route ${allowed} must remain crawlable`);
    }
  });

  it('2. P0-2: deploy.yml preserves safety exclusions and guards against stale robots.txt or guidexa.in', () => {
    const deployYml = readFrontend('.github/workflows/deploy.yml');
    assert.ok(deployYml.includes('dangerous-clean-slate: false'), 'Must preserve dangerous-clean-slate: false');
    assert.ok(deployYml.includes('.htaccess*'), 'Must preserve .htaccess* exclusion');
    assert.ok(deployYml.includes('.env*'), 'Must preserve .env* exclusion');
    assert.ok(deployYml.includes('guidexa'), 'Deploy verification must guard against stale guidexa.in robots output');
    assert.equal(fs.existsSync(path.join(FRONTEND_ROOT, 'public/robots.txt')), false, 'Static public/robots.txt must not exist');
  });

  it('3. P0-1: serverFetch coalesces concurrent public GET calls, caches within TTL, and attaches HMAC headers without client leakage', async () => {
    const secret = 'abcdef0123456789abcdef0123456789abcdef0123456789';
    process.env.INTERNAL_SSR_SECRET = secret;

    let fetchCount = 0;
    let capturedHeaders = null;

    globalThis.fetch = async (url, init) => {
      fetchCount += 1;
      capturedHeaders = init?.headers;
      await new Promise((r) => setTimeout(r, 25));
      return new Response(
        JSON.stringify({ success: true, data: [{ id: 1, slug: 'ai-agents' }] }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    };

    const { serverFetch } = serverMod;

    // 10 concurrent identical public SSR requests -> 1 upstream fetch
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        serverFetch('/api/courses?limit=9', { publicCache: true, revalidate: 60 })
      )
    );
    assert.equal(fetchCount, 1, 'Concurrent public calls must coalesce into 1 backend request');
    assert.equal(results.length, 10);

    // Subsequent call within TTL -> still 1 upstream fetch
    await serverFetch('/api/courses?limit=9', { publicCache: true, revalidate: 60 });
    assert.equal(fetchCount, 1, 'Subsequent call within TTL must hit in-memory public cache');

    // Verify valid HMAC headers were generated and no Cookie header sent
    const ts = capturedHeaders.get('x-ssr-timestamp');
    const sig = capturedHeaders.get('x-ssr-signature');
    assert.ok(ts && sig, 'HMAC SSR headers must be present when INTERNAL_SSR_SECRET is set');
    assert.equal(capturedHeaders.get('cookie'), null, 'Public cache requests must never attach user cookies');

    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${ts}:GET:/api/courses?limit=9`)
      .digest('hex');
    assert.equal(sig, expectedSig, 'SSR HMAC signature must verify cleanly');

    // Client files must never reference INTERNAL_SSR_SECRET
    const clientApi = readFrontend('src/lib/api/client.ts');
    assert.equal(clientApi.includes('INTERNAL_SSR_SECRET'), false);
  });

  it('4. P0-1: serverFetch serves stale-if-error cache gracefully on backend HTTP 429 while still propagating 404', async () => {
    let mode = 'ok';
    globalThis.fetch = async (url) => {
      if (String(url).includes('/api/courses/missing-course')) {
        return new Response(JSON.stringify({ success: false, message: 'Not found' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (mode === '429') {
        return new Response(
          JSON.stringify({ success: false, message: 'Too many requests' }),
          { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '60' } }
        );
      }
      return new Response(
        JSON.stringify({ success: true, data: { basic: { id: 42, slug: 'ai-agents' } } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    };

    const { serverFetch } = serverMod;

    // Warm cache with short TTL
    const initial = await serverFetch('/api/courses/ai-agents', { publicCache: true, revalidate: 0.001 });
    assert.equal(initial.data.basic.id, 42);

    await new Promise((r) => setTimeout(r, 15));
    mode = '429';

    // Backend returns 429 after fresh TTL expiry -> stale-if-error keeps page alive with real course data!
    const fallback = await serverFetch('/api/courses/ai-agents', { publicCache: true, revalidate: 0.001 });
    assert.equal(fallback.data.basic.id, 42);

    // 404 must still reject cleanly so Next.js notFound() triggers
    await assert.rejects(
      () => serverFetch('/api/courses/missing-course', { publicCache: true, revalidate: 60 }),
      (err) => err?.status === 404
    );
  });

  it('5. P0-1: Public SSR routes use cached catalog helpers and no raw uncached course/category/homepage calls remain', () => {
    const publicFilesWithCachedHelpers = [
      'src/app/(public)/page.tsx',
      'src/app/(public)/courses/page.tsx',
      'src/app/(public)/courses/[slug]/page.tsx',
      'src/app/(public)/categories/page.tsx',
      'src/app/(public)/categories/[slug]/page.tsx',
      'src/app/(public)/categories/[slug]/[subSlug]/page.tsx',
      'src/app/(public)/instructors/page.tsx',
      'src/app/(public)/instructors/[id]/page.tsx',
    ];

    for (const rel of publicFilesWithCachedHelpers) {
      const src = readFrontend(rel);
      assert.equal(
        src.includes("cache: 'no-store'"),
        rel === 'src/app/(public)/courses/[slug]/page.tsx',
        `${rel} must not unconditionally force cache: no-store on public SSR`
      );
    }

    const catalogHelper = readFrontend('src/lib/api/public-catalog.server.ts');
    const homepageHelper = readFrontend('src/lib/api/homepage.server.ts');
    assert.ok(catalogHelper.includes("from 'react'") && catalogHelper.includes('cache('), 'public-catalog.server.ts must deduplicate with React cache()');
    assert.ok(homepageHelper.includes("from 'react'") && homepageHelper.includes('cache('), 'homepage.server.ts must deduplicate with React cache()');

    // Private auth verification must remain uncached
    const authServer = readFrontend('src/lib/auth/server-auth.ts');
    assert.ok(authServer.includes("cache: 'no-store'"), 'verifyServerSession must remain strictly uncached');
  });

  it('6. P0-1: Authenticated requests bypass publicCache, forward cookies, enforce cache: no-store, and never attach SSR exemption signatures', async () => {
    process.env.INTERNAL_SSR_SECRET = 'abcdef0123456789abcdef0123456789abcdef0123456789';
    const authedServerMod = await loadTranspiledServerModule(
      "const cookies = async () => ({ has: (name) => name === 'access_token', toString: () => 'access_token=user-jwt-1' });"
    );

    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push(init);
      return new Response(
        JSON.stringify({ success: true, data: { enrolled: true } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    };

    await authedServerMod.serverFetch('/api/courses/ai-agents', { cache: 'no-store' });
    await authedServerMod.serverFetch('/api/courses/ai-agents', { cache: 'no-store' });

    assert.equal(calls.length, 2, 'Authenticated requests must never be cached across calls');
    assert.equal(calls[0].cache, 'no-store');
    assert.equal(calls[0].headers.get('cookie'), 'access_token=user-jwt-1');
    assert.equal(calls[0].headers.get('x-ssr-signature'), null, 'Authenticated requests must never send SSR rate-limit bypass headers');
  });
});
