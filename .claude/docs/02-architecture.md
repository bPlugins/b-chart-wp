# 02 — Architecture

## Folder tree (only what matters)
```
b-chart-free/
├─ b-chart.php                 main file: Pro guard, constants, loads includes/class-bpbcb-Block.php
├─ b-chart-block.php           BPBCB_B_Chart: register_block_type(build), editor globals (pricing URL, bpbcbLiveData)
├─ uninstall.php               opt-in data deletion
├─ includes/
│  ├─ class-bpbcb-Block.php    loader (plugins_loaded)
│  ├─ AdminMenu.php            "Help And Demo" page (#bpbcbDashboard) + dashboard assets
│  ├─ class-bpbcb-CPT.php      CPT bpbcb_chart + ShortCode column
│  ├─ class-bpbcb-ShortCode.php [bpbcb_chart id] + admin-post assets
│  ├─ Options.php              bpbcb_settings option + 2 AJAX actions
│  ├─ class-bpbcb-woo-data.php WooCommerce reports for the hub
│  └─ class-bpbcb-live-data.php Live Data Hub (Google Sheets, cache, AJAX)
├─ b-chart/                    LEGACY 1.x Chart.js plugin (CPT bchart, Codestar metabox) → doc 08
├─ src/                        React/SCSS source → build/
│  ├─ block.json, index.js (editor entry), view.js (frontend entry), render.php
│  ├─ Components/
│  │  ├─ Backend/Edit.js, Settings/{Settings, General/**, Style/**, BlockPreview}
│  │  ├─ Common/{Style.js (scoped CSS), theme/** (9 renderers), LiveDataLock, FileUploadUtility}
│  │  ├─ Frontend/Theme.js     frontend dispatcher
│  │  └─ Panelitems/           repeater item fields
│  ├─ utils/                   options, style (allStyles presets), functions (updateStyle), validation/*, download/*, device helpers
│  └─ admin/                   dashboard app (App, Layout, Resources), utils/data.js, shortcode/post.js, ClipBoard/
├─ build/                      COMMITTED compiled output, which WordPress loads
├─ languages/                  b-chart.pot only (en_US po/mo/json removed 2026-12-08; regenerate the .pot with wp i18n make-pot)
└─ .claude/                    this knowledge base
```
External: **`../bpl-tools/`** (sibling plugin folder) is imported by relative path for editor controls and the admin pages.

## Request flows

### Editor
1. `init` registers the block from `build/block.json` (editorScript `index.js` + `wp-util`).
2. `enqueue_block_editor_assets` adds `bpbcbPricingUrl` (renamed from `bpcbpricingurl` 2026-12-08) and `window.bpbcbLiveData`.
3. `src/index.js` → `registerBlockType` with `edit: Edit`, `save: () => null` (dynamic block).
4. `Edit.js`: `<Settings>` (InspectorControls + toolbar switcher) + `<Style attributes id="block-{clientId}">` + `<Theme attributes={viewAttributes}>`. `viewAttributes` = attributes + live values fetched with AJAX `bpbcb_get_live_theme_data` (display only, never saved). In a `bpbcb_chart` post it also shows the `ClipBoard` shortcode copy.
5. Changing the chart type calls `updateStyle()`, which **resets** `options`, `styles` and that type's data to presets from `utils/style.js`.

### Frontend
1. `render.php`: `wp_unique_id('BpbcbBChart-')`, merges `BPBCB_Live_Data::bpbcb_live_attributes(themeStyle)` (cached transient), prints an empty `<div class="wp-block-bpbcb-b-chart" id data-attributes='json'>`.
2. `view.js` on `DOMContentLoaded` (or at once if the DOM is already parsed; per-block try/catch since 2026-12-05): for each `.wp-block-bpbcb-b-chart` it runs `JSON.parse` and then `createRoot().render(<Style id/> + <div class="bp-bchart-block"><Theme/></div>)`, then removes `data-attributes`.
3. `Frontend/Theme.js` maps themeStyle to a renderer (unknown values fall back to Bar). The editor uses `Common/theme/Theme.js` (a switch; unknown values show "Select a theme").

### Shortcode
`[bpbcb_chart id]` → `parse_blocks` on the CPT post → `render_block` of the first `bpbcb/b-chart`. This is the same path as above, live data included.

### Admin
`build/admin/dashboard.js` mounts `#bpbcbDashboard` (HashRouter app). AJAX goes through `wp.ajax` (bpl-tools `useWPAjax`) to `BPBCB_Options` / `BPBCB_Live_Data`.

## Sources of truth / keep in sync
| Thing | Must match in |
|---|---|
| Chart type list | `src/utils/options.js` themeOptions, `utils/style.js` allStyles, `Common/theme/Theme.js`, `Frontend/Theme.js`, General.js and Style.js dispatchers, `BPBCB_Live_Data::bpbcb_theme_labels()` (sheet tab names), Woo report map |
| Attribute defaults | `src/block.json` **and** `utils/style.js` presets (applied on type switch) |
| Live data shape per type | `bpbcb_attributes_from_rows()` / woo reports ↔ what the renderers read |
| CSV/JSON formats | `utils/validation/*`, panel-specific validators, sample download in `DownloadButton.js` |
| Version | `b-chart.php` header + `BPBCB_VERSION` + `readme.txt` Stable tag |
| Dashboard asset screen check | `AdminMenu.php` prefix `bpbcb_chart_page_block-dashboard` (kept as a prefix match; the Deal slug that relied on it is gone) |

## Design rules seen in the code
- Saved attributes are never touched by live data. Merging happens only at render time (PHP) and in the editor view.
- CSS is generated at runtime per block id (`Style.js`), plus static `style.scss` / `editor.scss`.
- Device breakpoints are inconsistent: 1024/640 in CSS and most helpers, 768/480 in `barchatFunction.js`.
