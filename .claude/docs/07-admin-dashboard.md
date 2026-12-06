# 07 — Admin dashboard ("Help And Demo"), Deal page, shortcode copy UI

All paths relative to the plugin root (`b-chart-free/`). Shared UI comes from the sibling
plugin folder `../bpl-tools` (imported by relative path, bundled into our build — not a runtime dependency).

## 1. Build entries & where they load

| Bundle (webpack entry, `webpack.config.js`) | Source | Enqueued by | Screens |
|---|---|---|---|
| `build/admin/dashboard.{js,css}` (`admin/dashboard`) | `src/admin/dashboard.js` + `dashboard.scss` | `BPBCB_Admin_Menu::bpbcb_admin_EnqueueScripts()` (`includes/AdminMenu.php`) | hook suffix starting with `bpbcb_chart_page_block-dashboard` → matches **both** `block-dashboard` and `block-dashboard-deal`. Deps: `react`, `react-dom`, `wp-components`, `wp-util`, `wp-i18n` |
| `build/admin-post.{js,css}` (`admin-post`) | `src/admin/shortcode/post.js` + `post.scss` | `BPBCB_ShortCode::bpbcb_adminEnqueueScripts()` (`includes/class-bpbcb-ShortCode.php`) | `edit.php` and `post.php` for **every** post type. Deps: none. `wp_set_script_translations(..., 'b-chart')` |
| `build/index.js` (block) | `src/admin/ClipBoard/shortCodeUI/ClipBoard.js` imported by `src/Components/Backend/Edit.js` | block registration | Block editor, only when editing a `bpbcb_chart` post |

## 2. Mounting (`src/admin/dashboard.js`)

One bundle serves two pages. `mount(id, render)`:
1. `document.getElementById(id)`; returns silently if absent (Freemius opt-in/licence screens replace the container).
2. `JSON.parse(el.dataset.info)` in try/catch (`console.warn('bChart: Invalid data JSON')` on failure → `{}`).
3. `createRoot(el).render(...)`, then removes `data-info`.

| Container | PHP renderer | React root | Props builder |
|---|---|---|---|
| `#bpbcbDashboard` | `BPBCB_Admin_Menu::renderDashboardPage()` | `Components/App.js` | `dashboardInfo(info)` (`utils/data.js`) |
| `#bpbcbDeal` | `BPBCB\Admin\Deal::renderPage()` | `bpl-tools/Admin/DealPage` | `dealPageInfo(info)` (`utils/data.js`) |

Both mounted on `DOMContentLoaded`.

### `#bpbcbDashboard` data-info (PHP → JS)

| Key | Source | Used by |
|---|---|---|
| `version` | `BPBCB_VERSION` (= `time()` on localhost) | Header, Settings status strip |
| `adminUrl` | `admin_url()` | `welcomeInfo()` links |
| `deleteDataOnUninstall` | `BPBCB_Options::getOptions()['delete_data_on_uninstall']` | Settings |
| `uninstallNonce` | `wp_create_nonce('bpbcb_uninstall_nonce')` | Settings AJAX |
| `liveDataHub` | `(bool) getOptions()['live_data_hub']` | Resources |
| `liveDataHubNonce` | `wp_create_nonce('bpbcb_live_data_hub_nonce')` | Resources AJAX |

Submenu: `add_submenu_page('edit.php?post_type=bpbcb_chart', 'Help And Demo', ..., 'manage_options', 'block-dashboard', ..., 100)`. Freemius `first-path` (in `b-chart.php`) points to `edit.php?post_type=bpbcb_chart&page=block-dashboard#/welcome`.

## 3. Dashboard routes (`src/admin/Components/App.js`, `Layout.js`)

`HashRouter` (URLs like `...&page=block-dashboard#/pricing`). `Layout` wraps all routes: `bpl-tools/Admin/Header` with a nav (`.bPlDashboardNav`, active class when `location.pathname === href`) + `<Outlet/>` in `.bPlDashboardMain`.

| Hash route | Component | Extra props | In nav? |
|---|---|---|---|
| `/` (index), `/welcome` | `bpl-tools/Admin/Welcome` | `welcomeInfo(adminUrl)` | Welcome |
| `/demos` | `bpl-tools/Admin/Demos` | `demoInfo` | Demos |
| `/pricing` | `bpl-tools/Admin/Pricing` | `pricingInfo`, `options={}` | Pricing |
| `/feature-comparison` | `bpl-tools/Admin/FeatureCompare` | `plans={['free','pro']}` | Feature Comparison |
| `/resources` | `Components/Resources.js` (local) | `liveDataHub`, `liveDataHubNonce` | Resources |
| `/settings` | `bpl-tools/Admin/Settings` | `ajaxAction="bpbcbSaveUninstallOption"`, `cleanupItems={uninstallCleanupItems}` | Settings |
| `/our-plugins` | `bpl-tools/Admin/OurPlugins` | — | No (reached via Header "Our Plugins" button, `displayOurPlugins: true`) |
| `*` | `<Navigate to="/welcome" replace/>` | — | — |

