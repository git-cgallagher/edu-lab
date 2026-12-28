# Changelog

All notable, user-visible or infra changes to this project.
Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed
- **"What comes next?" answer key** (`stem.js`): the letter pattern `S, U, W, Y`
  had the answer `[`, because the fifth letter ran past Z. Letter patterns now
  always end by Z. Only sheets that contained that pattern change.
- **Short one-digit sheets** (`generator.js`): 1×1 addition, subtraction and
  multiplication gave 45 problems when 48 were asked for (36 for easy
  subtraction), because no more distinct problems exist. They now give the
  number asked for: every problem appears once, then a second round starts,
  with addition and multiplication turned around (3 + 5, then 5 + 3). The first
  45 (or 36) problems for a given seed are unchanged. Kindergarten addition
  still stops at its 21 distinct problems, by design.
- **Docs:** `AGENTS.md` said the next deploy would purge the two public
  `.claude/` files. It didn't: `aws s3 sync --delete` skips excluded paths. The
  note now says so, and the certificate's validity date is current.

### Security
- **The GitHub deploy role carries the account's permissions boundary** (aws-account-baseline#47, 2026-12-28).
  Apply this after PR 56, on its own: in one update the
  provider changes trust and description before it sets the boundary, so combining them fails.
- **The two leftover `.claude/` files are deleted from S3 by the deploy**
  (`ci.yml`): `/.claude/settings.json` and `/.claude/hooks/guardrail.py`, only
  those two keys. The bucket is versioned, so this adds a delete marker and the
  old versions stay in the (private) bucket.

### Added
- **Generator tests** (`tests/generators.test.js`), run in CI by Node's built-in
  test runner. They cover the two worksheet fixes above.

### Changed
- **CI hardening.** Every action in `ci.yml` and `codeql.yml` is pinned to a
  full commit SHA with a `# vX.Y.Z` comment. The SHAs are the commits the major
  tags named on 2026-12-04 (`actions/checkout` v7.0.1, `actions/setup-node`
  v7.2.0, `aws-actions/configure-aws-credentials` v6.3.2, `github/codeql-action`
  v4.39.5), so pinning changes no code: a run that day ran the same commits.
  Both workflows now set `permissions: contents: read` at workflow level; the
  deploy job keeps its own `id-token: write` + `contents: read`, and CodeQL's
  job keeps `actions: read`, `contents: read` and `security-events: write`.
  Every job has `timeout-minutes: 10` instead of GitHub's 6-hour default
  (slowest green runs: `Build & Test` 13 s, deploy 16 s, CodeQL 106 s).
  Dependabot's GitHub Actions updates are now monthly and grouped into one PR;
  Terraform's stay weekly. This brings the workflows up to the workspace's
  public-repo baseline (`~/Code/AGENTS.md`).
- **`main` is protected by the repo ruleset "main protection"** (id `26118885`,
  2026-10-29). It has no bypass, not even for the owner. Changes land only
  through a PR, which needs 0 approvals and a passing `Build & Test` check.
  Force-pushes to `main` and deleting it are blocked. Deploys still run on every
  merge to `main`. `README.md` and `DEPLOY.md` used to say "`git push` to
  `main`", which the ruleset now rejects, so they now say to merge a PR. The repo
  also deletes merged branches now. This brings edu-lab up to the workspace's
  new-public-repo baseline (`~/Code/AGENTS.md`).
- **`security.txt` contact is now `soc@appalachiancloud.co`** (was a personal
  address). This site is a **subdomain**, so it uses the parent apex's address —
  `edulab.appalachiancloud.co` has no MX of its own. The address resolves via the
  Google Workspace catch-all rather than a real mailbox, so it depends on that
  catch-all staying in place; see the estate-wide note in `mountain-infra/AGENTS.md`.

### Added
- **`SECURITY.md`** — asks reporters to use GitHub's private advisory form
  (private vulnerability reporting is now on for this repo), with the site's
  `security.txt` as the email route. It stays out of the site: the deploy's
  `*.md` exclude keeps it off S3.
- **`security.txt` (RFC 9116)** — `.well-known/security.txt` now publishes a
  security contact for `edulab.appalachiancloud.co`. Before this the path
  returned CloudFront's SPA fallback (HTTP **200** with `index.html`), so a
  scanner saw a "success" that was really HTML — a real object is what fixes
  that. `ci.yml` excludes `.well-known/*` from the immutable `aws s3 sync` and
  copies the file separately with `text/plain; charset=utf-8` and
  `max-age=3600`, because the file carries an **`Expires` date that must be
  refreshed before 2027-08-31** and must not be pinned behind a one-year
  immutable cache. Estate-wide rollout — see `mountain-infra/AGENTS.md` for the
  full domain matrix and the shared renewal date.
