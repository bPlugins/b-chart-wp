# WordPress.org Plugin Compliance Checklist report: bChart

Date: 2026-12-06. Source: the team's "WordPress.org Plugin Compliance Checklist" (Google Doc, parts 1–7). Parts 5–6 (Code of Conduct, forum rules) and the SVN/release-process items are about people and releases, not code, so they are not checked here.

## Found and fixed

| Checklist item | Problem | Fix |
|---|---|---|
| 11 Do not hijack the dashboard ("never hides other plugins' notices") | `build/admin/dashboard.css` (from bpl-tools) had `.notice, .fs-notice, … { display: none !important }` | New `tools/strip-notice-hiding-rule-plugin.js` removes it at build time (bpl-tools untouched) |
| 8 Dashboard logos/images bundled | Dashboard logo and pricing logo from `ps.w.org`, product images from `bplugins.com` | Bundled `assets/images/logo.png`, `b-chart.png`, `b-chart-pro.png` (exactly the bytes the browser received); `pluginUrl` added to `data-info` (`includes/AdminMenu.php`); `src/admin/utils/data.js` + `Components/App.js` use it; unused remote `banner` removed |
| Part 3 "Assets load only where needed" | Legacy Chart.js 4.6.2 (~200 KB), its config script and CSS loaded on **every** front-end page for every visitor | `b-chart/bchart.php`: registered on every page, enqueued only where a `[bchart]` shortcode is used (head as before on pages whose content has it; from the shortcode elsewhere) |
| Part 3 Shortcodes respect passwords | Legacy `[bchart]` showed password-protected charts | Returns nothing until the visitor has entered the post password (same rule as `[bpbcb_chart]`) |
| Part 3 ABSPATH guard in every PHP file | 4 generated `build/**/*.asset.php` and 2 Codestar `index.php` without guard | New `tools/asset-php-guard-plugin.js`; guard line added to both `index.php` |
| 11 Menu position not 14/15/20 | Legacy CPT `menu_position => 20` | Set to 21 (WordPress already moved it to 21, and the CPT is a submenu anyway: no visible change) |
| 1 GPL licensing / Part 4 header | Header `License: GPL2`, readme `GPLv2 or later` | Header `GPLv2 or later`, License URI `https://www.gnu.org/licenses/gpl-2.0.html` (readme URI also https) |
| Part 4 Contributors | Trailing comma | Removed |
| 6 External services matches code | Readme said the dashboard header/pricing load icons from ps.w.org and product images from bplugins.com | Text updated: only *Our Plugins* uses WordPress.org icons (exempt); bChart's own images are bundled |

## Checked and already compliant
No eval/curl/HEREDOC/sessions/ini_set/WP_PLUGIN_DIR in plugin code; ob_start/ob_get_clean paired; no custom updater; no remote enqueues; no `time()` versions; admin assets scoped; no activation redirect; AJAX handlers nonce + capability (Plugin Check fixes earlier today); shortcodes check type/status (and passwords now); text domain literal `b-chart`; block `bpbcb/b-chart` apiVersion 3, no template lock; handles prefixed `bpbcb-`/`bpbc-`; uninstall.php with opt-in; readme name = header name, 5 tags, short description 93 chars, ~1,900 words, External services + Source sections; Live Data (Google Sheets) and Google Fonts documented; Plugin Check on the package: 0 errors.

## Left as is (reason)
- Codestar framework: the `map` and `typography` fields (Leaflet + OpenStreetMap tiles, webfontloader/Google Fonts) are shipped but bChart never uses them, so they never load; `CSF` is a global class another Codestar plugin may share, so removing parts could break that plugin. `extract( $this->args )` in the unused admin-options class works on code-defined args, not user data. The 152 Plugin Check warnings (CSF names) are explained in PLUGIN-CHECK-REPORT.md.
- The legacy shortcode's per-chart inline `<style>` stays: it is the last element of the output, and moving it lets the theme's last-child rule remove the chart's 15 px bottom margin (tested).
- `bpbc`/`bpbcb` prefixes are 4–5 characters (OK).
- Font Awesome 5.15.1 inside Codestar, Codestar version (earlier decisions); release items (version, SVN, clean-site test) are for the release.

## Tests (no style, functionality or old-user change)
- PHP lint clean; Plugin Check (package): 0 errors; scan: every PHP file guarded, no notice-hiding rule, no plugin-own ps.w.org/bplugins.com image.
- Release build vs the last release: only `admin/dashboard.{js,css,asset.php}` and the guard line in the other `*.asset.php`; `index.js`, `view.js`, CSS unchanged; no `.map` files (the `npm start` watcher rewrote build/ twice; restored).
- Legacy page 213 HTML byte-identical before/after. Password test on legacy chart 212 (temporary password via SQL, then removed; `post_modified` unchanged): hidden while protected, identical again after.
- UI baseline (190 screenshots + DOM/style data) vs the capture taken just before: legacy pages identical; block pages differ only in no longer loading the legacy Chart.js/config/CSS (charts identical); dashboard Welcome identical once `proThumbnail` was bundled too (bpl-tools ProAds uses it); pixel differences only known noise (gauge anti-aliasing, legacy loop animations, tablet preview, auto-draft id, inserter spinner, hover timing). The legacy list's "Mine (1)" difference was test data from the earlier save test; it matches the original baseline.
- debug.log: no new plugin lines. bpl-tools untouched. No version bump or commit.
