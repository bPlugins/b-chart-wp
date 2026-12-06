# 08 — Legacy "B-Chart" 1.x module (`b-chart/`)

The pre-block version of the plugin (Codestar-metabox + Chart.js canvas), kept so sites that created charts before the Gutenberg block keep working. Paths relative to the plugin root (`b-chart-free/`).

## 1. Files

| File | Role |
|---|---|
| `b-chart/bchart.php` | Everything: constants, assets, `[bchart]` shortcode, `bchart` CPT, admin tweaks, list column |
| `b-chart/inc/bchart-options.php` | Codestar metabox definition (`_bpbcbchart_`) |
| `b-chart/inc/codestar/` | Vendored **Codestar Framework** (header 2.2.4, `CSF::$version = '2.2.1'`), class prefix `CSF`/`CSF_*`, text domain renamed `csf` → `b-chart` on 2026-12-05 (classes/hooks/handles still `csf`). Vendor assets (Font Awesome 5.15.1, CodeMirror 5.58.2, Leaflet 1.7.1, webfontloader 1.6.28) are local in `assets/vendor/` since 2026-12-05. Only `CSF::createMetabox` / `CSF::createSection` (metabox module) and field types `dimensions, button_set, text, group, color, spinner, select, number, switcher, notice` are used |
| `b-chart/public/assets/js/chart.min.js` | **Chart.js v4.6.2** (UMD, global `Chart`). Upgraded from 3.6.0 on 2026-12-05. |
| `b-chart/public/assets/js/chart-config.js` | Front-end initialiser |
| `b-chart/public/assets/css/custom-style.css` | Front: `.bChart_parent_contener` flex centering |
| `b-chart/public/assets/css/admin-style.css` | Admin: shortcode generator box `.bpbc_shortcode_gen`, `.option_title` notice size |
| `b-chart/public/assets/css/readonly.css` | Admin: `.svp-readonly` "Pro only" blur overlay (unused selector, copied from another plugin), `.chart-readonly` disables chart-type buttons 4+ |

## 2. When it loads

`b-chart.php` → `new BPBCB_BChart()` → on `plugins_loaded` `bpbcb_load_dependencies()` (`includes/class-bpbcb-Block.php`) requires, last, `BPBCB_DIR_PATH . '/b-chart/bchart.php'` **only if the file exists** (`file_exists`). There is no check for existing `bchart` posts and no setting — if the folder ships, the legacy module is always active (free and pro builds). Deleting the `b-chart/` folder from a build cleanly disables it.

`bchart.php` defines `BPBC_PLUGIN_DIR` (folder URL) and `BPBC_VER = '1.0.1'`, then `require_once 'inc/codestar/csf-config.php'` and, if `class_exists('CSF')`, `inc/bchart-options.php`.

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
| `chart_type` | button_set `pie / line / bar` (radar, doughnut, polarArea commented out) | `line` | always (class `chart-readonly`) |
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
2. `get_post`; must be type `bchart` and `publish`, else prints "Chart not found or invalid post type." (to everyone).
3. Reads `_bpbcbchart_` meta; width = numeric `bchart_width.width` or 100.
4. Outputs `.bChart_parent_contener > .bChart_container#bchart_id_{N} > canvas.bChart[width=400][height=400][data-bchart=json(meta)]` plus inline `<style>#bchart_id_{N}{width:{W}% !important}</style>`.

Unrelated to the new `[bpbcb_chart id=N]` shortcode (`includes/class-bpbcb-ShortCode.php`).

## 6. Front-end rendering

`bpbc_assets()` on `wp_enqueue_scripts` enqueues **on every front-end page**: `bpbc-chart` (chart.min.js, footer), `bpbc-chart-config` (dep `bpbc-chart`, footer), `bpbc-custom-style`.