- **Contact page (`contact.html` + `contact.js`)** — Turnstile-protected form
  POSTing (urlencoded, no preflight) to the shared Appalachian Cloud contact
  relay in mountain-infra (honeypot + server-side `siteverify` + SES; inbox
  never appears client-side — no `mailto:` anywhere on the site). Reuses the
  ACE Turnstile widget (root-domain hostname covers subdomains) and the ACE
  inbox; mountain-infra pairs with this via its `contact_allowed_origins` CORS
  change. CSP gains its only third-party allowances for this page
  (`script-src`/`frame-src challenges.cloudflare.com`, `connect-src` the relay
  origin — `terraform/main.tf`, **apply before merging**). Linked from the
  sidebar footer; `sitemap.xml` updated; `ci.yml`'s no-cache + `?v=<sha>`
  cache-bust step now loops over both HTML pages.

### Fixed
- **Mobile horizontal overflow (#31)** — at narrow viewports (≤860px) the page
  body scrolled sideways to ~1184px because `.sheet` keeps its fixed 8.5in print
  width. New media query stacks the controls above the preview and gives
  `.page-wrap` its own `overflow-x: auto` scroll container, so the page body
  stays viewport-width. Print output unchanged (`@media print` still overrides).
- **Dependabot: removed the npm ecosystem block** (`.github/dependabot.yml`) —
  the repo has no `package.json` (no-build static site), and contrary to the
  old config comment Dependabot does **not** skip ecosystems with a missing
  manifest: the weekly "npm_and_yarn in /." update job failed every Saturday
  with `dependency_file_not_found: /package.json not found` (runs on
  2026-07-12/19/26, 08-02, 08-09). GitHub Actions and Terraform update blocks
  are unchanged, and Dependabot *security* updates (a repo setting) are
  unaffected. Re-add an npm block in the same PR if a `package.json` ever
  appears at the repo root.

### Added
- **US currency: "Answer with coin pictures" option** — a sidebar checkbox
  (`#coinAnswers`, visible only for the US currency type) that turns subtraction
  and make-change answers into a write-in row of coin pictures: one of each
  denomination (× ___ box each), so the child shows the answer as a coin
  combination. Bills ($1/$5) join the row at Grade 3+ (subtraction reaches
  $9.99 there); Grade 2 stays coins-only. The answer key fills the boxes with
  the **fewest-coins** breakdown (greedy — optimal for US denominations) and
  notes that any combination with the correct total is correct. Hidden-state
  guard: mixed-review sheets strip the flag (`genMixed` forces
  `coinAnswers:false`) so a checkbox left checked can't change mixed output.
  No effect on `easy` difficulty (count-only, as before).
- **US currency: subtraction problems** (`generator.js genCurrency`) — a new
  `subtract` mode (`$a − $b =`, difference always positive, trivial `n − n = 0`
  skipped) joins the existing `count`/`add`/`change` modes for Grade 2+ at
  medium/hard difficulty; `easy` stays count-only, matching how `add` is gated.
  Renders through the existing `mode:'text'` path, so no `app.js` change.
- **Optional onboarding wizard** (`wizard.js`, #28) — a small, warm, **skippable**
  modal greets first-time visitors, asks a few quick questions (grade, subject,
  difficulty, optional theme) or offers one-tap "recipes", then pre-fills the
  sidebar dropdowns and generates. It **reuses `app.js`'s generate path** (fires
  `change` on the real `#subject`/`#type` controls — no duplicated generation
  logic) and is a **pure progressive enhancement**: the generator works fully if
  the wizard is skipped or `wizard.js` fails to load. Loads **last** in
  `index.html` (after `app.js`), builds its own DOM, and is marked `no-print`.
  Accessible: `role="dialog"`/`aria-modal`, focus-trap, `Esc` skips, focus is
  restored on close, and animations honor `prefers-reduced-motion`. The
  "don't greet me again" flag is `localStorage['lah_wizard_seen']` (local to the
  browser only — not a cookie, never uploaded, so it keeps the no-account/
  no-tracking promise literally true); a "Setup wizard" link in the sidebar
  reopens it. Guards against dead-end subject+grade combos (e.g. Reading at
  Kindergarten) by computing valid subjects per grade from the live `TYPE_META`.
- **Support-link framework** (`support.js`) — data-driven "support the project"
  links rendered into the sidebar footer via the `SUPPORT_LINKS` array. Ships
  **empty** (no public support page exists yet — re-enable criteria are in the
  file). Marked `no-print`, so it never appears on worksheets.
- **Brand endorsement + structured data** (`index.html`) — an "an Appalachian
  Cloud project" byline linking `appalachiancloud.co`, `WebApplication` JSON-LD
  (CSP-safe data block), `theme-color`, and a `robots.txt`.
- **README** — live-site link, a user-facing **Using the site** section, and
  documentation for the support-link framework.
- **SEO + social metadata & favicon** (`index.html`) — canonical URL, a meta
  description, Open Graph + Twitter Card tags, and a small inline SVG favicon
  (brand "A" mark as a `data:` URI, permitted by the `img-src 'self' data:` CSP).

### Fixed
- **Stale CSS/JS for returning visitors** (#16) — the deploy now appends a
  per-release version token (`?v=<short-sha>`) to the CSS/JS references in
  `index.html`, so repeat visitors fetch fresh assets each release instead of
  reusing their `immutable`-cached copies until a hard refresh. Assets keep
  their long-lived immutable cache; only the browser cache key changes.
- **Word search listed unfindable words** — the "Find these words" list now
  renders `data.placed` (words actually placed on the grid) instead of
  `data.words` (all requested). Placement uses a bounded retry and can silently
  drop a word (~7.6% of sheets had ≥1), which previously left an unsolvable word
  on the list. The list now matches the answer-key highlight.
- **Decimals answer key showed a doubled `=`** — `app.js renderInline` appended
  ` = <answer>` even when the question already ended in `=` (e.g.
  `1.50 + 2.30 =`), yielding `= =` in the key. The answer is now rendered exactly
  once; the dead `tail` variable was removed.
- **K / Grade-1 duplicate arithmetic** — `genAddition`/`genSubtraction` disabled
  de-duplication below grade 2 while `TYPE_META` requested 48 problems from a
  tiny operand space (K addition has only 21 distinct). De-dup is now on for all
  grades, and the requested count is capped to the distinct-problem space for
  K/G1, so sheets fill with unique problems. Grades 2+ are unchanged.
- **Duplicate question-bank entries** (`banks.js`) — removed a repeated `-able`
  suffix, a repeated `because` in the grade-2 spelling list, and a cross-grade
  `vacuum` (kept in grade 5).

### Changed
- **AI-agent guardrails: tfvars now agent-readable** (`AGENTS.md`) — the
  `Read(./**/*.tfvars)` deny was removed from `.claude/settings.json` on
  2026-07-07, so agents may read/write tfvars directly. Secrets still belong
  in SSM (a secret found in a tfvars is a finding to move there); the
  `Read(./**/*.tfstate)` deny stays, and editing `.claude/settings.json` /
  `.claude/hooks/` remains human-only.
- **Terraform execution role renamed** to `appalachiancloud-edulab-terraform` (was
  `edulab-terraform`) for `appalachiancloud-*` prefix conformance — assumed
  `appalachiancloud-operator` (MFA) → `appalachiancloud-bootstrap` → this role. The
  GitHub Actions OIDC deploy role (`appalachiancloud-edulab-github-deploy`), the S3
  bucket, CloudFront, ACM cert, and the other resources are unchanged. `DEPLOY.md`
  and `AGENTS.md` updated to match.
- **Rebranded** the display name to **LessonsAtHome** (dropping the `ACE`
  prefix), positioned as an endorsed **"an Appalachian Cloud project"** sub-brand
  of Appalachian Cloud Engineering. Updated `<title>`/OG/Twitter, `<h1>`, README,
  and `AGENTS.md`. Infrastructure identifiers (domain `edulab.appalachiancloud.co`,
  ACM cert, S3 bucket, CloudFront, OIDC role, Terraform resources) are unchanged.
- **Shipped the warm skin, accessibly** — reconciled the code to the documented
  palette but with WCAG-AA text colors: UI/text accent `#1F6FA5` (AA) on Cloud
  White `#FAFAF5`, with Sky Blue `#3DA5D9` / Sunshine `#FFC93C` as decoration-only
  tokens (`--sky`/`--sun`). Retokenized hardcoded colors outside `:root`
  (`styles.css`, `themes.css`, `app.js` SVG fills, favicon). Rounded display
  stack for the app title.
- **Ownership** — MIT `LICENSE`/README copyright holder is now
  **Appalachian Cloud Engineering, LLC** (was Chris Gallagher).

### Removed
- **Broken Patreon link** — `support.js` no longer ships the
  `patreon.com/cw/AppalachianCloud` entry (that URL 404s — no page is published
  yet). `SUPPORT_LINKS` is now empty; the framework and re-enable criteria remain.

### Accessibility
- Worksheet title is now an `<h2>` (was a second `<h1>`), fixing the heading
  outline (WCAG 1.3.1 / 2.4.6). Added a visible `:focus-visible` outline and a
  `prefers-reduced-motion` guard.

### Security
- **Internal `.claude/` files no longer published** — the S3 sync in `ci.yml`
  now excludes `.claude/*`, so `/.claude/settings.json` and
  `/.claude/hooks/guardrail.py` are no longer served publicly. (Corrected
  2026-12-28: this entry said `--delete` would purge the copies already uploaded.
  It skips excluded paths, so they stayed public.)
- **User-entered worksheet title rendered via `textContent`** (`app.js
  renderHeader`) — defense in depth against HTML injection through the Title
  field (the CSP already blocks inline scripts; the ANSWER KEY badge stays
  trusted static markup).
