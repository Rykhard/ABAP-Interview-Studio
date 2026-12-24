// Firebase is limited to email credentials and transactional messages. It is not the session store.
import { AccountError, check, limit } from './store.mjs';
import { keys } from './validation.mjs';

export const emailEnabled = env => typeof env.FIREBASE_WEB_API_KEY === 'string' &&
  env.FIREBASE_WEB_API_KEY.length >= 30 && env.FIREBASE_EMAIL_ENABLED === 'true';

async function firebase(env, action, body) {
  const root = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const result = await fetch(root + action + '?key=' + encodeURIComponent(env.FIREBASE_WEB_API_KEY), {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
    // Use the same English templates and hosted action pages in both editions.
    headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'en' },
    body: JSON.stringify(body)
  });
  // workerd does not support redirect: "error" on every compatibility date.
  check(result.status < 300 || result.status >= 400, 503, 'unavailable');
  const data = await result.json();
  if (result.ok) return data;
  const code = String(data?.error?.message || '').split(' ')[0];
  if (code === 'EMAIL_EXISTS' && action === 'signUp' ||
      code === 'EMAIL_NOT_FOUND' && action === 'sendOobCode') return null;
  if (result.status === 429 || /^(TOO_MANY_ATTEMPTS_TRY_LATER|QUOTA_EXCEEDED)/.test(code)) {
    throw new AccountError(429, 'slow_down');
  }
  if (/^(WEAK_PASSWORD|PASSWORD_DOES_NOT_MEET_REQUIREMENTS)/.test(code)) throw new AccountError(400, 'password');
  if (result.status === 400 && /^(INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_EMAIL|USER_DISABLED|INVALID_ID_TOKEN|TOKEN_EXPIRED)/.test(code)) {
    throw new AccountError(401, 'credentials');
  }
  throw new AccountError(503, 'unavailable');
}

async function passwordGrant(env, email, password) {
  check(typeof password === 'string' && password.length >= 1 && password.length <= 256);
  const grant = await firebase(env, 'signInWithPassword', { email, password, returnSecureToken: true });
  check(grant?.idToken && grant.localId && grant.email?.toLowerCase() === email, 401, 'credentials');
  return grant;
}

// A token never comes from the browser. Confirm it against the fixed Firebase project over TLS,
// and derive the owner only from the verified lookup response, never from untrusted token claims.
async function lookup(env, token, grant) {
  const result = await firebase(env, 'lookup', { idToken: token });
  const user = result?.users?.[0];
  check(user?.localId && user.localId === grant.localId && !user.disabled &&
    user.email?.toLowerCase() === grant.email.toLowerCase(), 401, 'credentials');
  return user;
}

export function emailIdentity(env, grant) {
  let profile;
  const provider = {
    id: 'firebase', name: 'Email',
    accountSubject: ({ profile }) => profile.localId,
    options: {
      async verifyIdToken(token) {
        if (!grant || grant.idToken !== token) return false;
        // emailAction has already verified the provider's lookup in this request.
        profile = grant.profile;
        return profile?.emailVerified === true && profile.localId === grant.localId;
      }
    },
    async getUserInfoFromIdToken(token) {
      if (!profile?.emailVerified || token !== grant?.idToken) return null;
      const { localId, email, emailVerified } = profile;
      return { user: { id: localId, name: '', email, emailVerified }, data: { localId } };
    }
  };
  return {
    id: 'studio-email',
    init(ctx) { return { context: { socialProviders: [provider, ...ctx.socialProviders] } }; }
  };
}

async function mailBudget(env, mode, ip, email) {
  const reset = mode === 'reset';
  const name = reset ? 'reset' : 'verify';
  await limit(env, 'mail-ip', ip, 8, 3600);
  await limit(env, 'mail-to-' + name, email, 3, 3600);
  // Stay below the Spark daily allowances and leave headroom for administration.
  await limit(env, 'mail-' + name, 'all', reset ? 120 : 850, 86400);
}

