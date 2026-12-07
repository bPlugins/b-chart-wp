# Plugin Check report: bChart (2026-12-06)

Tool: Plugin Check (PCP) **2.2.0**, `wp plugin check`, WordPress 7.1.5, PHP 8.2. Plugin 2.0.1, local folder `b-chart` (renamed from `b-chart-free` by the user; re-activated). No version bump, no commit. `../bpl-tools` untouched.

Raw CSVs (scratchpad): `pcp/before-b-chart.csv` (before, dev folder), `pcp/bchart/after-dev.csv` (after, dev folder), `pcp/bchart/after-stage.csv` (after, staged release package).

## 1. Totals

| Run | Errors | Warnings |
|---|---|---|
| Before, dev folder | **209** | **219** |
| After, dev folder | 3 | 155 |
| After, **release package** (copy staged from `.distignore`) | **0** | **152** |

All 152 package warnings are inside the bundled Codestar Framework (`b-chart/inc/codestar/`). The 3 dev-folder errors are dev files that `.distignore` keeps out of the package.

## 2. Before, by code

| Type | Code | Count | Where |
|---|---|---|---|
| ERROR | WordPress.Security.EscapeOutput.OutputNotEscaped | 204 | Codestar (50 files) |
| ERROR | hidden_files | 2 | `.eslintrc.js`, `.prettierrc` |
| ERROR | compressed_files | 1 | `b-chart.zip` |
| ERROR | badly_named_files | 1 | `src/utils/validation/validateThemeFiveCSV .js` |
| ERROR | library_core_files | 1 | `src/admin/ClipBoard/shortCodeUI/ClipBoard.js` |
| WARNING | PrefixAllGlobals.NonPrefixedHooknameFound | 61 | Codestar |
| WARNING | PrefixAllGlobals.NonPrefixedClassFound | 58 | Codestar |
| WARNING | NonceVerification.Missing | 29 | `includes/class-bpbcb-live-data.php` 25, Codestar 4 |
| WARNING | PrefixAllGlobals.NonPrefixedFunctionFound | 22 | Codestar |
| WARNING | NonceVerification.Recommended | 12 | Codestar |
| WARNING | PrefixAllGlobals.NonPrefixedVariableFound | 11 | Codestar `views/header.php` 7, `uninstall.php`, `bchart-options.php`, `src/render.php`, `build/render.php` |
| WARNING | ValidatedSanitizedInput.InputNotSanitized | 7 | Codestar 6, live-data 1 |
| WARNING | ValidatedSanitizedInput.MissingUnslash | 6 | Codestar |
| WARNING | DB.DirectDatabaseQuery.DirectQuery | 4 | `includes/Options.php` 2, `uninstall.php` 2 |
| WARNING | DB.DirectDatabaseQuery.NoCaching | 3 | `includes/Options.php` 1, `uninstall.php` 2 |
| WARNING | EnqueuedResourceParameters.MissingVersion / NotInFooter | 1 + 1 | Codestar `setup.class.php` |
| WARNING | WPQueryParams.PostNotIn_exclude | 1 | Codestar typography |
| WARNING | hidden_files | 1 | `.gitignore` |
| WARNING | ai_instruction_directory | 1 | `.claude` |
| WARNING | mismatched_plugin_name | 1 | `readme.txt` |

## 3. What was fixed and how

### Packaging (category 1)
- New `.distignore`, same style as services-section: `/.git /.github /.claude /node_modules /todo.txt /readme.md .distignore .gitignore .eslintrc.js .prettierrc *.zip *.map *.stackdump`. `src/`, `tools/`, `package.json`, `package-lock.json`, `webpack.config.js` stay in the package (source of `build/`). Nothing was deleted from disk.
- Clears in the package: hidden_files ×3, compressed_files, ai_instruction_directory. In the dev folder they remain (plus a new `hidden_files` warning for `.distignore` itself), as expected.

