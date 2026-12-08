# 07 — Admin dashboard ("Help And Demo"), shortcode copy UI

All paths relative to the plugin root (`b-chart-free/`). Shared UI comes from the sibling
plugin folder `../bpl-tools` (imported by relative path, bundled into our build — not a runtime dependency).

## 1. Build entries & where they load

| Bundle (webpack entry, `webpack.config.js`) | Source | Enqueued by | Screens |
|---|---|---|---|
| `build/admin/dashboard.{js,css}` (`admin/dashboard`) | `src/admin/dashboard.js` + `dashboard.scss` | `BPBCB_Admin_Menu::bpbcb_admin_EnqueueScripts()` (`includes/AdminMenu.php`) | hook suffix starting with `bpbcb_chart_page_block-dashboard` → matches **both** `block-dashboard` and `block-dashboard-deal`. Deps: `react`, `react-dom`, `wp-components`, `wp-util`, `wp-i18n` |
| `build/admin-post.{js,css}` (`admin-post`) | `src/admin/shortcode/post.js` + `post.scss` | `BPBCB_ShortCode::bpbcb_adminEnqueueScripts()` (`includes/class-bpbcb-ShortCode.php`) | `edit.php` and `post.php` of the `bpbcb_chart` post type only (scoped 2026-12-06). Deps: `wp-i18n`. `wp_set_script_translations(..., 'b-chart')` |
| `build/index.js` (block) | `src/admin/ClipBoard/shortCodeUI/ClipBoardCopy.js` imported by `src/Components/Backend/Edit.js` | block registration | Block editor, only when editing a `bpbcb_chart` post |

## 2. Mounting (`src/admin/dashboard.js`)

One bundle serves two pages. `mount(id, render)`:
1. `document.getElementById(id)`; returns silently if absent.
2. `JSON.parse(el.dataset.info)` in try/catch (`console.warn('bChart: Invalid data JSON')` on failure → `{}`).
3. `createRoot(el).render(...)`, then removes `data-info`.

| Container | PHP renderer | React root | Props builder |
|---|---|---|---|
| `#bpbcbDashboard` | `BPBCB_Admin_Menu::renderDashboardPage()` | `Components/App.js` | `dashboardInfo(info)` (`utils/data.js`) |

Mounted on `DOMContentLoaded`.

### `#bpbcbDashboard` data-info (PHP → JS)

| Key | Source | Used by |
|---|---|---|
| `version` | `BPBCB_VERSION` (`'2.1.0'`) | Header, Settings status strip |
| `adminUrl` | `admin_url()` | `welcomeInfo()` links |
| `deleteDataOnUninstall` | `BPBCB_Options::getOptions()['delete_data_on_uninstall']` | Settings |
| `uninstallNonce` | `wp_create_nonce('bpbcb_uninstall_nonce')` | Settings AJAX |
| `liveDataHub` | `(bool) getOptions()['live_data_hub']` | Resources |
| `liveDataHubNonce` | `wp_create_nonce('bpbcb_live_data_hub_nonce')` | Resources AJAX |

Submenu: `add_submenu_page('edit.php?post_type=bpbcb_chart', 'Help And Demo', ..., 'manage_options', 'block-dashboard', ..., 100)`. (The Freemius `first-path` redirect after activation went away with the SDK on 2026-12-06.)

## 3. Dashboard routes (`src/admin/Components/App.js`, `Layout.js`)

`HashRouter` (URLs like `...&page=block-dashboard#/pricing`). `Layout` wraps all routes: `bpl-tools/Admin/Header` with a nav (`.bPlDashboardNav`, active class when `location.pathname === href`) + `<Outlet/>` in `.bPlDashboardMain`.

