import { identity, providers, siteOrigin, SITE, FRESH_SECONDS } from './identity.mjs';
import { emailAction, removeEmail } from './email.mjs';
import { keys, validData, revision, exercise } from './validation.mjs';
import {
  AccountError, check, limit, prune, readWorkspace, updateWorkspace, getDraft, writeDraft,
  publishList, openList, listShares, privateExport
} from './store.mjs';

const actions = new Set(['providers', 'login', 'email', 'session', 'sync', 'logout', 'link', 'security',
  'logout-others', 'export', 'delete', 'draft', 'save-draft', 'shares', 'share', 'revoke', 'open']);
const secureHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Content-Type': 'application/json; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow',
  'Vary': 'Cookie, Origin'
};

async function readJson(request, max) {
  check(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type') || ''), 415, 'json');
  check(!request.headers.has('Content-Encoding'), 415, 'encoding');
  check(Number(request.headers.get('Content-Length') || 0) <= max, 413, 'large');
  check(request.body);
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        reader.cancel().catch(() => {});
        throw new AccountError(413, 'large');
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    if (error instanceof AccountError) throw error;
    throw new AccountError(400, 'invalid');
  }
}

function copyCookies(headers, response, persistent = false) {
  const values = response.headers.getSetCookie?.() ?? response.headers.getAll('Set-Cookie');
  for (let value of values) {
    // Preserve expirations for cookie removal. A regular sign-in lasts for this browser session.
    if (!persistent && /^(?:__Secure-)?studio\.session_token=.+?;/.test(value) && !/Max-Age=0\b/i.test(value)) {
      value = value.replace(/;\s*(Max-Age|Expires)=[^;]*/gi, '');
    }
    headers.append('Set-Cookie', value);
  }
}

function cookie(headers, origin, name, value, age, httpOnly = false) {
  headers.append('Set-Cookie', name + '=' + value + '; Path=/; SameSite=Lax' +
    (age == null ? '' : '; Max-Age=' + age) + (origin === SITE ? '; Secure' : '') +
    (httpOnly ? '; HttpOnly' : ''));
}

// This hint skips a network request on anonymous page loads. It never authenticates anyone.
function hint(headers, origin, active, persistent = false) {
  cookie(headers, origin, 'studio_signed', active ? (persistent ? '7' : '1') : '', active ? (persistent ? 604800 : null) : 0);
}

const remembered = request => /(?:^|;\s*)studio_signed=7(?:;|$)/.test(request.headers.get('Cookie') || '');

async function startOAuth(auth, request, provider, link, origin, headers, remember = false) {
  const body = { provider, disableRedirect: true, callbackURL: origin + '/?login=ok', errorCallbackURL: origin + '/?login=failed' };
  const method = link ? auth.api.linkSocialAccount : auth.api.signInSocial;
  const response = await method({ headers: request.headers, body, asResponse: true });
  check(response.ok, 400, 'login_failed');
  const { url } = await response.json();
  const target = new URL(url);
  check(target.origin === (provider === 'google' ? 'https://accounts.google.com' : 'https://github.com'), 502, 'login_failed');
  copyCookies(headers, response, link && remembered(request));
  cookie(headers, origin, 'studio_remember', (link ? remembered(request) : remember) ? '1' : '0', 600, true);
  return { url };
}

async function callback(request, env, origin, headers, provider) {
  const success = origin + '/?login=ok';
  const failure = origin + '/?login=failed';
  let target = failure;
  try {
    const url = new URL(request.url);
    check(request.method === 'GET' && providers(env).includes(provider) && url.search.length < 8192);
    check(url.searchParams.getAll('state').length === 1 && url.searchParams.getAll('code').length <= 1);
    check(/(?:^|;\s*)(?:__Secure-)?studio\.oauth_state=/.test(request.headers.get('Cookie') || ''));
    const result = await identity(env).handler(request);
    const location = result.headers.get('Location');
    if (result.status >= 300 && result.status < 400 && location === success) {
      const keep = /(?:^|;\s*)studio_remember=1(?:;|$)/.test(request.headers.get('Cookie') || '');
      copyCookies(headers, result, keep);
      hint(headers, origin, true, keep);
      target = success;
    } else if (location?.startsWith(failure) && /account_not_linked|unable_to_link_account|email_doesn.t_match/.test(location)) {
      target = origin + '/?login=unlinked';
    }
  } catch { /* Do not reflect provider errors, codes or parameters into the redirect. */ }
  cookie(headers, origin, 'studio_remember', '', 0, true);
  headers.set('Location', target);
  return new Response(null, { status: 303, headers });
}

