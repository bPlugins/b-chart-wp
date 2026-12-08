# 08 — Legacy "B-Chart" 1.x module (`b-chart/`)

The pre-block version of the plugin (Codestar-metabox + Chart.js canvas), kept so sites that created charts before the Gutenberg block keep working. Paths relative to the plugin root (`b-chart-free/`).

## 1. Files

| File | Role |
|---|---|
| `b-chart/bchart.php` | Everything: constants, assets, `[bchart]` shortcode, `bchart` CPT, admin tweaks, list column |
| `b-chart/inc/bchart-options.php` | Codestar metabox definition (`_bpbcbchart_`) |
| `vendor/codestar-framework/` (plugin root) | **Shared bPlugins Codestar Framework 2.3.1**, tag `v2.3.1-bpl.2` of the private `bPlugins/bpl-codestar` repo (sibling folder `../bpl-codestar`), synced on 2026-12-07 with `bin/sync.sh ../b-chart --ref=v2.3.1-bpl.2 --exclude=…`. Only the 10 fields bChart uses ship: `button_set, color, dimensions, group, notice, number, select, spinner, switcher, text`. Text domain `csf`, classes/hooks/handles `csf` (unchanged upstream names). Font Awesome Free 7.3.1 local. `CHANGES.md` in the folder lists every change from upstream. **Never edit it here**: fixes go to bpl-codestar, then re-sync. Plugin Check skips `vendor/`. Replaced the old in-plugin copy `b-chart/inc/codestar/` (2.2.1/2.2.4, deleted 2026-12-07; a backup of its last state is not kept in the repo, use git history) |
| `b-chart/public/assets/js/chart.min.js` | **Chart.js v4.6.2** (UMD, global `Chart`). Upgraded from 3.6.0 on 2026-12-05. |
| `b-chart/public/assets/js/chart-config.js` | Front-end initialiser |
| `b-chart/public/assets/css/custom-style.css` | Front: `.bChart_parent_contener` flex centering |
| `b-chart/public/assets/css/admin-style.css` | Admin: shortcode generator box `.bpbc_shortcode_gen`, `.option_title` notice size |
| ~~`b-chart/public/assets/css/readonly.css`~~ | Deleted 2026-12-06 (WP.org review #50): Pro-lock CSS (`.svp-readonly` overlay, `.chart-readonly` disabling buttons 4+). Only 3 buttons exist, so nothing visible changed. |

## 2. When it loads

`b-chart.php` → `new BPBCB_BChart()` → on `plugins_loaded` `bpbcb_load_dependencies()` (`includes/class-bpbcb-Block.php`) requires, last, `BPBCB_DIR_PATH . '/b-chart/bchart.php'` **only if the file exists** (`file_exists`). There is no check for existing `bchart` posts and no setting — if the folder ships, the legacy module is always active (free and pro builds). Deleting the `b-chart/` folder from a build cleanly disables it.

`bchart.php` defines `BPBC_PLUGIN_DIR` (folder URL) and `BPBC_VER = '1.0.1'`, then `require_once dirname( __DIR__ ) . '/vendor/codestar-framework/codestar-framework.php'` (was `inc/codestar/csf-config.php` until 2026-12-07) and, if `class_exists('CSF')`, `inc/bchart-options.php`. The section icon is `bpbcb-no-icon` (the old typo `fas fa-cofig` drew nothing; with Font Awesome 7 it would leave a 1.25em gap, so a non-FA class keeps the title exactly where it was).

**Saving (since the 2026-12-07 switch):** the shared copy unslashes the request and slashes it again for `update_post_meta()`; tested: an unchanged save of all six fixtures (212–222) writes the same bytes as the old copy, and backslashes/quotes/HTML round-trip. Both copies normalise two values on the first save of an old post: `bchart_width.unit` is not posted (single-unit dimensions field) and `animation_type 'Linear'` becomes `'linear'`. That is long-standing behaviour, not a regression.

## 3. Custom post type `bchart`

`bpbc_post_type()` on `init`:

| Arg | Value |
|---|---|
| labels | name/menu "Chart", `all_items` **"Chart - Legacy"**, admin bar "B-Chart" |
| `public` | false; `show_ui` true |
| `show_in_menu` | `edit.php?post_type=bpbcb_chart` (appears as submenu "Chart - Legacy" under the new bChart menu) |
| `supports` | `title` only (classic editor; not `show_in_rest`) |
| `rewrite` | `['slug' => 'b-chart']`, `query_var` true (irrelevant while non-public) |
| `capability_type` | post |

## 4. Metabox fields (`b-chart/inc/bchart-options.php`)

Stored as one serialized array in post meta **`_bpbcbchart_`** (metabox "B Chart Options", `show_restore` true, one section "b-Chart Settings").

| Field id | Type | Default | Shown when |
|---|---|---|---|
| `bchart_width` | dimensions (width only, unit `%`) | `{width:100, unit:%}` | always |
| `chart_type` | button_set `pie / line / bar` (radar, doughnut, polarArea commented out) | `line` | always (class `chart-readonly` removed 2026-12-06) |
| `chart_label_name` | text, comma-separated labels | `January, February, March,` | line/bar/radar |
| `chart_opt_special` | group: `data_label` (text "Red"), `data_list` (group of `data` text, default 5), `data_bg` color, `data_bder_color` color | — | pie/polarArea/doughnut |
| `data_chart_opt` | group: `chart_label` ("T-Shirt"), `chart_datas` (group of `data`, default 2), `data_bg`, `data_bder_color`, `chart_border` spinner (2) | — | line/bar/radar |
| `chart_tension` | spinner | 0 | line/radar |
| `chart_point_style` | select circle/cross/crossRot/dash/line/rect/rectRounded/rectRot/star/triangle | `line` | line/bar/radar |
| `pointer_size` / `pointer_hover_radius` | spinner | 2 / 4 | line/bar/radar |
| `chart_grid_color` / `chart_label_color` | color | `#ddd` / `#555` | always |
| `legend_position` | button_set top/left/bottom/right | `top` | always |
| `legend_color` | color | `#222` | always |
| `legend_pstyle` | switcher | true | always |
| `chart_title_opt` → `chart_title`, `title_color`, `title_font_size` | switcher → text/color/number | true, "Selling Report of Company", `#000`, 16 | title on |
| `chart_subtitle_opt` → `chart_subtitle`, `subtitle_color`, `subtitle_font_size` | switcher → text/color/number | true, "Subtitle", `#333`, 14 | subtitle on |
| `animation_loop` → `animation_type`, `animation_duration`, `animation_tension` | switcher → select (linear, easeIn/Out/InOutQuad, easeInCubic) / number / number | false, `Linear`, 1000, 0 | line/radar (+ loop on) |

## 5. Shortcode `[bchart id="N"]`

`bpbc_shortcode($atts)` (`add_shortcode('bchart', ...)`):
1. `absint(id)`; 0 → `''`.
2. `get_post`; must be type `bchart` and `publish`, else prints "Chart not found or invalid post type." (to everyone). Since 2026-12-06 a password-protected chart returns `''` until the visitor has entered the password (`post_password_required`).
3. Reads `_bpbcbchart_` meta; width = numeric `bchart_width.width` or 100.
4. Outputs `.bChart_parent_contener > .bChart_container#bchart_id_{N} > canvas.bChart[width=400][height=400][data-bchart=json(meta)]` plus inline `<style>#bchart_id_{N}{width:{W}% !important}</style>`. *(Since 2026-12-08 the width is a `style="width: N% !important;"` attribute on `.bChart_container`, no `<style>` block. The output ends with `<span class="bChart_end" hidden></span>`: the old `<style>` was the last child, so block themes' `:last-child { margin-block-end: 0 }` never removed the wrapper's 15px bottom margin; the marker keeps that spacing. Before/after capture of pages 213–223: same layout and page height.)*

Unrelated to the new `[bpbcb_chart id=N]` shortcode (`includes/class-bpbcb-ShortCode.php`).

## 6. Front-end rendering

`bpbc_assets()` on `wp_enqueue_scripts` registers `bpbc-chart` (chart.min.js, footer), `bpbc-chart-config` (dep `bpbc-chart`, footer), `bpbc-custom-style`. Since 2026-12-06 they are enqueued (`bpbc_enqueue_assets()`) only where a `[bchart]` shortcode is used: in `bpbc_assets()` when the singular post's content has the shortcode (so those pages print exactly as before, CSS in the head), and in `bpbc_shortcode()` for shortcodes elsewhere. Before, they loaded on every front-end page. Keep the inline `<style>` after the chart: it is the last element of the output, and removing it lets the theme's last-child rule drop the 15 px bottom margin.

`chart-config.js` runs immediately (footer, no DOMContentLoaded): for each `.bChart` canvas → parse `data-bchart`, remove attribute, `initializeChart(ctx, obj)`:
- Only `bar`, `line`, `pie` accepted.
- labels = `chart_label_name.split(',')`.
- bar/line: `getBarLineDataset()` — one dataset per `data_chart_opt` row (data from `chart_datas[].data`, per-point bg/border colours, `borderWidth`, `tension`, `pointStyle`, `pointRadius`, `pointHoverRadius`).
- pie: `getSpecialDatasets()` — labels from `chart_opt_special[].data_label` (empty filtered), dataset *i* = i-th value of every row's `data_list`.
- Options: responsive, legend (position, colour, `usePointStyle` when `'1'`), title/subtitle (font family Roboto, defaults 40/20 if size empty), tooltip nearest, x/y ticks + grid colours, `y.beginAtZero`; when `animation_loop == '1'`, a looping `tension` animation (`easing: animation_type`, `duration`, `to: animation_tension`).

## 7. Admin tweaks (all in `bchart.php`)

| Function | Hook | Effect |
|---|---|---|
| `bpbc_admin_style()` | `admin_enqueue_scripts` | `admin-style.css` only on `bchart` screens (scoped and `readonly.css` removed 2026-12-06, WP.org review #35/#50) |
| `bpbc_remove_row_actions()` | `post_row_actions` (admin) | removes View + Quick Edit for `bchart` |
| *(removed 2026-12-08)* `bpbc_hide_publishing_actions()` | — | the rule `#misc-publishing-actions, #minor-publishing-actions { display: none; }` is now added by `bpbc_admin_style()` with `wp_add_inline_style( 'bpbc-admin-style', … )` on `bchart` edit/new screens; select-on-focus for the shortcode inputs is a delegated `focusin` listener (`bpbc-admin-script`, inline) instead of `onfocus` attributes. `chart-config.js` is wrapped in an IIFE (no globals). |
| `bpbc_updated_messages()` | `post_updated_messages` | "Chart Item updated" (domain fixed to `b-chart` 2026-12-05) |
| `bpbc_change_publish_button()` | `gettext` | "Publish" → "Save" on `bchart` screens |
| `bpbc_admin_footer()` | `admin_footer_text` | 5-star review request → wp.org `b-chart` |
| `bpbc_shortcode_area()` | `edit_form_after_title` | two read-only inputs: `[bchart id="N"]` and `<?php echo do_shortcode(...) ?>` |
| `bpbc_columns_head_only()` / `bpbc_columns_content_only()` | `manage_bchart_posts_columns` / `..._custom_column` | column key `directors_name` labelled "ShortCode", shows `[bchart  id='N']` (focus selects; no copy button) |
| ~~`bpbc_load_textdomain()`~~ | removed 2026-12-05 | wp.org language packs load `b-chart` on demand |

## 8. Relationship to the new block

- **No migration**: nothing converts `bchart` posts/`_bpbcbchart_` meta to `bpbcb_chart` posts or block attributes. Both systems run side by side; legacy charts stay editable under "Chart - Legacy".
- Different CPT (`bchart` vs `bpbcb_chart`), shortcode (`[bchart]` vs `[bpbcb_chart]`), renderer (Chart.js 3 canvas vs the React/SVG block) and asset handles (`bpbc-*` vs `bpbcb-*`).
- Only shared touch points: same text domain `b-chart`, the menu parent, and `uninstall.php` which also force-deletes `bchart` posts when "delete data on uninstall" is on.

## Gotchas/risks
- **Global front-end cost**: Chart.js (316 KB file — it is pretty-printed, not actually minified) + config + CSS are enqueued on every front-end page even on sites with no legacy charts (`b-chart/bchart.php:15-27`). Should enqueue from the shortcode only.
- *(FIXED 2026-12-06.)* Admin CSS loaded on every admin screen; now only on `bchart` screens.
- Codestar (2026-12-06, Plugin Check): every `OutputNotEscaped` fixed in place, output-neutral. `CSF_Fields::print_field_attributes()` (new) prints the same attributes as `field_attributes()` with each one escaped; pre-built attribute strings (`$placeholder`, `$default_attr`, `$depend`, …) are inlined as escaped ternaries; `field_before()/field_after()`, labels and notice/content HTML go through `wp_kses_post()`; textarea/code_editor/wp_editor values through `esc_textarea()`; typography `print_select()` (new, `create_select()` now buffers it). Save paths keep their real nonce + capability checks and carry justified `phpcs:ignore`s; the backup/chosen AJAX read their payload after the nonce check. Only byte change in the legacy metabox: the empty `<cite>` in the Chart Type description prints `style="color: #0085ba;font-weight: bold"` (kses drops the space). Prefix warnings (CSF classes/functions/hooks) and read-only `$_GET` routing warnings remain: renaming the framework's globals could break other plugins sharing the `CSF` class. Unused option types/fields were **not** removed for the same reason (another plugin may use bChart's copy of `CSF`). `$prefix` in `bchart-options.php` is now `$bpbcb_prefix`.
- Codestar (2026-12-06, WP.org review #15/#18/#26/#53): not upgraded (D3). In-place only: `wp_kses_post()` on section titles, button_set labels, group `button_title`, dimensions icons and shortcode-options button titles; the link field returns early if `_WP_Editors` is not loaded instead of requiring `wp-includes/class-wp-editor.php` (bChart has no link field); the dead `languages/` folder (41 `csf` files) and the plugin header in `csf-config.php` removed. Capability checks were already in place (2026-12-05).
- *(FIXED 2026-12-05: locals + per-chart try/catch.)* `chart-config.js` leaked implicit globals `data`, `dataBackground`, `dataBorder` (`chart-config.js:156-158`) and `labels` (`:186`), plus global function names `initializeChart`, `getBarLineDataset`, `getSpecialDatasets` — collision risk with other scripts; would throw in strict mode.
- *(FIXED 2026-12-05.)* One bad chart stopped all later ones: no try/catch around `JSON.parse`/`new Chart` in the loop (`chart-config.js:3-11`); `chart_label_name.split` throws if the key is missing (`:47`); `Object.values(data_chart_opt)` throws if the group is empty/undefined (`:155`).
- `animation_type` default `'Linear'` (`bchart-options.php:396`) is not a valid option key nor a Chart.js easing name (`linear`) — looping animation with the default value may error or fall back.
- `chart_type` "radar" is referenced in dependencies/JS but not selectable, and JS rejects it (`chart-config.js:43`).
- *(RESOLVED 2026-12-05: function removed.)* `bpbc_load_textdomain` was added to `plugins_loaded` while that hook is already running at the same priority (`bchart.php:12`, loaded from `class-bpbcb-Block.php:26`), so it most likely never fires; its path (`dirname(__FILE__)."/languages"`, absolute) is also wrong for `load_plugin_textdomain` and `b-chart/languages/` doesn't exist.
- `bpbc_change_publish_button` runs `get_post_type()` on every `gettext` call (`bchart.php:192-202`) — measurable overhead on admin and front end.
- *(FIXED 2026-12-05: `instanceof WP_Post` guards.)* `bpbc_remove_row_actions` / `bpbc_hide_publishing_actions` / `bpbc_shortcode_area` dereferenced `global $post` without null checks (`bchart.php:147,163,225`) — PHP warnings if another plugin calls these contexts without a post.
- Unguarded `define()`s and global functions (`bpbc_*`): if the old standalone B-Chart 1.x plugin is active at the same time, fatal "cannot redeclare". `BPBC_PLUGIN_DIR` is actually a URL.
- Codestar is not namespaced: only the first Codestar copy that loads runs (`class_exists( 'CSF_Setup' )`). If another plugin's stock Codestar loads first, bChart's box runs on that copy. *(CDN part FIXED 2026-12-05; old copy replaced by the shared bpl-codestar 2.3.1 build on 2026-12-07, so the 2.2.4/2.2.1 version mismatch is gone.)*
- "Chart not found or invalid post type." is shown to all visitors (`bchart.php:58`), unlike the new shortcode which only shows notices to editors.
- List column key `directors_name` and the double space in `[bchart  id='N']` (`bchart.php:251,259`) are cosmetic leftovers; the value still works as a shortcode.
- `uninstall.php:26` force-deletes legacy `bchart` posts but the Settings page's cleanup list doesn't mention them.
