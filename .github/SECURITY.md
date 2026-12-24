# Security and privacy

## Report a concern

Use [GitHub private vulnerability reporting](https://github.com/Rykhard/ABAP-Interview-Studio/security/advisories/new) for this repository. Include the affected page or commit, the observed behavior and a minimal example using invented data. Omit real credentials, job descriptions, candidate information and customer code. Avoid posting sensitive details in a public issue.

If a credential may have been published, revoke or rotate it at the provider, replace the relevant deployment secret and check access records. Removing a string from the current branch leaves earlier copies in history. See [GitHub's remediation guide](https://docs.github.com/en/code-security/secret-scanning/working-with-secret-scanning-and-push-protection/remediating-a-leaked-secret).

## Data boundaries

- Reading, search and ordinary practice work locally. Guest data is visible to anyone using that browser profile. Guest reading history on the web requires a deliberate choice. Treat personal exports and private share links as sensitive.
- The [account service](../server/accounts/README.md) uses Better Auth and a separate D1 database. Google and GitHub provide identity only. Firebase can verify passwords and send transactional emails. Sign-in requires a verified address. Provider tokens and passwords must never be written to D1, log output or browser storage. See the [privacy notice](../public/privacy.html).
- Live coding uses a bounded parser and interpreter. On the hosted site the browser runs it in a dedicated Web Worker. Portable files use the embedded interpreter. Stay within the published subset and use synthetic examples.
- Interview ranking, notes, vacancy text and responses stay in memory. Only named templates and rapid rounds can persist. Use neutral names. Signed-in users can explicitly save an exercise draft. Presentation controls hide guidance during screen sharing. The solution bank remains public.
- The optional job assistant sends text to a Pages Function and Workers AI after submission. Use anonymous requirements. The [service guide](../public/docs/Job_Preparation.md) describes the request, provider boundary, pseudonymous rate limits, logging and retention.

## Before publishing

Store `BETTER_AUTH_SECRET`, provider credentials and the Firebase web API key as encrypted Pages secrets. Keep `JOB_RATE_SECRET` in a different Pages secret and bind Workers AI on the server. Keep production and preview separate. Never put access keys in HTML, browser JavaScript, example configuration or build logs.

Run `python scripts/public_safety.py` after staging changes, then review the diff. This filter checks tracked file names and recognizable credential patterns in text. It cannot recognize every credential or inspect arbitrary binary content. Run `npm audit` for the pinned runtime and development dependencies. Follow the [deployment checks](../public/docs/Deployment.md) after publication.

The site build allowlists published assets, hashes inline scripts and style sheets, and limits worker and network origins. Function responses set their own security headers. These controls cover the application code and its deployment artifacts. They cannot establish that an external account or device is uncompromised.

## Publishing tools

The web build uses the Python standard library. The quality workflow installs only PyMuPDF to inspect the checked-in PDF files. Use a separate environment with [the publishing requirements](../scripts/requirements-publishing.txt) to regenerate the printable material and icons. Use trusted repository assets and review changes before running the build.

On 23 December 2026 the full build was tested with Pillow 13.0.0. The [Pillow ImageMath advisory](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) still covered this version. The project does not call ImageMath or accept uploads for these tools. The dependency range allows subsequent 13.x fixes. Check for an updated release before rebuilding locally.
