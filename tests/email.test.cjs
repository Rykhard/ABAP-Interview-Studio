const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { firebaseFixture } = require('./accounts/firebase.cjs');
const { environment, testClient, signIn } = require('./accounts/fixture.cjs');

const email = 'reader@example.test';
const password = randomBytes(24).toString('base64url');
const registration = { mode: 'register', lang: 'ru', email, password };
const login = { ...registration, mode: 'sign-in', remember: false };
const reset = { email, mode: 'reset', lang: 'en' };
function setup(t) {
  const mock = firebaseFixture();
  const env = mock.enable(environment());
  const client = testClient(env);
  const old = globalThis.fetch;
  globalThis.fetch = mock.send;
  t.after(() => { globalThis.fetch = old; env.USER_DB.close(); });
  return { mock, env, client, send: payload => client.api('email', payload) };
}

test('email can be enabled independently, registration requires confirmation and saves no credentials', async t => {
  const { mock, client, env, send } = setup(t);
  delete env.GOOGLE_CLIENT_ID;
  delete env.GITHUB_CLIENT_ID;
  assert.deepEqual((await client.api('providers')).body.providers, ['firebase']);
  assert.equal((await send({ ...registration, password: 'short' })).body.error, 'password');
  assert.equal((await send({ ...registration, extra: true })).status, 400);
  assert.deepEqual((await send(registration)).body, { accepted: true });
  assert.deepEqual(mock.outbox, [{ email, requestType: 'VERIFY_EMAIL', language: 'en' }]);
  assert.equal((await send(login)).body.error, 'unverified');
  assert.equal((await client.api('session')).status, 401);
  assert.equal(env.USER_DB.sqlite.prepare('select count(*) as n from "user"').get().n, 0);
  assert.deepEqual((await send({ ...registration, mode: 'resend' })).body, { accepted: true });
  assert.equal(mock.outbox.length, 2);
  mock.identities.get(email).emailVerified = true;
  const accepted = await send(login);
  assert.deepEqual(accepted.body, { signed: true });
  assert.equal((await client.api('session')).body.user.email, email);
  assert.deepEqual((await client.api('security')).body.connected, ['firebase']);
  const saved = env.USER_DB.sqlite.prepare('SELECT * FROM account').get();
  assert.equal(saved.accountId, mock.identities.get(email).localId);
  for (const key of ['accessToken', 'refreshToken', 'idToken', 'password']) assert.equal(saved[key], null);
  const serialized = ['account','user','session','request_window','verification'].map(name =>
    JSON.stringify(env.USER_DB.sqlite.prepare('SELECT * FROM "' + name + '"').all())).join('');
  assert.ok(!serialized.includes(password));
  assert.ok(!serialized.includes(env.FIREBASE_WEB_API_KEY));
  assert.ok(!serialized.includes('discard-this-value'));
  assert.equal((await client.api('logout')).status, 200);
});

test('confirmation, resend and password reset use English for either interface language', async t => {
  const { mock, send } = setup(t);
  for (const lang of ['ru', 'en']) {
    const address = lang + '@example.test';
    for (const mode of ['register', 'resend', 'reset']) {
      const fields = mode === 'reset' ? reset : registration;
      assert.deepEqual((await send({ ...fields, email: address, mode, lang })).body, { accepted: true });
      const requestType = mode === 'reset' ? 'PASSWORD_RESET' : 'VERIFY_EMAIL';
      assert.deepEqual(mock.outbox.at(-1), { email: address, language: 'en', requestType });
    }
  }
  assert.equal(mock.outbox.length, 6);
  assert.equal((await send({ ...registration, lang: 'unexpected' })).status, 400);
  assert.equal(mock.outbox.length, 6);
});

test('registration and reset have uniform responses, limits and no silent social linking', async t => {
  const { mock, send, client } = setup(t);
  const unknown = await send(reset);
  const first = await send(registration);
  assert.deepEqual((await send(registration)).body, first.body);
  assert.deepEqual((await send(reset)).body, unknown.body);
  assert.equal(mock.outbox.length, 2);
  assert.equal(mock.outbox[1].requestType, 'PASSWORD_RESET');
  assert.equal((await send({ ...reset, password })).status, 400);
  assert.equal((await send({ ...login, password: 'incorrect test password' })).body.error, 'credentials');
  assert.equal((await send({ ...login, idToken: 'unused' })).status, 400);
  assert.equal((await client.api('login', { provider: 'firebase' })).status, 400);
  await send(reset);
  assert.equal((await send(reset)).status, 429);
  assert.equal((await client.api('session')).status, 401);
  const socialEmail = 'social@example.test';
  await signIn(client, 44, socialEmail);
  assert.equal((await client.api('session')).body.user.email, socialEmail);
  assert.equal((await send({ ...registration, email: socialEmail })).status, 200);
  assert.equal(mock.identities.has(socialEmail), false);
});

