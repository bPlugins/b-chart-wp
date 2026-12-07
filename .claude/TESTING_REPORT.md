# Testing report: WordPress.org compliance fix (2026-12-05)

Environment: Local (Flywheel) site `close-plugins.local`, WordPress 7.1.5, PHP 8.2.29, `WP_DEBUG` + `WP_DEBUG_LOG` on, Chromium (Playwright).
Test scripts live in the session scratchpad (`tools/capture.js`, `compare.js`, `vendortest.js`, `xsstest.js`; `fx/` fixtures). They are not part of the plugin.

## 1. Before/after comparison (backward compatibility)
Method:
- Fixture pages ("BCFX …") were generated from the plugin's own presets:
  - 33 block fixtures covering all 9 chart types and their sub-types, Pro-saved values, currency text, entity and SVG
  - the CPT shortcode (published, draft and missing id)
  - 6 legacy `[bchart]` charts (bar, line and pie variants)
- The **original code** (git HEAD) was captured, then the **fixed code**. Captures covered:
  - front end at 1440 px and 400 px (logged out)
  - the block editor: validity, dirty state, inspector panels, crash warnings
  - the legacy edit screens and the admin pages
- Compared: console errors, external requests, rendered block DOM, canvas sizes, block validity and pixels (pixelmatch, threshold 0.1).

Result (126 captures, final run `after3` vs `baseline2`):
| Check | Result |
|---|---|
| Block validity in the editor (no "unexpected content", no recovery prompt) | Same as before, all valid. **VERIFIED** |
| Editor dirty state on open (no silent re-save) | Unchanged. **VERIFIED** |
| Inspector panels and crash warnings | Unchanged, 0 crashes. **VERIFIED** |
| Front-end block DOM (all 9 types) | Identical. Heatmap's random gradient id is normalised. **VERIFIED** |
| New console errors | None. **VERIFIED** |
| Shortcodes `[bpbcb_chart]` (published/draft/missing) and `[bchart]` | Same output. **VERIFIED** |
| Legacy canvas sizes | Identical (e.g. 645×645). **VERIFIED** |
| Legacy pixels | L3 pie: 4 px of anti-aliasing. L2 bar at 400 px: x-axis labels tilt at a slightly different angle (Chart.js 4 tick auto-rotation). Bars, colours, legend and layout are the same. Expected from the library upgrade. **VERIFIED** |
| Candlestick pixels (830/744 px, axis-label font) | **Not caused by the change.** Two runs of the *same* new code differ by the same 830/744 px on a changing subset of fixtures: the canvas sometimes draws before the Manrope font has loaded. That race already exists in 2.0.1 (`CandlestickRenderer`). |
| Deal page (89 px) | Countdown timer. |
| Legacy admin external requests | `cdn.jsdelivr.net` **gone**; only WordPress core's gravatar remains. Font Awesome icons compute the same glyph and font family. |
| Legacy admin footer | Differs because the review link changed (intended). |

## 2. Local vendor libraries (in a browser)
CodeMirror 5.58.2 started, loaded the `css` mode dynamically from the local `mode/` folder and highlighted tokens. Leaflet 1.7.1 created a map. Web Font Loader loaded. Font Awesome 5 Free webfont loaded and rendered. **0 external requests, 0 errors.** **VERIFIED**

## 3. Security probes
| Probe | Result |
|---|---|
| Anonymous POST to all 9 plugin AJAX actions (`csf-*`, Codestar save, Live Data, options) | HTTP 400 `0` (no `nopriv` handlers) **VERIFIED** |
| User 0: `edit_post` on a chart, `csf_backup_can_manage('_bpbcbchart_')` | Denied **VERIFIED** |
| `[bchart id="1\"><script>…"]`, `[bchart id=999999]`, `[bpbcb_chart id=999999]` | Nothing or the short notice; no markup injection **VERIFIED** |
| XSS through `currencySymbol` on a published page (gauge + candlestick). Payload: `<img onerror>`, `<svg onload>`, `<a href="javascript:">`, `<script>` | `window.__xss` stayed 0, no dialogs, 0 `on*` attributes, 0 `javascript:` links, 0 scripts in the charts. The harmless SVG shape still rendered (5×). The temporary page was deleted. **VERIFIED** |
| Sanitizer unit cases in jsdom (plain text, entity, SVG icon, script and event-handler payloads) | All pass **VERIFIED** |

## 4. PHP
- `php -l` (8.2) on every changed PHP file and every Codestar field file: no syntax errors.
- All 43 Codestar field classes instantiated and rendered: no fatals and no dynamic-property notices.
- debug.log, PHP 8.2 deprecations:
  - before: `CSF_Fields` (5 per field render) and `CSF_Metabox` (2), tens of thousands of lines
  - after: the properties are declared
- After the fix, loading the legacy edit and new screens plus a block page wrote **0** new bChart lines to debug.log.
- debug.log, `register_block_type` "uppercase" notices: these appeared only during `npm run build`, while `build/` was briefly empty. They are transient and not a code issue.

## 5. Plugin Check (wp-cli `plugin check`, includes the WordPress Coding Standards / PHPCS sniffs)
Run on the folder `b-chart-free`, excluding `node_modules` and `src`. The tool was installed only for the run and then deleted.
- Total findings 749 → 740.
- **Outside Codestar, the only ERRORs left are packaging:** `b-chart.zip` (compressed file) and `.eslintrc.js` / `.prettierrc` (hidden files). These must be excluded from the SVN package.
- Fixed:
  - `Tested up to` removed from the plugin header
  - 2 missing translators comments
  - 5 missing asset versions
  - the `render.php` escaping annotation
- False positives:
  - 313 `TextDomainMismatch`: the folder name is not the slug.
  - Live Data `NonceVerification`: the nonce was checked inside `bpbcb_guard()`; since 2026-12-06 each handler calls `check_ajax_referer` itself, so Plugin Check no longer reports it.
  - `(float)` cast flagged as unsanitized.
- Remaining: about 380 findings inside the upstream Codestar framework (escaping, prefixing). Left on purpose, see CODE_AUDIT. **NEEDS ATTENTION**

## 6. Builds
- `npm run build` succeeds (ESLint clean).
- Only `index.js` / `view.js` and their `*.asset.php` changed in content. `dashboard.js` was restored to HEAD.

## Not tested
- Real Google Sheets and WooCommerce fetches: the Live Data code was not changed; only readme disclosure was added.
- Other themes and other PHP versions: only this site with PHP 8.2 was tested.
- The full multi-version upgrade path (old 1.x standalone plugin active at the same time).
