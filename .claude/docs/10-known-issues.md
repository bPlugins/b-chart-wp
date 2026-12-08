# 10 — Known issues, risks, tech debt

Found during the exploration on 2026-12-05 (v2.0.1). These were **not fixed**: the exploration was read-only. Line numbers are as of that date. The detailed context is in the doc named in brackets.
When an issue is fixed, move it to **Resolved** with the date and the change.

## High (crash, data loss, security)
1. *(moved to Resolved)*
2. **Changing the chart type wipes the user's data and styles**: `utils/functions.js` `updateStyle` (about lines 22-94) replaces options, styles and data with presets. The notice in `General.js:201-206` says nothing is lost, which is only true if the post is not saved. [04]
3. **Multi-line chart pairs colours and names with the wrong values**: values are built from series sorted by `order` (`MultiLineChart.js:37-38`), but lines, fills and tooltips loop over the unsorted array (:450, :463, :482). [05]
4. *(moved to Resolved)*
5. *(moved to Resolved)*
6. **Live data fetch at render time**: on a cache miss, `render.php` runs a Google fetch (xlsx up to 30 s + CSV 20 s) or a WooCommerce scan (up to 100k orders) during the page request, with no lock against many requests doing it at once. [06]
7. **Live data failures are cached as `'none'`** for the whole sync interval (`class-bpbcb-live-data.php:921`), so the chart silently falls back to its own data. [06]
8. **Service-account credentials are stored in plain text** in the autoloaded `bpbcb_settings` option. They are only checked for being valid JSON (`:281-287`). They stay after uninstall unless the user opted into deletion. [06]
9. **Any editor's `fresh=true` request triggers a full fetch** (`:1283`), which can burn Google quota or load the server. [06]

## Medium (wrong output, UX)
- Public sheets need `ZipArchive`. Without it no chart gets data, yet the Resources badge can still say "Connected", because the test reads a different path (`:402` vs `:1005`). [06]
- `(float)` casts turn "1,234" and "$1,200" into 1 and 0 (`:1113`). Columns after Z are dropped. "truncated" is flagged at exactly 500 rows (`:380`). [06]
- The cache key ignores credentials. Changing "Sync every" (`:216`) does not bump the cache version. [06]
- Woo: months are keyed by name, so a 365-day window merges the same month across two years (`woo-data.php:576`). Top products are grouped by name (`:328`). [06]
- Divide-by-zero / NaN / blank charts:
  - grouped bars with all values 0
  - scatter with equal x or y values
  - empty simple line
  - candlestick with high equal to low
  - funnel whose first value is 0
  - a single 100% pie slice or a full 360° gauge band [05]
- Crashes on missing nested keys in many General panels (for example `BarChartGeneral.js:44,59`, `PieChartGeneral.js:104`, `RadarChartGeneral.js:191`). `Panelitems.js:17` crashes on an out-of-range index. [04]
- Data typing: scatter and radar values are saved as strings (`Panelitems.js:288,298,399`). An empty gauge min or max becomes NaN (`:472,485`). `CommonData.js:132` uses `parseInt`, which drops decimals. `CommonData.js:129` gives cells with no `dataPoints` row no way to be edited. [04]
- `SimpleGeneral.js` has no `lineChartType` selector, so a line chart cannot go back from Simple to Multi without a type reset. [04]
- Inconsistent breakpoints: 768/480 in `barchatFunction.js:5-6`, 1024/640 everywhere else. Candlestick is always desktop on the front end. Horizontal bar ignores the editor's preview device. [04, 05]
- Custom Google fonts: only the title and subtitle imports work (`Style.js:181-182`). About 40 `getTypoCSS('')` calls produce dead CSS. [05]
- Downloads:
  - CSV cells are not escaped (`barchatFunction.js:109`).
  - Grouped and stacked downloads get line-chart file names, and "sactter" is a typo.
  - Heatmap exports 0 as blank.
  - The inspector PNG grabs the first chart on the page.
  - PNG export loses class-based styles. [05]