async function sendMail(env, mode, email, password) {
  if (mode === 'reset') {
    await firebase(env, 'sendOobCode', { requestType: 'PASSWORD_RESET', email });
    return;
  }
  if (mode === 'register') {
    // Do not create a second implicit way to access an existing social account.
    const exists = await env.USER_DB.prepare('SELECT id FROM "user" WHERE email=?').bind(email).first();
    if (exists) return;
  }
  const grant = mode === 'register'
    ? await firebase(env, 'signUp', { email, password, returnSecureToken: true })
    : await passwordGrant(env, email, password);
  if (!grant) return;
  check(grant.idToken, 503, 'unavailable');
  if (mode === 'resend' && (await lookup(env, grant.idToken, grant)).emailVerified) return;
  await firebase(env, 'sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: grant.idToken });
}

export async function emailAction(env, input, ip, waitUntil) {
  check(emailEnabled(env), 503, 'unavailable');
  const { mode, password, lang } = input || {};
  check(['sign-in', 'register', 'resend', 'reset', 'cancel'].includes(mode) && ['en', 'ru'].includes(lang));
  const fields = ['email', 'lang', 'mode'];
  if (mode !== 'reset') fields.push('password');
  if (mode === 'sign-in') fields.push('remember');
  check(keys(input, fields) && typeof input.email === 'string');
  const email = input.email.trim().toLowerCase();
  check(email.length <= 254 && /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u.test(email));
  if (mode !== 'reset') {
    check(typeof password === 'string' && password.length > 0 && password.length <= 256);
    // Hosted password resets run outside Studio. Enforce the minimum again before any sign-in.
    const length = [...password].length;
    if (mode === 'register') check(length >= 15 && length <= 128, 400, 'password');
    if (mode === 'sign-in') check(length >= 15, 400, 'password_short');
  }
  if (mode === 'sign-in' || mode === 'cancel') {
    if (mode === 'sign-in') check(typeof input.remember === 'boolean');
    await limit(env, 'email-ip', ip, 20, 300);
    await limit(env, 'email-address', email, 10, 300);
    const grant = await passwordGrant(env, email, password);
    const person = await lookup(env, grant.idToken, grant);
    if (mode === 'cancel') {
      check(person.emailVerified !== true, 409, 'verified');
      await firebase(env, 'delete', { idToken: grant.idToken });
      return { cancelled: true };
    }
    check(person.emailVerified === true, 403, 'unverified');
    // Invalidate Studio sessions predating a password reset on the next verified password sign-in.
    const since = Number(person.validSince);
    if (Number.isSafeInteger(since) && since > 0) {
      await env.USER_DB.prepare("DELETE FROM session WHERE userId=(SELECT userId FROM account WHERE providerId='firebase' AND accountId=?) AND createdAt<?")
        .bind(person.localId, new Date(since * 1000).toISOString()).run();
    }
    return { grant: { idToken: grant.idToken, localId: grant.localId, profile: person } };
  }
  await mailBudget(env, mode, ip, email);
  // Message delivery is asynchronous. Respond identically for new and existing addresses.
  const delivery = sendMail(env, mode, email, password);
  if (waitUntil) {
    waitUntil(delivery.catch(() => { console.warn('Studio email delivery could not complete'); }));
  } else {
    try { await delivery; }
    catch (error) { if (error.message !== 'credentials') throw error; }
  }
  return { accepted: true };
}

export async function removeEmail(env, owner, password) {
  const linked = await env.USER_DB.prepare(
    'SELECT accountId,email FROM account JOIN "user" ON "user".id=account.userId WHERE userId=? AND providerId=?'
  ).bind(owner, 'firebase').first();
  if (!linked) return;
  check(emailEnabled(env), 503, 'unavailable');
  await limit(env, 'erase', owner, 5, 600);
  const grant = await passwordGrant(env, linked.email.toLowerCase(), password);
  check(grant.localId === linked.accountId, 403, 'credentials');
  await firebase(env, 'delete', { idToken: grant.idToken });
}
