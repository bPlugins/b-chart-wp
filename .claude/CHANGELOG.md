# Changelog (project and knowledge base)

Newest first. Each entry: date, what changed, files touched, docs updated.

## 2026-12-08: Fixes from the "bChart WP.org Review" checklist artifact (version stays 2.1.0, not committed)
- **Request:** fix the issues in the review artifact without changing old users' content, style, behaviour or UI. User decisions: remove the per-panel Pro notices but keep the one "Get Pro" card; bundle today's pricing data.
- **PHP:** `b-chart.php` (fixed `BPBCB_VERSION`, `BPBCB_HAS_PRO` removed); `includes/class-bpbcb-live-data.php` (`bpbcb_clean_credentials()` for save and fetch); `includes/Options.php` (sanitized `enabled`); `includes/class-bpbcb-CPT.php` (inline style handle, `data-bpbcb-copy` instead of onclick); `includes/AdminMenu.php` (asset-file deps, script translations, translatable menu label); `b-chart-block.php` (`bpbcbPricingUrl`); `b-chart/bchart.php` (`[bchart]` width attribute, inline style/script handles, no onfocus, `wp_kses` footer, cheaper gettext filter); `b-chart/inc/bchart-options.php` (commented-out options removed); `includes/class-bpbcb-woo-data.php` (comment); `uninstall.php` (Live Data transients deleted, never-written views meta no longer deleted).
- **JS/CSS source:** 15 premium notices removed from the General panels; lock CSS removed from `src/style.scss`; `Dowload.scss` scoped under `.bpbcb-download-dropdown`; `src/admin/shortcode/post.js` delegated click; `src/utils/data.js` global rename; `src/admin/utils/data.js` (uninstall list, 2.1.0 changelog lines); `//!` → `//` comments; legacy `chart-config.js` IIFE. New `src/admin/utils/product-28502.json`, `tools/add-text-domain-loader.js`, `tools/static-product-data-loader.js` (wired in `webpack.config.js`).
- **Build:** production build in a scratch copy with bpl-tools v2.0.0 (`d50071e`), copied into `build/`. Checked: `view.js` only webpack module ids differ; `view.css` only the removed lock CSS; `index.css` all 343 other rules identical and the 13 download selectors keep the same declarations; 0 gettext calls without a domain; no `api.bplugins.com`; no `index.js.LICENSE.txt`.
- **Other:** `languages/` en_US files removed, `.pot` regenerated (2.1.0). `readme.txt`: free/Pro lists, Installation, bPlugins API service entry removed, bpl-tools service text, Source Code build note, React Router + Immer, changelog.
- **Regression found and fixed during testing:** moving the `[bchart]` width out of the `<style>` tag made the chart wrapper the last child, and Twenty Twenty-Five's `:last-child { margin-block-end: 0 }` removed its 15px bottom margin (pages 15px shorter). A hidden end marker `<span class="bChart_end" hidden></span>` restores it; re-capture identical in layout.
- **Tests:** PCP staged package 0 errors / 0 warnings (also runtime checks on the installed plugin); credentials test (real RSA key: every value unchanged incl. `%40`, still signs; junk stripped; missing keys refused); admin behaviour before/after (copy, select-on-focus, publish box, hide links, dashboard text and prices identical, no api.bplugins.com request); legacy box pixel-identical and saves byte-identical; full UI capture before/after: 0 DOM/style differences outside the intended ones (removed notices, Settings uninstall list, `[bchart]` markup); pixel differences only known noise. Test auto-drafts deleted, fixture meta restored byte-exact, session destroyed.
- **Note:** an `npm start` watcher was running in the user's terminal and rebuilt `build/` in dev mode whenever `src/` changed; the production build was copied back after it. Stop it before releasing.
- **Docs updated:** CLAUDE.md, docs/02, 03, 04, 07, 08, 09, 10 (Resolved), 11.

