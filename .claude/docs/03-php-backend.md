# 03 — PHP backend

Every PHP file of the plugin except the Live Data Hub classes (see [06-live-data-hub-import.md](06-live-data-hub-import.md)) and the legacy `b-chart/` folder (see [08-legacy-bchart.md](08-legacy-bchart.md)).

## Constants (defined in `b-chart.php`)

| Constant | Value | Notes |
|---|---|---|
| `BPBCB_VERSION` | `'2.1.0'` (2.0.1 until 2026-12-07), or `time()` on local hosts | Local = `HTTP_HOST` matches `localhost`, `127.0.0.1` or `[::1]` with an optional port. Used as asset `ver` and so busts the cache on every request locally. |
| `BPBCB_DIR_URL` | `plugin_dir_url(__FILE__)` | |
| `BPBCB_DIR_PATH` | `plugin_dir_path(__FILE__)` | Has a trailing slash. `class-bpbcb-Block.php` adds `'/b-chart/bchart.php'`, which gives a harmless double slash. |
| `BPBCB_HAS_PRO` | `plugin_basename(__FILE__) === 'b-chart/b-chart.php'` | True only when the plugin folder is named `b-chart` (the wp.org slug). In the local folder `b-chart-free` it is false. **Defined but never read anywhere** (dead constant). |

## Boot sequence

```
b-chart.php
 ├─ Pro guard (2026-12-06, replaces bc_fs()->set_basename): if 'b-chart-pro/b-chart.php' or 'b-chart/b-chart.php'
 │  (never its own basename) is in active_plugins / network active_sitewide_plugins → load nothing
 └─ else
     ├─ define constants
     └─ require includes/class-bpbcb-Block.php → new BPBCB_BChart()
             └─ plugins_loaded → bpbcb_load_dependencies():
                  b-chart-block.php            (BPBCB_B_Chart: block registration and editor data)
                  includes/AdminMenu.php       (BPBCB_Admin_Menu)
                  includes/class-bpbcb-CPT.php (BPBCB_CPT)
                  includes/class-bpbcb-ShortCode.php (BPBCB_ShortCode)
                  includes/Options.php         (BPBCB_Options)
                  includes/class-bpbcb-woo-data.php   (loaded before live-data, which reads it)
                  includes/class-bpbcb-live-data.php
                  b-chart/bchart.php           (legacy, only if the file exists)
```

Every class file guards with `class_exists` and instantiates itself at the bottom.

### Freemius
The Freemius-lite SDK (`vendor/freemius-lite`, `bc_fs()`, id 28502, `@fs_*` header tags) was removed on 2026-12-06. Since 2026-12-07 no checkout script is bundled either: the dashboard is built with bpl-tools v2.0.0 and buy buttons are `checkout.freemius.com` links in a new tab.

## Files

### `b-chart-block.php` → `BPBCB_B_Chart`
| Hook | Method | What it does |
|---|---|---|
| `init` | `onInit` | `register_block_type( __DIR__ . '/build' )`, so the block is registered from **build/block.json** |
| `enqueue_block_assets` (priority 5) | `pinBlockStyleVersions` | Sets `ver = BPBCB_VERSION` on the style handles `bpbcb-b-chart-editor-style` and `bpbcb-b-chart-style`. Otherwise they would use block.json `"version": "1.0.2"` and stay cached across rebuilds. |
| `enqueue_block_editor_assets` | `enqueueBlockEditorAssets` | (1) Inline script before `wp-data`: `const bpcbpricingurl = "<admin>/edit.php?post_type=bpbcb_chart&page=block-dashboard#/pricing";` (read by `src/utils/data.js` → `pricingUrl`). (2) If `BPBCB_Options` exists: enqueues `wp-util` and adds `window.bpbcbLiveData = {enabled, source, interval, nonce, themeNonce}` after it. `nonce` (`bpbcb_live_data_hub_nonce`) is given only to `manage_options` users. `themeNonce` (`bpbcb_live_theme_nonce`) is given to every editor. Editor only, never on the frontend. |

### `includes/class-bpbcb-Block.php` → `BPBCB_BChart`
Loader only (see the boot sequence). The comment "Load My Pricing Table Pathh" is a copy-paste leftover. It loads the legacy chart plugin.

### `includes/Options.php` → `BPBCB_Options`
- Option name: **`bpbcb_settings`** (one array).
- `getOptions()` (static) uses `wp_parse_args` over these defaults:

| Key | Default | Used by |
|---|---|---|
| `delete_data_on_uninstall` | `false` | dashboard Settings, `uninstall.php` |
| `live_data_hub` | `false` | hub master switch |
| `live_data_source` | `''` | `google_sheets` / `woocommerce` etc. (see doc 06) |
| `live_data_mode` | `'private'` | Google Sheets public or private |
| `live_data_public_sheet` | `''` | public sheet URL |
| `live_data_private_sheet` | `''` | private sheet id or URL |
| `live_data_private_credentials` | `''` | service-account JSON |
| `live_data_woo_reports` | `[]` | chart type → Woo report map |
| `live_data_woo_days` | `30` | Woo look-back window |
| `live_data_woo_target` | `0` | gauge revenue target (0 = off) |
| `live_data_cache_ttl` | `300` | seconds, also exposed to the editor as `interval` |
| `live_data_cache_version` | `1` | bumped by "Refresh now" to invalidate the cache |

- `updateOptions($new)` (static): takes a MySQL `GET_LOCK('<prefix>bpbcb_settings', 5)`, clears the `alloptions`, `notoptions` and `bpbcb_settings` object caches, re-reads, `array_merge`s, `update_option`s, then releases the lock. This prevents two parallel AJAX saves from overwriting each other.
- AJAX (logged-in only, `wp_ajax_`):

