# Changelog (project and knowledge base)

Newest first. Each entry: date, what changed, files touched, docs updated.

## 2026-12-06: readme source repository changed
- `readme.txt` `== Source Code ==`: the bChart source link and the build steps now use `https://github.com/bPlugins/b-chart-wp` (was `b-chart-free`). No code changes.
- On this date the repo is public, but its `src/` is older than the local `src/`: `src/utils/sanitizeMarkup.js` is missing and `src/view.js` has no `renderCharts`. Push the current src before uploading to SVN.
- Docs updated: WORDPRESS_REVIEW_ISSUES.md.

## 2026-12-05: WordPress.org compliance fix (not released, not committed)
- **Request:** fix every wp.org reviewer item and run a full audit, without breaking old users or old features. No release or SVN commit was requested.
- **Changes (details in IMPLEMENTATION_LOG.md):**
  - All Codestar CDN assets bundled locally (Font Awesome, CodeMirror, Leaflet, webfontloader).
  - Chart.js 3.6.0 → 4.6.2.
  - Text domains `csf`/`bchart` → `b-chart`; removed the late textdomain loads.
  - Review link fixed.
  - `Requires at least` fixed; `Tested up to` removed from the plugin header.
  - `WP_PLUGIN_DIR`/`URL` replaced.
  - Capability checks added in Codestar save and AJAX handlers.
  - `currencySymbol` sanitizer.
  - Rules-of-Hooks fix in Radar, Funnel and Gauge.
  - `view.js` hardening and legacy `chart-config.js` hardening.
  - `admin-post.js` declares `wp-i18n`.
  - Null-`$post` guards and PHP 8.2 property declarations (`CSF_Metabox`, `CSF_Fields`).
  - Asset versions and translators comments.
  - readme: External services, Source Code and Bundled libraries sections.
- **Build:** `build/` rebuilt. `build/admin/dashboard.js` and its asset file were restored to HEAD, to keep an unrelated bpl-tools Deal-page change out.
- **Docs added:** PROJECT_OVERVIEW.md, WORDPRESS_REVIEW_ISSUES.md, CODE_AUDIT.md, IMPLEMENTATION_LOG.md, TESTING_REPORT.md.
- **Docs updated:** README.md, docs/02, 05, 07, 08, 09, 10 (items moved to Resolved), 11.

## 2026-12-05: Knowledge base created (exploration only)
- **Request:** Explore the full b-chart-free code and every option, follow the code structure, and record it step by step in `.claude/`. No source code changes.
- **Project code:** unchanged. (Earlier the same day, `build/admin/dashboard.js`, `build/admin-post.js` and their asset.php files were restored from git after a failed build with a missing `src/` had overwritten them with stubs. Later the latest commit, "latest code", brought `src/` and `package.json` into the repo.)
- **Docs added:** `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/01`–`docs/11`.
