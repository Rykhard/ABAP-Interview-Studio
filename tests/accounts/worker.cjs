// Run after "npm run check:pages". Only remote identity responses are replaced.
// Requests pass through the compiled Pages router, Better Auth and local workerd D1.
const { Miniflare, Response: WorkerResponse } = require('miniflare');
const { randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { gzipSync } = require('node:zlib');
const assert = require('node:assert/strict');
const { SITE, migrations, fakeGitHub } = require('./fixture.cjs');
const { firebaseFixture } = require('./firebase.cjs');

async function createWorker(origin = SITE, email = false) {
  const scriptPath = 'tmp/pages-function/index.js';
  const size = gzipSync(readFileSync(scriptPath)).length;
  assert.ok(size < 1024 * 1024, 'Review account service bundle growth');
  let reader = 123;
  const firebase = firebaseFixture();
  const text = value => ({ type: 'text', value });
  const random = () => text(randomBytes(48).toString('base64url'));
  const config = {
    name: 'studio', compatibilityDate: '2026-10-01',
    manifest: {
      mainModule: 'index.mjs', modulesRoot: process.cwd(),
      modules: { 'index.mjs': { type: 'esm', contents: readFileSync(scriptPath, 'utf8') } }
    },
    env: {
      ...(origin === SITE ? {} : { STUDIO_LOCAL_ORIGIN: text(origin) }),
      USER_DB: { type: 'd1', id: 'accounts' },
      BETTER_AUTH_SECRET: random(),
      GITHUB_CLIENT_ID: text('test-github'), GITHUB_CLIENT_SECRET: random(),
      GOOGLE_CLIENT_ID: text('test-google'), GOOGLE_CLIENT_SECRET: random(),
      ...(email ? { FIREBASE_WEB_API_KEY: random(), FIREBASE_EMAIL_ENABLED: text('true') } : {}),
      ASSETS: { type: 'fetcher', handler: () => new WorkerResponse('Missing route', { status: 404 }) }
    }
  };
  const dev = {
    outboundService: { type: 'fetcher', async handler(request) {
      const result = new URL(request.url).hostname === 'identitytoolkit.googleapis.com'
        ? await firebase.send(request.url, { body: await request.text(), headers: {
          'X-Firebase-Locale': request.headers.get('X-Firebase-Locale') } })
        : await fakeGitHub(reader)(request);
      return new WorkerResponse(await result.text(), { status: result.status, headers: { 'Content-Type': 'application/json' } });
    } }
  };
  const mf = new Miniflare({ workers: [{ config, dev }], cf: false, logRequests: false, enableDevRegistry: false });
  try {
    const db = await mf.getD1Database('USER_DB');
    for (const migration of migrations()) {
      const statements = migration.replace(/--.*$/gm, '').split(';').map(line => line.trim()).filter(Boolean);
      await db.batch(statements.map(sql => db.prepare(sql)));
    }
    return { mf, db, size, firebase, as: id => { reader = id; } };
  } catch (error) {
    await mf.dispose();
    throw error;
  }
}
async function smoke() {
  const { mf, db, size } = await createWorker();
  const jar = new Map(), timings = {};
  try {
    let owner;
    async function run(name, payload = {}, path) {
      const start = performance.now();
      const response = await mf.dispatchFetch(SITE + (path || '/api/account/' + name), {
        method: path ? 'GET' : 'POST',
        redirect: 'manual',
        headers: {
          'Content-Type': 'application/json', 'X-Studio-Request': '1',
          'Sec-Fetch-Site': path ? 'cross-site' : 'same-origin', Origin: path ? 'https://github.com' : SITE,
          Cookie: [...jar].map(c => c.join('=')).join('; '),
          ...(owner ? { 'X-Studio-Account': owner } : {})
        }, body: path ? undefined : JSON.stringify(payload)
      });
      timings[name] = Math.round(performance.now() - start);
      for (const cookie of response.headers.getSetCookie()) {
        const pair = cookie.split(';')[0], key = pair.slice(0, pair.indexOf('='));
        const value = pair.slice(key.length + 1);
        if (value) jar.set(key, value);
        else jar.delete(key);
      }
      assert.equal(response.status, path ? 303 : 200, name + ' HTTP ' + response.status);
      if (path) return response.headers.get('Location');
      const body = await response.json();
      if (body.user) owner = body.user.id;
      return body;
    }
    assert.deepEqual((await run('providers')).providers, ['google', 'github']);
    const { url } = await run('login', { provider: 'github' });
    const state = new URL(url).searchParams.get('state');
    const location = await run('callback', {}, '/api/auth/callback/github?code=fixture&state=' + state);
    assert.equal(location, SITE + '/?login=ok');
    assert.ok(jar.has('__Secure-studio.session_token'));
    const session = await run('session');
    assert.equal(session.user.name, 'Reader 123');
    assert.equal(session.revision, 0);
    const data = { bookmarks: ['ABAP-01'] };
    assert.deepEqual(await run('sync', { revision: 0, data }), { revision: 1 });
    assert.deepEqual((await run('session')).data, data);
    assert.deepEqual((await run('security')).connected, ['github']);
    assert.equal((await run('export')).data.bookmarks[0], 'ABAP-01');
    assert.equal((await run('delete', { confirmation: 'DELETE' })).done, true);
    for (const name of ['user', 'account', 'session', 'workspace']) {
      assert.equal((await db.prepare('SELECT count(*) AS n FROM "' + name + '"').first()).n, 0);
    }
    console.log('Compiled Pages and D1 integration passed. Gzip bytes', size, 'Local elapsed ms', timings);
  } finally { await mf.dispose(); }
}
if (require.main === module) smoke().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { createWorker };