| Action | Nonce (field `nonce`) | Capability | Input | Effect |
|---|---|---|---|---|
| `bpbcbSaveUninstallOption` | `bpbcb_uninstall_nonce` | `manage_options` | `enabled` = `'true'`/other | sets `delete_data_on_uninstall` |
| `bpbcb_save_live_data_hub` | `bpbcb_live_data_hub_nonce` | `manage_options` | `enabled` | sets `live_data_hub` |

The other hub AJAX actions live in `class-bpbcb-live-data.php` (doc 06).

### `includes/AdminMenu.php` → `BPBCB_Admin_Menu`
- Submenu **"Help And Demo"** under `edit.php?post_type=bpbcb_chart`: slug `block-dashboard`, capability `manage_options`, position 100.
- It renders `<div id="bpbcbDashboard" data-info='{version, adminUrl, pluginUrl (BPBCB_DIR_URL, since 2026-12-06), deleteDataOnUninstall, uninstallNonce, liveDataHub, liveDataHubNonce}'>`.
- `admin_enqueue_scripts`: when the hook **starts with** `bpbcb_chart_page_block-dashboard`, it enqueues `build/admin/dashboard.css` and `build/admin/dashboard.js` (deps react, react-dom, wp-components, wp-util, wp-i18n).

### Deal page — removed 2026-12-06
`includes/admin/Deal.php` (`BPBCB\Admin\Deal`, submenu `block-dashboard-deal`) was deleted with its require in `class-bpbcb-Block.php`, the `#bpbcbDeal` mount and `dealPageInfo`. bChart never had a promo banner.

### `includes/class-bpbcb-CPT.php` → `BPBCB_CPT`
- CPT **`bpbcb_chart`**: `public => true` but `publicly_queryable => false`, no archive, `show_in_rest`, `template => [["bpbcb/b-chart"]]` (a new chart post starts with one chart block; `template_lock` removed 2026-12-06, WP.org review #48, so other blocks can be added; the shortcode still renders only the first chart block), menu icon `dashicons-chart-line`, menu label "Chart".
- List columns: inserts **ShortCode** before Date. The cell is a readonly input `[bpbcb_chart id=N]` with `onclick="copyBPbcAdminShortcode('N')"` (the function comes from `build/admin-post.js`) and a tooltip. Unpublished posts get the class `bPbcAdminShortcode--unpublished` and the hint "Publish to make this shortcode work."
- `admin_head`: on `bpbcb_chart` screens, inline CSS hides every "View" or "Preview" link (row actions, editor header, snackbar links, the submenu item after the CPT link).

### `includes/class-bpbcb-ShortCode.php` → `BPBCB_ShortCode`
- Shortcode **`[bpbcb_chart id="N"]`**: `absint` the id, `get_post`, check the post type, then render the first `bpbcb/b-chart` block in `post_content` with `render_block()`. That runs `render.php`, so live data applies too.
- Drafts render for users with `edit_post`. Visitors see published charts only.
- Password-protected chart posts (2026-12-06, WP.org review #36): if `post_password_required($post)` and the user cannot `edit_post`, the shortcode returns the notice "This chart is password protected." (shown only to `edit_posts` users like the other notices; visitors get an empty string).
- Errors (no id, wrong id, unpublished, no block) are shown as `<p class="bpbcbShortcodeNotice">` **only to users who can `edit_posts`**. Visitors get an empty string.
- `admin_enqueue_scripts` on `edit.php` or `post.php` **only when the screen's post type is `bpbcb_chart`** (scoped 2026-12-06, WP.org review #35): `build/admin-post.css` and `build/admin-post.js` plus script translations.

### `src/render.php` (copied to `build/render.php` by `--webpack-copy-php`)
1. `$id = wp_unique_id('BpbcbBChart-')`.
2. If `BPBCB_Live_Data` exists: `$live = BPBCB_Live_Data::bpbcb_live_attributes($attributes['themeStyle'] ?? 'themeOne')`. If it is an array, `gaugeChartOptions` is **merged** (live sets value and scale, the block keeps size, type and title) and every other key **replaces** the attribute. Saved attributes in the DB are never changed.
3. `b-chart-block.php` adds an inline script before the editor and view scripts: `window.bpbcbBuildUrl = "<plugin>/build/"` (2026-12-06). `src/utils/localFonts.js` uses it to build the URLs of the bundled Manrope files.
4. Prints `<div {get_block_wrapper_attributes()} id='…' data-attributes='{json}'></div>`. `view.js` hydrates it.

### `uninstall.php`
Runs only when `bpbcb_settings['delete_data_on_uninstall']` is truthy. It then:
- force-deletes every post of type `bpbcb_chart` **and the legacy `bchart`**
- deletes the postmeta `bpbcb_chart_views_count` (`delete_metadata('post', 0, key, '', true)` since 2026-12-06; was a direct `$wpdb->delete`)
- `delete_option('bpbcb_settings')`

The post-ID lookup stays a direct `$wpdb` query (every status, also unregistered ones) with a justified `phpcs:ignore`. Globals are prefixed (`$bpbcb_is_delete_data`).

It does **not** delete Live Data transients (doc 06 lists their keys) or legacy Codestar options.

## Naming conventions
- PHP classes: `BPBCB_*` (global). (The `BPBCB\Admin` namespace was used only by the removed Deal class.) Methods are mixed `bpbcb_snake` and camelCase.
- Option `bpbcb_settings`. Nonces `bpbcb_*_nonce`. AJAX actions mix `bpbcbCamel` and `bpbcb_snake`.
- Text domain `b-chart`, `languages/` folder. JS translations use `wp_set_script_translations` only for `bpbcb-admin-post`.