| Hash route | Component | Extra props | In nav? |
|---|---|---|---|
| `/` (index), `/welcome` | `bpl-tools/Admin/Welcome` | `welcomeInfo(adminUrl)` | Welcome |
| `/demos` | `bpl-tools/Admin/Demos` | `demoInfo` | Demos |
| `/pricing` | `bpl-tools/Admin/Pricing` | `pricingInfo(pluginUrl)`, `options={}` | Pricing |
| `/feature-comparison` | `bpl-tools/Admin/FeatureCompare` | `plans={['free','pro']}` | Feature Comparison |
| `/resources` | `Components/Resources.js` (local) | `liveDataHub`, `liveDataHubNonce` | Resources |
| `/settings` | `bpl-tools/Admin/Settings` | `ajaxAction="bpbcbSaveUninstallOption"`, `cleanupItems={uninstallCleanupItems}` | Settings |
| `/our-plugins` | `bpl-tools/Admin/OurPlugins` | — | No (reached via Header "Our Plugins" button, `displayOurPlugins: true`) |
| `*` | `<Navigate to="/welcome" replace/>` | — | — |

All routes receive the full `dashboardInfo` props spread.

### bpl-tools imports used

| Import path (from file) | Used in |
|---|---|
| `../../../../bpl-tools/Admin/{Welcome,Demos,Pricing,FeatureCompare,Settings,OurPlugins}` | `Components/App.js` |
| `../../../../bpl-tools/Admin/Header` | `Components/Layout.js` |
| `../../../../bpl-tools/hooks/useWPAjax` | `Components/Resources.js` (also used internally by Settings) |
| `@import "../../../bpl-tools/Admin/style"` | `dashboard.scss` |

`useWPAjax(action, params, set)` = thin wrapper over `wp.ajax.post(action, {...params, ...payload})` returning `{data, saveData, refetch, isLoading, isError, error}`; when `set` is true it fires once on mount. Needs `wp-util` (it returns `undefined` and logs if `wp.ajax` is missing → destructuring would crash).

## 4. Static data (`src/admin/utils/data.js`)

| Export | Content |
|---|---|
| `dashboardInfo(info)` | slug `b-chart`, name/displayName/description, `media` (since 2026-12-06 bundled: `logo` = `${pluginUrl}assets/images/logo.png`, `thumbnail` = `…/b-chart.png`, `proThumbnail` = `…/b-chart-pro.png` (used by bpl-tools Welcome › ProAds), the same bytes browsers got from ps.w.org / bplugins.com; remote `banner` dropped), `pages.org`, `pages.pricing`, `freemius` {product_id `28502`, plan_id `46960`, public_key}, `changelogs` (2.0.1 → 1.0.0), `proFeatures` (7 bullets), `startButton` → `wp-admin/post-new.php?post_type=bpbcb_chart`, `displayOurPlugins: true`, plus the passed PHP keys |
| `uninstallCleanupItems` | 3 strings shown on Settings (since 2026-12-08 they match `uninstall.php`): charts (`bpbcb_chart` and legacy `bchart` posts), the `bpbcb_settings` option, the Live Data Hub transients |
| `welcomeInfo(adminUrl)` | keyword chips (8 chart types) + Getting Started tabs: Gutenberg, Shortcode, Elementor, PHP (4 steps each, HTML in `body`) |
| `demoInfo` | "See All Demos" link + demo tree (since 2026-12-07 new-tab links to `bblockswp.com/demo/...`, no iframe; built with bpl-tools v2.0.0): Bar (4), Pie, Line (2), Scatter, Radar, Gauge (4), Funnel (2), Heatmap, Candlestick (7) |
| `pricingInfo(pluginUrl)` | (a function since 2026-12-06; `logo` is the bundled `assets/images/logo.png`) Freemius plugin/plan IDs, licenses `[1, 3, null]` (null = unlimited), featured `3` |

Strings in `dashboardInfo`/`welcomeInfo`/`demoInfo` are **not** wrapped in `__()`; only `Resources.js` is translatable (`utils/data.js` no longer imports `@wordpress/i18n`).

## 5. Settings — delete data on uninstall