All routes receive the full `dashboardInfo` props spread.

### bpl-tools imports used

| Import path (from file) | Used in |
|---|---|
| `../../../bpl-tools/Admin/DealPage` | `dashboard.js` |
| `../../../../bpl-tools/Admin/{Welcome,Demos,Pricing,FeatureCompare,Settings,OurPlugins}` | `Components/App.js` |
| `../../../../bpl-tools/Admin/Header` | `Components/Layout.js` |
| `../../../../bpl-tools/hooks/useWPAjax` | `Components/Resources.js` (also used internally by Settings) |
| `@import "../../../bpl-tools/Admin/style"` | `dashboard.scss` |

`useWPAjax(action, params, set)` = thin wrapper over `wp.ajax.post(action, {...params, ...payload})` returning `{data, saveData, refetch, isLoading, isError, error}`; when `set` is true it fires once on mount. Needs `wp-util` (it returns `undefined` and logs if `wp.ajax` is missing → destructuring would crash).

## 4. Static data (`src/admin/utils/data.js`)

| Export | Content |
|---|---|
| `dashboardInfo(info)` | slug `b-chart`, name/displayName/description, `media` (logo/banner from `ps.w.org/b-chart`, thumbnails from bplugins.com), `pages.org`, `pages.pricing`, `freemius` {product_id `28502`, plan_id `46960`, public_key}, `changelogs` (2.0.1 → 1.0.0), `proFeatures` (7 bullets), `startButton` → `wp-admin/post-new.php?post_type=bpbcb_chart`, `displayOurPlugins: true`, plus the passed PHP keys |
| `uninstallCleanupItems` | 3 strings shown on Settings: charts (`bpbcb_chart` posts), `bpbcb_chart_views_count` meta, `bpbcb_settings` option. Comment: keep in sync with `uninstall.php` |
| `welcomeInfo(adminUrl)` | keyword chips (8 chart types) + Getting Started tabs: Gutenberg, Shortcode, Elementor, PHP (4 steps each, HTML in `body`) |
| `demoInfo` | "See All Demos" link + demo tree (iframes on `bblockswp.com/demo/...`): Bar (4), Pie, Line (2), Scatter, Radar, Gauge (4), Funnel (2), Heatmap, Candlestick (7) |
| `pricingInfo` | Freemius plugin/plan IDs, licenses `[1, 3, null]` (null = unlimited), featured `3` |
| `dealPageInfo(info)` | Builds `DealPage` props; see §6 |

Strings in `dashboardInfo`/`welcomeInfo`/`demoInfo` are **not** wrapped in `__()`; only `dealPageInfo` and `Resources.js` are translatable.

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

PHP: `includes/admin/Deal.php`, class `BPBCB\Admin\Deal` (instantiated at file load).

| Constant / method | Value / behaviour |
|---|---|
| `SLUG` | `block-dashboard-deal` (must keep the `block-dashboard` prefix so AdminMenu enqueues the bundle) |
| `PARENT` | `edit.php?post_type=bpbcb_chart` |
| `END` | `2026-12-07 23:59:59 UTC` |
| `DISCOUNT` / `UP_TO` | `45` / `0` (UP_TO > DISCOUNT switches copy to "up to N%") |
| `COUPON` | `BFCM2026` |
| `isActive()` | not past END **and** not Pro (`bc_fs()->can_use_premium_code()`) |
| `adminMenu()` (`admin_menu` prio 20) | submenu "Black Friday" + purple badge "45% OFF", cap `manage_options` |
| `renderPage()` | `<div id="bpbcbDeal" data-info>` with `version`, `endTime` (ms), `discount`, `upTo`, `coupon`, `dashboardUrl` (`...&page=block-dashboard#/welcome`) |
| `offText()`, `url()` | helpers (not used by the React side) |

JS: `dealPageInfo(info)` reuses `media`/`freemius` from `dashboardInfo`, adds `deal` = {endTime, discount, upTo, coupon, label "Black Friday · Cyber Monday", licenses `[1,3,null]`, featured `unlimited`, cycles `['lifetime']`, hero description, spotlight (6 Pro features, 1 site, lifetime), pricingUrl with `utm_campaign=bfcm2026`, supportUrl, dashboardUrl, terms "Sale ends {date}. Prices are in USD."}.
`bpl-tools/Admin/DealPage` renders hero + live countdown, fetches live prices from `https://api.bplugins.com/wp-json/bpl/v1/products/{product_id}`, applies the discount, opens Freemius checkout with the coupon; shows "sale has ended" after `endTime`.

