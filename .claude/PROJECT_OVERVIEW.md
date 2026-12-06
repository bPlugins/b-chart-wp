# Project overview: bChart (wp.org slug `b-chart`)

Written 2026-12-05, version 2.0.1, during the WordPress.org compliance audit.
Deep detail lives in `docs/01`–`docs/11`; this page is the one-screen summary.

## What ships
| Part | Path | Loaded by |
|---|---|---|
| Main plugin file | `b-chart.php` | WordPress. Defines `BPBCB_*` constants, loads Freemius lite, `includes/`, `b-chart/` |
| Gutenberg block `bpbcb/b-chart` | `src/` → compiled to `build/` | `register_block_type( __DIR__ . '/build' )` |
| Block front end | `build/render.php` + `build/view.js` | Dynamic block: an empty div with `data-attributes`, hydrated by React in `view.js` |
| Block CPT + shortcode | `includes/class-bpbcb-CPT.php`, `class-bpbcb-ShortCode.php` | CPT `bpbcb_chart`, `[bpbcb_chart id]`, `build/admin-post.js` on the list screen |
| Live Data Hub | `includes/class-bpbcb-live-data.php`, `class-bpbcb-woo-data.php` | Google Sheets (public CSV/xlsx or Sheets API with a service account) and WooCommerce |
| Admin dashboard | `includes/admin/*`, `build/admin/dashboard.js` | Uses `../bpl-tools/Admin/*` (shared library, sibling folder) |
| Legacy charts | `b-chart/` | CPT `bchart`, `[bchart id]`, Codestar Framework 2.2.1 metabox `_bpbcbchart_`, Chart.js |

## Third-party code bundled (all local, no CDN)
- Chart.js **4.6.2** (`b-chart/public/assets/js/chart.min.js`, MIT). Upgraded from 3.6.0.
- Codestar Framework 2.2.1 (`b-chart/inc/codestar/`, GPL), with its vendor assets now local in `b-chart/inc/codestar/assets/vendor/`:
  - Font Awesome Free 5.15.1
  - CodeMirror 5.58.2
  - Leaflet 1.7.1
  - Web Font Loader 1.6.28
- Freemius SDK (lite) in `vendor/freemius-lite`.
- The JS bundles in `build/` are compiled from `src/` plus `../bpl-tools` (public repos are listed in readme `== Source Code ==`).

## External services (all disclosed in readme `== External services ==`)
- Google Sheets: `docs.google.com` export, `sheets.googleapis.com`, `oauth2.googleapis.com`. Called only after the site admin connects a sheet.
- Google Fonts: the block's typography and the dashboard font.
- bPlugins API and images: the dashboard pages.
- Freemius: opt-in, licensing and checkout.

## Build
`npm i -f` → `npm run build` (wp-scripts). `../bpl-tools` must sit beside the plugin, with its own `node_modules`. Its `ace-builds` version is what ends up in `build/index.js`.

## Work log for the compliance audit
- [WORDPRESS_REVIEW_ISSUES.md](WORDPRESS_REVIEW_ISSUES.md): each reviewer item and its status
- [CODE_AUDIT.md](CODE_AUDIT.md): security and quality audit findings
- [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md): what was changed, file by file
- [TESTING_REPORT.md](TESTING_REPORT.md): how it was verified
