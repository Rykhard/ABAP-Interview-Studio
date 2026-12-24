const test = require('node:test');
const assert = require('node:assert/strict');
const { environment, testClient, signIn, SITE } = require('./accounts/fixture.cjs');
const ids = require('../server/accounts/ids.json');

const [q, other] = ids.questions;
const [exercise] = ids.exercises;
const collection = { id: 'list-1', title: 'Private label', createdAt: '', questionIds: [other, q] };
const data = {
  language: 'ru', theme: 'dark', answerView: 'summary',
  reading: { size: '17', layout: 'balanced', focus: false, format: 'developer' },
  learning: { level: 'Advanced', sort: 'id' },
  lastQuestion: other, bookmarks: [q, other], visited: [q], views: { [q]: 'guided' },
  progress: { [q]: true }, ratings: { [q]: 3, [other]: 1 },
  quiz: { attempts: { [ids.quizzes[0]]: { tries: 1, correct: 1, lastCorrect: true } }, mastered: [ids.quizzes[0]] },
  coding: [[exercise, 'pass']], collections: { version: 1, collections: [collection] },
  templates: [{ name: 'Core', role: 'architect', profile: 'cloud', topics: ['rap'], ids: [q], exercise }],
  rapid: [{ name: 'RAP', ids: ids.rapid.slice(0, 10) }],
  plan: { topics: ['abap', 'rap'], role: 'senior', count: 10 }
};
function setup(t) {
  const env = environment();
  t.after(() => env.USER_DB.close());
  return env;
}
async function account(env, id = 101) {
  const client = testClient(env);
  const response = await signIn(client, id);
  assert.equal(response.headers.get('Location'), SITE + '/?login=ok');
  assert.equal((await client.api('session')).status, 200);
  return client;
}
const post = (client, content = data, revision = 0) => client.api('sync', { revision, data: content });

test('D1 migrations match Better Auth and profile reads use only two queries', async t => {
  const env = setup(t);
  const { identity } = await import('../server/accounts/identity.mjs');
  await identity(env, true).api.getSession({ headers: new Headers() });
  assert.ok(env.USER_DB.stats.some(query => query.includes('pragma_table_info')));
  const client = await account(env);
  env.USER_DB.stats.length = 0;
  const response = await client.api('session');
  assert.equal(response.status, 200);
  assert.equal(env.USER_DB.stats.length, 2);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  assert.deepEqual(Object.keys(response.body.user).sort(), ['email', 'id', 'name']);
  assert.equal(JSON.stringify(response.body).includes('token'), false);
});

test('both OAuth starts use only the correct identity scopes and a fixed callback', async t => {
  const env = setup(t);
  const client = testClient(env);
  for (const provider of ['google', 'github']) {
    const { status, body, headers } = await client.api('login', { provider });
    assert.equal(status, 200);
    const url = new URL(body.url);
    assert.equal(url.origin, provider === 'google' ? 'https://accounts.google.com' : 'https://github.com');
    assert.equal(url.searchParams.get('redirect_uri'), SITE + '/api/auth/callback/' + provider);
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(url.searchParams.get('state').length >= 24);
    const scopes = url.searchParams.get('scope').split(/[ ,]+/).sort();
    assert.deepEqual(scopes, provider === 'google' ? ['email', 'openid', 'profile'] : ['user:email']);
    assert.ok(!body.url.includes(env[provider.toUpperCase() + '_CLIENT_SECRET']));
    const cookie = headers.getSetCookie().find(c => c.startsWith('__Secure-studio.oauth_state='));
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Secure;/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.doesNotMatch(cookie, /Domain=/i);
  }
  for (const bad of [{ provider: 'unknown' }, { provider: 'github', callbackURL: SITE }, { provider: 'google', scopes: [] }]) {
    assert.equal((await client.api('login', bad)).status, 400);
  }
  assert.equal((await client.send('/api/auth/sign-up/email')).status, 404);
  assert.equal((await client.send('/api/auth/get-session')).status, 404);
});

test('callbacks reject missing state, invalid provider and unverified email without a session', async t => {
  const env = setup(t), client = testClient(env);
  const response = await client.send('/api/auth/callback/google?code=unused', { method: 'GET' });
  assert.equal(response.headers.get('Location'), SITE + '/?login=failed');
  assert.equal((await client.send('/api/auth/callback/other', { method: 'GET' })).status, 404);
  const blocked = await signIn(client, 999, 'unverified@example.test', false);
  assert.equal(blocked.headers.get('Location'), SITE + '/?login=failed');
  assert.equal((await client.api('session')).status, 401);
  assert.equal(env.USER_DB.sqlite.prepare('select count(*) as n from "user"').get().n, 0);
});

