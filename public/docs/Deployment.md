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

The deployment build uses Python's standard library only. Generated PDF and Anki artifacts are committed in this repository; full content/export regeneration remains a separate maintenance step. Pushes to `main` publish updates after Git integration is connected.

## Local preview and upload alternative

Run `python scripts/build_site.py`, then `node tests/serve.cjs`. Open `http://127.0.0.1:8794/`. This loopback preview applies the built static headers and resolves the extensionless tool URLs. Press Ctrl+C to stop the preview before running browser tests. The Pages Function requires the separate runtime described in the [job preparation guide](Job_Preparation.md).

The build also produces `dist.zip` for dashboard upload. Choose Git integration for automatic repository deployments. A Direct Upload project cannot later switch to Git integration without creating another project.

## Publication boundary

Use `dist/` as the deployment output. The portable `public/` tree supplies the pages, `_headers` template and `_routes.json` settings. The allowlist in `scripts/publication.py` preserves their public URLs and includes the single ABAP simulator worker at `assets/abap-simulator.js`, visuals, PDFs, flashcards, study/topic guides, public review notes and deployment guide. The site does not publish original personal documents, previous private Git history, task records, credentials or local progress exports. `deployment-manifest.json` records the published paths and hashes.

This repository and a normal Pages deployment are public. Learner progress is stored in that browser on the site's origin, not sent to a server. The app has no progress import/export interface. Local HTML, different browsers and different devices keep separate progress until an account/synchronization feature is implemented.

## Browser and publishing controls

Run `python scripts/public_safety.py` on the tracked tree before pushing. The static build also checks selected text assets before copying them. The filter reports a file name only. It recognizes common credential and private key patterns and cannot detect arbitrary secrets, images or unrelated files. Review staged changes manually. If a key has been exposed, revoke it at its provider and replace the associated secret before relying on any source cleanup.

Pages serves a [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) based on generated SHA-256 hashes of the compiled scripts and style sheets. Keep automatic HTML rewrites disabled because they change these hashes. Only inline presentation attributes are allowed for embedded diagrams and interaction sizing. Script attributes, framing, plugins and forms are blocked. The browser can contact the site's own origin. Configure the [optional job matcher](Job_Preparation.md) with runtime bindings. [Pages static headers](https://developers.cloudflare.com/pages/configuration/headers/) apply separately from Function responses.

## Verification after deployment

Open the production root and a question URL such as `/#q-CLOUD-01`. Test search, topic browsing, answer-display selection, both practice formats, diagram zoom and PDF/Anki downloads. Open `/coding` and `/interview` in both languages and run a task under the production CSP. Verify a nonexistent URL returns a real 404. Check the production deployment points to the intended Git commit and uses the requested hostname.

## Official guidance

- [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Static HTML](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
