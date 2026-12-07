# WordPress.org review sheet: bChart audit and fix plan (2026-12-06)

**Read-only audit. No code was changed.** `src/`, `build/`, `b-chart/`, PHP, readme and `../bpl-tools` are untouched; only this file and one index line in `README.md` were written.

## Source
- Two Google Sheet tabs of WordPress.org review findings across bPlugins plugins: **gid 1350001** and **gid 1869602010**, read 2026-12-06, de-duplicated into 57 issues: `C:/Users/shiha/AppData/Local/Temp/claude/s/059460121661/scratchpad/ISSUES-UNIQUE.md`.
- Several issues name b-chart directly: text domain (226 `csf` + 1 `bchart`), Codestar, Chart.js 3.x, CDN Font Awesome/WebFont Loader/CodeMirror/Leaflet, Codestar capability checks, Codestar typography webfonts, the Codestar link field loading `class-wp-editor.php`, and the readme Codestar free vs Premium edition.
- Plugin state audited: v2.0.1 working tree after the 2026-12-05 compliance fix, plus the 2026-12-06 Freemius-lite and Deal page removals (see CHANGELOG.md).

## How the evidence was gathered
- Code: grep and reads across `b-chart.php`, `uninstall.php`, `includes/`, `b-chart-block.php`, `b-chart/` (incl. Codestar), `src/`, `build/`, `readme.txt`. All 92 PHP files were checked for an ABSPATH guard.
- Runtime (read-only, Playwright with a temporary admin cookie that was destroyed afterwards; no saves, no auto-drafts): every non-local request was logged on 11 frontend fixture pages (logged out), 3 editors, both list screens, the legacy edit screen, plugins.php, index.php and all dashboard routes, including one demo card click. Script: `scratchpad/plan-bchart/net.cjs`, result `scratchpad/plan-bchart/net.json`.
- Versions from the npm registry and GitHub on 2026-12-06: Chart.js 4.6.2 (latest), Font Awesome 7.3.1, Leaflet 1.9.4, Codestar Framework 2.3.1, ace-builds 1.45.2.
- Every readme link was fetched: no real 404s. The 403s come from gnu.org and buymeacoffee blocking bots; the endpoint mentions in backticks are not links.
- Public source repo `github.com/bPlugins/b-chart-wp` (raw files): `src/view.js`, `src/Components/Common/Style.js`, `webpack.config.js`, `package.json` and `src/block.json` match the local files. **`src/admin/dashboard.js` and `src/admin/utils/data.js` differ**: the repo still has the Deal page.
- Plugin Check is **not installed** on this site, and installing it was out of scope. Run it during the fix (see Verification).

### Key runtime findings
| Screen | Remote requests seen |
|---|---|
| Every block frontend page (176–208, 211, 241), visitor | `https://fonts.googleapis.com/css2?family=Manrope&display=swap` (default chart title font) |
| Block editor (page 176, CPT 209) | same Manrope request |
| Legacy `[bchart]` pages 213, 217 | none (Chart.js and config are local) |
| Dashboard, every route | `fonts.googleapis.com` Lato+Roboto CSS + `fonts.gstatic.com` woff2 (from `bpl-tools/Admin/style.scss:3`), `ps.w.org/b-chart/assets/icon-128x128.png` |
| Dashboard #/welcome | `bplugins.com/.../products/b-chart.png` and `b-chart-pro.png` |
| Dashboard #/demos (card click) | iframe document `https://bblockswp.com/demo/b-chart/` |
| Dashboard #/pricing, #/feature-comparison | `api.bplugins.com/wp-json/bpl/v1/products/28502` |
| Dashboard #/our-plugins | `api.wordpress.org/plugins/info/1.2/` + `ps.w.org` icons of other plugins |
| Every admin screen (index.php, plugins.php…) | plugin assets `b-chart/public/assets/css/admin-style.css` + `readonly.css` (local, but loaded everywhere) |
| `edit.php` (posts list) and every `post.php` | `build/admin-post.css` + `build/admin-post.js` (every post type) |
| Every frontend page | legacy `chart.min.js` + `chart-config.js` + `custom-style.css`, even without a `[bchart]` |

---

## 1. Status table (all 57 issues)

Status values: **Applies** · **Already fixed** · **Not applicable** · **Needs verification** · **Blocked (bpl-tools)**.

