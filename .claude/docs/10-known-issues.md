# 10 — Known issues, risks, tech debt

Found during the exploration on 2026-12-05 (v2.0.1). These were **not fixed**: the exploration was read-only. Line numbers are as of that date. The detailed context is in the doc named in brackets.
When an issue is fixed, move it to **Resolved** with the date and the change.

## High (crash, data loss, security)
1. *(moved to Resolved)*
2. **Changing the chart type wipes the user's data and styles**: `utils/functions.js` `updateStyle` (about lines 22-94) replaces options, styles and data with presets. The notice in `General.js:201-206` says nothing is lost, which is only true if the post is not saved. [04]
3. **Multi-line chart pairs colours and names with the wrong values**: values are built from series sorted by `order` (`MultiLineChart.js:37-38`), but lines, fills and tooltips loop over the unsorted array (:450, :463, :482). [05]
4. **Raw colour values go into CSS** in `Style.js` (the `currencySymbol` part is resolved). [05]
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
- Shortcode admin script `admin-post.js` loads on edit.php and post.php for every post type (its missing `wp-i18n` dependency is resolved). [07]
- `useWPAjax` results are destructured without a fallback (`Resources.js:251-258`), so the page crashes if `wp.ajax` is missing. [06, 07]

## Legacy `b-chart/` (doc 08)
- Chart.js (316 KB) and its config load on **every** front-end page. Legacy admin CSS loads on every admin page.
- Unguarded `define()` and `bpbc_*` functions risk a fatal error if the old standalone plugin is also active.
- Codestar is not namespaced (another plugin's CSF may load first). Its CDN use is resolved.

## Low / tech debt
- Strings that cannot be translated: template literals inside `__()` (CommonData, Panelitems). Wrong text domains: `grouped-bar-chart` (`CommonData.js:522`), `image-viewer` (`PieChartGeneral.js:193`). Some calls have no domain at all. [04]
- React key warnings (`CommonData.js:537`, `Panelitems.js:384`, `GroupChart.js:270`).
- Dead code:
  - the `BPBCB_HAS_PRO` constant
  - the `alignment` attribute, never read
  - `activeIndex` in `Edit.js`, never updated
  - `convertRadarData`, `themePreview` images
  - `bpbcb_chart_views_count` meta: deleted on uninstall but never written
- `block.json` says version 1.0.2, the title has a trailing space, and the sample data contains "Shoess".
- A filename contains a space: `src/utils/validation/validateThemeFiveCSV .js`.
- Generic CSS class names (`.tooltip`, `.legend`) in `style.scss` can clash with themes.
- Uninstall leaves Live Data transients (`bpbcb_live_*`, `bpbcb_live_token_*`) behind.
- The Layout nav has no active item on `/`, and `/our-plugins` has no nav link.

## Resolved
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
