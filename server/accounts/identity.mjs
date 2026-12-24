import { betterAuth } from 'better-auth';
import { emailEnabled, emailIdentity } from './email.mjs';

export const SITE = 'https://abap-interview-studio.pages.dev';
export const FRESH_SECONDS = 300;

// The deploy hostname is fixed. Local emulation requires an explicit loopback origin.
export function siteOrigin(env) {
  const local = env.STUDIO_LOCAL_ORIGIN;
  return /^http:\/\/(?:127\.0\.0\.1|localhost):[1-9]\d{0,4}$/.test(local) ? local : SITE;
}

function providersFor(env) {
  const providers = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET,
      includeGrantedScopes: false, prompt: 'select_account'
    };
  }
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    providers.github = {
      clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET,
      disableDefaultScope: true, scope: ['user:email']
    };
  }
  return providers;
}

export function providers(env) {
  if (!env.USER_DB || typeof env.BETTER_AUTH_SECRET !== 'string' || env.BETTER_AUTH_SECRET.length < 32) return [];
  return [...Object.keys(providersFor(env)), ...(emailEnabled(env) ? ['firebase'] : [])];
}

// A provider is an identity check only. No account needs access to a user's repositories or files.
const discardTokens = async () => ({ data: {
  accessToken: null, refreshToken: null, idToken: null, scope: null,
  accessTokenExpiresAt: null, refreshTokenExpiresAt: null
} });

export function identity(env, validateSchema = false, grant = null) {
  const origin = siteOrigin(env);
  const secure = origin === SITE;
  return betterAuth({
    appName: 'ABAP Interview Studio',
    baseURL: origin, basePath: '/api/auth', trustedOrigins: [origin],
    database: env.USER_DB, secret: env.BETTER_AUTH_SECRET,
    socialProviders: providersFor(env),
    plugins: emailEnabled(env) ? [emailIdentity(env, grant)] : [],
    emailAndPassword: { enabled: false },
    account: {
      accountLinking: { enabled: true, disableImplicitLinking: true, allowDifferentEmails: false },
      storeStateStrategy: 'cookie', updateAccountOnSignIn: false, encryptOAuthTokens: true
    },
    user: {
      validateUserInfo({ user }) {
        if (user.emailVerified !== true || !user.email) return { error: 'verified_email_required' };
      }
    },
    session: { expiresIn: 7 * 86400, updateAge: 86400, freshAge: FRESH_SECONDS, cookieCache: { enabled: false } },
    advanced: {
      // Check migrations in CI. Introspecting all D1 tables on every request adds multiple round trips.
      database: { joins: true, validateSchema },
      useSecureCookies: secure, cookiePrefix: 'studio',
      defaultCookieAttributes: { secure, httpOnly: true, sameSite: 'lax', path: '/' },
      ipAddress: { disableIpTracking: true }
    },
    databaseHooks: {
      account: { create: { before: discardTokens }, update: { before: discardTokens } },
      user: { create: { before: async user => ({ data: { image: null, name: String(user.name || '').slice(0, 100) } }) } },
      session: { create: { before: async () => ({ data: { userAgent: null, ipAddress: null } }) } }
    },
    // The Pages entry point has its own persistent, route-specific quotas including OAuth starts.
    rateLimit: { enabled: false },
    telemetry: { enabled: false }, logger: { disabled: true },
    onAPIError: { errorURL: origin + '/?login=failed' }
  });
}