Flow:
1. PHP prints `deleteDataOnUninstall` + `uninstallNonce` (`includes/AdminMenu.php`).
2. `bpl-tools/Admin/Settings` toggle: turning **on** opens a confirm dialog requiring the user to type `DELETE`; turning off is immediate. Calls `useWPAjax('bpbcbSaveUninstallOption', {nonce})` with `{enabled: 'true'|'false'}`.
3. `BPBCB_Options::saveUninstallOption()` (`includes/Options.php`): `check_ajax_referer('bpbcb_uninstall_nonce','nonce')`, `current_user_can('manage_options')`, `enabled = ($_POST['enabled'] === 'true')`, `updateOptions(['delete_data_on_uninstall' => bool])` (merges into `bpbcb_settings` under a MySQL `GET_LOCK`), responds `{enabled, message}`.
4. Settings shows `data.message` for 4 s; on error "Failed to save setting."
5. `uninstall.php` (on plugin Delete): if `bpbcb_settings['delete_data_on_uninstall']` truthy → `wp_delete_post(..., true)` for all posts of type `bpbcb_chart` **and legacy `bchart`**, deletes meta `bpbcb_chart_views_count`, `delete_option('bpbcb_settings')`.

## 6. Resources page (Live Data Hub) — summary

`src/admin/Components/Resources.js` (~1000 lines, inline styles; toggle styles in `dashboard.scss` `.bpbcbLiveDataHub`). Master on/off switch (`bpbcb_save_live_data_hub` → `BPBCB_Options::saveLiveDataHub()`, optimistic with rollback to last server-confirmed value), source picker (Google Sheets with Private/Public tabs, or WooCommerce), status badge (connected / empty / disconnected / checking), a "Setup Guidelines" modal (Esc closes) with per-source docs, the demo sheet link and the required header row per chart type. Other AJAX actions: `bpbcb_get_live_data_source` (on mount), `bpbcb_save_live_data_source`, `bpbcb_save_live_data_selection`, `bpbcb_save_live_data_woo`, `bpbcb_fetch_live_data` — all with `liveDataHubNonce`, handled in `includes/class-bpbcb-live-data.php`. **Full detail: `docs/06-live-data-hub-import.md`.**

## 7. Deal (Black Friday) page
Removed on 2026-12-06 (PHP class, submenu, mount, `dealPageInfo`, bpl-tools DealPage no longer bundled).

## 8. Shortcode copy UI

### CPT list table (`edit.php?post_type=bpbcb_chart`)
- Column added by `BPBCB_CPT::bpbcb_b_chartBlockManageColumns()` (`manage_bpbcb_chart_posts_columns`, inserts `shortcode` before `date`).
- Cell by `bpbcb_b_chartBlockManageCustomColumns()`: `<div class="bPbcAdminShortcode[ bPbcAdminShortcode--unpublished]" id="bPbcAdminShortcode-{ID}"><input readonly value="[bpbcb_chart id={ID}]" (was) onclick="copyBPbcAdminShortcode('{ID}')"><span class="tooltip">Copy To Clipboard</span></div>`; non-published posts also get `<span class="bPbcAdminShortcodeHint">Publish to make this shortcode work.</span>`. Since 2026-12-08 the input has `data-bpbcb-copy="{ID}"` instead of an inline onclick.
- `src/admin/shortcode/post.js` defines global `window.copyBPbcAdminShortcode(id)`: selects the input (`setSelectionRange(0, 30)`), `document.execCommand('copy')`, sets tooltip to `wp.i18n.__('Copied Successfully!')`, restores after 1.5 s.
- `post.scss`: blue pill (`#146ef5`), hover tooltip above; `--unpublished` greys the pill (`#8c8f94`).

### Block editor (`src/admin/ClipBoard/shortCodeUI/ClipBoardCopy.js` + `ClipBoard.scss`; the JS was `ClipBoard.js` until 2026-12-06)
- Rendered by `src/Components/Backend/Edit.js` only when `wp.blockEditor` exists and current post type is `bpbcb_chart`; shortcode `[bpbcb_chart id={currentPostId}]`.
- Copy: hidden `<textarea>` + `execCommand('copy')`, fallback `navigator.clipboard.writeText`; feedback swaps the copy icon for ✓ and tooltip text for 1.5 s (`.copied`). Class prefix `bpbcbFrontShortCode*`; SCSS supports an `.is-stacked` modifier (not set by the component).

