# rahulmohandas.com

Source for [rahulmohandas.com](https://www.rahulmohandas.com), a personal site containing selected writing, professional
experience, and machine-readable resume exports.

The site is statically generated with Astro and deployed to GitHub Pages. Tailwind CSS and DaisyUI provide the visual
system, while Sveltia CMS supports browser-based editing of articles and experience entries.

This is a single-maintainer personal site. The README and existing operational notes support my own maintenance; a
separate contributor handbook is not planned.

## Requirements

- Node.js 26.x
- npm 11.x
- Chromium, Firefox, and WebKit for the Playwright browser tests

Node 26 and npm 11 are the supported runtime and package-manager majors. GitHub Actions selects Node 26, and GitLab uses
`node:26`; both run `npm ci` with the npm supplied by that runtime. The checked-in `engine-strict` setting rejects
unsupported Node or npm versions during installation. No multi-major runtime matrix is maintained.

## Local development

```sh
npm ci
npm run dev
```

The development server is available at <http://localhost:4321>.

To test the production output locally:

```sh
npm run build
npm run preview
```

## Common commands

| Command                  | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| `npm run dev`            | Start the Astro development server                 |
| `npm run build`          | Build the static site and article search index     |
| `npm run validate:build` | Smoke-check required production artifacts          |
| `npm run preview`        | Serve the generated production build               |
| `npm run typecheck`      | Check TypeScript and Astro diagnostics             |
| `npm run format`         | Check formatting                                   |
| `npm run format:fix`     | Apply formatting                                   |
| `npm run lint:all`       | Lint code, CSS, and Markdown                       |
| `npm run test:unit`      | Run Vitest unit tests                              |
| `npm run test:e2e`       | Run Playwright interaction and accessibility tests |
| `npm run test:coverage`  | Generate unit-test coverage                        |
| `npm run quality`        | Run the complete local quality pipeline            |
| `npm run audit:unused`   | Report unused files, exports, and dependencies     |

Oxfmt wraps Markdown prose toward the 120-column width in EditorConfig. Run `npm run format:fix` after editing; long
URLs, code blocks, tables, and other indivisible constructs can still exceed that width. Markdownlint retains its
existing code-block and table exceptions.

Each remaining script has a separate purpose. In addition to the common commands above:

| Command                                       | Purpose                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| `npm run lint:code` / `lint:code:fix`         | Check or fix source code                                                       |
| `npm run lint:styles` / `lint:styles:fix`     | Check or fix CSS                                                               |
| `npm run lint:markdown` / `lint:markdown:fix` | Check or fix source Markdown                                                   |
| `npm run lint:resume:markdown`                | Check generated `dist/resume.md`; requires a build                             |
| `npm run spellcheck`                          | Check spelling independently of syntax/style lint                              |
| `npm run audit`                               | Inspect dependency security advisories under the existing high-severity policy |
| `npm run lighthouse:ci`                       | Measure the existing build against Lighthouse budgets; does not rebuild        |
| `npm run test:smoke`                          | Run the small Chromium deployment suite locally or against `DEPLOYMENT_URL`    |

Article search is available in the built preview. See [search development and indexing](docs/search.md) for local
commands, index scope, and measured payload sizes.

The [code linting policy](docs/code-linting.md) records the enabled safety checks, type-aware engine, non-null assertion
guards, and Astro coverage limits.

`lint:all` groups source linters for local use; `quality` composes the full local validation sequence. CI calls
individual checks so they report independently. `test:coverage` runs the unit suite with coverage instrumentation; use
it instead of `test:unit` when coverage is needed. Fix commands intentionally modify files. Playwright manages its
preview server through the existing `preview` command. For other Astro CLI operations, use `npx astro <command>`.
`typecheck` is the sole script for Astro and TypeScript diagnostics.

Unit tests protect observable behavior: expected outputs, meaningful branch decisions, boundary cases, and recovery from
realistic failures. Use small controlled fixtures so tests exercise alternatives that current content may not contain.
Coverage reports help locate untested behavior; there is no numeric coverage target. Avoid tests that merely repeat
static data or assert internal implementation steps.

Install the Playwright browser before running browser tests for the first time:

```sh
npx playwright install chromium firefox webkit
```

## Project structure

```text
src/
|-- components/       Reusable Astro components
|-- config/           Integration-independent site configuration
|-- content/blog/     Markdown articles
|-- content/experience/
|                     Individual JSON experience records
|-- config/           Typed site, content-model, analytics, and integration configuration
|-- data/             Computed site, home-page, and resume data
|-- integrations/     Astro and Sveltia integration boundaries
|-- layouts/          Shared page layouts
|-- pages/            Astro routes and resume export endpoints
|-- styles/           Global and print styles
|-- themes/           Catppuccin DaisyUI themes
public/               Static assets and site metadata
tests/                Playwright browser tests
test-support/         Vitest setup utilities
```

## Editing content

### Articles

Articles live in `src/content/blog/` as Markdown files. Their front matter fields are defined in
`src/config/content-models/blog.ts` and validated by `src/content.config.ts` through `@rm-industries/content-model`. The
same model supplies the article fields in Sveltia CMS.

Set `draft: true` to keep an article out of production listings and generated routes. Article cover images are stored
under `src/assets/`. The date prefix in the article filename is the authoritative publication date and determines its
position in newest-first article lists. The homepage Recent Articles section automatically uses the three newest
published articles; there is no separate editorial featured state.

Drafts may omit the cover image and alt text. Sveltia permits saving these incomplete drafts; Astro requires both cover
fields when `draft` is false or omitted. Add a cover and descriptive alt text before publishing.

Before publishing an article:

1. Confirm the title is unique and the description is a concise search and social summary.
2. Confirm the filename date, section, tags, and table-of-contents behavior. Check whether the filename date places the
   article in the three newest posts shown under Recent Articles; do not add duplicate publication or featured fields.
3. Store the cover in `src/assets/`, write alt text that describes its meaningful visual content, and record any
   third-party source in the `ATTRIBUTION.md` file beside the image.
4. Build or preview the site and review the generated article title, publication date, canonical URL, Open Graph and
   Twitter copy, cover image, and social-image alt text.
5. Keep the article as a draft until those checks are complete; then remove `draft: true` or switch Draft off in the
   CMS.

### Experience and resume

Individual experience records live in `src/content/experience/` as JSON. Reusable skill and financial-scope records live
in `src/content/skills/` and `src/content/financial-scopes/`. The site validates their stable filename IDs, combines
them with the structured data in `src/data/resume/`, and renders the resume and its alternate formats.

The public resume routes are:

- `/resume/`: HTML resume with print support
- `/resume.json`: site-specific JSON with grouped `competencies`, role competency names and technical
  `competencyEvidence`
- `/resume.txt`: plain-text resume
- `/resume.md`: Markdown resume

When changing resume generation, run:

```sh
npm run build && npm run lint:resume:markdown
```

## Buttons and color

Use DaisyUI semantic colors from the Catppuccin theme. Filled primary buttons identify the main action in a context:
View Resume in the hero, Email in Contact, Export Resume on the resume, and Go home on the error page. Use outlined
buttons for secondary actions, including article browsing and Contact profile links. Ghost buttons serve navigation and
lightweight profile shortcuts. Choose variants by purpose, never by array position; Contact actions without an explicit
variant default to outline.

Primary-colored text also serves as the site accent for labels and links; it does not always indicate a button. Use
base-content for body text and the matching content token on filled colored surfaces. Catppuccin's secondary token is a
dark surface in Mocha, so it is not suitable as text on the page background.

## Content manager

Sveltia CMS is available at `/admin/`. Its configuration is created in TypeScript rather than loaded from a `config.yml`
file:

- The shared content model defines the fields available to both Astro and the CMS.
- The published content-model package adapts the shared models into Astro collection schemas and base Sveltia CMS
  collections.
- The Sveltia integration under `src/integrations/sveltia/` owns site-specific CMS configuration, collection overrides,
  branding, and content previews.

On localhost, choose **Work with Local Repository** and grant access to this repository. On the deployed site, use a
GitHub personal access token with access to the repository.

### Adding resume catalog entries

Skills and financial scopes are first-class CMS collections. Their filename is a stable ID persisted by experience
relations, so changing a filename requires updating every referencing experience in the same change.

To add a catalog record and use it in an experience:

1. Create and save the skill or financial scope in its CMS collection. Choose a concise, durable slug in the slug field.
2. Allow the CMS to commit the new JSON entry, then reload the CMS so it refreshes repository-backed relation data.
3. Create or edit the experience, select the new entry in the searchable relation field, and save the second commit.

The catalog commit may trigger a deployment, but that deployment does not need to finish before the relation becomes
available after the CMS refresh. Sveltia currently saves these related entries as two commits rather than one atomic
editorial change. An intermediate build containing an unreferenced catalog entry is valid.

Deleting or renaming a catalog record without updating its references causes resume generation to fail with the missing
ID and referring entry. Financial scopes retain checked-in fallback values; supported external sources refresh those
values during builds without making upstream availability a deployment requirement.

## Architecture

| Area          | Implementation                                           |
| ------------- | -------------------------------------------------------- |
| Framework     | Astro static-site generation                             |
| Styling       | Tailwind CSS 4, DaisyUI 5, and Catppuccin themes         |
| Content       | Astro content collections and structured TypeScript data |
| CMS           | Sveltia CMS initialized with an in-code configuration    |
| Unit tests    | Vitest                                                   |
| Browser tests | Playwright and axe-core                                  |
| Deployment    | GitHub Actions and GitHub Pages                          |

The integration-independent content model is the source for both Astro validation and Sveltia CMS configuration,
reducing schema drift without coupling either integration to the other:

```text
Shared content models
|-- @rm-industries/content-model/astro
`-- @rm-industries/content-model/sveltia + site-specific CMS configuration and previews
```

Resume exports are generated from the same structured data used by the HTML page.

### Public route decisions

The Forge route comparison in [issue #67](https://github.com/rahul0705/rahul0705.github.io/issues/67) resulted in these
decisions:

- Generate `robots.txt` from `src/config/site.ts` through `src/pages/robots.txt.ts`. Astro writes the endpoint to
  `dist/robots.txt` at build time, so GitHub Pages still serves a static file. The existing directives are preserved.
  `robotsDisallowPaths` controls crawling separately from sitemap exclusions: crawlers can access `/admin/` so its HTML
  `noindex` directive can be read, while raw resume exports remain disallowed.
- Omit a web app manifest for now. This portfolio has no installation or app-specific experience that warrants one.
- Retain the existing fallback social image, `src/assets/covers/home-workspace.png`, used by `SeoHead` when a page
  supplies no image. Article covers continue to override it; a second fallback asset would duplicate an existing
  capability.
- Keep the article index unpaginated while the archive remains easy to browse together. Revisit pagination when the
  collection becomes cumbersome to scan or materially affects page performance.
- Keep About content on the homepage, with the resume providing career detail. Add a separate About route only when
  there is distinct content that benefits from its own page.

The browser suite checks the generated crawl policy, sitemap exclusions, sharing metadata, and accessibility of the
existing public pages.

### Retired content

Legacy Projects, Process, category and tag pages, analytics integrations, and inactive social profiles remain retired.
Before restoring a route, asset, integration, or profile, document its current value to visitors, provide current
content, identify a maintenance owner, and obtain Rahul Mohandas's approval. Historical presence alone is not a reason
to restore it. Approval applies to the specific proposal: the approved Dotfiles addition does not authorize restoring
other legacy material.

## Deployment

### Dependency updates

`.github/dependabot.yml` follows the
[Forge template policy](https://github.com/rm-industries/forge/blob/main/templates/default/.github/dependabot.yml), with
a dedicated compatibility group for this site's shared content model, Astro, and Sveltia CMS:

- npm checks run Mondays at 05:30 UTC. Minor and patch updates form separate production and development PRs, based on
  `dependencies` and `devDependencies` in `package.json`. Astro integrations and other build tooling currently belong to
  the development group even though they affect the generated site.
- Major releases wait 21 days, minor releases 7 days, and patches 3 days; releases without a matching version category
  use 7 days. These are minimum release ages, followed by the next scheduled check, not promises of a PR on that day.
- Sveltia CMS, `@rm-industries/content-model`, and Astro minor/patch updates share the `content-platform` group across
  production and development dependencies. Review their peer dependency ranges together. Major npm updates remain
  individual PRs, including these three packages; required peer changes may need a coordinated upgrade.
- All npm PRs carry `dependencies` and `npm`. The dependency-label workflow adds `deps:production`, `deps:development`,
  or `deps:content-platform` to the corresponding grouped PR. Individual major and security PRs retain ecosystem labels.
  Group labels must exist in the repository. The workflow uses only Dependabot PR metadata and never checks out PR code.
- GitHub Actions checks run Mondays at 05:00 UTC and retain one group with a 7-day cooldown. Keep full commit SHA pins
  and the adjacent version comments (`# v7`, for example) in workflows and composite actions. Review both the SHA and
  version comment when updating an action.
- Each ecosystem allows up to five open version-update PRs. Security updates use GitHub's separate security-update
  mechanism and limit; the npm groups apply only to version updates. Keep Dependabot security updates enabled in
  repository settings. Version-update cooldown periods do not delay security updates.

For example, eligible font updates share a production PR, eligible linting tools share a development PR, and eligible
Sveltia, content-model, and Astro patches share a content-platform PR. A TypeScript major gets its own PR. Dependabot
may include required dependency changes to resolve compatibility. GitHub Actions PRs retain `dependencies` and
`github-actions` labels. Group labeling starts after the workflow is merged into the default branch. See the
[GitHub options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)
for grouping and cooldown semantics.

### Publishing

Repository Automation Validation runs on `.github/**` changes, every Monday at 05:43 UTC, and on manual dispatch. Zizmor
scans all supported automation inputs and uploads advisory findings to the Security tab. Findings do not gate the site
build. Workflow security and syntax report as independent checks, with no aggregate or summary job.

For scheduled failures, inspect the failed run, review the finding, and submit a focused correction or documented
exception. Use GitHub Actions notification preferences to receive failed-run notifications. Successful runs do not
create issues or comments. This weekly automated scan complements the
[quarterly security review](docs/security-review.md). The site build has no dependency on these automation jobs. Keep
security findings advisory when configuring branch protection.

The [CI pipeline](docs/ci.md) runs source checks (including required Knip) and unit tests before one production build.
Artifact validation, browser tests, Lighthouse, and generated Markdown lint consume the same build in parallel.
Deployment directly requires every check to succeed before a push to `main` can deploy the same output to GitHub Pages.

Shared identity, author, repository, navigation, social, RSS, analytics, and indexing metadata are defined in
`src/config/site.ts`. Astro, page metadata, navigation, feeds, analytics, and resume basics consume that typed source.
Deployment settings live in `astro.config.ts`: `site` is the public origin and `base` is the mount path. The defaults
are `https://www.rahulmohandas.com` and `/`. Application code uses Astro's built-in `SITE` and `BASE_URL` values;
browser support asks Astro to resolve the same configuration through `getViteConfig()`. To check a subpath locally,
temporarily set `base: '/preview/'` in Astro config, then run `npm run build && npm run test:e2e -- --project=chromium`.
Restore the normal base afterward. CI continues to build and test the normal root deployment once, without a subpath
matrix. `DEPLOYMENT_URL` only selects the server contacted by deployed smoke tests. Use `Astro.url`, `Astro.site`, and
the standard `URL` API for page canonical URLs. Use `sitePath()` to prefix internal component links and `siteURL()` for
absolute feed/export URLs in shared TypeScript. Keep article-to-article Markdown links relative to their article
directory. Repository paths in CMS configuration stay relative to the repository; published media URLs include the mount
path. On shared hosts, the host must serve robots policy at the origin root for crawlers to honor it. The custom domain
remains recorded in `CNAME`; changing deployment configuration does not change DNS or Pages settings.
Environment-specific and secret values must remain in environment variables or deployment settings.

## License

This project is licensed under the [MIT License](LICENSE).

### Production validation and mobile release checks

Run `npm run build && npm run validate:build && npm run test:e2e` before deployment. The artifact smoke check follows
[Forge's build validator](https://github.com/rm-industries/forge/blob/main/templates/default/scripts/validate-build.ts).
It uses Node filesystem APIs and the existing YAML dependency to check required outputs, published and draft article
routes, and unresolved template tokens. It also enforces the intentional absence of a web app manifest. The TypeScript
scripts run with Node’s built-in type stripping; no additional packages are required. Playwright checks metadata,
internal references, feeds, crawl policy, analytics, CMS behavior, and resume exports against the generated site.
Failures identify the artifact or page involved.

CI validates the uploaded build before deployment. Deployment also depends on the browser suite, which checks every
sitemap page and the 404 page for horizontal overflow at 320, 375, 390, 640, 768, 820, and 1024 CSS pixels. Open
navigation and resume export menus and expanded resume skills are checked at those widths as well. These automated
checks catch layout regressions; visual review on real mobile devices remains useful for issues that geometry and
accessibility checks cannot detect.

The browser suite runs in Chromium, Firefox, and WebKit before deployment. CI retains failure screenshots, traces, and
the HTML report for 14 days. To run one engine locally, use `npm run test:e2e -- --project=webkit` (or `chromium` or
`firefox`).

Browser specs are grouped by behavior in `tests/`: accessibility, analytics, CMS, layout, navigation, resume, routes,
SEO/feed/crawl policy, and theme, alongside the dotfiles and inline-spacing checks. Run a focused suite with
`npm run test:e2e -- tests/navigation.spec.ts --project=chromium`. Browser helpers and their unit tests live together in
`tests/support/`. The preview URL resolver supplies the browser target and the host/port used by Playwright to start
Astro preview. Use `PLAYWRIGHT_PORT=5432 npm run test:e2e` when the default port (4321) is occupied. Deployment smoke
checks use an HTTPS `DEPLOYMENT_URL` and do not start a local server. The local build and browser checks read the same
Astro config for mount paths and canonical expectations.

After a successful deployment from `main`, a small Chromium smoke suite checks the deployed Pages URL without starting a
local server. It checks homepage, resume, and article content, canonical metadata, loaded assets, and 390px mobile
overflow, plus feed/export reachability and the custom 404 response. Failed checks retry twice and retain evidence for
14 days. A failure marks the workflow failed after publishing; it does not roll back the deployment.

Run `DEPLOYMENT_URL=https://www.rahulmohandas.com npm run test:smoke` to check production, or `npm run test:smoke` to
check the local production preview. The smoke suite has a separate Playwright configuration; the regular browser suite
exercises the full behavior without repeating these smaller deployment checks.

The GitHub Pages workflow rebuilds and deploys on the first of each month at 09:23 UTC. The static build sets the
expiration in [security.txt](https://www.rahulmohandas.com/.well-known/security.txt) to six calendar months after build
time. To verify the first scheduled refresh, record the live `Expires` value and deployed commit after the initial
deployment. After a successful scheduled run for that same commit, check that the live value has advanced.