## 8. Shortcode copy UI

### CPT list table (`edit.php?post_type=bpbcb_chart`)
- Column added by `BPBCB_CPT::bpbcb_b_chartBlockManageColumns()` (`manage_bpbcb_chart_posts_columns`, inserts `shortcode` before `date`).
- Cell by `bpbcb_b_chartBlockManageCustomColumns()`: `<div class="bPbcAdminShortcode[ bPbcAdminShortcode--unpublished]" id="bPbcAdminShortcode-{ID}"><input readonly value="[bpbcb_chart id={ID}]" onclick="copyBPbcAdminShortcode('{ID}')"><span class="tooltip">Copy To Clipboard</span></div>`; non-published posts also get `<span class="bPbcAdminShortcodeHint">Publish to make this shortcode work.</span>`.
- `src/admin/shortcode/post.js` defines global `window.copyBPbcAdminShortcode(id)`: selects the input (`setSelectionRange(0, 30)`), `document.execCommand('copy')`, sets tooltip to `wp.i18n.__('Copied Successfully!')`, restores after 1.5 s.
- `post.scss`: blue pill (`#146ef5`), hover tooltip above; `--unpublished` greys the pill (`#8c8f94`).

### Block editor (`src/admin/ClipBoard/shortCodeUI/ClipBoard.js` + `.scss`)
- Rendered by `src/Components/Backend/Edit.js` only when `wp.blockEditor` exists and current post type is `bpbcb_chart`; shortcode `[bpbcb_chart id={currentPostId}]`.
- Copy: hidden `<textarea>` + `execCommand('copy')`, fallback `navigator.clipboard.writeText`; feedback swaps the copy icon for ✓ and tooltip text for 1.5 s (`.copied`). Class prefix `bpbcbFrontShortCode*`; SCSS supports an `.is-stacked` modifier (not set by the component).

## 9. Styles (`src/admin/dashboard.scss`)
- `:root` brand variables `--bpl-dashboard-*` (primary `#0B81EE`, secondary `#8C74FD`), then imports `bpl-tools/Admin/style`.
- `#bpbcbDashboard` overrides (box bg, container 1500 px, demo modal radii, banner).
- `.bPlDashboardSettings` + `.settingsWarning/.settingsControl/.toggleControl/.settingsNotice` (legacy settings layout; current bpl-tools Settings uses its own `style.scss`).
- `.bpbcbLiveDataHub` toggle switch styles for Resources.

## Gotchas/risks
- *(Fixed 2026-12-05: now enqueued with `wp-i18n`.)* **`admin-post.js` declared no dependencies** but calls `wp.i18n.__` (`src/admin/shortcode/post.js:9,11`; enqueue at `includes/class-bpbcb-ShortCode.php:56`). If `wp-i18n` is not otherwise loaded, copy throws after copying (tooltip never updates). Should depend on `wp-i18n`.
- `admin-post` bundle loads on every post type's `edit.php`/`post.php` (`class-bpbcb-ShortCode.php:54`), not just `bpbcb_chart`.
- `setSelectionRange(0, 30)` (`post.js:7`) silently truncates if the shortcode ever exceeds 30 chars; `document.execCommand('copy')` is deprecated (both copy UIs).
- Enqueue relies on a **prefix match** of the hook suffix (`AdminMenu.php:39`); renaming `Deal::SLUG` without the `block-dashboard` prefix breaks the Deal page (empty div).
- The DealPage component (and its images/Freemius checkout lib) is bundled into `dashboard.js` permanently; after 2026-12-07 the submenu disappears but the code stays until removed.
- `uninstallCleanupItems` (`src/admin/utils/data.js:105`) is out of sync with `uninstall.php`: uninstall also deletes legacy `bchart` posts (`uninstall.php:26`) but does **not** delete Live Data Hub transients (`class-bpbcb-live-data.php` `set_transient`), so users are told less/more than happens. `bpbcb_chart_views_count` meta is not written anywhere in the current code.
- Live Data Hub credentials (service-account JSON) are stored in `bpbcb_settings` and removed only via `delete_option` on opt-in uninstall.
- Most dashboard copy (`dashboardInfo`, `welcomeInfo`, `demoInfo`, ClipBoard tooltip strings) is not translatable.
- `/our-plugins` route has no nav entry; index route `/` shows Welcome but no nav item gets the `active` class (`Layout.js:24` compares exact pathname).
- `useWPAjax` returns `undefined` when `wp.ajax` is missing; Resources/Settings destructure it → hard crash if `wp-util` is ever dropped from the enqueue deps.
- `BPBCB_VERSION` is `time()` on localhost, so the dashboard shows a timestamp as "version" in local dev.
- Changelog lives in two places (`utils/data.js` `changelogs` and `readme.txt`) — update both.
