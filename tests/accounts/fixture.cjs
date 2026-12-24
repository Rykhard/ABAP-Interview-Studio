// Real Better Auth routes with a disposable SQLite implementation of the D1 contract.
// No provider, token or test session is made available to the production bundle.
const { DatabaseSync } = require('node:sqlite');
const { readFileSync, readdirSync } = require('node:fs');
const { randomBytes } = require('node:crypto');

const SITE = 'https://abap-interview-studio.pages.dev';
function migrations() {
  const directory = 'server/account-migrations';
  return readdirSync(directory).filter(name => name.endsWith('.sql')).sort().map(name =>
    readFileSync(directory + '/' + name, 'utf8'));
}
function d1() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  migrations().forEach(sql => sqlite.exec(sql));
  const stats = [];
  const prepare = (sql, params = []) => {
    const read = () => {
      stats.push(sql);
      const stmt = sqlite.prepare(sql);
      const results = stmt.all(...params);
      const meta = sqlite.prepare('SELECT changes() AS changes, last_insert_rowid() AS last_row_id').get();
      return { results, meta, success: true };
    };
    return {
      bind: (...values) => prepare(sql, values),
      all: read, run: read,
      first() { return read().results[0] || null; }
    };
  };
  return {
    sqlite, stats, prepare, exec: value => sqlite.exec(value),
    batch(batch) {
      sqlite.exec('BEGIN');
      try {
        const results = batch.map(item => item.all());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => sqlite.close()
  };
}
function environment(origin = SITE) {
  return {
    USER_DB: d1(), BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
    GITHUB_CLIENT_ID: 'test-github', GITHUB_CLIENT_SECRET: randomBytes(24).toString('hex'),
    GOOGLE_CLIENT_ID: 'test-google', GOOGLE_CLIENT_SECRET: randomBytes(24).toString('hex'),
    STUDIO_LOCAL_ORIGIN: origin === SITE ? undefined : origin
  };
}
function testClient(env) {
  const origin = env.STUDIO_LOCAL_ORIGIN || SITE;
  const jar = new Map();
  let user;
  async function send(path, options = {}) {
    const { accountService } = await import('../../server/accounts/service.mjs');
    const req = new Request(origin + path, { method: options.method || 'POST', ...options, headers: {
      Origin: origin, 'X-Studio-Request': '1', 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin',
      'CF-Connecting-IP': '192.0.2.1', Cookie: [...jar].map(pair => pair.join('=')).join('; '),
      ...(user ? { 'X-Studio-Account': user } : {}), ...options.headers
    } });
    const res = await accountService(req, env);
    for (const cookie of res.headers.getSetCookie()) {
      const pair = cookie.split(';')[0];
      const key = pair.slice(0, pair.indexOf('='));
      const value = pair.slice(key.length + 1);
      if (value) jar.set(key, value);
      else jar.delete(key);
    }
    const body = res.status === 303 ? null : await res.json();
    if (body?.user) user = body.user.id;
    return { status: res.status, headers: res.headers, body };
  }
  const api = (action, data = {}, opts) => send('/api/account/' + action, { body: JSON.stringify(data), ...opts });
  return { send, api, jar, get user() { return user; } };
}
function fakeGitHub(id = 100, email = 'reader-' + id + '@example.test', verified = true) {
  return async request => {
    const url = new URL(typeof request === 'string' || request instanceof URL ? request : request.url);
    const route = url.host + url.pathname;
    if (route === 'github.com/login/oauth/access_token') {
      return Response.json({ access_token: 'temporary-test-value', token_type: 'bearer', scope: 'user:email' });
    }
    if (route === 'api.github.com/user') return Response.json({ id, name: 'Reader ' + id, login: 'reader', email: null });
    if (route === 'api.github.com/user/emails') return Response.json([{ email, verified, primary: true }]);
    throw new Error('Unexpected request in provider fixture');
  };
}
async function signIn(client, id, email, verified = true, remember = false) {
  const { body, status } = await client.api('login', { provider: 'github', remember });
  if (status !== 200) throw new Error('OAuth start failed ' + status + ' ' + body.error);
  const state = new URL(body.url).searchParams.get('state');
  const real = globalThis.fetch;
  globalThis.fetch = fakeGitHub(id, email, verified);
  try {
    return await client.send('/api/auth/callback/github?code=fixture&state=' + state, {
      method: 'GET', headers: { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://github.com' }
    });
  } finally { globalThis.fetch = real; }
}
module.exports = { SITE, migrations, environment, testClient, fakeGitHub, signIn };