test('sessions are HttpOnly and host-local, provider credentials and metadata are discarded', async t => {
  const env = setup(t), client = testClient(env);
  const response = await signIn(client, 7);
  const cookie = response.headers.getSetCookie().find(c => c.startsWith('__Secure-studio.session_token='));
  assert.ok(cookie && /HttpOnly/i.test(cookie) && /Secure;/i.test(cookie) && /SameSite=Lax/i.test(cookie));
  assert.doesNotMatch(cookie, /Domain=|Max-Age=|Expires=/i);
  const creds = env.USER_DB.sqlite.prepare('SELECT accessToken,refreshToken,idToken,password FROM account').get();
  assert.ok(Object.values(creds).every(value => value === null));
  assert.ok(Object.values(env.USER_DB.sqlite.prepare('SELECT ipAddress,userAgent FROM session').get()).every(v => v === null));
  assert.equal((await client.api('session')).status, 200);
  const second = await account(env, 7);
  assert.equal(client.user, second.user);
  assert.deepEqual((await client.api('security')).body, { connected: ['github'], sessions: 2 });
  assert.equal((await client.api('logout-others')).status, 200);
  assert.equal((await second.api('session')).status, 401);
  assert.equal((await client.api('logout')).status, 200);
  assert.equal((await client.api('session')).status, 401);
  assert.equal(env.USER_DB.sqlite.prepare('select count(*) as n from session').get().n, 0);
});

test('persistent cookies require a deliberate device choice, leaving login state temporary', async t => {
  const client = testClient(setup(t));
  const result = await signIn(client, 901, undefined, true, true);
  const cookies = result.headers.getSetCookie();
  for (const key of ['__Secure-studio.session_token=', 'studio_signed=']) {
    assert.ok(cookies.some(value => value.startsWith(key) && /Max-Age=604800/i.test(value)));
  }
  assert.equal(client.jar.has('studio_remember'), false);
  assert.equal(client.jar.has('__Secure-studio.oauth_state'), false);
});

test('no account access in previews or unconfigured environments, anonymous provider checks use no SQL', async t => {
  const env = setup(t);
  const client = testClient(env);
  assert.deepEqual((await client.api('providers')).body.providers, ['google', 'github']);
  assert.equal(env.USER_DB.stats.length, 0);
  const { accountService } = await import('../server/accounts/service.mjs');
  const preview = new Request('https://preview.pages.dev/api/account/session', { method: 'POST' });
  assert.equal((await accountService(preview, env)).status, 404);
  const inactive = testClient({});
  assert.deepEqual((await inactive.api('providers')).body.providers, []);
  assert.equal((await inactive.api('login', { provider: 'google' })).status, 503);
});

