# 09 — Build system and dependencies

## npm (package.json, name `b-chart`, package version 1.0.4, which is not the plugin version)

| Script | Command | Notes |
|---|---|---|
| `start` | `wp-scripts start --webpack-copy-php` | watch mode. Writes into `build/` and copies `src/render.php` |
| `build` | `wp-scripts build --webpack-copy-php` | production. **Cleans and rewrites `build/`** |
| `lint` | `eslint src` | `.eslintrc.js`: eslint:recommended + react |
| `lint:css` / `lint:js` / `format` | wp-scripts | |
| `i18n-pot` | `wp i18n make-pot . languages/b-chart.pot --exclude="src"` then copies the result to `b-chart-en_US.po` | needs WP-CLI |

**Since 2026-12-08** only `languages/b-chart.pot` is kept (the `en_US` po/mo/json were translations of English into English and had `"domain":"messages"`). Regenerate it with `wp i18n make-pot . languages/b-chart.pot --slug=b-chart --domain=b-chart --exclude=src,node_modules,.claude,tools,vendor` and do not run the `en_US` copy step.
| `i18n-json` / `i18n-mo` / `i18n` | WP-CLI make-json (`--no-purge`) / make-mo | |
| `plugin-zip` | `wp-scripts plugin-zip` | |
| `bundle` | lint → build → i18n → plugin-zip | release pipeline |

Dependencies: `immer`, `react-router-dom` (^7, admin dashboard). Dev: `@wordpress/scripts` ^27.9 (webpack 5.93), `eslint-webpack-plugin` ^4.2.
No chart npm library: the block charts are drawn by the plugin's own code (see doc 05). Only the legacy `b-chart/` folder ships `chart.min.js` (Chart.js).

## webpack.config.js
- Extends the `@wordpress/scripts` default config.
- **Removes the RTL CSS plugin** (filters out the plugin whose filename is `[name]-rtl.css`), so no `-rtl.css` files are built.
- Entries: the default `entry()` (auto-detected from `src/block.json`: `index`, `view`) + `admin/dashboard` → `./src/admin/dashboard.js` + `admin-post` → `./src/admin/shortcode/post.js`.
- Adds `ESLintPlugin()`: lint errors appear during build and start.
- `optimization: {}` overrides the default (minification is still on in production mode).
- Added 2026-12-06 (WP.org review):
  - The default font rule excludes `src/fonts/manrope/*.woff2`. A separate `asset/resource` rule emits them as `build/fonts/[name].[hash:8][ext]` with `publicPath: ''`, so `src/utils/localFonts.js` builds the URLs itself (from `window.bpbcbBuildUrl`, printed by PHP, or `document.currentScript`) and view.js needs no publicPath runtime.
  - `tools/strip-google-fonts-loader.js` is spliced in right after sass-loader in the scss rule. It drops `@import` of `fonts.googleapis.com` (the bpl-tools dashboard Lato/Roboto import); the fonts are bundled in `src/admin/fonts.scss`.
  - `tools/strip-notice-hiding-rule-plugin.js` (2026-12-06, compliance checklist): removes the bpl-tools rule `.notice, .fs-notice, … { display: none !important }` from `build/admin/dashboard.css`, so other plugins' admin notices are no longer hidden on the dashboard page.
  - `tools/asset-php-guard-plugin.js` (2026-12-06): ABSPATH guard at the start of every generated `*.asset.php` (array unchanged).
  - `NormalModuleReplacementPlugin` replaces bpl-tools `CustomCodeEditor` with `tools/empty-component.js`. bChart never renders it, and this keeps Ace (and its cdnjs snippet strings) out of `build/index.js`.
  - Bundled fonts (OFL): Manrope v23 (42 files, 200-800 x 6 subsets, `src/fonts/manrope/`), Lato 700/900 and Roboto 100-900 (13 files, `src/admin/fonts/`).

## Build outputs (`build/`, committed, and what WordPress loads)

| File | Source | Loaded by |
|---|---|---|
| `block.json`, `render.php` | `src/block.json`, `src/render.php` | `register_block_type(build)` |
| `index.js` / `index.css` | `src/index.js` + editor components / `editor.scss` + imported scss | editorScript (+ `wp-util`) / editorStyle |
| `view.js` / `view.css` | `src/view.js` / `style.scss` | viewScript / style (frontend and editor) |
| `admin/dashboard.js/.css` | `src/admin/dashboard.js` | AdminMenu (dashboard page) |
| `admin-post.js/.css` | `src/admin/shortcode/post.js` | ShortCode class on edit.php and post.php |
| `bpl-icons-*.js` | lazy chunks from bpl-tools icon sets | dynamic import (they are very large, about 1.3 to 1.7 MB) |
| `fonts/*.woff2` | `src/fonts/manrope/` (via `localFonts.js`) and `src/admin/fonts/` (via `fonts.scss`) | the chart `<style>` and `admin/dashboard.css` |

Asset deps (from `*.asset.php`): index → react, react-dom, wp-block-editor, wp-blocks, wp-components, wp-compose, wp-data, wp-element, wp-i18n, wp-keyboard-shortcuts. view → react, react-dom only.

## Shared library: `../bpl-tools/` (sibling folder, not npm)
Imported by **relative path** (for example `../../../../../../../bpl-tools/Components`), so the folder `wp-content/plugins/bpl-tools` must exist beside this plugin or the build fails. It is used for:
- Editor: `bpl-tools/Components` (controls such as color, typography, BControlPro etc.), `utils/options`, `utils/functions`, `utils/getCSS`, `utils/icons`, `utils/data`, `hooks/useWPAjax` (needs `wp.ajax`, hence `wp-util`).
- Admin: `bpl-tools/Admin/{Header, Welcome, Demos, Pricing, FeatureCompare, Settings, OurPlugins}` (DealPage not imported since 2026-12-06, so the newer bpl-tools DealPage no longer changes a rebuild).