### Renames (category 2)
- `src/utils/validation/validateThemeFiveCSV .js` → `validateThemeFiveCSV.js`; import in `RaderChartGeneral/RadarChartGeneral.js` updated.
- `src/admin/ClipBoard/shortCodeUI/ClipBoard.js` → `ClipBoardCopy.js` (PCP's `clipboard(.min).js` rule); import in `src/Components/Backend/Edit.js` updated. `ClipBoard.scss` keeps its name (not flagged; imported by the renamed file).
- Release build (`wp-scripts build --webpack-copy-php` to a scratch path) compared with the old release build: **every JS/CSS/asset file is byte-identical**; the only changed file in `build/` is `render.php` (below). `build/` now equals that release build exactly, no `.map` files.

### readme
- `=== bChart - Interactive Data Charts ===` → `=== bChart ===` (= plugin header Name). Header unchanged.

### Plugin-own PHP (category 3)
| File | Finding | Fix | Output/behaviour |
|---|---|---|---|
| `includes/class-bpbcb-live-data.php` | NonceVerification.Missing ×25 (nonce was checked inside the private `bpbcb_guard()`, invisible to PHPCS) | `check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' )` now at the top of each of the 7 handlers, `bpbcb_guard()` keeps only the `manage_options` check | Same checks, same order, same responses |
| same | InputNotSanitized `target` | `(float) wp_unslash()` → `floatval( wp_unslash() )` | Identical value |
| `src/render.php` (+ `build/render.php`) | `$attributes` overwritten | merged into `$bpbcb_attributes`, which is printed | Same `data-attributes` JSON (all 41 front pages byte-identical) |
| `uninstall.php` | `$isDeleteData`; 2 direct queries | `$bpbcb_is_delete_data`; postmeta delete → `delete_metadata( 'post', 0, 'bpbcb_chart_views_count', '', true )` (core API, same rows); post-ID query kept direct with a justified `phpcs:ignore` (needs every status incl. trash/auto-draft/unregistered, runs once) | Same data removed |
| `includes/Options.php` | DirectQuery/NoCaching on `GET_LOCK` / `RELEASE_LOCK` | justified `phpcs:ignore` (MySQL named locks have no WP API and must not be cached) | Unchanged |
| `b-chart/inc/bchart-options.php` | `$prefix` | `$bpbcb_prefix` | Same metabox id `_bpbcbchart_` |

### Codestar Framework (category 4)
**Usage audit.** bChart calls only `CSF::createMetabox` + `CSF::createSection` (`bchart-options.php`), field types `dimensions, button_set, text, group, color, spinner, select, number, switcher, notice`. It never instantiates the admin-options, customize, nav-menu, taxonomy, widget or shortcode classes, nor the other fields.

**Why nothing was removed.** The framework is loaded with `if ( ! class_exists( 'CSF' ) )` and the global class name `CSF`. On a site with another Codestar-based plugin that loads after bChart (`b-chart` sorts early), that plugin uses **bChart's** copy. Removing e.g. `admin-options.class.php` would then make `CSF::setup()` call a missing `CSF_Options` class: a fatal error for that site. Removing unused fields would turn the other plugin's fields into "Field not found!". It can be proven that bChart never uses them, but not that no other plugin does, so trimming is not provably safe. Same reason for not renaming CSF classes/functions/hooks.

**Escaping (204 → 0), fixed in place, output-neutral:**
- `CSF_Fields::print_field_attributes()` (new): prints exactly what `field_attributes()` returned, escaping each attribute as it is printed. 30 `echo '…'. $this->field_attributes() .'…'` lines were split mechanically into echo / print / echo.
- Pre-built attribute strings (`$placeholder`, `$default_attr`, `$default_color_attr`, `$inline_class`, `$text_width`, `$style_attr`, `$tabbed_icon`, `$atts`, shortcode `$view/$shortcode/$group`, select `$field_class/$multiple_attr/$placeholder_attr/$chosen_data_attr`, wp_editor `$editor_height`) inlined into the echo as the same escaped ternary. `$depend` (setup + customize) became an array printed with `esc_attr`.
- `field_before()` / `field_after()`, section titles/icons/descriptions, button labels, notice/content/heading/subheading/submessage HTML, footer text: `wp_kses_post()`.
- Typography: new `print_select()`; `create_select()` now returns its buffered output (same string).
- Textarea, code_editor and wp_editor values: `esc_textarea()` (was raw; only differs for values containing `& < > " '`, where the browser shows the same text). Checkbox hidden value: `esc_attr()`. Link result: each value `esc_html()`. Select hidden name: `esc_attr()`.
- `add_custom_css()`: CSS in a `<style>` element is already `wp_strip_all_tags()`'d; HTML-escaping would break CSS quotes and `>` selectors, so it carries a justified `phpcs:ignore`.

**Nonce / input warnings:** the metabox, taxonomy and nav-menu save paths verify a nonce and a capability before reading `$_POST`; they keep WordPress' slashes on purpose because `update_*_meta()` unslashes (adding `wp_unslash()` would strip real backslashes). They carry justified `phpcs:ignore`s, as does the options `set_options()` read (nonce + capability verified right after). In `csf_import_ajax()` and `csf_chosen_ajax()` the payload read was moved below the existing `wp_verify_nonce()` (same behaviour: a bad nonce exits either way).

## 4. Remaining (release package: 0 errors, 152 warnings, all Codestar)

| Code | Count | Reason left |
|---|---|---|
| NonPrefixedHooknameFound | 61 | `csf_*` framework hooks; renaming breaks other plugins/themes that hook into or share the framework |
| NonPrefixedClassFound | 47 reported (58 in the code) | `CSF`, `CSF_*` classes; same reason. PCP skips classes already loaded at run time: the plugin was inactive during the "before" run and active after, which is why 11 fewer are *reported*. No class was renamed. |
| NonPrefixedFunctionFound | 22 | `csf_*` functions (guarded by `function_exists`); same reason |
| NonceVerification.Recommended | 12 | read-only `$_GET` reads for screen routing (`taxonomy`, `section`, code_editor `page`) in setup, taxonomy, code_editor and the Codestar welcome views (welcome page only exists when the Codestar Framework plugin itself is active). Nothing is changed by these requests, so there is no nonce to verify, and no ignore was added |
| NonPrefixedVariableFound | 7 | `views/header.php` template variables (welcome page, included inside a method, not real globals) |
| EnqueuedResourceParameters MissingVersion / NotInFooter | 1 + 1 | typography Google-font CSS (`null` version) and Web Font Loader in the head. bChart has no typography field, so these never run; changing them would change asset URLs/position for any plugin that does |
| WPQueryParams.PostNotIn_exclude | 1 | typography field query; unused by bChart, performance hint only |

Dev folder only (excluded from the package by `.distignore`): `hidden_files` `.eslintrc.js`, `.prettierrc` (errors), `.gitignore`, `.distignore` (warnings), `compressed_files` `b-chart.zip`, `ai_instruction_directory` `.claude`.

## 5. Test evidence

- **PHP lint:** every changed PHP file passes `php -l` (PHP 8.2).
- **Legacy metabox, raw server HTML** (nonces, time, auto-draft id normalised), edit screens of all 6 legacy fixtures (212–222) and the new-chart screen: identical except **one** normalisation: the empty `<cite>` in the "Chart Type" description now prints `style="color: #0085ba;font-weight: bold"` instead of `style="color: #0085ba; font-weight: bold"` (WordPress' `safecss_filter_attr()` in `wp_kses_post()` always rejoins CSS declarations without the space). The element is empty, so nothing renders differently. All 78 metabox fields render.
- **Frontend raw HTML**, all 41 fixture pages (176–208, 211, legacy 213–223, 241), logged out: **byte-identical**.
- **Legacy save round-trip** (post 212, Playwright, "Update"): "Chart Item updated", 0 console errors. The saved `_bpbcbchart_` meta is **identical** to what the original Codestar code saves for the same form (verified by swapping the original files in temporarily and saving again). The original meta and `post_modified` of 212 were then restored exactly.
- **UI baseline** (`.claude/baseline/capture.cjs` + `compare.cjs --pixels`): see §6.
- **debug.log:** no new lines during the work.
- **Site hygiene:** the bchart auto-drafts created by the HTML captures and the baseline capture were deleted; the temporary login session was destroyed. Draft post 284 ("(no title)", 08:35 UTC) was not created by this work and was left alone.

## 6. UI baseline compare

Capture: `scratchpad/pcp/bchart/cap-after` (full run: front, interactions, editor, admin). Compared with `compare.cjs --pixels`, after replacing `/plugins/b-chart-free/` with `/plugins/b-chart/` in a copy of the reference (the folder rename alone changes every asset URL).

**Against the last capture taken just before this task** (`scratchpad/fix-bchart/after`, the sheet-fix verification run):
- **DOM / computed style / data: 0 differences** on all 41 front pages × viewports, all interactions, all 25 editor states with every inspector panel, the CPT editor and the admin screens. The one reported group, `admin:plugins row = null`, came from `capture.cjs` looking for the row under `b-chart-free/`. The selector now accepts both names, and the raw plugins.php HTML is byte-identical (§5).
- **Pixels: 18 of 191 differ, none caused by this change:**
  - Known noise (docs/13): gauge arcs 187–190, 201, 202, 207 (≤ 0.03 %), legacy loop animations 219/221 (0.2 %), tablet device-preview scroll (1.3 %), editor inserter/gauge/CPT anti-aliasing (≤ 0.01 %), bar hover 6 px.
  - `interact-180-hover-pie.png` (0.85 %): the pie tooltip ("iPhone 22.5 %") is in view in the new shot and not in the old one. This is hover timing; the DOM/style data of that state is identical.
  - `admin-plugins.png` (2.8 %) and the missing `admin-plugins-row.png`: Plugin Check is now installed and active (4th row, "Check this plugin" links). Environment, not bChart.
  - `admin-list-bchart-legacy.png` (0.05 %): "Mine (1)" appeared because the admin save of post 212 set its author from 0 (the fixture value) to 1. WordPress core does this, and the original code does the same. After the capture the author was set back to 0, and the meta (incl. `_edit_lock`) and dates of 212 were restored exactly.

**Against the recorded `.claude/baseline`** (older, from before the sheet fixes): the same, plus the expected differences of the 2026-12-06 sheet fixes (inline `bpbcb-b-chart-view-script-js-before` script on every block page, CPT editor no longer template-locked).

Console: 0 errors on every captured page and screen, and in the legacy save run.

## 7. Files changed
`.distignore` (new), `readme.txt` (title line), `uninstall.php`, `includes/Options.php`, `includes/class-bpbcb-live-data.php`, `src/render.php` + `build/render.php`, `src/Components/Backend/Edit.js`, `src/Components/Backend/Settings/General/RaderChartGeneral/RadarChartGeneral.js`, renamed `src/utils/validation/validateThemeFiveCSV.js` and `src/admin/ClipBoard/shortCodeUI/ClipBoardCopy.js`, `b-chart/inc/bchart-options.php`, Codestar `classes/{fields,setup,admin-options,metabox-options,taxonomy-options,nav-menu-options,shortcode-options}.class.php`, `functions/{actions,customize}.php`, 37 files in `fields/*/`. Line endings kept (CRLF). Backup of the plugin before the work (without node_modules): `scratchpad/pcp/bchart/b-chart-backup-before.tar`.