test('same-origin and size checks run before database access, with bounded JSON input', async t => {
  const env = setup(t), client = testClient(env);
  for (const headers of [{ Origin: 'https://elsewhere.test' }, { Origin: 'null' },
    { 'Sec-Fetch-Site': 'cross-site' }, { 'X-Studio-Request': '' }]) {
    assert.equal((await client.api('session', {}, { headers })).status, 403);
  }
  assert.equal((await client.api('session', {}, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await client.send('/api/account/logout', { method: 'GET' })).status, 405);
  assert.equal((await client.send('/api/account/login', { body: '{' })).status, 400);
  assert.equal((await client.api('login', { provider: 'x'.repeat(1025) })).status, 413);
  assert.equal((await client.api('sync', { data: 'x'.repeat(205000) })).status, 413);
  assert.equal(env.USER_DB.stats.length, 0);
});

test('optimistic updates protect two devices, a second user and a tab with a stale identity', async t => {
  const env = setup(t), a = await account(env), b = await account(env, 202);
  assert.equal((await post(a)).body.revision, 1);
  assert.deepEqual((await a.api('session')).body.data, data);
  assert.deepEqual((await b.api('session')).body.data, {});
  assert.equal((await post(a, { bookmarks: [] })).status, 409);
  assert.equal((await b.api('sync', { revision: 1, data }, { headers: { 'X-Studio-Account': a.user } })).body.error, 'identity_changed');
  const second = await account(env);
  assert.equal((await post(second, { ...data, theme: 'light' }, 1)).status, 200);
  assert.equal((await post(a, {}, 1)).status, 409);
  assert.equal((await a.api('session')).body.data.theme, 'light');
  assert.equal((await post(b, {}, 1)).status, 409);
  assert.equal((await post(b, {})).status, 200);
  assert.equal((await testClient(env).api('sync', { data, revision: 0 })).status, 401);
});

test('allowlisted shape rejects vacancies, notes, unknown catalog IDs, code in progress, and duplicate lists', async t => {
  const client = await account(setup(t));
  for (const invalid of [
    { owner: '123' }, { notes: 'Jane' }, { vacancy: 'No' }, { theme: 'blue' }, { bookmarks: ['bad'] },
    { templates: [{ ...data.templates[0], vacancy: 'private' }] }, { progress: { constructor: true } },
    { coding: [[exercise, 'seen', 'draft']] }, { quiz: { attempts: null, mastered: [] } }, { rapid: [null] },
    { ratings: { [q]: 4 } }, { views: { [q]: [] } }, { collections: { version: 1, collections: [collection, collection] } }
  ]) assert.equal((await post(client, invalid)).status, 400);
});

test('private drafts require explicit writes with version checks and never load with the profile', async t => {
  const env = setup(t), a = await account(env), b = await account(env, 202);
  const create = { exercise, revision: 0, source: 'DATA(x) = 2.' };
  const first = (await a.api('save-draft', create)).body.revision;
  assert.ok(first > 0);
  assert.equal((await a.api('save-draft', create)).status, 409);
  assert.equal((await b.api('draft', { exercise })).body.revision, 0);
  assert.equal((await a.api('draft', { exercise })).body.source, create.source);
  assert.equal((await a.api('save-draft', { ...create, source: 'x'.repeat(12289) })).status, 413);
  assert.equal(JSON.stringify((await a.api('session')).body).includes(create.source), false);
  const current = (await a.api('save-draft', { ...create, revision: first, source: 'DATA(x) = 3.' })).body.revision;
  assert.equal(current, first + 1);
  assert.equal((await a.api('save-draft', { exercise, revision: current, source: null })).body.revision, 0);
  assert.equal((await a.api('draft', { exercise })).body.revision, 0);
  assert.equal((await a.api('save-draft', create)).status, 200);
  assert.equal((await a.api('save-draft', { ...create, revision: first })).status, 409);
});

test('shared snapshots are opaque, immutable, time-limited, question-only and owner-revocable', async t => {
  const env = setup(t), a = await account(env), b = await account(env, 202);
  const guest = testClient(env);
  await post(a);
  const publish = { collection: collection.id };
  assert.equal((await b.api('share', publish)).status, 404);
  const { token, id } = (await a.api('share', publish)).body;
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(env.USER_DB.sqlite.prepare('select * from shared_list').get()).includes(token));
  assert.deepEqual((await b.api('shares')).body.links, []);
  await b.api('revoke', { id });
  await post(a, { ...data, collections: { version: 1, collections: [] } }, 1);
  const opened = await guest.api('open', { token });
  assert.deepEqual(Object.keys(opened.body).sort(), ['expires', 'questionIds']);
  assert.deepEqual(opened.body.questionIds, collection.questionIds);
  await a.api('revoke', { id });
  assert.equal((await guest.api('open', { token })).status, 404);
  await post(a, data, 2);
  const expiring = (await a.api('share', publish)).body.token;
  env.USER_DB.sqlite.exec('UPDATE shared_list SET expires=0');
  assert.equal((await guest.api('open', { token: expiring })).status, 404);
});

test('confirmed erasure cascades to sessions, drafts, identities and links, preserving other owners', async t => {
  const env = setup(t), a = await account(env), b = await account(env, 202);
  const second = await account(env);
  await post(a);
  await post(b);
  await a.api('save-draft', { exercise, revision: 0, source: 'DATA(k) = 1.' });
  const { token } = (await a.api('share', { collection: collection.id })).body;
  const report = (await a.api('export')).body;
  assert.deepEqual(report.data, data);
  assert.equal(report.drafts.length, 1);
  assert.equal(report.identities[0].providerId, 'github');
  assert.ok(!JSON.stringify(report).includes(token));
  assert.equal((await a.api('delete', { confirmation: 'no' })).status, 400);
  assert.equal((await a.api('delete', { confirmation: 'DELETE' })).status, 200);
  assert.equal((await second.api('session')).status, 401);
  assert.equal((await testClient(env).api('open', { token })).status, 404);
  assert.deepEqual((await b.api('session')).body.data, data);
  for (const table of ['account', 'session', 'workspace', 'user', 'draft', 'shared_list']) {
    assert.equal(env.USER_DB.sqlite.prepare('select count(*) as n from "' + table + '"').get().n,
      ['draft', 'shared_list'].includes(table) ? 0 : 1);
  }
  assert.equal((await b.api('logout')).status, 200);
});

test('older sessions require reauthentication for export, linking and deletion', async t => {
  const env = setup(t), a = await account(env);
  env.USER_DB.sqlite.prepare('UPDATE session SET createdAt=?').run(new Date(Date.now() - 600000).toISOString());
  for (const [action, payload] of [['delete', { confirmation: 'DELETE' }], ['link', { provider: 'google' }], ['export', {}]]) {
    assert.equal((await a.api(action, payload)).body.error, 'reauthenticate');
  }
  assert.equal((await a.api('session')).status, 200);
});

test('login limits are persistent across clients and do not store raw IP addresses', async t => {
  const env = setup(t);
  for (let i = 0; i < 16; i++) {
    const response = await testClient(env).api('login', { provider: 'github' });
    assert.equal(response.status, i === 15 ? 429 : 200);
  }
  const bucket = env.USER_DB.sqlite.prepare('SELECT * FROM request_window').get();
  assert.equal(bucket.hits, 15);
  assert.doesNotMatch(bucket.bucket, /192\.0\.2\.1/);
});