function requireFresh(session) {
  const age = Date.now() - Date.parse(session.createdAt);
  check(Number.isFinite(age) && age >= -60000 && age < FRESH_SECONDS * 1000, 403, 'reauthenticate');
}

async function perform(action, request, env, headers, origin, waitUntil) {
  const enabled = providers(env);
  check(request.method === 'POST', 405, 'method');
  check(request.headers.get('Origin') === origin && request.headers.get('X-Studio-Request') === '1' &&
    (!request.headers.has('Sec-Fetch-Site') || request.headers.get('Sec-Fetch-Site') === 'same-origin'), 403, 'origin');
  const input = await readJson(request, action === 'sync' ? 204800 : action === 'save-draft' ? 32768 : 1024);
  const shape = (...fields) => check(keys(input, fields));
  if (action === 'providers') {
    shape();
    return { providers: enabled };
  }
  check(enabled.length, 503, 'unavailable');
  const db = env.USER_DB;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (action === 'open') {
    shape('token');
    await limit(env, 'open', ip, 60);
    return openList(db, input.token);
  }
  if (action === 'email') {
    const result = await emailAction(env, input, ip, waitUntil);
    if (!result.grant) return result;
    const verified = identity(env, false, result.grant);
    const signed = await verified.api.signInSocial({
      headers: request.headers, asResponse: true,
      body: { provider: 'firebase', idToken: { token: result.grant.idToken }, disableRedirect: true }
    });
    check(signed.ok, 401, 'credentials');
    copyCookies(headers, signed, input.remember);
    hint(headers, origin, true, input.remember);
    if (waitUntil) waitUntil(prune(db).catch(() => {}));
    return { signed: true };
  }
  if (action === 'login') {
    if (keys(input, ['provider', 'remember'])) check(typeof input.remember === 'boolean');
    else shape('provider');
    check(enabled.includes(input.provider));
    check(input.provider !== 'firebase');
    await limit(env, 'login', ip, 15, 300);
    if (waitUntil) waitUntil(prune(db).catch(() => {}));
    return startOAuth(identity(env), request, input.provider, false, origin, headers, input.remember);
  }
  const auth = identity(env);
  const result = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true }, asResponse: true });
  check(result.ok, 503, 'unavailable');
  const current = await result.json();
  if (!current?.user?.emailVerified || !current.session) {
    hint(headers, origin, false);
    throw new AccountError(401, 'signed_out');
  }
  const { user, session } = current;
  const owner = user.id;
  // The client hint protects two tabs signed into different accounts. It is never a database selector.
  if (action !== 'session') check(request.headers.get('X-Studio-Account') === owner, 409, 'identity_changed');
  if (action !== 'logout' && action !== 'delete') copyCookies(headers, result, remembered(request));
  if (action === 'session') {
    shape();
    hint(headers, origin, true, remembered(request));
    return { user: { id: owner, name: user.name, email: user.email }, providers: enabled,
      ...await readWorkspace(db, owner) };
  }
  if (action === 'logout') {
    shape();
    await db.prepare('DELETE FROM session WHERE id=? AND userId=?').bind(session.id, owner).run();
    const out = await auth.api.signOut({ headers: request.headers, asResponse: true });
    copyCookies(headers, out);
    hint(headers, origin, false);
    return { done: true };
  }
  if (action === 'sync') {
    shape('revision', 'data');
    check(revision(input.revision) && validData(input.data));
    await limit(env, 'sync', owner, 80);
    return updateWorkspace(db, owner, input.revision, input.data);
  }
  if (action === 'draft') {
    shape('exercise');
    check(exercise(input.exercise));
    return getDraft(db, owner, input.exercise);
  }
  if (action === 'save-draft') {
    shape('exercise', 'revision', 'source');
    check(exercise(input.exercise) && revision(input.revision));
    await limit(env, 'draft', owner, 30);
    return writeDraft(db, owner, input.exercise, input.revision, input.source);
  }
  if (action === 'shares') {
    shape();
    return { links: await listShares(db, owner) };
  }
  if (action === 'share') {
    shape('collection');
    check(typeof input.collection === 'string' && /^[\w-]{1,80}$/.test(input.collection));
    await limit(env, 'publish', owner, 10);
    return publishList(db, owner, input.collection);
  }
  if (action === 'revoke') {
    shape('id');
    check(typeof input.id === 'string' && /^[a-f0-9-]{36}$/.test(input.id));
    await db.prepare('DELETE FROM shared_list WHERE id=? AND owner=?').bind(input.id, owner).run();
    return { done: true };
  }
  if (action === 'security') {
    shape();
    const [accounts, sessions] = await db.batch([
      db.prepare('SELECT providerId FROM account WHERE userId=? ORDER BY providerId').bind(owner),
      db.prepare('SELECT count(*) AS total FROM session WHERE userId=? AND expiresAt>?').bind(owner, new Date().toISOString())
    ]);
    return { connected: accounts.results.map(row => row.providerId), sessions: sessions.results[0].total };
  }
  if (action === 'logout-others') {
    shape();
    await db.prepare('DELETE FROM session WHERE userId=? AND id<>?').bind(owner, session.id).run();
    return { done: true };
  }
  if (action === 'link') {
    shape('provider');
    requireFresh(session);
    check(enabled.includes(input.provider));
    check(input.provider !== 'firebase');
    await limit(env, 'link', owner, 5);
    return startOAuth(auth, request, input.provider, true, origin, headers);
  }
  if (action === 'export') {
    shape();
    requireFresh(session);
    await limit(env, 'export', owner, 5);
    return privateExport(db, user);
  }
  if (action === 'delete') {
    if (!keys(input, ['confirmation', 'password'])) shape('confirmation');
    requireFresh(session);
    check(input.confirmation === 'DELETE');
    await removeEmail(env, owner, input.password);
    const removed = await db.prepare('DELETE FROM "user" WHERE id=? AND EXISTS ' +
      '(SELECT 1 FROM session WHERE id=? AND userId=?) RETURNING id').bind(owner, session.id, owner).first();
    check(removed, 401, 'signed_out');
    const out = await auth.api.signOut({ headers: request.headers, asResponse: true });
    copyCookies(headers, out);
    hint(headers, origin, false);
    return { done: true };
  }
  throw new AccountError(404, 'missing');
}

export async function accountService(request, env, waitUntil) {
  const headers = new Headers(secureHeaders);
  const json = (body, status) => new Response(JSON.stringify(body), { headers, status });
  try {
    const url = new URL(request.url);
    const origin = siteOrigin(env);
    check(url.origin === origin, 404, 'missing');
    const provider = url.pathname.match(/^\/api\/auth\/callback\/(google|github)$/)?.[1];
    if (provider) return callback(request, env, origin, headers, provider);
    const action = url.pathname.match(/^\/api\/account\/([a-z-]+)$/)?.[1];
    check(actions.has(action) && !url.search, 404, 'missing');
    return json(await perform(action, request, env, headers, origin, waitUntil), 200);
  } catch (error) {
    if (!(error instanceof AccountError)) return json({ error: 'unavailable' }, 503);
    if (error.status === 429) headers.set('Retry-After', '60');
    return json({ error: error.message }, error.status);
  }
}