## 2026-12-07: Re-test of WPORG-RETEST-ISSUES.md + switch to the shared bpl-codestar (version stays 2.1.0)
- **Request:** test every bChart item of `D:\Local\close-plugins\wporg-test-issues\WPORG-RETEST-ISSUES.md` with Plugin Check, fix what fails without changing old users' content, style, behaviour or UI, re-test. Goal: PCP 0 errors and 0 warnings. User decisions: scope bChart only; move Codestar to the shared bpl-codestar build in `vendor/` (PCP skips `vendor/`).
- **Before:** staged package 0 errors / 152 warnings, all in `b-chart/inc/codestar/`. The shared copy left in `b-chart/inc/codestar/` would still give 120 warnings (65 `csf` text domain + 55 prefixes), so it goes to `vendor/codestar-framework/`.
- **Codestar switch:** cloned `bPlugins/bpl-codestar` to `../bpl-codestar` (tag `v2.3.1-bpl.2`, not edited). Deleted `b-chart/inc/codestar/` (291 files, including its uncommitted 2026-12-05/06 edits; git history has the committed state). `bin/sync.sh ../b-chart --ref=v2.3.1-bpl.2 --exclude=accordion,background,backup,border,callback,checkbox,color_group,content,date,datetime,fieldset,gallery,heading,image_select,link_color,media,palette,radio,repeater,slider,sortable,sorter,spacing,subheading,submessage,tabbed,textarea,upload,wp_editor` (dry run: 96 files added, 0 deletions; apply: `check.sh` 0 errors). rsync came from the MSYS2 packages in a scratch folder (Git Bash has none).
- **Plugin files changed:** `b-chart/bchart.php` (require `dirname( __DIR__ ) . '/vendor/codestar-framework/codestar-framework.php'`); `b-chart/inc/bchart-options.php` (section icon `fas fa-cofig` → `bpbcb-no-icon`: the typo drew nothing in FA5, FA7 would add a 1.25em gap; now the title sits exactly where it did); `readme.txt` (new `= Codestar Framework 2.3.1 =` Third-Party Libraries entry from the bpl-codestar template with the excluded fields; old Codestar/FA5/CodeMirror/Leaflet/webfontloader lines removed; 2.1.0 changelog line).
- **After:** PCP staged package **0 errors / 0 warnings**; runtime checks on the installed plugin also clean (only the dev-only `b-chart.zip`, excluded by `.distignore`). Package 15 MB → 9.6 MB.
- **Old-user checks:** unchanged save of the 6 legacy fixtures writes the same bytes as the old Codestar; change/save/reload/revert works; backslashes, quotes, HTML round-trip; 0 "Field not found!", 0 JS errors, no PHP notices, no new debug.log lines; box layout identical, only FA7 icon glyphs differ (spinner/width arrows, repeater icons). Fixture meta restored byte-exact after the tests. Full UI baseline compare: see the re-test report.
- **Report:** `D:\Local\close-plugins\wporg-test-issues\BCHART-RETEST-REPORT.md`.
- **Docs updated:** CLAUDE.md, README.md, docs/08, 09, 10 (Resolved), 11.

## 2026-12-07: High-risk audit issues fixed (version 2.1.0)
- **Request:** fix only the high-risk issues of `wporg-audit-reports/BCHART-b-chart-WPORG-AUDIT.md` without changing old users' content, style, behaviour or UI; pull bpl-tools, do not edit it. Fixed: demo iframe (bblockswp.com + captcha.mysitearea.com), missing version bump. **Not fixed (needs the user's decision):** Codestar Framework 2.2.1 Premium edition bundled; the free edition has no metabox class, so replacing it would change the legacy settings box.
- **bpl-tools:** not edited. `git pull` fast-forward 4f63ee3 → d50071e (v2.0.0), which already contains the fix: demo cards are new-tab links (no iframe, so bblockswp.com and captcha.mysitearea.com are never loaded inside wp-admin) and buy buttons are `checkout.freemius.com` hosted-checkout links in a new tab (no Freemius Checkout JS).
- **Build:** release build to scratch; only the dashboard bundle copied into `build/` (`admin/dashboard.{js,css,asset.php}`). Every block editor/frontend file in `build/` is byte-identical to the pre-task snapshot (still built with 4f63ee3), so old posts, fonts and CSS do not change. No `.map` files.
- **Version:** 2.0.1 → 2.1.0 in `b-chart.php` header + `BPBCB_VERSION`, readme Stable tag; new 2.1.0 changelog in `readme.txt` and `src/admin/utils/data.js`; duplicate readme `= 1.0.3 =` (August 9 2026) corrected to 1.0.4 (matches the Upgrade Notice). Readme service texts and Source Code updated.
- **Verification:** Playwright demo/checkout test: 0 iframes, 0 requests to bblockswp/mysitearea/freemius on load, every card `target=_blank rel=noopener noreferrer`, click opens a new tab and the dashboard stays put, 3 checkout links, no Freemius script, 0 console errors. PHP lint clean. Plugin Check (staged package): 0 errors, warnings identical to the previous run (152, Codestar). UI baseline compare: see docs/13 note of this date.
- **Docs updated:** CLAUDE.md, docs/01, 03, 07, 09.

