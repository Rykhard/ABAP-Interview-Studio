// An in-process fake for Firebase REST responses. No mail is delivered.
const { randomBytes } = require('node:crypto');

function firebaseFixture() {
  const identities = new Map(), codes = new Map(), outbox = [];
  const fail = code => Response.json({ error: { message: code } }, { status: 400 });
  const enable = env => Object.assign(env, {
    FIREBASE_WEB_API_KEY: randomBytes(32).toString('hex'), FIREBASE_EMAIL_ENABLED: 'true'
  });
  async function send(url, options) {
    const location = new URL(url);
    if (location.origin !== 'https://identitytoolkit.googleapis.com') throw Error('External call blocked in Firebase fixture');
    const { email, password, idToken, requestType } = JSON.parse(options.body);
    const action = location.pathname.split(':')[1];
    if (action === 'signUp' || action === 'signInWithPassword') {
      if (action === 'signUp') {
        if (identities.has(email)) return fail('EMAIL_EXISTS');
        identities.set(email, { email, password, emailVerified: false, localId: randomBytes(16).toString('hex') });
      }
      const user = identities.get(email);
      if (!user || user.password !== password) return fail('INVALID_LOGIN_CREDENTIALS');
      const token = randomBytes(48).toString('hex');
      codes.set(token, user);
      return Response.json({ email, localId: user.localId, idToken: token, refreshToken: 'discard-this-value' });
    }
    const user = codes.get(idToken);
    if (action === 'sendOobCode') {
      if (requestType === 'PASSWORD_RESET' && !identities.has(email)) return fail('EMAIL_NOT_FOUND');
      if (requestType === 'VERIFY_EMAIL' && !user) return fail('INVALID_ID_TOKEN');
      outbox.push({ email: user?.email || email, requestType, language: options.headers['X-Firebase-Locale'] });
      return Response.json({});
    }
    if (!user || !identities.has(user.email)) return fail('INVALID_ID_TOKEN');
    if (action === 'lookup') {
      const { password: ignored, ...record } = user;
      return Response.json({ users: [record] });
    }
    if (action === 'delete') {
      identities.delete(user.email);
      return Response.json({});
    }
    throw Error('Unknown action in Firebase fixture');
  }
  return { identities, outbox, send, enable };
}
module.exports = { firebaseFixture };