- An empty candlestick shows random dummy data on the front end (`CandlestickChart.js:73`). [05]
- CSV validation:
  - ThemeSeven rejects labels without letters, such as "2024", although live sheets accept them.
  - `validateThemeFiveCSV .js` checks headers case-sensitively.
  - Gauge CSV uses a naive `split(',')`, so `rgb()` colours break it. [06]
- `useWPAjax` results are destructured without a fallback (`Resources.js:251-258`), so the page crashes if `wp.ajax` is missing. [06, 07]

## Legacy `b-chart/` (doc 08)
- Chart.js (316 KB) and its config load on **every** front-end page. (Legacy admin CSS is scoped to `bchart` screens since 2026-12-06.)
- Unguarded `define()` and `bpbc_*` functions risk a fatal error if the old standalone plugin is also active.
- Codestar is not namespaced (another plugin's CSF may load first). Its CDN use is resolved. Since 2026-12-07 it is the shared bpl-codestar build in `vendor/codestar-framework/` (Plugin Check skips `vendor/`); its strings use the `csf` text domain again (a wp.org reviewer flagged `csf` strings in the 4 Dec 2026 email, BC-E9).

## Low / tech debt
- *(FIXED 2026-12-08.)* bpl-tools strings bundled into `build/` get `'b-chart'` at build time (`tools/add-text-domain-loader.js`); 0 calls without a domain. [04]
- React key warnings (`CommonData.js:537`, `Panelitems.js:384`, `GroupChart.js:270`).
- Dead code:
  - the `alignment` attribute, never read
  - `activeIndex` in `Edit.js`, never updated
  - `convertRadarData`, `themePreview` images
- `block.json` says version 1.0.2, the title has a trailing space, and the sample data contains "Shoess".
- Generic CSS class names (`.tooltip`, `.legend`) in `style.scss` can clash with themes.
- Uninstall leaves Live Data transients (`bpbcb_live_*`, `bpbcb_live_token_*`) behind.
- The Layout nav has no active item on `/`, and `/our-plugins` has no nav link.

## Resolved
- **2026-12-08 — WP.org checklist review ("bChart WP.org Review" artifact) fixes:**
  - PRV-1/PRV-2 (closure cause): Pricing and Feature Comparison use bundled `src/admin/utils/product-28502.json`; no api.bplugins.com request (page text and prices identical). PRV-3: readme service entry removed, Settings uninstall list now matches `uninstall.php`.
  - TRL-4: the 15 per-panel "available in Premium Version" notices removed (the single "Get Pro" AdvertiseCard stays, user decision); unused `.upgrade-button-section` / `.button-blured` CSS removed from `view.css`. TRL-6/TRL-7/RDM-1: readme free list no longer claims Premium chart types, currency, color scales, priority support or legend position; Pro heading renamed; Installation rewritten.
  - STD-4: bpl-tools strings get `'b-chart'`; `wp_set_script_translations()` for the dashboard; `languages/` en_US files removed, `.pot` regenerated. STD-7: `chart-config.js` wrapped in an IIFE, `bpcbpricingurl` → `bpbcbPricingUrl`, download dropdown CSS scoped under `.bpbcb-download-dropdown`. STD-12: no echoed `<style>` or inline `onclick`/`onfocus` (inline styles via `wp_add_inline_style`, `[bchart]` width as a `style` attribute, delegated listeners).
  - SEC-2: credentials sanitized per value (`bpbcb_clean_credentials()`); `Options.php` `enabled` sanitized. SEC-3: legacy footer text through `wp_kses`. ADM-2: `BPBCB_VERSION` fixed `'2.1.0'`. TRL-7: dashboard enqueued with its asset-file dependencies. LIB-1: readme lists React Router and Immer. LIB-4: `index.js.LICENSE.txt`, `BPBCB_HAS_PRO`, commented-out legacy options removed (icon chunks were already gone in 8608b3e). LIC-2/LIC-3: all of `build/` from bpl-tools v2.0.0, readme says so. STD-2 comment fixed. Uninstall deletes Live Data transients.
  - Not fixed here: LIC-5 (Codestar minified CSS headers, framework file: for the bpl-codestar maintainer), the "needs a person" items, Google service-account key autoload, render-time remote fetches.
- **2026-12-07 — Plugin Check 0 errors / 0 warnings on the release package.** The 152 warnings inside the old in-plugin Codestar (`b-chart/inc/codestar/`, CSF prefixes, nonce recommendations) are gone: Codestar is now the shared bpl-codestar build `v2.3.1-bpl.2` in `vendor/codestar-framework/` (only the 10 fields bChart uses). Also gone with the old copy: the unused map/typography fields with OpenStreetMap/Google Fonts URLs, CodeMirror 5.58.2, Leaflet 1.7.1, webfontloader and Font Awesome 5.15.1 (now FA 7.3.1), and the unused `extract()` in the admin-options class. Legacy box: same fields, same saved bytes; only Font Awesome glyphs (spinner arrows, width arrows, repeater icons) look slightly different.
- **2026-12-06 — Plugin Check fixes** (see `../PLUGIN-CHECK-REPORT.md`): space removed from `validateThemeFiveCSV.js`; `ClipBoard.js` → `ClipBoardCopy.js`; `.distignore` added; readme name = header name `bChart`; Live Data nonce check moved into each handler; prefixed globals in `render.php`, `uninstall.php`, `bchart-options.php`; all 204 Codestar `OutputNotEscaped` fixed in place.
- **2026-12-06 — WordPress.org review sheet fixes** (see `../WPORG-SHEET-ISSUES-PLAN.md` and CHANGELOG 2026-12-06):
  - High-4 raw CSS values: every raw `styles`/`options` value in `Style.js` goes through bpl-tools `sanitizeCSSValue` (removes `{}<>` and control characters; valid values print the same).
  - Google Fonts: Manrope (chart default) and the dashboard Lato/Roboto are bundled; no Google request unless the user picks another Google font.
  - Admin assets scoped: `admin-post` only on `bpbcb_chart` screens, legacy `admin-style.css` only on `bchart` screens, `readonly.css` deleted.
  - `[bpbcb_chart]` respects post passwords. CPT `template_lock` removed (template kept).
  - gettext: wrong domains and interpolated `__()` strings fixed in plugin src (`sprintf` + placeholders).
  - Dead Pro badge code in `BplBlockPreview` and unused `themePreview` image URLs removed. Ace no longer bundled.
  - Codestar: escaping, link field core require, dead `csf` languages and plugin header (not upgraded).
- **2026-12-06 — Black Friday Deal page removed:** `includes/admin/Deal.php`, its require, the `#bpbcbDeal` mount, `dealPageInfo`, the DealPage images and the stale `dashboard.js.LICENSE.txt`. See CHANGELOG 2026-12-06.
- **2026-12-06 — Freemius-lite SDK removed** (`vendor/freemius-lite`, `bc_fs()`, opt-in), and `Deal::isActive()` no longer checks a licence. See CHANGELOG 2026-12-06.
2026-12-05, WordPress.org compliance fix (details in `../IMPLEMENTATION_LOG.md`):
- High-1 Rules of Hooks in Radar, Funnel and Gauge: guard wrapper + inner `*View` component.
- High-4 (part) `currencySymbol` HTML injection: `src/utils/sanitizeMarkup.js` in Gauge and Candlestick.
- High-5 `view.js` hydration: per-block try/catch, skips hydrated blocks, readyState check.
- `admin-post.js` missing `wp-i18n` dependency.
- Legacy `chart-config.js` globals and missing try/catch.
- Legacy text domain load too late: removed. wp.org language packs load `b-chart`. Domains `bchart`/`csf` → `b-chart`.
- Codestar CDN assets (Font Awesome, CodeMirror, Leaflet, webfontloader): bundled locally.
- Legacy Chart.js 3.6.0 → 4.6.2.
- Null `global $post` dereferences in `bchart.php`.
- PHP 8.2 dynamic-property deprecations in `CSF_Metabox` and `CSF_Fields`.
- Missing capability checks in Codestar save and AJAX handlers.