## 2026-12-06: WordPress.org compliance checklist (Google Doc) fixes
- **Request:** check against the team's compliance checklist doc, fix what applies without changing style, functionality or old users. Report: [COMPLIANCE-CHECKLIST-REPORT.md](COMPLIANCE-CHECKLIST-REPORT.md).
- **Changed:** new `tools/strip-notice-hiding-rule-plugin.js` + `tools/asset-php-guard-plugin.js` (in `webpack.config.js`); new `assets/images/logo.png`, `b-chart.png`, `b-chart-pro.png`; `includes/AdminMenu.php` (`pluginUrl`); `src/admin/utils/data.js` (local media, `pricingInfo(pluginUrl)`) + `Components/App.js`; `b-chart/bchart.php` (legacy assets only where `[bchart]` is used, password check, `menu_position` 21); Codestar `index.php` ×2 (guard); `b-chart.php` (License `GPLv2 or later`); `readme.txt` (contributors, https URI, service texts). Build: `admin/dashboard.{js,css,asset.php}` + guard line in other `*.asset.php`.
- **Verified:** Plugin Check 0 errors; legacy page HTML identical; password test; UI baseline only intended asset loading + known noise.
- **Docs updated:** docs/03, 07, 08, 09.

## 2026-12-06: Plugin Check (PCP 2.2.0) fixes (no version bump, not committed)
- **Request:** run Plugin Check, fix what it reports without changing old users' content, style or behaviour, re-test, report. Full report: `PLUGIN-CHECK-REPORT.md`. Local folder renamed `b-chart-free` → `b-chart` by the user (plugin re-activated).
- **Counts:** before 209 errors / 219 warnings (dev folder). After: release package staged from `.distignore` **0 errors / 152 warnings** (all inside Codestar); dev folder 3 errors (dev-only files excluded from the package) / 155 warnings.
- **Packaging:** new `.distignore` (dev files, `.claude`, `.git`, `node_modules`, zip, maps, `todo.txt`, empty `readme.md`); dev files kept on disk. readme `=== bChart ===` (= plugin header name).
- **Renames:** `src/utils/validation/validateThemeFiveCSV .js` → `validateThemeFiveCSV.js`; `src/admin/ClipBoard/shortCodeUI/ClipBoard.js` → `ClipBoardCopy.js`; imports in `RadarChartGeneral.js`, `Edit.js`. Release build: every bundle byte-identical; only `build/render.php` changed.
- **PHP:** Live Data handlers call `check_ajax_referer` themselves, `bpbcb_guard()` keeps the capability check (same order); `(float)` → `floatval()` for `target`. `render.php` uses `$bpbcb_attributes` (same JSON). `uninstall.php`: `$bpbcb_is_delete_data`, meta delete via `delete_metadata(..., true)`, justified ignore on the all-status post-ID query. `Options.php`: justified ignores on GET_LOCK/RELEASE_LOCK. `bchart-options.php`: `$bpbcb_prefix`.
- **Codestar:** all 204 `OutputNotEscaped` fixed in place (new `CSF_Fields::print_field_attributes()`, typography `print_select()`, inlined escaped attribute ternaries, `wp_kses_post` for HTML fragments, `esc_textarea` for textarea values); justified ignores on the nonce-verified save paths and the inline CSS; backup/chosen AJAX read payloads after the nonce check. Not removed/renamed: unused option types and fields, CSF prefixes (the global `CSF` class can be shared with other plugins).
- **Verification:** raw server HTML of the 6 legacy edit screens + new-chart screen identical except one normalised inline style on an empty `<cite>`; all 41 frontend pages byte-identical; legacy save gives identical meta with old and new Codestar code (post 212 restored exactly); UI baseline compare (see report); 0 console errors; no new debug.log lines.
- **Docs updated:** README (index, folder), CLAUDE.md (folder), docs/03, 06, 07, 08, 09, 10, 11, CODE_AUDIT, TESTING_REPORT, new PLUGIN-CHECK-REPORT.md.

