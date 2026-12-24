// An isolated provider for the authorization-code flow. No live Google project or inbox is used.
const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign, randomUUID } = require('node:crypto');
const { environment, testClient, signIn, SITE } = require('./accounts/fixture.cjs');
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const kid = randomUUID();
const jwk = { ...publicKey.export({ format: 'jwk' }), kid, use: 'sig', alg: 'RS256' };
const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url');

function setup(t) {
  const env = environment();
  t.after(() => env.USER_DB.close());
  return env;
}
async function google(client, email, { verified = true, link = false, subject = 'google-reader' } = {}) {
  const start = await client.api(link ? 'link' : 'login', { provider: 'google' });
  assert.equal(start.status, 200);
  const target = new URL(start.body.url);
  const now = Math.floor(Date.now() / 1000);
  const profile = {
    iss: 'https://accounts.google.com', aud: target.searchParams.get('client_id'),
    sub: subject, name: 'Google Reader', email, email_verified: verified, iat: now, exp: now + 300,
    nonce: target.searchParams.get('nonce') || undefined
  };
  const message = [encode({ alg: 'RS256', kid, typ: 'JWT' }), encode(profile)].join('.');
  const token = message + '.' + sign('sha256', Buffer.from(message), privateKey).toString('base64url');
  const real = globalThis.fetch;
  try {
    globalThis.fetch = async request => {
      const url = new URL(typeof request === 'string' || request instanceof URL ? request : request.url);
      if (url.origin + url.pathname === 'https://oauth2.googleapis.com/token') {
        return Response.json({ id_token: token, access_token: randomUUID(), token_type: 'Bearer', expires_in: 300 });
      }
      if (url.origin + url.pathname === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
      throw Error('Unexpected Google fixture request');
    };
    return await client.send('/api/auth/callback/google?code=fixture&state=' + target.searchParams.get('state'), {
      method: 'GET', headers: { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://accounts.google.com' }
    });
  } finally { globalThis.fetch = real; }
}

test('verified Google sign-in creates one account and discards all provider tokens', async t => {
  const env = setup(t), client = testClient(env);
  const email = 'reader@example.test';
  const callback = await google(client, email);
  assert.equal(callback.headers.get('Location'), SITE + '/?login=ok');
  assert.equal((await client.api('session')).body.user.email, email);
  assert.deepEqual((await client.api('security')).body.connected, ['google']);
  const row = env.USER_DB.sqlite.prepare('select * from account').get();
  for (const key of ['accessToken', 'refreshToken', 'idToken', 'password']) assert.equal(row[key], null);
  const second = testClient(env);
  await google(second, email);
  assert.equal((await second.api('session')).body.user.id, client.user);
  assert.equal((await client.api('security')).body.sessions, 2);
});

test('unverified Google identities cannot start a session', async t => {
  const env = setup(t), client = testClient(env);
  const callback = await google(client, 'unverified@example.test', { verified: false });
  assert.notEqual(callback.headers.get('Location'), SITE + '/?login=ok');
  assert.equal((await client.api('session')).status, 401);
  assert.equal(env.USER_DB.sqlite.prepare('SELECT count(*) AS n FROM session').get().n, 0);
});

test('a matching email alone does not link accounts, explicit linking preserves the existing workspace', async t => {
  const env = setup(t), client = testClient(env), other = testClient(env);
  const email = 'owner@example.test';
  await signIn(client, 132, email);
  const owner = (await client.api('session')).body.user.id;
  const data = { bookmarks: ['ABAP-01'] };
  assert.equal((await client.api('sync', { revision: 0, data })).status, 200);
  const attempted = await google(other, email);
  assert.notEqual(attempted.headers.get('Location'), SITE + '/?login=ok');
  assert.equal((await other.api('session')).status, 401);
  assert.deepEqual((await client.api('security')).body.connected, ['github']);
  const linked = await google(client, email, { link: true });
  assert.equal(linked.headers.get('Location'), SITE + '/?login=ok');
  assert.deepEqual((await client.api('security')).body.connected, ['github', 'google']);
  await google(other, email);
  const profile = (await other.api('session')).body;
  assert.equal(profile.user.id, owner);
  assert.deepEqual(profile.data, data);
});

test('linking requires a matching, verified email and keeps the first provider connected', async t => {
  const env = setup(t), client = testClient(env);
  const email = 'owner@example.test';
  await signIn(client, 135, email);
  await client.api('session');
  for (const [address, verified] of [['different@example.test', true], [email, false]]) {
    await google(client, address, { link: true, verified });
    assert.deepEqual((await client.api('security')).body.connected, ['github']);
  }
});