`chart-config.js` runs immediately (footer, no DOMContentLoaded): for each `.bChart` canvas → parse `data-bchart`, remove attribute, `initializeChart(ctx, obj)`:
- Only `bar`, `line`, `pie` accepted.
- labels = `chart_label_name.split(',')`.
- bar/line: `getBarLineDataset()` — one dataset per `data_chart_opt` row (data from `chart_datas[].data`, per-point bg/border colours, `borderWidth`, `tension`, `pointStyle`, `pointRadius`, `pointHoverRadius`).
- pie: `getSpecialDatasets()` — labels from `chart_opt_special[].data_label` (empty filtered), dataset *i* = i-th value of every row's `data_list`.
- Options: responsive, legend (position, colour, `usePointStyle` when `'1'`), title/subtitle (font family Roboto, defaults 40/20 if size empty), tooltip nearest, x/y ticks + grid colours, `y.beginAtZero`; when `animation_loop == '1'`, a looping `tension` animation (`easing: animation_type`, `duration`, `to: animation_tension`).

## 7. Admin tweaks (all in `bchart.php`)

| Function | Hook | Effect |
|---|---|---|
| `bpbc_admin_style()` | `admin_enqueue_scripts` | `admin-style.css` + `readonly.css` on **all** admin pages |
| `bpbc_remove_row_actions()` | `post_row_actions` (admin) | removes View + Quick Edit for `bchart` |
| `bpbc_hide_publishing_actions()` | `admin_head-post(-new).php` | hides misc/minor publishing actions |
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
- Admin CSS loads on every admin screen (`bchart.php:30-37`); selectors are scoped, but it's an extra 2 requests everywhere.
- *(FIXED 2026-12-05: locals + per-chart try/catch.)* `chart-config.js` leaked implicit globals `data`, `dataBackground`, `dataBorder` (`chart-config.js:156-158`) and `labels` (`:186`), plus global function names `initializeChart`, `getBarLineDataset`, `getSpecialDatasets` — collision risk with other scripts; would throw in strict mode.
- *(FIXED 2026-12-05.)* One bad chart stopped all later ones: no try/catch around `JSON.parse`/`new Chart` in the loop (`chart-config.js:3-11`); `chart_label_name.split` throws if the key is missing (`:47`); `Object.values(data_chart_opt)` throws if the group is empty/undefined (`:155`).
- `animation_type` default `'Linear'` (`bchart-options.php:396`) is not a valid option key nor a Chart.js easing name (`linear`) — looping animation with the default value may error or fall back.
- `chart_type` "radar" is referenced in dependencies/JS but not selectable, and JS rejects it (`chart-config.js:43`).
- *(RESOLVED 2026-12-05: function removed.)* `bpbc_load_textdomain` was added to `plugins_loaded` while that hook is already running at the same priority (`bchart.php:12`, loaded from `class-bpbcb-Block.php:26`), so it most likely never fires; its path (`dirname(__FILE__)."/languages"`, absolute) is also wrong for `load_plugin_textdomain` and `b-chart/languages/` doesn't exist.
- `bpbc_change_publish_button` runs `get_post_type()` on every `gettext` call (`bchart.php:192-202`) — measurable overhead on admin and front end.
- *(FIXED 2026-12-05: `instanceof WP_Post` guards.)* `bpbc_remove_row_actions` / `bpbc_hide_publishing_actions` / `bpbc_shortcode_area` dereferenced `global $post` without null checks (`bchart.php:147,163,225`) — PHP warnings if another plugin calls these contexts without a post.
- Unguarded `define()`s and global functions (`bpbc_*`): if the old standalone B-Chart 1.x plugin is active at the same time, fatal "cannot redeclare". `BPBC_PLUGIN_DIR` is actually a URL.
- Codestar is not namespaced: `class_exists('CSF')` guard means another plugin's (possibly different-version) CSF may load instead. *(CDN part FIXED 2026-12-05: all CSF vendor assets are local.)* CSF loaded Font Awesome from **jsDelivr CDN** on its screens (`inc/codestar/classes/setup.class.php:507-510`) — external request / wp.org guideline concern. Version header (2.2.4) and `$version` (2.2.1) disagree.
- "Chart not found or invalid post type." is shown to all visitors (`bchart.php:58`), unlike the new shortcode which only shows notices to editors.
- List column key `directors_name` and the double space in `[bchart  id='N']` (`bchart.php:251,259`) are cosmetic leftovers; the value still works as a shortcode.
- `uninstall.php:26` force-deletes legacy `bchart` posts but the Settings page's cleanup list doesn't mention them.