test('unverified sign-ups can be cancelled and verified identities require the password for permanent erasure', async t => {
  const { mock, send, client } = setup(t);
  await send(registration);
  assert.equal((await send({ ...registration, mode: 'cancel' })).status, 200);
  assert.equal(mock.identities.has(email), false);
  await send(registration);
  mock.identities.get(email).emailVerified = true;
  assert.equal((await send({ ...registration, mode: 'cancel' })).status, 409);
  assert.equal((await send(login)).status, 200);
  await client.api('session');
  assert.equal((await client.api('delete', { confirmation: 'DELETE' })).status, 400);
  assert.equal((await client.api('delete', { confirmation: 'DELETE', password: 'wrong' })).status, 401);
  assert.equal(mock.identities.has(email), true);
  assert.equal((await client.api('delete', { confirmation: 'DELETE', password })).status, 200);
  assert.equal(mock.identities.size, 0);
  assert.equal((await client.api('session')).status, 401);
});

test('Firebase mode fails closed without both a configured key and an explicit switch', async t => {
  const { env, send, mock, client } = setup(t);
  env.FIREBASE_EMAIL_ENABLED = 'false';
  assert.equal((await send(registration)).status, 503);
  assert.equal((await client.api('providers')).body.providers.includes('firebase'), false);
  env.FIREBASE_EMAIL_ENABLED = 'true';
  delete env.FIREBASE_WEB_API_KEY;
  assert.equal((await send(registration)).status, 503);
  assert.equal(mock.outbox.length, 0);
});

test('a password sign-in performs one authoritative lookup and rejects disabled accounts', async t => {
  const { mock, client, send } = setup(t);
  await send(registration);
  const person = mock.identities.get(email);
  person.emailVerified = true;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    assert.equal(opts.redirect, 'manual');
    calls.push(new URL(url).pathname.split(':').pop());
    return mock.send(url, opts);
  };
  person.disabled = true;
  assert.equal((await send(login)).status, 401);
  assert.equal((await client.api('session')).status, 401);
  person.disabled = false;
  calls.length = 0;
  assert.equal((await send(login)).status, 200);
  assert.deepEqual(calls, ['signInWithPassword', 'lookup']);
});

test('the first verified password sign-in after a reset removes earlier sessions only', async t => {
  const { mock, client, env, send } = setup(t);
  await send(registration);
  const user = mock.identities.get(email);
  user.emailVerified = true;
  assert.equal((await send(login)).status, 200);
  assert.equal((await client.api('session')).status, 200);
  const earlier = new Date(Date.now() - 600000).toISOString();
  env.USER_DB.sqlite.prepare('UPDATE session SET createdAt=?').run(earlier);
  user.validSince = String(Math.floor(Date.now() / 1000));
  user.password = randomBytes(25).toString('base64url');
  const current = testClient(env);
  assert.equal((await current.api('email', { ...login, password: user.password })).status, 200);
  assert.equal((await client.api('session')).status, 401);
  assert.equal((await current.api('session')).status, 200);
  assert.equal((await current.api('security')).body.sessions, 1);
});

test('a short password set on an external reset page cannot grant access, even to a verified reader', async t => {
  const { mock, client, env, send } = setup(t);
  await send(registration);
  const user = mock.identities.get(email);
  user.emailVerified = true;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push(new URL(url).pathname.split(':').pop());
    return mock.send(url, opts);
  };
  // Fourteen code points, but fifteen UTF-16 code units.
  user.password = 'a'.repeat(13) + '🔐';
  for (const address of [email, 'unknown@example.test']) {
    const result = await send({ ...login, password: user.password, email: address });
    assert.equal(result.status, 400);
    assert.deepEqual(result.body, { error: 'password_short' });
  }
  assert.deepEqual(calls, []);
  assert.equal((await client.api('session')).status, 401);
  assert.equal(env.USER_DB.sqlite.prepare('select count(*) as n from session').get().n, 0);
  assert.deepEqual((await send(reset)).body, { accepted: true });
  assert.equal(mock.outbox.at(-1).requestType, 'PASSWORD_RESET');
  user.password += 'z';
  assert.equal((await send({ ...login, password: user.password })).status, 200);
  assert.equal((await client.api('session')).status, 200);
  assert.deepEqual(calls, ['sendOobCode', 'signInWithPassword', 'lookup']);
});

test('unexpected provider redirects fail closed without forwarding credentials', async t => {
  const { client, send } = setup(t);
  let count = 0;
  globalThis.fetch = async (url, options) => {
    count++;
    assert.equal(options.redirect, 'manual');
    assert.equal(new URL(url).hostname, 'identitytoolkit.googleapis.com');
    return Response.redirect('https://example.invalid/', 307);
  };
  const failed = await send(login);
  assert.equal(failed.status, 503);
  assert.deepEqual(failed.body, { error: 'unavailable' });
  assert.equal(count, 1);
  assert.equal((await client.api('session')).status, 401);
});
