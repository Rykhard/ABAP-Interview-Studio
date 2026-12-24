# Cloudflare Pages deployment

Target source repository: https://github.com/Rykhard/ABAP-Interview-Studio

Production site: **https://abap-interview-studio.pages.dev/**. The requested hostname was allocated and the first Git-integrated deployment succeeded on 11 October 2026.

## Git integration

In Cloudflare, open Workers & Pages, create a Pages project, connect GitHub and select only this repository.

| Setting | Value |
| --- | --- |
| Project name | `abap-interview-studio` |
| Production branch | `main` |
| Framework preset | None |
| Build command | `python scripts/build_site.py` |
| Build output directory | `dist` |
| Root directory | Repository root |

The static build uses the Python standard library. The Pages Functions build also needs Node.js 22.13 or newer and the locked npm dependencies. Use compatibility date `2026-10-01` for production and local checks. The checked-in PDF and Anki artifacts have a separate publishing toolchain. A Git-integrated Pages project deploys pushes to `main`.

## Local preview and upload alternative

Run `python scripts/build_site.py`, then `node tests/serve.cjs`. Open `http://127.0.0.1:8794/`. This loopback preview applies the built static headers and resolves the extensionless tool URLs. Press Ctrl+C to stop the preview before running browser tests. Use `npm run check:pages` and `npm run test:accounts` for the local Pages and D1 integration test. The [job preparation guide](Job_Preparation.md) covers the optional matcher.

The build also produces `dist.zip` for dashboard upload. Choose Git integration for automatic repository deployments. A Direct Upload project cannot later switch to Git integration without creating another project.

## Publication boundary

Use `dist/` as the deployment output. The portable `public/` tree supplies the pages, `_headers` template and `_routes.json` settings. The allowlist in `scripts/publication.py` preserves their public URLs and includes the single ABAP simulator worker at `assets/abap-simulator.js`, visuals, PDFs, flashcards, study/topic guides, public review notes and deployment guide. The site does not publish original personal documents, previous private Git history, task records, credentials or local progress exports. `deployment-manifest.json` records the published paths and hashes.

## Optional account service

Follow the [operator guide](https://github.com/Rykhard/ABAP-Interview-Studio/blob/main/server/accounts/README.md) to create the account database, apply migrations and configure sign-in providers in production. Keep `USER_DB` and `JOB_DB` separate. Keep production credentials and both production databases out of previews. Set no credentials in the build output. The site works without the service.

Guests use local storage. Account data is stored in Cloudflare D1 after sign-in. Guest records can be imported by choice, and signed-in users can export their account or request deletion. The [privacy notice](../privacy.html) describes cookies and retention. Static ZIP uploads have no account service.

## Browser and publishing controls

Run `python scripts/public_safety.py` on the tracked tree before pushing. The static build also checks selected text assets before copying them. The filter reports a file name only. It recognizes common credential and private key patterns and cannot detect arbitrary secrets, images or unrelated files. Review staged changes manually. If a key has been exposed, revoke it at its provider and replace the associated secret before relying on any source cleanup.

Pages serves a [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) based on generated SHA-256 hashes of the compiled scripts and style sheets. Keep automatic HTML rewrites disabled because they change these hashes. Only inline presentation attributes are allowed for embedded diagrams and interaction sizing. Script attributes, framing, plugins and native form submissions are blocked. The email form submits JSON to the same origin. The browser can contact the site's own origin. Configure the [optional job matcher](Job_Preparation.md) with runtime bindings. [Pages static headers](https://developers.cloudflare.com/pages/configuration/headers/) apply separately from Function responses.

## Verification after deployment

Open the production root and a question URL such as `/#q-CLOUD-01`. Test search, topic browsing, answer-display selection, both practice formats, diagram zoom and PDF/Anki downloads. Open `/coding` and `/interview` in both languages and run a task under the production CSP. Verify a nonexistent URL returns a real 404. Check the production deployment points to the intended Git commit and uses the requested hostname.

Verify that guests can read without API calls. Check `/privacy` and both language anchors, then open Account. Only configured providers should appear. Verify each enabled sign-in, session termination, recovery and data isolation using dedicated test identities. Never send real credentials to a preview.

## Official guidance

- [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Static HTML](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