| # | Short title | Status | Evidence |
|---|---|---|---|
| 1 | Block apiVersion < 3 | Already fixed | `src/block.json:3` and `build/block.json:3` = `"apiVersion": 3` |
| 2 | Remote media / remote URLs in bundles | **Applies** | `src/utils/options.js:145-201` `themePreview[].img` → `templates.bplugins.com` images, unused (docs/04 §3), but 9 strings are in `build/index.js`. `build/index.js` contains a `cdnjs…html5shiv` script string from Ace `snippets/html` (bundled through `bpl-tools/Components/CustomCodeEditor`, which bChart never uses). The readme claims the switcher shows templates.bplugins.com images (it does not). |
| 3 | No human-readable source / public repo out of date | **Applies** (release step) | readme `== Source Code ==` links `b-chart-wp` + build steps. The repo matches most src files but **`src/admin/dashboard.js` and `src/admin/utils/data.js` are older** (Deal page). Every fix below changes src again. No GitHub tag is quoted in the readme (good). |
| 4 | Google Fonts without consent | **Applies** (closure reason) | Runtime: Manrope from fonts.googleapis.com on every block page for visitors and in the editor, from `Style.js:181-182,195-196` → `bpl-tools/utils/getCSS.js:186-190` (`googleFontLink`). Dashboard Lato/Roboto from `bpl-tools/Admin/style.scss:3` (→ `build/admin/dashboard.css` `@import`). Codestar typography branch `b-chart/inc/codestar/classes/setup.class.php:577` (inactive: bChart has no typography field). Disclosed in readme, but a disclosure does not count as consent. |
| 5 | TikTok embed.js everywhere | Not applicable | No TikTok script. The only "tiktok" hits are icon names in Font Awesome and the bpl-icons chunks. |
| 6 | Non-GPL libraries (GSAP, Fancybox) | Not applicable | grep for gsap/greensock/fancybox in build, b-chart, src: 0 hits |
| 7 | Functionality missing in SVN | Not applicable | No `vendor/` require is left (`grep vendor/ --include=*.php` gives only `assets/vendor` hits). `.gitignore` does not exclude src/build. Packaging is covered in §5. |
| 8 | Phoning home from the Template Library | Not applicable | No template library. `api.bplugins.com` is a GET of product 28502 on the Pricing/Compare routes only, with no site URL and no search terms, and it is disclosed. |
| 9 | Trialware: free code locked or hidden behind Pro | **Applies** (risk, product decision) | The free renderers read the Pro keys (donut, semi-circle, values, legend, download button, animation, point styles, currency…) but the free UI does not render those controls. 15 `<Notice status="premium">` blocks list them (docs/04 §4.1, §6). Gauge **Actual Value** cannot be set in free (`GaugeGeneral.js:341`), so a free gauge always shows 75. Reviewers flagged the same "code ships, control hidden" pattern elsewhere (hidden loop effects, zoom labelled premium). |
| 10 | Remote files from CDNs (Font Awesome, WebFont Loader, CodeMirror, Leaflet) | Already fixed (code), **Applies** (residue, see #24/#26 group) | FA 5.15.1, CodeMirror 5.58.2, Leaflet 1.7.1 and webfontloader are local (`codestar/assets/vendor/`, `setup.class.php:500-505`). Remaining strings: OSM tile + nominatim URLs in `codestar/assets/js/main.js:1171,1221` / `main.min.js:835,871` (map field, unused); the `fonts.googleapis.com` enqueue at `setup.class.php:577` (typography, unused). |
| 11 | bfields library | Not applicable | No bfields |
| 12 | Analytics or range caps as a Pro lure | Not applicable | No analytics. The Live Data 500-row / A–Z limit is technical, disclosed, and not sold as Pro. |
| 13 | 5-star filtered review link | Already fixed | `b-chart/bchart.php` footer → `/support/plugin/b-chart/reviews/`. Dashboard → `/reviews/#new-post` (from `bpl-tools/Admin/Welcome/Info`). No `filter=5` anywhere. |
| 14 | WP_PLUGIN_DIR / WP_PLUGIN_URL | Already fixed | 0 uses. `setup.class.php:293-294` uses `plugin_dir_path`/`plugins_url`, and the assets load correctly at runtime. |
| 15 | Text domain ≠ slug (226 csf + 1 bchart) | Already fixed (calls), **Applies** (residue) | PHP: 303 calls, all `'b-chart'`, 0 `csf`/`bchart`. Residue: `b-chart/inc/codestar/languages/` (42 dead `csf` .po/.mo, never loaded since `textdomain()` is empty), and `codestar/csf-config.php:10-18` still carries a full plugin header with `Text Domain: csf`. |
| 16 | Requires at least invalid or mismatched | Already fixed | `b-chart.php:6` and readme both `6.5`. Readme `Tested up to: 7.1` (site runs 7.1.5). |
| 17 | AJAX dispatcher recursion | Not applicable | No `$this->{$method}` dispatcher |
| 18 | Unescaped output (shortcodes, Codestar) | Already fixed (shortcodes), **Applies** (Codestar) | `[bchart]` (`bchart.php:67-77`) and `[bpbcb_chart]` (render.php: `esc_attr(wp_json_encode())`) are escaped. Codestar has about 213 PHPCS `EscapeOutput` findings (TESTING_REPORT §5), e.g. `shortcode-options.class.php:280` echoes `$button_title` raw. |
| 19 | Magnific Popup unmaintained | Not applicable | Not bundled |
| 20 | Missing, wrong or variable text domain in gettext | **Applies** (plugin src) + **Blocked (bpl-tools)** (bundled strings) | src: `CommonData.js:522` `'grouped-bar-chart'`, `PieChartGeneral.js:193` `'image-viewer'`, `ScatterGeneral.js:326,341` `"chart"`. Interpolated template literals in `__()`: `CommonData.js:370,375,380,385,540,564,570`, `Panelitems.js:284,294`. bpl-tools strings with no domain: 231 in `build/index.js`, 166 in `build/admin/dashboard.js`. |
| 21 | Capability checks on save/import/reset/AJAX | Already fixed | Codestar: options save `admin-options.class.php:277` (nonce + cap), metabox `metabox-options.class.php:329` `edit_post`, taxonomy `edit_term`, nav menu `edit_theme_options`, `get_shortcode` `:212` `edit_posts`, `csf_get_icons` `actions.php:55`, export/import/reset `csf_backup_can_manage` (`manage_options` + allow-list), chosen `:235`. Plugin: `Options.php:89-91,113-115` and the Live Data `bpbcb_guard()` (`class-bpbcb-live-data.php:88-91`) all use nonce + `manage_options`, theme data nonce + `edit_posts`. No `nopriv`, no REST routes. |
| 22 | Deactivates other plugins / YouTube iframe without consent | Not applicable | The Pro guard (`b-chart.php:20-23`) only skips loading, nothing is deactivated. No YouTube iframe (`data.js:23` video commented out, `isYoutube:false`). |
| 23 | Cache key or expiry set by the user | Not applicable | Live Data key = `md5(version|theme|signature)` from saved options only (`class-bpbcb-live-data.php:902`). TTL comes from an admin-only option. (Side note: any editor can force `fresh=true` via `bpbcb_get_live_theme_data`, docs/10 High-9, which is not a review item.) |
| 24 | Outdated third-party libraries | **Applies** | Codestar **2.2.1** (`setup.class.php:15`; header says 2.2.4; latest 2.3.1). Font Awesome **5.15.1** (latest 7.3.1; last v5 is 5.15.4). Leaflet **1.7.1** (1.9.4). CodeMirror **5.58.2** (5.65.x). Chart.js 4.6.2 = latest ✔. Ace 1.45.2 in `build/index.js` = latest ✔ (unused, see #2). |
| 25 | Undocumented external services | **Applies** | Missing from readme: `bblockswp.com` demo iframes (#43), `ps.w.org` images (#56). Wrong: "templates.bplugins.com preview images" (not loaded), "only the plugin slug is transmitted" (the request carries the product ID 28502). Documented ✔: Google Sheets/OAuth/Sheets API, Google Fonts, api.bplugins.com, bplugins.com images, Freemius Checkout, WP.org API. |
| 26 | Direct core file loading | **Applies** (Codestar) | `codestar/fields/link/link.php:72` `require_once ABSPATH . WPINC . '/class-wp-editor.php'` (link field, never used by bChart). `class-bpbcb-live-data.php:480` loads `wp-admin/includes/file.php` only when `wp_tempnam` is missing. That is the documented way to use `wp_tempnam`, so it is acceptable. |
| 27 | Form block user registration | Not applicable | — |
| 28 | register_setting without sanitize | Not applicable | No `register_setting` |
| 29 | Unclosed ob_start | Not applicable | All 5 `ob_start` (bchart.php, Codestar shortcode/wp_editor/actions/walker) are closed with `ob_get_clean` on every path |
| 30 | Admin menu position collides with core | Not applicable | CPT `bpbcb_chart` has no `menu_position` (default 25). Legacy `bchart` `menu_position => 20` (`bchart.php:116`) is ignored because `show_in_menu` is a parent slug (dead arg, optional cleanup). |
| 31 | Missing ABSPATH guard / build/render.php | Already fixed | 92 PHP files: all guarded except the 2 Codestar `index.php` "Silence is golden" files and the 4 generated `build/*.asset.php` (return an array, no output). `build/render.php:2` is guarded. |
| 32 | HEREDOC script | Not applicable | none |
| 33 | Freemius SDK without collision protection | Already fixed | SDK removed 2026-12-06. Only the Freemius Checkout JS is bundled from bpl-tools, used only after a Buy click. |
| 34 | Option-prefix overwrite (FavoritesTemplates) | Not applicable | none. Codestar `csf-import` writes only allow-listed CSF option keys (bChart registers none). |
| 35 | Admin assets outside own screens | **Applies** | `bchart.php:28-36` `bpbc_admin_style` enqueues `admin-style.css` + `readonly.css` on **every** admin screen (seen on index.php, plugins.php). `class-bpbcb-ShortCode.php:52-59` enqueues `admin-post.css/js` on `edit.php`/`post.php` for **every** post type (seen on the posts list and page editor). No activation redirect, no hidden notices, the dashboard assets are scoped (`AdminMenu.php:38`). |
| 36 | Draft, private or password-protected content via shortcode | **Applies** (low) | `[bpbcb_chart]` hides drafts and private posts from visitors (`ShortCode.php:24-26`) but ignores `post_password` (the CPT is `public`, so the block editor offers "Password protected"). Legacy `[bchart]` is publish-only, and its password UI is hidden (`bchart.php:160`). |
| 37 | CSS injection: style values unchecked into `<style>` | **Applies** | `src/Components/Common/Style.js:324-641`: 90 raw `${styles?.x}` / `${options?.x}` interpolations (colours, widths, backgrounds) go into a `<style>` (editor + frontend `view.js:21`). Only typography and two `isValidCSS` calls are sanitised. docs/10 High-4. |
| 38 | Shortcode renders the first saved block unfiltered | Already fixed | `ShortCode.php:28-32` renders only the first block whose name is `bpbcb/b-chart`. render.php escapes it. |
| 39 | Requires PHP missing or too low | Already fixed | `b-chart.php:7` and readme `7.4`. No PHP 8 syntax or functions (grep: no `str_contains`, `match`, `?->`, typed props). |
| 40 | Activation must be clean with WP_DEBUG | **Needs verification** | No activation hook or redirect. Today's debug.log has no new b-chart lines after the 2026-12-05 PHP 8.2 fix (the last entries are 05-Dec 11:54, before the fix). This needs a clean-install activation test. |
| 41 | SweetAlert2 tracking versions | Not applicable | Not bundled ("swal" only matches icon names) |
| 42 | Unquoted uniqueId attribute | Not applicable | `build/render.php`: `id='<?php echo esc_attr($id) ?>'`, quoted, from `wp_unique_id()` |
| 43 | Dashboard demo iframes (bblockswp.com) undocumented | **Applies** | `src/admin/utils/data.js:232-382` (24 iframe demos). Runtime: the iframe loads `bblockswp.com/demo/b-chart/`. The readme mentions bblockswp only as a "Live Demo" link. (The iframe modal was kept on purpose, CHANGELOG 2026-12-06 revert.) |
| 44 | 404 links in readme | Not applicable | All links answer (403s are bot blocks) |
| 45 | dash.all.min.js SOAP schema | Not applicable | Not bundled |
| 46 | Resubmission: upload a new version and reply within 60 days (before 2 Feb 2027) | **Applies** (process) | See §5 release plan |
| 47 | Analytics collector poisoning | Not applicable | — |
| 48 | CPT `template_lock 'all'` blocks core blocks | **Applies** (risk, decision) | `includes/class-bpbcb-CPT.php:36` `"template_lock" => "all"` + template `[["bpbcb/b-chart"]]`. Reviewers called the same pattern trialware in the Viewer and Radio CPTs. |
| 49 | "Locked" Pro templates | Not applicable | No templates |
| 50 | Unused Pro-lock code or CSS in free | **Applies** (plugin part) + **Blocked (bpl-tools)** (bundled CSS) | `b-chart/public/assets/css/readonly.css` (`.svp-readonly` "This option is available in the Pro Version only." overlay + `.chart-readonly` disabling buttons 4+) and `bchart-options.php:39` `'class' => 'chart-readonly'`. `BplBlockPreview.js:4-17,32,38` dead `isPremium`/`proValues` "Pro" badge + `.bpbcbTypeSwitcher-pro*` CSS. bpl-tools CSS in `build/index.css`: `.bplProIdentifier` ×7, `.labelPro` ×15 (from `bpl-tools/Components/style.scss` and `ProControls/*`). |
| 51 | googleusercontent images vs "no visitor data" claim | Not applicable | No shared albums. Live Data fetches are server-side, as the readme says. |
| 52 | Readme says "administrators" but screen open to edit_posts | Not applicable | Dashboard and Resources are `manage_options` (`AdminMenu.php:13`), so "administrator" is correct. (The ps.w.org part is #56.) |
| 53 | Readme links the free Codestar but ships the Premium edition | **Applies** | `setup.class.php:14` `$premium = true` (metabox, taxonomy, nav-menu, shortcode classes are Premium). The readme links `github.com/Codestar/codestar-framework` (free) with no version. |
| 54 | Readme near the 2,500-word cap | Not applicable | Description plus unknown sections (merged into Description by the parser) = **1,660 words** (External services alone 1,027). The planned additions (~120 words) stay well under the cap. |
| 55 | Fixes only in the free plugin | Not applicable here (reminder) | The same fixes must go into `b-chart-pro` (Codestar, Style.js, fonts, readme). Out of scope for this folder. |
| 56 | ps.w.org logo, Freemius pricing scripts not in readme | **Applies** | `src/admin/utils/data.js:19-20,389` + Our Plugins icons → `ps.w.org` (runtime). The Freemius checkout loads nothing remote before a click (runtime: no freemius request on #/pricing) and is disclosed. |
| 57 | Open AJAX feed fetch / SSRF / SSL verify off | Not applicable | No `nopriv`. Every remote URL is fixed to `docs.google.com`/`sheets.googleapis.com`/`oauth2.googleapis.com` with the ID regex-checked (`:762-776`) and `rawurlencode`d. No `sslverify => false`. |

**Counts (one status per row, 57 total):**
- **Applies 20:** 2, 3, 4, 9, 10, 15, 18, 20, 24, 25, 26, 35, 36, 37, 43, 46, 48, 50, 53, 56. Of these, 10, 15 and 18 are mostly fixed already and only a Codestar residue is left; 20 and 50 are partly blocked by bpl-tools.
- **Already fixed 9:** 1, 13, 14, 16, 21, 31, 33, 38, 39.
- **Not applicable 27:** 5, 6, 7, 8, 11, 12, 17, 19, 22, 23, 27, 28, 29, 30, 32, 34, 41, 42, 44, 45, 47, 49, 51, 52, 54, 55, 57.
- **Needs verification 1:** 40.
- **Blocked (bpl-tools) only:** 0. The bpl-tools parts of 20 and 50 are blocked unless a plugin-side workaround is chosen (D5). The dashboard Google Fonts part of 4 has a plugin-side webpack solution.

---

## 1b. Fix status (implemented 2026-12-06, no version bump, not committed)

| # | Result | What was done / why deferred |
|---|---|---|
| 2 | **Fixed** | 9 unused `themePreview[].img` URLs removed from `src/utils/options.js`. bpl-tools `CustomCodeEditor` replaced at build time by `tools/empty-component.js` (bChart never renders it), so Ace and its cdnjs/html5shiv string are gone from `build/index.js`. New bundles: 0 `templates.bplugins`/`cdnjs`/`html5shiv` strings. |
| 3 | Deferred (release step) | Public repo must be updated with the new src at release time. Not done here (no commit/push). |
| 4 | **Fixed** (plugin defaults) | Manrope v23 (the exact Google files, 200-800 x 6 subsets) bundled in `src/fonts/manrope/` and declared by `src/utils/localFonts.js` with Google's own @font-face rules, only for the faces Google would have loaded (no variant = 400 only, `wght@N` = N, italic = nothing). Dashboard Lato/Roboto bundled (`src/admin/fonts.scss`), and the bpl-tools Google `@import` stripped by `tools/strip-google-fonts-loader.js`. Fonts the user picks from Google still load from Google (D1: readme disclosure). |
| 9 | **Needs user decision** (D2) | No Pro control unlocked. Gauge "Actual Value" cannot be set in free (always 75), and renderers read Pro keys whose controls are hidden behind 15 premium notices. |
| 10 | Deferred (residue) | Codestar not upgraded (D3/D4). OSM/nominatim URLs (map field) and the typography `fonts.googleapis.com` enqueue stay in Codestar; both are unused by bChart. |
| 15 | **Fixed** (residue) | `b-chart/inc/codestar/languages/` (41 `csf` .po/.mo, never loaded) deleted; the plugin header with `Text Domain: csf` in `csf-config.php` replaced by a comment. |
| 18 | **Partly fixed** | `wp_kses_post()` on Codestar section titles, button_set labels, group `button_title`, dimensions icons and 3 shortcode-options button titles (visible output identical). The remaining PHPCS findings are in fields/modules bChart does not use; a full escape pass belongs to a Codestar upgrade (D3). |
| 20 | **Fixed** (plugin src) / Blocked (bpl-tools, D5) | Wrong domains (`grouped-bar-chart`, `image-viewer`, `chart`) → `b-chart`; missing domains added; interpolated `__()` replaced by `sprintf` + placeholders with translator comments (English output identical). bpl-tools strings without domain remain. |
| 24 | Deferred (D3/D4) | Codestar 2.2.1, Font Awesome 5.15.1, Leaflet, CodeMirror kept as they are. Chart.js already latest. |
| 25 | **Fixed** | readme External services: Google Fonts reworded (bundled defaults), bPlugins API sentence corrected (product ID 28502, no templates.bplugins images), new sections for bblockswp.com and ps.w.org. |
| 26 | **Fixed** | Codestar link field: `require_once ABSPATH . WPINC . '/class-wp-editor.php'` replaced with an early return when `_WP_Editors` is not loaded (bChart has no link field). |
| 35 | **Fixed** | Legacy `admin-style.css` only on `bchart` screens; `admin-post` js/css only on `bpbcb_chart` screens. |
| 36 | **Fixed** (intended behaviour change, D6) | `[bpbcb_chart]` returns the editor notice / empty string when `post_password_required()` and the user cannot `edit_post`. |
| 37 | **Fixed** | All 90 raw values in `Style.js` go through bpl-tools `sanitizeCSSValue` (removes `{}<>` and control characters). Valid values print the same CSS. |
| 40 | Needs verification | Clean-install activation test with WP_DEBUG still to do (no activation hook exists). |
| 43 | **Fixed** (readme) | bblockswp.com demo iframes documented. |
| 46 | Deferred (release step) | Upload and reply before 2 Feb 2027. |
| 48 | **Fixed** | `template_lock => "all"` removed from the CPT; `template` kept (a new chart still starts with one chart block). |
| 50 | **Fixed** (plugin part) / Blocked (bpl-tools, D5) | `readonly.css` deleted, `chart-readonly` class removed, dead Pro badge code and `.bpbcbTypeSwitcher-pro*` CSS removed from `BplBlockPreview`. bpl-tools `.bplProIdentifier`/`.labelPro` CSS remains. |
| 53 | **Fixed** | readme says Codestar Framework 2.2.1 Premium edition, modified. |
| 56 | **Fixed** | ps.w.org images documented in the readme. |

## 2. Priority order
Closure reasons and guideline violations come first.

| P | Issue(s) | Fix | Effort | Risk | Rebuild |
|---|---|---|---|---|---|
| P0-1 | 4 | Self-host Manrope (frontend and editor) and the dashboard Lato/Roboto, change nothing visually | M | Low–Med | yes (index, view, dashboard) |
| P0-2 | 9, 48 | Trialware risk: user decision (unlock the Pro controls whose renderers ship in free, at least the Gauge Actual Value; relax `template_lock`) | S–L | Med (product) | yes |
| P0-3 | 24, 10, 26, 18, 53, 15-residue | Codestar group: user decision (A: update + re-patch + private prefix + trim, or B: replace with a native metabox) | L | Med–High (legacy admin) | no |
| P0-4 | 3 | Push the final src to `b-chart-wp` before the SVN upload | S | none | — |
| P1-1 | 25, 43, 56 | readme External services: add bblockswp demos and ps.w.org, fix the templates and slug lines | S | none | no |
| P1-2 | 37 | Sanitise every raw CSS value in `Style.js` | S–M | Low | yes (index, view) |
| P1-3 | 35 | Scope the legacy admin CSS and `admin-post` assets to their own screens | S | Low | no |
| P1-4 | 2 | Drop the unused `themePreview.img` URLs, stub the unused `CustomCodeEditor` (Ace) in the plugin webpack config | S | Low | yes (index) |
| P1-5 | 20 | Fix the 4 wrong domains and 9 interpolated `__()` calls in src | S | none | yes (index) |
| P1-6 | 50 | Remove the dead Pro-lock CSS/JS in plugin code | S | Low | yes (index) |
| P2-1 | 36 | `post_password_required()` check in `[bpbcb_chart]` (decision) | S | Low | no |
| P2-2 | 15-residue | Delete `codestar/languages/`, strip the plugin header in `csf-config.php` (if Codestar stays) | S | none | no |
| P2-3 | 40 | Clean-install activation test with WP_DEBUG | S | — | — |
| P2-4 | 46 | Release 2.0.2, reply to the review email | S | — | — |
| opt | — | Load legacy Chart.js only on pages with `[bchart]` (performance, not a review item) | S | Low | no |

---

## 3. Fix plans (Applies issues)

General rules for every fix:
- **Old users:** no block.json attribute, option key, meta key (`_bpbcbchart_`), CSS class, handle, shortcode or CPT name changes. Saved charts are rendered by the same code paths. Each fix below states how it stays identical.
- **Verification baseline:** `.claude/docs/13-ui-baseline.md`. Run `capture.cjs` into a new folder (front, interact, editor, admin) and `compare.cjs <baseline> <new> --pixels`. The expected diffs are listed per fix. Everything else must be 0 DOM/style diffs, with pixel diffs only in the known-noise list.
- **Rebuilds:** never run `npm run build` into `build/` while the `npm start` watcher runs. Use `npm run build -- --output-path=<scratch>/bchart-build`, then **first build the unchanged src** and diff it against the committed `build/` (`git diff --no-index --stat`) to measure the bpl-tools drift (docs/09: a rebuild bundles whatever `../bpl-tools` holds; on 2026-12-05 it changed Ace 1.39.1 → 1.45.2 and pulled a Deal-page change, the latter gone since the Deal import was removed). Then build with the fixes and copy **only** the intended files (`index.js/.css/.asset.php`, `view.js/.css/.asset.php`, `admin/dashboard.*`, new font assets). Keep the committed `*.asset.php` of bundles you did not mean to change. Restore anything the watcher rewrote.
- After each change: update the docs in `.claude/` (CLAUDE.md "after any change" rules), add a readme changelog line for 2.0.2.

### P0-1 · Issue 4: Google Fonts without consent
**Goal:** no request to fonts.googleapis.com or fonts.gstatic.com on any frontend, editor or dashboard screen for the default styles, with identical rendering.

**A. Block (frontend and editor), default Manrope: plugin-side, no bpl-tools change.**
1. Download the Manrope files Google serves today (OFL-1.1): request `https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700;800&display=swap` with a modern Chrome UA, save every `woff2` (subsets latin, latin-ext, cyrillic, cyrillic-ext, greek, vietnamese) and keep the `unicode-range` of each. Put them in `src/fonts/manrope/` with `OFL.txt`.
2. New `src/utils/localFonts.js`: a map `{ Manrope: { 400: [{url, unicodeRange}...], 600: … } }`, with the woff2 files imported as webpack assets (wp-scripts emits them to `build/images|fonts` with a hash and resolves the URL at runtime via `publicPath: auto`, so no PHP URL is needed). Add a function `localFontFace(typo)` that returns `@font-face{font-family:'Manrope';font-style:normal;font-weight:W;font-display:swap;src:url(...) format('woff2');unicode-range:...}` rules **only for the variant Google would have been asked for**.
   - **Important for pixel identity:** today `getTypoCSS` builds the URL from `fontVariant` only (`getCSS.js:183-186`). The default `titleTypo` has `fontWeight: 600` but no `fontVariant`, so Google gets `family=Manrope` (runtime: no `wght`) → **only the 400 face loads and the browser synthesises bold**. The local version must also declare only the 400 face for that case (do not ship one variable face for all weights, or titles would switch from synthetic to real 600 glyphs). Reproduce the same variant parsing (`400`, `400i` → normal 400 since Manrope has no italic, `NNN`, `NNNi`).
3. `src/Components/Common/Style.js:181-182,195-196`: replace `getTypoCSS('', styles?.titleTypo)?.googleFontLink` with a local wrapper. If `fontFamily === 'Manrope'` and the typo would have produced a link (`isUploadFont !== false`, family not empty or Default), emit `localFontFace(typo)`. Otherwise keep `getTypoCSS(...).googleFontLink` unchanged (see the decision below). `@font-face` may sit anywhere in the `<style>`. The `@import` rule had to come first, so keep the remaining `@import` lines first.
4. Rebuild `index.*` and `view.*` and copy the font assets.
- **Old users:** the family name, weights, `font-display` and unicode ranges are identical to Google's, so text metrics match. Saved attributes are untouched. Other Google families that a user explicitly picked still load as before (until the decision below).
- **Verification:** network log (net.cjs) on 176–208, 211, 241 and the editor: no fonts.googleapis/gstatic. `compare.cjs --pixels`: expected diffs are only the `assets` entries (Google URL → local woff2). Screenshots must match, including the candlestick axis text (known noise: font-load timing). Also check one fixture with a non-default weight (set `fontVariant` 600 on a test page clone; do not save fixtures).
- **Decision for the user (D1):** charts where the user explicitly chose another Google font keep loading it from Google (disclosed in the readme). Option 1 (recommended now): keep, disclosure stays. Option 2: a dashboard setting "Load Google Fonts from Google" (default on for existing installs so nothing changes, off for new installs). Option 3: always off, which changes old users' fonts and so violates the old-user rule.

**B. Dashboard Lato/Roboto (from `bpl-tools/Admin/style.scss:3`): plugin-side via the plugin webpack config, no bpl-tools change.**
1. New dev loader `tools/strip-google-fonts-loader.js` (5 lines: removes `@import url('https://fonts.googleapis.com/...');` from the source). In `webpack.config.js` add a module rule `{ test: /bpl-tools[\\/]Admin[\\/]style\.scss$/, enforce: 'pre', use: [ path.resolve(__dirname, 'tools/strip-google-fonts-loader.js') ] }`.
2. Self-host exactly what Google serves for `family=Lato:wght@700;900&family=Roboto:wght@100..900` (Lato OFL, Roboto OFL/Apache: GPL-compatible) in `src/admin/fonts/` with `@font-face` rules (same unicode-ranges, Roboto as a variable `font-weight:100 900` face, just as Google serves it) in `src/admin/dashboard.scss`.
3. Rebuild `admin/dashboard.*` only.
- **Old users:** identical faces, so identical rendering. This is admin only.
- **Verification:** network log of every dashboard route shows no Google requests. compare.cjs admin section: only asset diffs; dashboard screenshots differ only by the known noise (pulsing dot, avatar).
- **Readme:** remove the "admin dashboard also loads its interface font from Google Fonts" sentence and reword the Google Fonts section to "only when you choose a Google font other than the bundled Manrope". Add Manrope, Lato and Roboto (OFL) to Bundled libraries.

**C. Codestar typography webfonts:** handled in the Codestar group (P0-3). It is inactive for bChart (no typography field).

Effort M, risk Low–Medium (the font variant replication must be exact). Rebuild: index, view, dashboard.

### P0-2 · Issues 9 and 48: trialware risk (decision needed)
- **Finding:** free ships the renderers for Pro-only options and shows "available in Premium" notices instead of controls (15 notices). The most visible case is the Gauge **Actual Value** (`GaugeGeneral.js:341`): a free gauge can only show 75 or a Live Data value. Reviewers rejected this pattern in other plugins (#9, #12).
- **Options (D2):**
  1. *Recommended minimum:* expose in free at least the controls whose absence makes a chart type unusable (Gauge Actual Value; consider value display and legend toggles). Add the controls to the free General panels and drop those names from the premium notices. Defaults stay the block.json defaults, so old charts render the same, and only users who change the new control see a change.
  2. *Full unlock:* expose every Pro control whose renderer is already in free. This is a product and business decision (Pro differentiation) and effort L.
  3. *Strip the Pro rendering from free:* **rejected**, because it breaks charts saved with Pro values (old-user rule).
- **48 `template_lock`:** change `includes/class-bpbcb-CPT.php:36` from `"all"` to `false`. `"insert"` would still block core blocks, so only `false` addresses the finding. Keep `template` so a new chart post still starts with one chart block. The `[bpbcb_chart]` shortcode still renders only the first chart block (`ShortCode.php:28-32`), so pages embedding a chart do not change. Old CPT posts: the lock is applied at runtime, nothing stored changes. The only visible change is the CPT editor (inserter enabled, block movable or removable). Optionally add a hint ("Only the first bChart block is shown by the shortcode").
- **Verification:** editor capture: expected diffs only in the new controls (option 1) and in the CPT editor state (48). Frontend 176–208 and 211 must have 0 diffs.
- Effort S (48 + Gauge value) to L (full unlock). Risk Medium (product). Rebuild index for the controls; PHP only for 48.

### P0-3 · Codestar group: issues 24, 10 (residue), 26, 18, 53, 15 (residue)
The legacy module uses only `CSF::createMetabox` / `createSection` and the field types `dimensions, button_set, text, group, color, spinner, select, number, switcher, notice` (docs/08 §1). bChart registers no options page, typography, map, link, code editor or icon field. **Risk to keep in mind:** `CSF` is a global class guarded by `class_exists` (`setup.class.php:10`). bChart (folder `b-chart`) loads early, so its copy can end up serving **another plugin's or a theme's Codestar** configuration. Trimming fields or changing behaviour without making the copy private could break other products on the same site.

**Decision D3: choose one.**

*Option A: keep Codestar, update and make it private (effort L, risk Medium):*
1. Replace `b-chart/inc/codestar/` with **Codestar Framework 2.3.1 Premium** (needs the licensed download, because metabox is Premium). Re-apply the local patches listed in IMPLEMENTATION_LOG (local vendor assets, `b-chart` domain, `plugins_url` constants, capability checks, PHP 8.2 property declarations, empty `textdomain()`, `instanceof` guards). Diff 2.2.1-original → 2.2.1-patched first to get the exact patch list.
2. Make it private: rename the PHP classes and functions with a scripted, reviewed rename (`CSF` → `BPBCB_CSF`, `CSF_*` → `BPBCB_CSF_*`, `csf_*()` → `bpbcb_csf_*()`) in PHP only. Keep JS/CSS handles, CSS classes, field markup, nonce names and the meta key, so the admin UI is pixel-identical and saved meta is read the same way. Update `bchart.php:126-128` and `bchart-options.php` calls (`CSF::createMetabox` → `BPBCB_CSF::createMetabox`).
3. Once private, delete what bChart never uses: fields `link` (removes the `class-wp-editor.php` require, #26), `typography` (+ the `fonts.googleapis.com` enqueue branch `setup.class.php:577` and webfontloader, #4/#10), `map` (+ Leaflet + the OSM strings in main.js, #10), `code_editor` (+ CodeMirror), `icon`, `backup`, `wp_editor`, `upload/media/gallery/background` if unused; classes admin/customize/nav-menu/shortcode/taxonomy/widget options; `views/` welcome pages; `languages/` (#15). Keep the field list above + `notice`. Then FA is the only vendor asset left: update **Font Awesome 5.15.1 → 5.15.4** (same major version, same classes, admin only; 6.x/7.x would change icon shapes in the metabox, decision D4).
4. PHPCS `EscapeOutput` (#18): with the trimmed field set, fix the remaining echoes in the kept classes (`fields.class.php`, `metabox-options.class.php`, the 10 field files) by wrapping them in `wp_kses_post()` or the right `esc_*`, or annotate them with a justification where the value is already escaped markup. Re-run Plugin Check.
5. readme (#53, #24): "Codestar Framework 2.3.1 (Premium edition, GPL-2.0-or-later, modified: renamed with the BPBCB_ prefix, unused modules removed) — https://codestarframework.com/". Update the FA version, and remove the Leaflet, CodeMirror and Web Font Loader lines.

*Option B: replace Codestar with a native metabox (effort L, risk Medium, cleanest for review):*
- New `b-chart/inc/metabox.php`: `add_meta_box` on `bchart` + `save_post_bchart` (nonce + `edit_post` + `sanitize_*` per field) that reads and writes **the same `_bpbcbchart_` serialized array with the same shapes** Codestar writes. Switchers are stored as `'1'`/`''` strings (chart-config.js tests `== '1'`), `bchart_width` is `{width, unit}`, groups are numerically indexed arrays with nested `data_list` / `chart_datas` rows. Before writing, dump the meta of fixtures 212–222 with wp-cli and unit-compare the save output.
- UI: native inputs + `wp-color-picker` + a small repeater script. The legacy edit screen **will look different** (admin only). The frontend is unchanged because chart-config.js reads the same meta.
- This removes all of Codestar, FA, CodeMirror, Leaflet and webfontloader, closing #10, #15 residue, #18 (Codestar), #24 (Codestar, FA, Leaflet, CodeMirror), #26 and #53 in one change.

*Option C (not recommended): leave Codestar 2.2.1 and argue.* The reviewers explicitly flagged 2.2.x as outdated, so this is unlikely to pass.

- **Old-user safety (A and B):** the meta key and value shapes are unchanged, `[bchart]` output is unchanged, and Chart.js is untouched.
- **Verification:** frontend legacy pages 213–223: 0 DOM diffs, pixel noise only (219/221 loop). Admin legacy edit screen of 212 (`admin-legacy-edit`): A = identical except the FA version and asset URLs; B = expected visual change, check every field. Round-trip test: open each legacy fixture in a **copy** (`wp post create` duplicate, then delete it), save it without changes, and diff `get_post_meta` before and after. It must be byte-identical. Never save the original fixtures. Run Plugin Check on a copy named `b-chart`: Codestar escaping errors gone (B) or reduced to annotated ones (A).
- No rebuild (PHP and static assets only).

### P0-4 · Issue 3: public source repository
- After all src fixes land: push the full `src/`, `webpack.config.js`, `package.json`, `package-lock.json` and the new `tools/` loader to `github.com/bPlugins/b-chart-wp` (today `src/admin/dashboard.js` and `src/admin/utils/data.js` are behind). Optionally tag `v2.0.2` and only mention the tag in the readme if it exists. Confirm `bpl-tools` on GitHub contains the commit the build used (record the bpl-tools commit hash in the readme or the CHANGELOG).
- Verification: fetch the raw files and md5-compare them with local, as done in this audit.

### P1-1 · Issues 25, 43, 56: readme External services
Edit `readme.txt` `== External services ==`:
- **Add "bPlugins demo site (bblockswp.com)":** on Chart > Help And Demo > Demos, clicking a demo card opens a preview that loads `https://bblockswp.com/demo/...` in an iframe. Nothing loads before the click. Data sent: the browser's standard request data (IP, user agent, referrer). Visible to administrators only. Terms and Privacy: the bplugins.com links (confirm they cover bblockswp.com, or add bblockswp's own).
- **Add "WordPress.org plugin assets (ps.w.org)":** the dashboard header, Pricing page and Our Plugins page show plugin icons from `https://ps.w.org`. Browser request data. WordPress.org Privacy link. (WP.org is mostly exempt, but reviewers asked for it, #52/#56.)
- **Fix "bPlugins API and images":** "the product ID (28502) is sent in the request URL" (not "slug"). Remove the templates.bplugins.com sentence (images never loaded; the strings are removed in P1-4).
- If P0-1 lands: update the Google Fonts section (see above).
- Keep the total below 2,500 words (now 1,660; the additions are about 120).
- Effort S, no risk, no rebuild. Verification: readme validator (`https://wordpress.org/plugins/developers/readme-validator/`) + word count.

### P1-2 · Issue 37: CSS values sanitised in `Style.js`
- In `src/Components/Common/Style.js` import `sanitizeCSSValue` from `../../../../bpl-tools/utils/common` (importing it does not modify bpl-tools; it strips control characters and `{ } < >`, `common.js:81-91`). Wrap each of the 90 raw `${styles?.…}` / `${options?.…}` interpolations (lines 324–641), e.g. `color:${css(styles?.titleColor)};`, with a local `css = (v) => sanitizeCSSValue(v)`. Keep units (`%`) outside the wrapper exactly as now. For the background lines (`styles?.backgroundColor?.includes('gradient') ? … : …`) sanitise the final value.
- **Old users:** valid colours, gradients and sizes contain none of the stripped characters, so the output string is the same. One edge case: today `${undefined}` prints the text `undefined` (an invalid declaration that is dropped), and the wrapper prints an empty value (also dropped), so the computed style is identical. Values containing `{}<>` were already broken CSS.
- Optional defence in depth: the PHP side needs nothing (render.php only JSON-encodes into an attribute).
- Rebuild index + view. Verification: compare.cjs frontend + editor: 0 style diffs. Injection test on a **scratch** page (do not save fixtures): attribute `titleColor: "red}body{display:none"` must not hide the body.
- Effort S–M, risk Low.

### P1-3 · Issue 35: admin assets only on own screens
- `b-chart/bchart.php:28-36` `bpbc_admin_style($hook)`: enqueue `admin-style.css` + `readonly.css` only when `get_current_screen()->post_type === 'bchart'` (list + edit). These files only style `.bpbc_shortcode_gen`, `.option_title` and `.chart-readonly`/`.svp-readonly`, which appear only on bchart screens. Check this with a grep of those classes in other output before scoping.
- `includes/class-bpbcb-ShortCode.php:52-59`: add `$screen = get_current_screen(); if ( ! $screen || 'bpbcb_chart' !== $screen->post_type ) return;`. **Check first** that nothing outside the `bpbcb_chart` screens uses `copyBPbcAdminShortcode` or the `.bPbcAdminShortcode` styles (CPT.php column output is the only producer, so it should be safe). The block editor on posts and pages does not need admin-post.
- **Old users:** nothing visible changes on bChart screens. Other screens lose two or four unused requests.
- Verification: net.cjs plugin-asset list: index.php, plugins.php, edit.php and page post.php show no `b-chart-free` admin assets. compare.cjs admin + editor: only the `assets` diffs.
- Effort S, risk Low, no rebuild.

### P1-4 · Issue 2: remote URL strings in bundles
- `src/utils/options.js:145-201`: delete the unused `img:` properties from `themePreview` (BplBlockPreview renders `theme.label` only, docs/04 §3).
- `webpack.config.js`: add `new webpack.NormalModuleReplacementPlugin( /bpl-tools[\\/]Components[\\/]CustomCodeEditor[\\/]CustomCodeEditor(\.js)?$/, path.resolve( __dirname, 'tools/empty-component.js' ) )` (`export default () => null;`). bChart never renders `CustomCodeEditor` (grep: 0 uses in src). This drops Ace and its html5shiv/cdnjs string (and about 1 MB) from `build/index.js` without touching bpl-tools. Then grep the new `build/index.js` for `cdnjs`, `templates.bplugins.com` and `html5shiv`: expect 0 hits.
- **Old users:** no runtime path uses either. Verification: editor capture with 0 control diffs (all panels are dumped by capture.cjs). No console errors.
- Effort S, risk Low. Rebuild index.

### P1-5 · Issue 20: gettext in plugin src
- Domains: `CommonData.js:522`, `PieChartGeneral.js:193`, `ScatterGeneral.js:326,341` → `'b-chart'`.
- Interpolation: `CommonData.js:370-385` → `sprintf( __( 'Row %d: category is required', 'b-chart' ), rowNumber )` (same English output; add `/* translators: %d: row number */`). `CommonData.js:540` → `sprintf( __( 'Label %d :', 'b-chart' ), index + 1 )`. `CommonData.js:564,570` and `Panelitems.js:284,294` interpolate user data (category, series and axis names): build them with `sprintf( __( '%1$s Value %2$d :', 'b-chart' ), … )` or drop `__()` for pure data labels. **Keep the visible text byte-identical** (including the trailing space in `Panelitems.js:294`).
- Regenerate `languages/b-chart.pot` (`npm run i18n-pot`) if releasing.
- bpl-tools strings without a domain (231 + 166): **Blocked (bpl-tools)**. A possible plugin-side workaround is a babel plugin run only on `../bpl-tools/**` that appends `'b-chart'`. Caveat: those strings currently fall back to WordPress core translations (default domain). Switching them to `b-chart` could change texts like "Custom" or "Clear search" on non-English sites until the b-chart language pack has them, which is an old-user visible change. Recommend leaving them for a bpl-tools fix (user decision D5).
- Verification: editor capture: 0 label diffs (inspector dumps compare every label). Effort S, rebuild index.

### P1-6 · Issue 50: dead Pro-lock code (plugin part)
- `b-chart/public/assets/css/readonly.css`: delete the `.svp-readonly` rules ("available in the Pro Version only" overlay; no element has this class). The `.chart-readonly …:nth-child(n+4)` rule matches nothing (only 3 chart-type buttons exist; radar, doughnut and polarArea are commented out), so delete it too, and remove `'class' => 'chart-readonly'` from `b-chart/inc/bchart-options.php:39`. If the file becomes empty, stop enqueueing `bpbc-readonly-style` (`bchart.php:31,33`).
- `src/Components/Backend/Settings/BlockPreview/BplBlockPreview.js`: remove `premiumProps`, `isPremium`, `proValues`, `isPro` and the "Pro" span, plus the `.bpbcbTypeSwitcher-pro*` rules in its `style.scss`. Also drop the unused `premiumProps` pass-through in `Style.js` (settings) if it is still unused (docs/04 §6).
- bpl-tools CSS `.bplProIdentifier` / `.labelPro` (via `bpl-tools/Components/style.scss` + `ProControls`): **Blocked (bpl-tools)**. A plugin-side route (deep imports instead of the `Components` barrel, `AdvertiseCard` imported from its own file) would remove the ProControls CSS, but the barrel style also styles components bChart uses. Only attempt it with a full editor capture diff (decision D5).
- **Old users:** no element uses the removed selectors (the legacy metabox shows 3 normal buttons).
- Verification: admin legacy edit (212) screenshot identical; editor toolbar identical. Effort S, rebuild index.

### P2-1 · Issue 36: password-protected chart posts
- `includes/class-bpbcb-ShortCode.php` after the status check: `if ( post_password_required( $post ) && ! current_user_can( 'edit_post', $post->ID ) ) return $this->bpbcb_shortcodeNotice( __( 'This chart is password protected.', 'b-chart' ) );`.
- **Old-user risk (decision D6):** a site that set a password on a chart post and embedded it would stop showing it to visitors. That is intended by the reviewer but a behaviour change. Check how many `bpbcb_chart` posts have a `post_password` (wp-cli query on real sites is not possible; accept the risk or skip). Effort S, no rebuild.

### P2-2 · Issue 15 residue (only if Codestar stays, Option A)
- Delete `b-chart/inc/codestar/languages/` (42 dead `csf` files; `CSF::textdomain()` is empty).
- `b-chart/inc/codestar/csf-config.php:2-19`: replace the "Plugin Name … Text Domain: csf" header with a one-line comment. A plugin header inside a bundled file triggers reviewer and Plugin Check noise.
- No runtime effect. Effort S.

### P2-3 · Issue 40: clean activation
- On a throwaway WordPress (not this site; e.g. a Local clone or `wp core download` in a temp folder) with `WP_DEBUG` + `WP_DEBUG_LOG`: install the release zip, activate it, open the dashboard, add a chart, create a legacy chart, deactivate and delete it (with and without "delete data"). debug.log must stay empty for `b-chart`. Also test PHP 7.4 if available (Requires PHP 7.4).

### P2-4 · Issue 46: release and resubmission
- Bump 2.0.1 → 2.0.2 in `b-chart.php` header + `BPBCB_VERSION` + readme Stable tag. Add a readme changelog entry (one line per fix: self-hosted fonts, readme services, CSS sanitising, scoped admin assets, Codestar…). Update `src/admin/utils/data.js` changelogs (dashboard) to match, which needs a dashboard rebuild.
- SVN package: copy only the runtime files. **Exclude** `b-chart.zip`, `.eslintrc.js`, `.prettierrc`, `.gitignore`, `.git/`, `.claude/`, `node_modules/`, empty `readme.md`/`todo.txt`. Include `src/` (source for reviewers), `package.json`, `webpack.config.js`, `tools/`.
- Reply to the review email before **2 February 2027**, listing each item and its fix.

### Optional · legacy Chart.js on every frontend page (performance, not a review item)
- `b-chart/bchart.php:10-25`: keep `wp_register_*` in `wp_enqueue_scripts`, move `wp_enqueue_script('bpbc-chart')`, `('bpbc-chart-config')` and `wp_enqueue_style('bpbc-custom-style')` into `bpbc_shortcode()`. Scripts are footer scripts, so a late enqueue still prints. The style prints late, in the footer, which can cause a flash on legacy charts. To avoid that, enqueue the style in `wp_enqueue_scripts` only when `has_shortcode( $post->post_content, 'bchart' )`, or keep it global (it is 6 lines).
- Risk: shortcodes rendered after `wp_footer` (rare) would lose the chart, so test pages 213–223 and 241. Decision D7.

---

## 4. Open questions for the user
- **D1 (Google Fonts, #4):** non-default Google fonts that users picked themselves keep loading from Google with disclosure (recommended), or should we add a setting (on for existing installs), or turn them off (changes old charts)?
- **D2 (trialware, #9):** unlock which Pro controls in free? Minimum recommended: Gauge Actual Value. Full unlock = product decision. Also **#48**: allow `template_lock: false` on the chart CPT?
- **D3 (Codestar, #24/#10/#18/#26/#53):** Option A (update to 2.3.1 Premium + private prefix + trim: needs the licensed Codestar 2.3.1 download) or Option B (native metabox, legacy edit screen looks different, frontend identical)? B is the cleanest for review.
- **D4 (Font Awesome):** if Codestar stays, 5.15.4 (no visual change) or 6/7 (newer, icon shapes change in the legacy metabox)?
- **D5 (bpl-tools items):** leave domain-less bpl-tools strings and the bundled Pro-lock CSS for a bpl-tools change, or try the plugin-side babel/deep-import workarounds (with the translation caveat)?
- **D6 (#36):** hide password-protected chart posts from the shortcode (behaviour change for such sites)?
- **D7 (optional):** load legacy Chart.js only on pages that use `[bchart]`?
- **Chart.js:** already 4.6.2 (latest); no upgrade needed. The 3.6 → 4.6.2 change of 2026-12-05 was verified on the legacy fixtures (TESTING_REPORT). Fallback if a legacy chart breaks: no v3 build is kept; restore `chart.min.js` 3.6.0 from git history (`git show f5f8a55:b-chart/public/assets/js/chart.min.js`) only as an emergency patch.

## 5. Verification checklist (after the fixes)
1. Build the unchanged src to scratch first, measure the drift, then build with the fixes to scratch and copy only the intended files (see General rules).
2. `node .claude/baseline/capture.cjs <scratch>/after --cookies=<cookies>` → `node .claude/baseline/compare.cjs .claude/baseline <scratch>/after --pixels`. Accept only the diffs listed per fix + the known noise (docs/13 §1). Delete the auto-drafts it prints, and destroy the session token.
3. Run `scratchpad/plan-bchart/net.cjs` again: no fonts.googleapis/gstatic anywhere, no b-chart admin assets on foreign screens. The only remote requests left are the disclosed ones (bblockswp on a demo click, ps.w.org, bplugins.com images, api.bplugins.com, api.wordpress.org).
4. Plugin Check on a **copy named `b-chart`** outside wp-content (avoids the false 313 TextDomainMismatch), with `node_modules` excluded. Install the tool only for the run.
5. `php -l` on all changed PHP. grep the new `build/` for `cdnjs|html5shiv|templates.bplugins|fonts.googleapis`.
6. Legacy round-trip meta test on duplicated posts only (Codestar option).
7. Update `.claude/` docs (01, 02, 03, 04, 05, 07, 08, 09, 10, 11, 13 expectations), CHANGELOG, WORDPRESS_REVIEW_ISSUES.md.
