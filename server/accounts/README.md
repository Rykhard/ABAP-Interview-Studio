# Optional accounts on Cloudflare Pages

The reader, search, lessons, coding simulator and interviewer work without credentials. A production account adds a private workspace across browsers. The [privacy notice](../../public/privacy.html) describes what visitors can save. This guide covers the operator side.

## Deployment boundaries

- Use the existing Pages project at `https://abap-interview-studio.pages.dev` with `main` as the production branch. The allowed origin is pinned in [identity.mjs](identity.mjs). A local test can opt into a loopback port. Never configure `STUDIO_LOCAL_ORIGIN` on Pages.
- The [Pages routes](../../public/_routes.json) reserve `/api/account/*` and two exact OAuth callback paths. The account router exposes a fixed operation list. Better Auth's general endpoints are internal.
- Bind a dedicated D1 database as `USER_DB` in production. Keep the optional matcher and its `JOB_DB` separate. Do not copy production data or secrets to previews. The example configuration under `server/` uses placeholders.
- Use Workers Free and Firebase Spark. Check the actual account plans and quota use before turning on sign-in. Leave billing, trials, paid upgrades, SMS, Firestore, Analytics and Cloud Functions disabled. No SMTP provider, service account or payment card is required.
- Set compatibility date `2026-10-01`. Use the root package lock for the Functions bundle and `python scripts/build_site.py` for the static output in `dist/`. A static upload supplies guest mode only.

## Initial setup

1. Create a D1 database for accounts. Confirm the production project, database and migration history before writing. Run the scripts in [account-migrations](../account-migrations/) in numeric order once each. The third migration rebuilds the identity table with its existing rows and adds Firebase to the allowed providers. Use a migration transaction and take a recovery bookmark before upgrading a database with users. Verify foreign keys and indexes.
2. Store `BETTER_AUTH_SECRET` as an encrypted production secret in Pages. Generate at least 32 cryptographically random bytes in a trusted secret manager. Keep a recoverable private copy. Rotation invalidates existing session signatures and in-flight sign-in state.
3. Configure only the provider entries you intend to offer. Use encrypted production secrets for all credentials. Leave absent providers unset. Never put values in Git, build arguments, screenshots, the HTML, browser storage, reports or CI output.
4. Redeploy after binding or secret changes. Confirm provider availability by opening Account on the production origin. Validate with dedicated identities under your control. Retain guest access if a provider is unavailable.

| Provider | Encrypted Pages secrets | Configuration |
| --- | --- | --- |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Web application OAuth client with OpenID, email and profile. Use the approved support address, project homepage and privacy notice. |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | OAuth App requesting `user:email` only. No repository or organization permissions. |
| Email | `FIREBASE_WEB_API_KEY` | Enable Email/Password in the same Google project's Firebase Authentication. Set the non-secret production switch `FIREBASE_EMAIL_ENABLED` to `true` only after configuration. |

Register exactly one HTTPS callback per OAuth client. Do not add preview, localhost or wildcard callbacks to a production client.

```text
https://abap-interview-studio.pages.dev/api/auth/callback/google
https://abap-interview-studio.pages.dev/api/auth/callback/github
```

