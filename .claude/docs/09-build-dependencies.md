# 09 — Build system and dependencies

## npm (package.json, name `b-chart`, package version 1.0.4, which is not the plugin version)

| Script | Command | Notes |
|---|---|---|
| `start` | `wp-scripts start --webpack-copy-php` | watch mode. Writes into `build/` and copies `src/render.php` |
| `build` | `wp-scripts build --webpack-copy-php` | production. **Cleans and rewrites `build/`** |
| `lint` | `eslint src` | `.eslintrc.js`: eslint:recommended + react |
| `lint:css` / `lint:js` / `format` | wp-scripts | |
| `i18n-pot` | `wp i18n make-pot . languages/b-chart.pot --exclude="src"` then copies the result to `b-chart-en_US.po` | needs WP-CLI |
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

## Build outputs (`build/`, committed, and what WordPress loads)

| File | Source | Loaded by |
|---|---|---|
| `block.json`, `render.php` | `src/block.json`, `src/render.php` | `register_block_type(build)` |
| `index.js` / `index.css` | `src/index.js` + editor components / `editor.scss` + imported scss | editorScript (+ `wp-util`) / editorStyle |
| `view.js` / `view.css` | `src/view.js` / `style.scss` | viewScript / style (frontend and editor) |
| `admin/dashboard.js/.css` | `src/admin/dashboard.js` | AdminMenu (dashboard + Deal pages) |
| `admin-post.js/.css` | `src/admin/shortcode/post.js` | ShortCode class on edit.php and post.php |
| `bpl-icons-*.js` | lazy chunks from bpl-tools icon sets | dynamic import (they are very large, about 1.3 to 1.7 MB) |
| `images/save-45…png`, `save-60…png` | Deal page assets | |

Asset deps (from `*.asset.php`): index → react, react-dom, wp-block-editor, wp-blocks, wp-components, wp-compose, wp-data, wp-element, wp-i18n, wp-keyboard-shortcuts. view → react, react-dom only.

## Shared library: `../bpl-tools/` (sibling folder, not npm)
Imported by **relative path** (for example `../../../../../../../bpl-tools/Components`), so the folder `wp-content/plugins/bpl-tools` must exist beside this plugin or the build fails. It is used for:
- Editor: `bpl-tools/Components` (controls such as color, typography, BControlPro etc.), `utils/options`, `utils/functions`, `utils/getCSS`, `utils/icons`, `utils/data`, `hooks/useWPAjax` (needs `wp.ajax`, hence `wp-util`).
- Admin: `bpl-tools/Admin/{Header, Welcome, Demos, Pricing, FeatureCompare, Settings, OurPlugins, DealPage}`.

Changes in bpl-tools affect every bPlugins plugin that uses it.

## Repo and git
- Git repo inside the plugin folder (`b-chart-free/.git`). Commits: `first commit`, `Version 2.0.1: Add Black Friday deal page`, `latest code`.
- `.gitignore`: `node_modules`, `*build.zip`, `.claudeignore`, `*node_modules`. (Earlier versions also ignored `*package.json` and `*src`, which caused "npm i fails / src missing" on a fresh clone. The latest commit tracks them.)
- `b-chart.zip` (about 1 MB) sits in the folder root.
- Local folder name `b-chart-free`. The wp.org slug is `b-chart` (Freemius slug `b-chart`, text domain `b-chart`).

## Release checklist (derived)
1. Bump the version in **3 places**: the `b-chart.php` header, `define('BPBCB_VERSION', … '2.0.1')`, and `readme.txt` "Stable tag". `block.json` `version` is 1.0.2 and is effectively unused because styles are re-versioned in PHP.
2. Add a changelog entry to `readme.txt`.
3. `npm run bundle` (needs WP-CLI for i18n), or `npm run build` + `plugin-zip`.

## Gotchas
- **Rebuilding pulls in whatever `../bpl-tools` and `../bpl-tools/node_modules` hold right now.** On 2026-12-05 a rebuild changed `build/admin/dashboard.js` (a newer bpl-tools Deal page) and bundled Ace 1.45.2 instead of 1.39.1 in `build/index.js`. After a build, run `git diff --ignore-cr-at-eol --stat -- build/` and restore any bundle whose source you did not mean to change.
- Plugin Check flags dev files that are tracked in git: `b-chart.zip`, `.eslintrc.js`, `.prettierrc`, `.gitignore`, `.claude/`. Leave them out of the SVN package. Run Plugin Check on a copy named `b-chart`, otherwise 313 false TextDomainMismatch errors appear.
- `npm run start`/`build` with missing `src/` files **overwrites `build/admin/dashboard.js` and `build/admin-post.js` with 99-byte error stubs**, which breaks the admin. Restore them with `git checkout -- build/...`.
- `src/utils/validation/validateThemeFiveCSV .js` has a **space in its filename** and is imported with the same space. It works on Windows and Linux, but it is fragile (zip tools and shells handle it badly).
- Running `npm i` blocks the core-js postinstall scripts (npm allowScripts warning). This is harmless.
- `npm audit` reports about 113 vulnerabilities, all in dev-only `@wordpress/scripts` v27 dependencies.
- Prettier: printWidth 200, 2 spaces, single quotes. Most source files actually use tabs (wp-scripts style), so the formatting is mixed.
