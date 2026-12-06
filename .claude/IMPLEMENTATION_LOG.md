# Implementation log: WordPress.org compliance fix (2026-12-05)

Rules followed:
- Never remove a feature, attribute, option key, shortcode, handle or block name.
- No refactors beyond what a fix needs.
- No version bump, release or SVN commit (none was requested).
- `../bpl-tools` and other plugins were not touched.

Nothing is committed: every change below is in the working tree for review.

## PHP: main plugin
| File | Change |
|---|---|
| `b-chart.php` | Removed the header line `Tested up to: 7.1`; it belongs in readme only, per Plugin Check. |
| `includes/class-bpbcb-ShortCode.php` | `admin-post` script dependencies `[]` → `[ 'wp-i18n' ]` (the script calls `wp.i18n`). |
| `src/render.php` + `build/render.php` | Inline `phpcs:ignore` annotation on `get_block_wrapper_attributes()`. Output unchanged. |
| `readme.txt` | `Requires at least: 6.5`. New `== External services ==` (Google Sheets, Google Fonts, bPlugins API/images, Freemius, WP.org plugins API), `== Source Code ==` and `= Bundled third-party libraries =` sections. |

## PHP: legacy `b-chart/`
| File | Change |
|---|---|
| `bchart.php` | Removed `bpbc_load_textdomain`. `not_found` label: domain `b-chart`, "Feed" → "Chart". `'bchart'` domain → `'b-chart'`. Review URL without `?filter=5`, plus a translators comment. Chart.js handle version `4.6.2`; config version `BPBCB_VERSION`. Versions on the 3 legacy styles. `instanceof WP_Post` guards in 3 places (`post_row_actions` now uses its `$post` argument; the filter is already registered with 2 args). |
| `public/assets/js/chart.min.js` | Chart.js 3.6.0 → 4.6.2 (UMD minified, MIT header kept). |
| `public/assets/js/chart-config.js` | Locals instead of implicit globals, `|| ''`/`|| {}` guards, try/catch per chart. Chart options unchanged. |
| `inc/codestar/classes/setup.class.php` | `constants()` uses `plugin_dir_path()`/`plugins_url()` (no `WP_PLUGIN_DIR`/`WP_PLUGIN_URL`). `textdomain()` no longer loads a `.mo`. Font Awesome and webfontloader are enqueued from `assets/vendor/`. Translators comment. |
| `inc/codestar/classes/admin-options.class.php` | Save requires `current_user_can()` in addition to the nonce. |
| `inc/codestar/classes/taxonomy-options.class.php` | Save requires `edit_term`. |
| `inc/codestar/classes/nav-menu-options.class.php` | Save requires `edit_theme_options`. |
| `inc/codestar/classes/shortcode-options.class.php` | `get_shortcode` AJAX requires `edit_posts`. The Gutenberg script now has a version. |
| `inc/codestar/classes/metabox-options.class.php` | Declared `$post_formats` and `$page_templates` (PHP 8.2 deprecation). |
| `inc/codestar/classes/fields.class.php` | Declared `$field`, `$value`, `$unique`, `$where`, `$parent` in `CSF_Fields`. This removes about 40,000 PHP 8.2 deprecation lines in debug.log. The constructor still assigns all five. |
| `inc/codestar/functions/actions.php` | `csf_get_icons` requires `edit_posts`. |
| `inc/codestar/fields/code_editor/code_editor.php` | CodeMirror from `assets/vendor/codemirror`. |
| `inc/codestar/fields/map/map.php` | Leaflet from `assets/vendor/leaflet`. |
| `inc/codestar/fields/typography/typography.php` | webfontloader from local. |
| `inc/codestar/assets/js/main.js`, `main.min.js` | CodeMirror mode and theme paths → local file names (`/mode/%N/%N.js`, `/theme/<name>.css`). |
| 31 Codestar files | Text domain `'csf'` → `'b-chart'` (226 calls). |
| **New** `inc/codestar/assets/vendor/` | `fontawesome/` 5.15.1, `codemirror/` 5.58.2, `leaflet/` 1.7.1, `webfontloader/` 1.6.28, each with its LICENSE. Demo and test files were not copied. |

## JavaScript: block (`src/` → rebuilt `build/`)
| File | Change |
|---|---|
| **New** `src/utils/sanitizeMarkup.js` | Markup sanitizer for the currency-symbol field. |
| `src/Components/Common/theme/GaugeChartTheme/GaugeChart.js` | Guard wrapper + `GaugeChartView` (hooks order). `currencySymbol` goes through `sanitizeMarkup`. |
| `src/Components/Common/theme/CandlestickChartTheme/CandlestickChart.js` | `CurrencyIcon` goes through `sanitizeMarkup`. |
| `src/Components/Common/theme/RadarChart.js` | Guard wrapper + `RadarChartView`. |
| `src/Components/Common/theme/FunnelChartTheme/FunnelChart.js` | Guard wrapper + `FunnelChartView`. |
| `src/view.js` | `renderCharts()` with try/catch per block; works when the DOM is already loaded. |
| `build/index.js`, `view.js`, `*.asset.php` | Rebuilt with `npm run build`. `build/admin/dashboard.js` and its asset file were **restored to the committed version**: a rebuild would have pulled in an unrelated newer `bpl-tools` Deal page ("Compare Plans" button). `build/index.js` bundles Ace 1.45.2 (from `bpl-tools/node_modules`) instead of 1.39.1. Ace is exported by the `bpl-tools/Components` barrel but never rendered by bChart. Other build files (`*.css`, `block.json`, LICENSE files, `package-lock.json`) differ only by line endings. |

## Not changed (on purpose)
- Option keys, meta keys (`_bpbcbchart_`), hooks, handles and CSS classes named `csf*`/`bpbc*`.
- Behaviour bugs in `docs/10-known-issues.md` that are not review items.
- Dev files tracked in git (`b-chart.zip`, dotfiles, `.claude/`): they must be left out of the SVN package.