Use the [Google sign-in documentation](https://www.better-auth.com/docs/authentication/google) and [GitHub sign-in documentation](https://www.better-auth.com/docs/authentication/github) for provider configuration. Confirm the consent screen and provider publication status before opening access beyond test users.

## Password and email policy

Use a dedicated Firebase web API key restricted to the Identity Toolkit API. Only the server calls the fixed Firebase REST endpoint over TLS. Passwords pass through the account request in memory. Keep request-body recording, session replay and verbose network logging disabled. The key is separate from the Google OAuth client secret. No Firebase admin key is needed.

Enable email enumeration protection. Require a minimum of 15 characters in Firebase's enforced password policy so a hosted reset observes the same minimum as registration. Studio accepts 15–128 Unicode code points on registration. It also checks the 15-character minimum at sign-in before contacting Firebase, including after a hosted password reset. A reader who set a shorter password on an external page can request a new reset link. This application check only protects Studio and does not change Firebase's own policy. Use ABAP Interview Studio as the product name. The Worker sets `X-Firebase-Locale` to `en` for registration, resend and password recovery in both interfaces. Review the English templates and hosted action pages. The [built-in verification email body](https://firebase.google.com/docs/auth/customize-auth-emails) is managed by Firebase. It can arrive in the spam folder. A Studio acknowledgment confirms a request only. Never open a billing account to enable mail.

After registration the reader must follow the verification email and sign in. A valid password without a verified address cannot create a Studio session. A pending user may resend a message or cancel with the password. Registration and reset acknowledge requests generically. An acknowledgment does not guarantee delivery. Delivery runs in the request's background lifetime. Watch aggregate delivery failures and quotas without recording recipient addresses.

Firebase performs password checks, confirmation and reset. Better Auth issues all Studio sessions. Signing in by password after a reset removes Studio sessions created before Firebase's valid-since time. A reset on Firebase alone cannot immediately terminate an already issued Studio session. For an incident, revoke active sessions in Studio as well. If a password identity exists, deleting the account requires its password and a fresh Studio session. Monitor partial failures across the two providers and reconcile any stranded identity by its verified provider ID. Never merge accounts based solely on a matching email.

## Limits and failure modes

| Service | Free plan guard |
| --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/limits/) | Static study pages bypass Functions. Free CPU time is limited per request and differs from wall-clock latency. Inspect real CPU metrics after deployment. |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | The Free allowance is shared across the account. Indexed lookups, conditional writes and debounced updates reduce usage. When the allowance runs out, account operations can fail until reset. |
| [Firebase Spark](https://firebase.google.com/docs/auth/limits) | The application caps verification requests at 850 and reset requests at 120 per UTC day. Per-address and network limits apply first. Allow for provider limits and requests from other clients. |

A limit or outage must never trigger paid fallback or automatic plan changes. A guest can continue studying. If a signed-in workspace cannot be loaded, the page isolates temporary edits from guest storage. If a save fails, retry before leaving. A successful account save and a guest save are separate operations.

## Session and data flow

- Anonymous reading makes no account request. Opening Account checks configured providers. Account operations accept bounded same-origin JSON POST requests. OAuth callbacks use validated state and a fixed destination. The server derives ownership from the session and compares the tab's expected identity on private operations.
- Sign-in issues an HttpOnly, Secure, SameSite=Lax session cookie in production. The readable hint only triggers a session check. Normal sign-in uses a browser-session cookie. The optional persistent choice renews for up to seven days. Export, linking and deletion require authentication within five minutes. Users can terminate other sessions.
- [Schema validation](../../src/shared/account-data.mjs) accepts only known settings, lists and catalog identifiers. The build regenerates `ids.json`. A data-only CommonJS adapter keeps JSON loading compatible with the older managed Pages compiler and current Node.js. A workspace is limited to 192 KiB. Concurrent writes use a revision check and a three-way merge. Review removed catalog IDs before publishing a content migration.
- A draft is a separate, explicitly saved record, limited to 12 KiB per exercise. Candidate coding mode skips account access. Interview notes, assessments and job descriptions never enter the workspace.
- Each share exposes only ordered question IDs. A 32-byte random capability is placed in the URL fragment and removed on opening. Only its digest is stored with the snapshot. Links expire after seven days and may be revoked earlier. Each user has up to 20 active links.
- The account export includes the profile, provider names, study records, drafts and active share metadata. Keep it private. Deletion cascades through active records in D1. Recovery copies can outlive active data. Consult [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) before a restore.

## Local verification and rollback

```sh
npm ci --ignore-scripts
python scripts/build_site.py
npm run check:pages
npm run test:accounts
npm test
npm run test:browser -- accounts.spec.cjs
```

The local integration uses the compiled Pages router, Better Auth and isolated workerd D1 with synthetic provider responses. It sends no email. Check real provider redirects, confirmation, reset, delivery, logout and account deletion separately after setup. Confirm both languages, mobile widths, cookie behavior, two-device sync, a conflicting edit and a revoked link.

For rollback, disable the affected sign-in method and deploy a known-good application revision. Keep both databases intact. A code rollback cannot undo a database migration. Before any database restore, verify the target, save a recovery point, account for subsequent edits and deletions, and invalidate restored sessions and share links. Reconcile Firebase identity changes separately. Do not overwrite the job matcher database.