Changes in bpl-tools affect every bPlugins plugin that uses it.

## Repo and git
- Git repo inside the plugin folder (`b-chart-free/.git`). Commits: `first commit`, `Version 2.0.1: Add Black Friday deal page`, `latest code`.
- `.gitignore`: `node_modules`, `*build.zip`, `.claudeignore`, `*node_modules`. (Earlier versions also ignored `*package.json` and `*src`, which caused "npm i fails / src missing" on a fresh clone. The latest commit tracks them.)
- `b-chart.zip` (about 1 MB) sits in the folder root.
- Local folder name `b-chart-free`. The wp.org slug is `b-chart` (text domain `b-chart`).

## Release checklist (derived)
1. Bump the version in **3 places**: the `b-chart.php` header, `define('BPBCB_VERSION', … '2.1.0')`, and `readme.txt` "Stable tag". `block.json` `version` is 1.0.2 and is effectively unused because styles are re-versioned in PHP.
2. Add a changelog entry to `readme.txt`.
3. `npm run bundle` (needs WP-CLI for i18n), or `npm run build` + `plugin-zip`.

## Gotchas
- **Rebuilding pulls in whatever `../bpl-tools` and `../bpl-tools/node_modules` hold right now.** On 2026-12-05 a rebuild changed `build/admin/dashboard.js` (a newer bpl-tools Deal page) and bundled Ace 1.45.2 instead of 1.39.1 in `build/index.js`. After a build, run `git diff --ignore-cr-at-eol --stat -- build/` and restore any bundle whose source you did not mean to change.
- Plugin Check flags dev files that are tracked in git: `b-chart.zip`, `.eslintrc.js`, `.prettierrc`, `.gitignore`, `.claude/`. Since 2026-12-06 `.distignore` (plugin root) lists them plus `.git`, `node_modules`, `todo.txt`, the empty `readme.md`, `*.map`, `*.zip`, `*.stackdump` and itself; `src/`, `tools/`, `package*.json` and `webpack.config.js` stay in the package. Build the SVN/zip package from that list and run Plugin Check on the staged copy (`wp plugin check <dir> --slug=b-chart`). The local folder is `b-chart` since 2026-12-06 (was `b-chart-free`). Report: `../PLUGIN-CHECK-REPORT.md`.
- *(2026-12-07)* Codestar lives in `vendor/codestar-framework/` (shared bpl-codestar build). Plugin Check skips any `vendor/` folder, so the staged package gives **0 errors / 0 warnings**. To update Codestar: `git pull` in `../bpl-codestar`, then from there `bin/sync.sh ../b-chart --ref=<tag> --exclude=<list in readme.txt>` (dry run first, then `--apply`); it needs `rsync`, which Git Bash lacks (the MSYS2 `rsync`, `libxxhash`, `libopenssl`, `popt` packages extracted to a scratch folder on PATH work).
- `npm run start`/`build` with missing `src/` files **overwrites `build/admin/dashboard.js` and `build/admin-post.js` with 99-byte error stubs**, which breaks the admin. Restore them with `git checkout -- build/...`.
- *(Fixed 2026-12-06)* `validateThemeFiveCSV .js` (space in the name) renamed to `validateThemeFiveCSV.js`, and `src/admin/ClipBoard/shortCodeUI/ClipBoard.js` renamed to `ClipBoardCopy.js` (Plugin Check's library_core_files rule matches any `clipboard.js`). The release bundles did not change (scope-hoisted modules, no path in the output).
- Running `npm i` blocks the core-js postinstall scripts (npm allowScripts warning). This is harmless.
- `npm audit` reports about 113 vulnerabilities, all in dev-only `@wordpress/scripts` v27 dependencies.
- Prettier: printWidth 200, 2 spaces, single quotes. Most source files actually use tabs (wp-scripts style), so the formatting is mixed.

## Build-time adjustments in `tools/` (2026-12-08)

| File | What it does | Why |
|---|---|---|
| `tools/add-text-domain-loader.js` | `enforce: 'pre'` loader on `../bpl-tools/**/*.js`: adds `'b-chart'` to every `__()` / `_x()` / `_n()` / `_nx()` call without a domain (parses arguments, skips calls that have one) | WP.org STD-4: 0 gettext calls without a domain in `build/` (was 124 in `index.js`, 184 in the dashboard). English text unchanged |
| `tools/static-product-data-loader.js` | `enforce: 'pre'` loader on bpl-tools `Admin/Pricing` and `Admin/FeatureCompare`: swaps the `api.bplugins.com` fetch for `src/admin/utils/product-28502.json` | WP.org PRV-1 (closure cause): no request to bPlugins servers |

- `//!` comments in `src/utils/validation/validateCSVFile.js` and `ScatterCharts.js` are plain `//` now, so the build no longer emits `build/index.js.LICENSE.txt`.
- **Rebuild check (2026-12-08):** a scratch build of the committed source reproduces `build/` except webpack module ids (`338` ↔ `777`, from the folder path). Every file in `build/` is now built with bpl-tools **v2.0.0** (`d50071e`).
- **Watch out:** a running `npm start` watcher rebuilds `build/` in development mode (with `.map` files) whenever `src/` changes, and keeps the webpack config it started with. Stop it before a release build, run `npm run build`, and check that `build/` has no `.map` files.