## 2026-12-06: WordPress.org review sheet fixes (no version bump, not committed)
- **Request:** implement `WPORG-SHEET-ISSUES-PLAN.md` without changing style, behaviour or old users' content. Decisions D1-D7 as given (no Pro unlock, no Codestar upgrade, FA kept, bpl-tools untouched). Per-issue status: plan §1b.
- **Fonts (#4):** Manrope bundled (`src/fonts/manrope/`, 42 Google v23 files + OFL) and declared by the new `src/utils/localFonts.js` (same @font-face rules as Google, only for the faces Google would have loaded). `Style.js` prints `googleFontImport()` / `localFontFaces()` instead of the Manrope `@import`; other Google fonts the user picks are unchanged. `b-chart-block.php` prints `window.bpbcbBuildUrl` before the editor/view scripts. Dashboard Lato/Roboto bundled (`src/admin/fonts.scss`, `src/admin/fonts/`), bpl-tools Google `@import` stripped by `tools/strip-google-fonts-loader.js`.
- **CSS injection (#37):** all 90 raw values in `Style.js` wrapped in `css()` = bpl-tools `sanitizeCSSValue`.
- **Admin assets (#35):** `bpbc_admin_style` only on `bchart` screens; `admin-post` only on `bpbcb_chart` screens.
- **Password (#36, intended change):** `[bpbcb_chart]` hides password-protected charts unless the user can `edit_post`.
- **CPT (#48):** `template_lock` removed, `template` kept.
- **Pro-lock residue (#50):** `readonly.css` + `chart-readonly` class removed; dead Pro badge in `BplBlockPreview.js` + its CSS removed.
- **Remote strings (#2):** 9 `themePreview` image URLs removed; `webpack.config.js` replaces bpl-tools `CustomCodeEditor` with `tools/empty-component.js` (drops Ace).
- **gettext (#20):** domains fixed, `sprintf` placeholders in CommonData/Panelitems/Pie/Scatter/Radar.
- **Codestar (#15, #18, #26):** `wp_kses_post` on titles/labels, link field no longer requires a core file, `languages/` (41 files) and the `csf-config.php` plugin header removed.
- **readme (#25, #43, #53, #56):** External services corrected and extended, Codestar 2.2.1 Premium, bundled fonts listed, build note. No changelog/version change.
- **Build:** production build of the changed source; only index.js/.css/.asset.php/.LICENSE.txt, view.js/.asset.php, admin/dashboard.*, bpl-icons-bootstrap/lucid.js (module ids) and `fonts/` (55 files) copied; no .map files. A scratch build of the unchanged source equals the old build byte for byte, and a per-module diff shows only the edited modules.
- **Verification:** UI baseline compare (191 screenshots): 0 DOM/style/data differences except the expected ones (inline `bpbcbBuildUrl` script, CPT editor template unlock); 16 pixel diffs, all known noise (gauges, legacy loop, mobile/tablet preview scroll, auto-draft id, editor spinner, a scatter-hover timing that re-ran identical). Font proof with the theme's Manrope removed: chart text pixel-identical old (Google) vs new (local) for the plain, 600, 400i and 800 variants. Security proofs (CSS injection, Codestar caps, password) passed. No Google font request on any front or dashboard page. 0 console errors, no new debug.log lines.
- **Docs updated:** 03, 07, 08, 09, 10, plan §1b.

## 2026-12-06: UI baseline recorded (docs only)
- **Request:** record a read-only UI / style / functionality baseline so future fixes can be proven not to change existing style, behaviour or UI. No plugin code changed; `src/` and `build/` untouched (file hashes identical before and after).
- **Added:** `docs/13-ui-baseline.md` (human-readable baseline, how to re-run, known noise, pre-existing oddities, doc mismatches) and `baseline/` (`baseline.json` 2 MB, 191 screenshots, `capture.cjs`, `compare.cjs`).
- **Coverage:** 41 fixture pages at 1440 px + 8 at 768/375 (logged out), 11 interactions (tooltips, radar and legacy legend clicks, legacy hover, download CSV/PNG/JSON), 25 editor states with every General/Style panel dumped, CPT editor, 10 admin screens + page 211 logged in.
- **Findings:** 0 console errors on every page/screen (two pre-existing editor warnings). Inspector panels behave as an accordion. Fresh insert and the Bar preset differ (radius, heights, trailing spaces). Typos in UI listed in docs/13 §7.
- **Site hygiene:** the editor captures made only auto-drafts (deleted afterwards); the temporary auth session was destroyed.
- **Docs updated:** README (index line), docs/13 (new).

## 2026-12-06: Black Friday Deal page removed
- **Request:** Safely remove all promo banner and Deal page code from the 3 plugins; change nothing else and never touch bpl-tools (bpl-tools still clean at 4f63ee3).
- bChart never had a promo banner or a deal action link.
- **Deleted:** `includes/admin/Deal.php` (+ empty `includes/admin/`).
- **Code:** `includes/class-bpbcb-Block.php`: the Deal require. `includes/AdminMenu.php`: the comment about the Deal slug (the prefix match itself is unchanged). `src/admin/dashboard.js`: `DealPage` import and `#bpbcbDeal` mount. `src/admin/utils/data.js`: `dealPageInfo` and the unused `@wordpress/i18n` import (it caused a new eslint warning). Old changelog string kept.
- **readme.txt:** Freemius Checkout disclosure says "Pricing or Feature Comparison page" (was "Pricing or Black Friday page").
- **Build:** a rebuild of the unchanged sources differed from the committed build only in the newer bpl-tools DealPage (commit 4f63ee3 touched only `Admin/DealPage`), so after removing the import there is no drift; bpl-tools was not touched. The watcher's dev rebuild was overwritten from the snapshot; only `build/admin/dashboard.{js,css,asset.php}` copied; removed `build/images/save-45/60` (+ folder) and the stale `build/admin/dashboard.js.LICENSE.txt` (the new build no longer emits it; react-router is still bundled, its extracted banner comment is gone). Other `*.asset.php` files left as committed.
- **Verification (Playwright, temporary auth cookie destroyed afterwards; compared with the capture taken after the Freemius removal):** the only differences are the "Black Friday 45% OFF" submenu (dashboard screenshots differ only in the admin menu, the pulsing Welcome dot and the avatar). Old Deal URLs now show WordPress's standard "not allowed" page. Pricing Buy still opens `checkout.freemius.com`. Editors (3) and frontend pages (8, incl. legacy `[bchart]`) are identical. No JS errors, no PHP errors in debug.log, PHP lint clean.
- **Docs updated:** CLAUDE.md, README, docs/01, 02, 03, 07, 09, 10, 11.

## 2026-12-06: Freemius-lite SDK and Freemius code removed
- **Request:** Safely remove freemius-lite and all Freemius-related code/readme text; old users, style and functionality unchanged; no change in bpl-tools.
- **User decisions:** keep the Pricing/Compare/Deal Freemius Checkout (comes from bpl-tools) with its product/plan ids and readme disclosure; uninstall keeps NO Freemius cleanup (old SDK options / `fs_lite_accounts` stay in existing databases).
- **Code:** `b-chart.php`: removed `@fs_premium_only`/`@fs_free_only`, `bc_fs()` init (id 28502) and the `set_basename` branch; added a Pro guard (no load when `b-chart-pro/b-chart.php` or `b-chart/b-chart.php`, never its own basename, is active, single or network; both basenames are the ones `set_basename` handled). `includes/admin/Deal.php`: `isActive()` = `time() <= endTime()` (licence check removed, same as ATB/SSB). `vendor/` (freemius-lite) deleted. Comment in `src/admin/dashboard.js`. `uninstall.php` had no Freemius code.
- **readme.txt:** "Freemius (wp.freemius.com)" opt-in section reworded to a checkout-only "Freemius Checkout (checkout.freemius.com)" disclosure.
- **Build:** none needed (comment only). The `npm start` watcher's dev rebuild of `build/admin/dashboard.*` was restored from the backup; `build/` is byte-identical to before.
- **Verification (Playwright, admin via a temporary auth cookie, destroyed afterwards; before/after capture of 23 admin screens, 3 editors, 8 frontend pages incl. legacy):** identical except the expected items: plugins.php lost the "Opt In" link (and hidden SDK notice elements); Deal pages differ only in the live countdown. Pricing Buy still opens `checkout.freemius.com` (window.FS from the bundled bpl-tools lib). No new JS or PHP errors. Pro guard tested with a faked `active_plugins` entry (free code not loaded only when its Pro is active). PHP lint clean. **bpl-tools not touched** (clean at 4f63ee3).
- **Docs updated:** CLAUDE.md, README, docs/01, 02, 03, 07, 09, 10, 11.

## 2026-12-06: Reverted: Demos load in the iframe modal again
- **Request:** Undo the "Demos open in a new tab" change below. Clicking a demo must work exactly as before (iframe preview modal). Nothing else changed.
- **Change:** `../bpl-tools/Admin/Demos/index.js`, `style.scss`, `readme.md` and `bpl-tools/readme.md` restored with `git checkout` (bpl-tools is clean again at commit 4f63ee3). The `build/` dashboard files were restored from the backup taken before the change (byte-identical to the earlier build; the running `npm start` watcher's dev rebuild was overwritten).
- **Verification (Playwright):** cards are `<button>` again; click opens the modal with the demo `<iframe>`, no new tab; ArrowRight/Escape work; card DOM and computed styles identical to the capture taken before the change; no JS errors.
- **Docs:** the notes added by the entry below were removed again.

## 2026-12-06: Demos open in a new tab instead of an iframe
- **Request:** On the Demos page, clicking a demo loaded it in an iframe modal. WordPress.org does not allow that, so a click must open the demo in a new page. Nothing else changed.
- **Change (shared, `../bpl-tools/Admin/Demos`):** `index.js` renders `type: 'iframe'` cards as `<a className='card' href target='_blank' rel='noopener noreferrer'>` (same children). The modal is kept only for `type: 'image'` demos; its prev/next/keys/"x of y" walk the image demos only. The `<iframe>` element is removed from the component. `style.scss`: `.card:is(a)` gets `align-items: flex-start; color: inherit; text-decoration: none`, and the WP admin `a:focus` ring is dropped after a mouse click (`:focus:not(:focus-visible):not(:hover)`), so keyboard focus still shows it. Demo data (`demoInfo`) is unchanged.
- **Build:** `npm run build` (separate output path, same watcher reason) with `../bpl-tools/Admin/DealPage/index.js` temporarily at commit 65a6787, so the unrelated bpl-tools Deal-page change (commit 4f63ee3, `secondaryBtn`) was not pulled in; the file was restored after. Only `build/admin/dashboard.{js,css,asset.php}` were taken; the minified diff contains only Demos code plus minifier renames.
- **Verification (Playwright, admin via a temporary auth cookie, destroyed afterwards):** all cards are now `<a>` with the demo URL, `_blank`, `noopener noreferrer`. Click and keyboard Enter open a new tab at the demo URL; the dashboard stays on `#/demos` with no modal and no iframe. Category chips and search work. Before/after: every card child has identical position, size and computed style, and the screenshots match (the only pixel diffs are the animated promo-banner icon and hover-transition timing, which also differ between two runs of the same build). No JS errors. In the built bundle the only remaining `createElement("iframe")` is the Welcome YouTube video player (not changed).
- **Docs updated:** this changelog, the admin dashboard doc; bpl-tools `Admin/Demos/readme.md` and `readme.md` (external resources table).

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
