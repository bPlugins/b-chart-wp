# WordPress.org review issues: status

Audit and fix date: 2026-12-05. Version stays 2.0.1: no release, version bump or SVN commit was requested.
Status values: **FIXED** (changed and tested) · **VERIFIED** (already compliant, checked) · **NEEDS ATTENTION** (a person must decide or act) · **NOT APPLICABLE**.

| # | Reviewer item | Status | What was done |
|---|---|---|---|
| 1 | Remote Font Awesome in the legacy editor | FIXED | Font Awesome Free 5.15.1 (`all`, `v4-shims`, webfonts, LICENSE) bundled in `b-chart/inc/codestar/assets/vendor/fontawesome/`. `setup.class.php` enqueues it locally with the same handles `csf-fa5` / `csf-fa5-v4-shims`. |
| 2 | Source for `build/view.js` | FIXED | Source is `src/view.js` (+ `src/Components/**`, `../bpl-tools`). readme `== Source Code ==` links the public repos `https://github.com/bPlugins/b-chart-wp` (since 2026-12-06) and `bpl-tools`, and gives the build steps. **The repo must receive the current `src/` (including `src/utils/sanitizeMarkup.js`) before SVN upload.** |
| 3 | Source for `build/admin-post.js` | FIXED | Source is `src/admin/shortcode/post.js`. Documented in the same section. |
| 4 | Filtered 5-star review link (`b-chart/bchart.php`) | FIXED | Link is now `https://wordpress.org/support/plugin/b-chart/reviews/` (no `?filter=5`). Added a translators comment. |
| 5 | "Requires at least" header/readme | FIXED | Both say `6.5` (readme had "6.5+", which is not a valid version). The plugin-header `Tested up to` was removed, because Plugin Check requires it in the readme only. |
| 6 | Outdated Chart.js 3.6.0 | FIXED | Replaced with Chart.js 4.6.2 (UMD build, same global `Chart`, same handle `bpbc-chart`). `chart-config.js` already used the v3/v4 config shape. Every legacy fixture renders; see TESTING_REPORT. |
| 7 | Remote CodeMirror (`code_editor.php`) | FIXED | CodeMirror 5.58.2 (lib, addons, all modes and themes, LICENSE) is bundled in `assets/vendor/codemirror/`. The mode and theme loader in `main.js`/`main.min.js` points at the local, non-`.min` file names. |
| 8 | Remote Leaflet (`map.php`) | FIXED | Leaflet 1.7.1 is bundled in `assets/vendor/leaflet/` (sourceMappingURL removed). Tile images come from OpenStreetMap only when a site uses a `map` field; bChart's own metabox has none. |
| 9 | Font Awesome CDN in `setup.class.php` | FIXED | Same as item 1. |
| 10 | Google WebFont loader script | FIXED | `webfontloader.js` 1.6.28 is bundled locally (`assets/vendor/webfontloader/`) and used by `setup.class.php` and `typography.php`. |
| 11 | Every other CDN use | FIXED / NEEDS ATTENTION | No script or style is loaded from a CDN any more. What remains is font *services*, not code: (a) Codestar typography fields can request `fonts.googleapis.com/css` (bChart's metabox has no typography field); (b) the block's default "Manrope" font and the dashboard CSS use Google Fonts. All are disclosed in readme. `build/index.js` contains a `cdnjs…html5shiv` URL, but it is inert text inside Ace editor's HTML snippet list and is never requested. |
| 12 | Google Sheets service disclosure | FIXED | readme `== External services ==` covers: the public export and private Sheets API endpoints, the OAuth token endpoint, when requests happen, what is sent and received, and links to Google ToS, API ToS and Privacy. WooCommerce (local), Google Fonts, the bPlugins API and Freemius are also covered. The integration code was not changed. |
| 13 | `WP_PLUGIN_DIR` / `WP_PLUGIN_URL` | FIXED | `CSF::constants()` now uses `plugin_dir_path()` / `plugins_url()` with the framework folder; the old manual path matching against plugin and theme dirs is gone. |
| 14 | Text domains `csf` / `bchart` | FIXED | All 226 `'csf'` and every `'bchart'` translation domain → `'b-chart'`. Option keys, CSS classes, JS handles and hooks named `csf_*` were **not** renamed (old data and markup depend on them). |
| 15 | Translation call at `bchart.php` ~107 | FIXED | Its `not_found` label had no text domain (and said "Feed"). It now has the `'b-chart'` domain and reads "Chart". The late `load_plugin_textdomain('bchart')` was removed: wp.org language packs load `b-chart` automatically. Codestar's own `.mo` loader is disabled for the same reason. |
| 16 | Capability check `admin-options.class.php` ~405 | FIXED | Saving now needs a valid nonce **and** `current_user_can( menu_capability \|\| 'manage_options' )`. Also added: `edit_term` (taxonomy), `edit_theme_options` (nav menu), `edit_posts` (shortcode-generator AJAX and the icon AJAX). |
| 17 | Full security audit | FIXED / NEEDS ATTENTION | See CODE_AUDIT.md. Fixed: XSS through `currencySymbol`, hydration robustness, capability checks, null-`$post` notices, PHP 8.2 deprecations. Open: Plugin Check `EscapeOutput` warnings inside the upstream Codestar framework, and service-account credentials stored in plain text (needs a product decision). |

## Packaging (from Plugin Check, needs a person at release time)
- `b-chart.zip`, `.eslintrc.js`, `.prettierrc`, `.gitignore` and `.claude/` are tracked in git and must **not** be copied to SVN. **NEEDS ATTENTION**
- Plugin Check reports 313 `TextDomainMismatch`, plus the header `textdomain_mismatch`, only because the local folder is `b-chart-free`. On wp.org the slug is `b-chart`, which matches the domain. **NOT APPLICABLE**
- readme name "bChart - Interactive Data Charts" vs header name "bChart" is a warning only. Not changed, because it would rename the plugin's listing. **NEEDS ATTENTION** (product decision)