## 9. Styles (`src/admin/dashboard.scss`)
- `:root` brand variables `--bpl-dashboard-*` (primary `#0B81EE`, secondary `#8C74FD`), then imports `bpl-tools/Admin/style`.
- Fonts (2026-12-06, WP.org review #4): `bpl-tools/Admin/style.scss` `@import`s Lato 700/900 + Roboto 100-900 from Google. `webpack.config.js` splices `tools/strip-google-fonts-loader.js` after sass-loader to drop that `@import`, and `src/admin/dashboard.js` imports `src/admin/fonts.scss` (the same Google @font-face rules, pointing at the 13 woff2 files in `src/admin/fonts/`, built to `build/fonts/`). The dashboard makes no Google request and the text renders the same.
- `#bpbcbDashboard` overrides (box bg, container 1500 px, demo modal radii, banner).
- `.bPlDashboardSettings` + `.settingsWarning/.settingsControl/.toggleControl/.settingsNotice` (legacy settings layout; current bpl-tools Settings uses its own `style.scss`).
- `.bpbcbLiveDataHub` toggle switch styles for Resources.

## Gotchas/risks
- *(Fixed 2026-12-05: now enqueued with `wp-i18n`.)* **`admin-post.js` declared no dependencies** but calls `wp.i18n.__` (`src/admin/shortcode/post.js:9,11`; enqueue at `includes/class-bpbcb-ShortCode.php:56`). If `wp-i18n` is not otherwise loaded, copy throws after copying (tooltip never updates). Should depend on `wp-i18n`.
- *(Fixed 2026-12-06, WP.org review #35.)* `admin-post` bundle loaded on every post type's `edit.php`/`post.php`; now only on `bpbcb_chart` screens.
- `setSelectionRange(0, 30)` (`post.js:7`) silently truncates if the shortcode ever exceeds 30 chars; `document.execCommand('copy')` is deprecated (both copy UIs).
- Enqueue relies on a **prefix match** of the hook suffix (`AdminMenu.php:38`); a new submenu that needs the bundle must start with `block-dashboard`.
- *(FIXED 2026-12-08)* `uninstallCleanupItems` now lists exactly what `uninstall.php` deletes.
- Live Data Hub credentials (service-account JSON) are stored in `bpbcb_settings` and removed only via `delete_option` on opt-in uninstall.
- Most dashboard copy (`dashboardInfo`, `welcomeInfo`, `demoInfo`, ClipBoard tooltip strings) is not translatable.
- `/our-plugins` route has no nav entry; index route `/` shows Welcome but no nav item gets the `active` class (`Layout.js:24` compares exact pathname).
- `useWPAjax` returns `undefined` when `wp.ajax` is missing; Resources/Settings destructure it → hard crash if `wp-util` is ever dropped from the enqueue deps.
- *(FIXED 2026-12-08)* `BPBCB_VERSION` is the fixed `'2.1.0'` everywhere.
- Changelog lives in two places (`utils/data.js` `changelogs` and `readme.txt`) — update both.

## Pricing and Feature Comparison data (since 2026-12-08, WP.org review PRV-1)

- bpl-tools `Admin/Pricing` and `Admin/FeatureCompare` fetch `https://api.bplugins.com/wp-json/bpl/v1/products/<id>` in the browser. bChart's build replaces that fetch with the bundled `src/admin/utils/product-28502.json` (id, slug, title, plans: the only fields the components read), through `tools/static-product-data-loader.js` (webpack `enforce: 'pre'` rule). No request leaves the dashboard; the pages render the same text and prices.
- **When prices or plans change**, update `product-28502.json` (copy `id`, `slug`, `title`, `plans` from the API response) and rebuild. The build warns if bpl-tools changes and the fetch is no longer found.
- The dashboard script is enqueued with the dependencies from `build/admin/dashboard.asset.php` plus `wp-components`, `wp-util`, and gets `wp_set_script_translations()`.
