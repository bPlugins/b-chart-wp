# 06 — Live Data Hub and CSV/JSON Import

Scope: the site-wide **Live Data Hub** (Google Sheets public/private, WooCommerce reports) and the per-block **CSV/JSON file import** with its validators.

Key files:

| Layer | File | Role |
|---|---|---|
| PHP | `includes/class-bpbcb-live-data.php` (`BPBCB_Live_Data`) | AJAX endpoints, Google fetch, JWT, cache, rows → attributes |
| PHP | `includes/class-bpbcb-woo-data.php` (`BPBCB_Woo_Data`) | WooCommerce reports (rows or gauge attributes) |
| PHP | `includes/Options.php` (`BPBCB_Options`) | `bpbcb_settings` defaults, `updateOptions()` (GET_LOCK), `bpbcb_save_live_data_hub` |
| PHP | `includes/class-bpbcb-Block.php` | `require_once` Woo then Live class (Woo is loaded first) |
| PHP | `b-chart-block.php` `enqueueBlockEditorAssets()` | injects `window.bpbcbLiveData` on `wp-util` |
| PHP | `includes/AdminMenu.php` | passes `liveDataHub`, `liveDataHubNonce` to the dashboard |
| PHP | `src/render.php` | front-end merge of live attributes |
| JS admin | `src/admin/Components/Resources.js` | the "Resources" dashboard route (`#/resources`): hub settings UI |
| JS editor | `src/Components/Backend/Edit.js` | asks for live values, merges them for preview only |
| JS editor | `src/Components/Backend/Settings/General/General.js` | "Live Data Hub" sidebar panel (toggle, Sync every, Refresh now) |
| JS editor | `src/Components/Common/LiveDataLock.js` | greys out data controls when live data feeds the chart |
| JS editor | `src/Components/Common/FileUploadUtility.js` | generic CSV/JSON uploader |
| JS | `src/utils/validation/*` | per-theme CSV/JSON validators |
| JS | `../bpl-tools/hooks/useWPAjax.js` | `wp.ajax.post(action, {...params, ...payload})` wrapper; returns `{data, saveData, refetch, isLoading, isError, error}`; returns `undefined` when `wp.ajax` is missing |

---

## 1. AJAX actions

All are `wp_ajax_*` only (no `nopriv`). "Hub guard" = `check_ajax_referer('bpbcb_live_data_hub_nonce','nonce')` called at the top of each handler, then `BPBCB_Live_Data::bpbcb_guard()` = `current_user_can('manage_options')` (since 2026-12-06 the nonce check sits in each handler so Plugin Check can see it; order and behaviour unchanged).

| Action | Handler | Nonce / cap | Inputs (POST) | Output (`wp_send_json_success`) | Callers |
|---|---|---|---|---|---|
| `bpbcb_save_live_data_hub` | `BPBCB_Options::saveLiveDataHub` | hub nonce / `manage_options` | `enabled` ('true'/'false') | `{enabled, message}` | Resources.js toggle, General.js toggle |
| `bpbcb_get_live_data_source` | `bpbcb_get_live_data_source` | hub guard | — | source state (below) | Resources.js on mount (`set=true`) |
| `bpbcb_save_live_data_selection` | `bpbcb_save_live_data_selection` | hub guard | `source` (`''`/`google-sheets`/`woocommerce`, `sanitize_key`), `mode` (`private`/`public`) | source state | Resources.js card/tab click |
| `bpbcb_save_live_data_source` | `bpbcb_save_live_data_source` | hub guard | `mode` (`public`/`private`), `sheet` (`sanitize_text_field`), `credentials` (raw JSON, private only; replaced only if non-empty; must `json_decode` to array) | source state + `message` | Resources.js Save |
| `bpbcb_save_live_data_woo` | `bpbcb_save_live_data_woo` | hub guard | `days` ∈ {7,30,90,365} (else 30), `target` (float ≥0), `reports[themeX]=reportKey|'none'` (checked against `bpbcb_woo_reports()`) | source state + `message` | Resources.js Woo Save |
| `bpbcb_save_live_data_interval` | `bpbcb_save_live_data_interval` | hub guard | `seconds` ∈ {60,300,900,3600,21600,86400} else error | `{seconds}` | General.js "Sync every" |
| `bpbcb_clear_live_data_cache` | `bpbcb_clear_live_data_cache` | hub guard | — | `{version}` (bumped) | General.js "Refresh now" |
| `bpbcb_fetch_live_data` | `bpbcb_fetch_live_data` | hub guard | `mode` (`public`/`private`/`woocommerce`), `sheet` (typed wins, empty → stored), `credentials` (typed wins, empty → stored) | `{mode,rowCount,truncated,tabs[{title,gid}],tabCount,readTab,rows}`; Woo empty → `{...,rowCount:0,empty:true,message}` | Resources.js connection test/badge |
| `bpbcb_get_live_theme_data` | `bpbcb_get_live_theme_data` | `check_ajax_referer('bpbcb_live_theme_nonce')` / `edit_posts` | `themeStyle` (`sanitize_text_field`, whitelisted vs `bpbcb_theme_labels()`) | `{themeStyle, source, available, attributes|null}` (always `fresh=true`) | Edit.js |

Errors use `wp_send_json_error( 'string' )`, so the JS `error` is the message string itself (Resources.js handles both string and `.message`).

**Source state** (`bpbcb_source_state()`): `source, mode, publicSheet, privateSheet, hasCredentials (bool only — the key is never returned), wooActive, wooDays, wooTarget, wooReports (object), wooChoices (themeStyle → {reportKey: label}), themeLabels`.

**Nonce distribution**: `bpbcb_live_data_hub_nonce` — editor (`window.bpbcbLiveData.nonce`, empty unless `manage_options`) and dashboard (`AdminMenu.php:30`, created for anyone who loads the page; capability is still enforced server-side). `bpbcb_live_theme_nonce` — editor only (`themeNonce`). Nothing is injected on the front end.

---

## 2. Options (`bpbcb_settings`)

| Key | Default | Written by | Read by |
|---|---|---|---|
| `live_data_hub` | `false` | `saveLiveDataHub` | `bpbcb_live_attributes` (gate), `enqueueBlockEditorAssets` (`enabled`), `AdminMenu` |
| `live_data_source` | `''` | `save_live_data_selection` (whitelist `SOURCES`) | `bpbcb_live_attributes`, source state, editor `source`, `get_live_theme_data` |
| `live_data_mode` | `'private'` | `save_live_data_selection` | `bpbcb_live_attributes` (which sheet/fetch path) |
| `live_data_public_sheet` | `''` | `save_live_data_source` (mode public) | public fetch, signature |
| `live_data_private_sheet` | `''` | `save_live_data_source` (mode private) | private fetch, signature |
| `live_data_private_credentials` | `''` | `save_live_data_source` (raw JSON string, **plain text**) | `bpbcb_access_token`, `hasCredentials` |
| `live_data_woo_reports` | `[]` | `save_live_data_woo` | `bpbcb_woo_report_for` |
| `live_data_woo_days` | `30` | `save_live_data_woo` | Woo reports, signature |
| `live_data_woo_target` | `0` | `save_live_data_woo` | gauge report, signature |
| `live_data_cache_ttl` | `300` | `save_live_data_interval` | transient TTL (`max(60, ttl)`), editor `interval` |
| `live_data_cache_version` | `1` | `clear_live_data_cache` (+1) | cache key prefix |

`updateOptions()` merges into the whole array under a MySQL `GET_LOCK('<prefix>bpbcb_settings', 5)` after flushing `alloptions/notoptions/bpbcb_settings` caches, so simultaneous saves (toggle + card click) do not overwrite each other. `uninstall.php` deletes `bpbcb_settings` (only under the uninstall-delete option). It never deletes the `bpbcb_live_*` transients, which are left to expire.

---

## 3. Sheet tab → chart type

`bpbcb_theme_labels()`: a tab whose title **exactly equals** (case-sensitive `in_array(..., true)`) the label feeds every chart of that `themeStyle` on the site.

| themeStyle | Tab title | Header (lowercased match, any column order in PHP) | Attribute produced |
|---|---|---|---|
| themeOne | Bar Chart | `label,value,color` | `columnBarData[{label,value(float),color}]` |
| themeTwo | Pie Chart | `label,value,color` | `columnBarData` |
| themeThree | Line Chart | `label,value,color` | `columnBarData` |
| themeSeven | Funnel Chart | `label,value,color` | `columnBarData` |
| themeEight | Heatmap Chart | `label,group,value` | `columnBarData[{label,group,value}]` |
| themeSix | Gauge Chart | `label,min,max,color` | `gaugeChartData[{label,min,max,color}]` |
| themeFour | Scatter Chart | `name,color,x,y,size,label,singleColor` | `scatterData[{name,color,data[{x,y,size(clamped 1–5),label,singleColor}]}]`, grouped by `name` (first row's color wins) |
| themeFive | Radar Chart | `name,color,axiosData,value` | `scatterData[{name,color,axiosData[{axis}],data[{value}]}]`, grouped by `name` |
| themeNine | Candlestick Chart | `d,o,h,l,c` | `candlestickData[{d,o,h,l,c}]` |

Conversion: `bpbcb_attributes_from_rows()`. Needs ≥2 rows (header + 1). Header is lowercased and trimmed. Rows with an empty key column (`label`/`name`/`d`, plus `group`/`axiosdata`) are skipped. Numbers are cast with `(float)`. A missing column or no usable row returns `null`, and the block keeps its own data. **No color/label validation server-side** (unlike the JS file validators).

Merge rules (identical in `src/render.php` and `Edit.js`): `array_merge($attributes, $live)`. Every key is replaced whole except `gaugeChartOptions`, which is merged key by key. In the editor only, `liveDataReachesLayout()` treats grouped/stacked Bar (`options.chartType`) and multi Line (`options.lineChartType === 'multi'`) as "keeps its own data" (no lock, status message explains). render.php has no such check, but those layouts draw from `categories/series/dataPoints`, so the replaced `columnBarData` is unused.

---

## 4. Google Sheets fetching

All requests are server side (`wp_remote_get/post`). The browser never contacts Google.

**Sheet ID / gid parsing**: `bpbcb_sheet_id()` matches `/spreadsheets/d/<id>` or a bare `[A-Za-z0-9_-]{20,}`. `bpbcb_sheet_gid()` matches `[?&#]gid=<n>`.

### Public ("Anyone with the link")
- **Connection test** (`bpbcb_fetch_public`): `GET docs.google.com/spreadsheets/d/<id>/export?format=csv[&gid=]` (20 s). Non-200 or a body starting with `<` (sign-in HTML) → error "Set its sharing to Anyone with the link".
- **Tab list** (`bpbcb_public_tabs` → `bpbcb_read_public_tabs`): downloads the **whole workbook** `export?format=xlsx` (30 s), writes it to `wp_tempnam`, opens it with `ZipArchive`, then regexes `<sheet name="…">` out of `xl/workbook.xml`. gid is returned empty. The result is memoised per request in `$tabs_memo`. Returns `[]` if `ZipArchive` is missing.
- **Chart data** (`bpbcb_rows_for_tab`): checks the title is in the tab list first, because gviz silently serves the first tab for unknown names. Then `GET …/gviz/tq?tqx=out:csv&sheet=<title>`.
- CSV parsing `bpbcb_parse_csv()`: splits per line with `str_getcsv`. Blank lines are skipped, multiline quoted cells are not supported, and the cap is `MAX_ROWS = 500` (header included).

### Private (service account)
- `bpbcb_access_token()`: hand-rolled RS256 JWT (`openssl_sign`, `sha256WithRSAEncryption`) with `iss=client_email`, `scope=spreadsheets.readonly`, `aud=https://oauth2.googleapis.com/token`, `exp=+3600`. POST `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`. The token is cached in transient `bpbcb_live_token_<md5(credentials JSON)>` for `min(3600,expires_in)-60` s. `bpbcb_forget_rejected_token()` deletes it on a 401.
- Test fetch: `GET sheets.googleapis.com/v4/spreadsheets/<id>/values/A1:Z500` (first tab; `readTab` parsed from `range` before `!`). The tab list comes from `?fields=sheets.properties(title,sheetId)`.
- Chart data: `values/'<title>'!A1:Z500` (`rawurlencode`d). Columns beyond Z are ignored.
- Requires PHP OpenSSL. Error messages from Google (`error.message`, `error_description`) are surfaced to the admin.

---

## 5. Caching

`bpbcb_live_attributes($themeStyle, $fresh=false)`:
1. Return `null` if hub off, unknown theme, or no instance.
2. Signature: `google-sheets|<mode>|<sheet>`, or `woocommerce|<report>|<days>|<target>`. Return `null` for an empty sheet, a Woo report of `none`/no default, Woo inactive, or any other source.
3. Key `bpbcb_live_` + `md5(version|themeStyle|signature)`. TTL `max(60, live_data_cache_ttl)`.
4. A miss (or `$fresh`) computes the value and **always** writes the transient. A `null` result is stored as the string `'none'` (negative cache).
- Front end (`render.php`) reads cached values. On a miss it fetches **synchronously during page render**.
- Editor (`bpbcb_get_live_theme_data`) always passes `fresh=true`, so it re-reads the source and refreshes the transient for the front end too.
- "Refresh now" bumps `live_data_cache_version`, which orphans every old key (they expire by TTL; nothing is deleted). Changing "Sync every" does **not** bump the version.
- The key does not include credentials, so swapping keys on the same sheet does not invalidate the cache.

---

## 6. WooCommerce reports (`BPBCB_Woo_Data`)

Active when `class_exists('WooCommerce') && function_exists('wc_get_orders')`. Orders come from a generator `bpbcb_woo_orders($days, $statuses)`: `wc_get_orders` with `limit 250`, `offset` pagination, `date_created >= wp_date('Y-m-d', now-(days-1)d)`, ASC, at most 400 batches (100k orders). It is HPOS-safe. Default statuses: `wc-processing, wc-completed`.

Window: `days` ∈ 7/30/90/365. Time buckets: ≤31 days → day (`M j`), ≤120 → week (Monday, `M j`), else month (`M Y`). Buckets are pre-filled with 0.

| Chart (themeStyle) | Reports (first = default) | Output |
|---|---|---|
| Bar (themeOne) | `top_products`, `sales_by_category`, `revenue_by_month`, `orders_by_month`, `orders_by_status` | `label,value,color` |
| Pie (themeTwo) | `sales_by_category` first, then the rest of the sales set | same |
| Line (themeThree) | `revenue_by_month` first, then the rest | same |
| Funnel (themeSeven) | `status_funnel` (+ sales set) | Orders placed / Paid (`is_paid()`) / Completed, all statuses |
| Heatmap (themeEight) | `sales_weekday_hour` | `label(day D),group(00-04…20-24),value` full 7×6 grid, revenue |
| Scatter (themeFour) | `price_vs_units` | top 20 products by revenue. Single series "Products"; x = avg price, y = units, size = 1 + 4·rev/max, singleColor = palette |
| Radar (themeFive) | `categories_by_month` | top 5 categories × months seen (`M`), revenue split across categories |
| Gauge (themeSix) | `revenue_vs_target` | **attributes**, not rows: 4 bands (Low/Fair/Good/Target met at ¼ steps of target) + `gaugeChartOptions{minValue:0,maxValue:target,actualValue:revenue}`. `null` if target ≤ 0 or revenue ≤ 0 |
| Candlestick (themeNine) | `weekly_revenue_ohlc` (default), `daily_order_values` | `d,o,h,l,c`. Weekly: daily revenue grouped by ISO Monday, open = previous close, h/l include open. Daily: per-order totals per day |

Report details: `top_products` keys by item name. `sales_by_category` splits line totals evenly across `product_cat` terms. Ranked lists via `bpbcb_woo_ranked_rows()` give the top `limit-1` plus an "Others" row (`#9ca3af`) when there are more than `limit` (10). `orders_by_status` uses all `wc_get_order_statuses()` and labels. Colors come from `PALETTE` (10 colors) by index. The connection test (`fetch_live_data` mode `woocommerce`) runs only the themeOne report.

---

## 7. Admin UI — Resources page (`src/admin/Components/Resources.js`)

Props `liveDataHub`, `liveDataHubNonce` (from AdminMenu). Layout:
- **Toggle** "Live Data Hub" (optimistic; it rolls back to the last server-confirmed value on error). **Setup Guidelines** opens a modal (Esc/backdrop close) with Google Sheets and WooCommerce sections. The modal includes the demo sheet link, setup steps and the `SHEET_HEADERS` table.
- **Status badge**: `checking` (while fetching), `connected` (rowCount > 0), `empty` ("No data found" / "No orders found"), `disconnected`.
- **Source cards**: Google Sheets / WooCommerce. Clicking the selected card again clears it. Each click persists via `bpbcb_save_live_data_selection`.
- **Google Sheets tabs**: Private (sheet link + credentials textarea; placeholder says a key is stored when `hasCredentials`) and Public (sheet link). Save → `bpbcb_save_live_data_source`. On success the credentials box is cleared and `bpbcb_fetch_live_data` runs with empty values, so the stored ones are used.
- **WooCommerce**: if inactive, a warning box links to install (`plugin-install.php?s=woocommerce…`) and `plugins.php`. If active, it shows a Date range select, a per-chart-type report select (from server `wooChoices` plus "Do not use"), and a gauge Revenue target. Save sends **every** chart type's report (defaults included) and then re-tests.
- Auto test: an effect keyed on `[ready, enabled, source, activeTab]` fires `bpbcb_fetch_live_data` after the saved state loads. It stays quiet if nothing is configured. Stale replies (mode ≠ current) are ignored.
- The Notice line shows success/muted/error text (for example "Fetched %d rows from %s tab(s)", with "first" added when truncated).

The demo sheet URL is hard-coded in `DOCS['google-sheets'].demo.url`.

## 8. Editor side

- `window.bpbcbLiveData = {enabled, source, interval, nonce, themeNonce}` (inline after `wp-util`).
- **Edit.js**: on `themeStyle` change it posts `bpbcb_get_live_theme_data`, ignores answers for a different theme, and syncs `window.bpbcbLiveData.source`. It listens to window event `bpbcbLiveDataToggled` (detail `{enabled}`): off → drop live values, on → re-request. Live values feed `<Theme attributes={viewAttributes}>` only and are **never** passed to `setAttributes`. Edit.js passes `isLiveData` and `hasLiveData` to Settings.
- **General.js** "Live Data Hub" panel: rendered only when `nonce` is non-empty (`manage_options`). It holds the Toggle (`bpbcb_save_live_data_hub`, then dispatches `bpbcbLiveDataToggled`), the "Sync every" select (`bpbcb_save_live_data_interval`, 1 min–24 h), a status text (per source; explains the multi/grouped layout case), the "Refresh now" button (`bpbcb_clear_live_data_cache`, then dispatches `bpbcbLiveDataToggled {enabled:true}`), and a "Setup page" link (`pricingUrl` with `#/pricing` swapped for `#/resources`, opens in a new tab).
- **LiveDataLock**: when `isLiveData`, it shows a warning Notice (worded for the Woo or sheet source) and wraps the children in a `div` with `pointer-events:none; opacity:.55; aria-disabled`. The `inert` attribute is set via ref in an effect. It wraps the data sections of Bar, Pie, Line (simple), Scatter, Radar, Gauge, Funnel, Heatmap and Candlestick General panels, including their upload widgets. The CommonData (grouped/stacked/multi) path is not wrapped.

---

## 9. CSV/JSON file import

Generic flow: `FileUploadUtility({onDataUpdate, validateJSON, validateCSV, errorExampleMessage, accept='.csv,.json', label})`:
1. `FileReader.readAsText`. The input is reset afterwards so the same file can be re-picked.
2. `.json`: `JSON.parse` → `validateJSON(parsed)` returns `string[]`. If non-empty, it shows the first 3 errors (15 s). Otherwise `onDataUpdate(parsed)`.
3. `.csv`: `validateCSV(text)` returns `{data, errors, skippedCount, totalRows, successCount}`. `successCount===0` → error. Otherwise `onDataUpdate(result.data)` and a success (4 s) or warning (33 s) message listing skipped rows. With no validator it passes the raw text.
4. Other extensions → error. Any exception → `errorExampleMessage` (7 s). Extension checks are case-sensitive (`endsWith('.json')`).

| Chart | Upload component | CSV validator | JSON validator | Target attribute |
|---|---|---|---|---|
| Bar single (themeOne), Pie (themeTwo), Line simple (themeThree), Funnel (themeSeven) | FileUploadUtility | `validateThemeSevenCSV` | `themeSevenJSON` | `columnBarData` |
| Heatmap (themeEight) | FileUploadUtility | `validateThemeEightCSV` | `themeEightJSON` | `columnBarData` |
| Candlestick (themeNine) | FileUploadUtility | `validateThemeNineCSV` | `themeNineJSON` | `candlestickData` |
| Radar (themeFive) | inline handler in `RadarChartGeneral.js` | `validateThemeFiveCSV` (`validateThemeFiveCSV.js`; the file name had a trailing space until 2026-12-06) | `themeFiveJSON` | `scatterData` |
| Scatter (themeFour) | inline handler in `ScatterGeneral.js` | `validateCSVFile` | `validateJSONFile` | `scatterData` |
| Gauge (themeSix) | inline handler in `GaugeGeneral.js` | local `parseGaugeCSV` | local `validateGaugeJSON` | `gaugeChartData` |
| Grouped/Stacked Bar, Multi Line | FileUploadUtility in `CommonData.js` | local `validateCommonCSV` | local `validateCommonJSON` | `categories, series, dataPoints` |

### Validator rules and formats

**themeSeven (label,value,color)**. CSV: header must contain the three columns (any order, lowercased). Values are quote-stripped. `label` must contain a letter, `value` must be numeric, `color` must be a valid CSS color (`new Option().style`). JSON: root array, each item `{label:string with letter, value:number, color:css}`.
```csv
label,value,color
New Product,50,#3b82f6
Old Product,30,rgb(239,68,68)
```
```json
[{"label":"New Product","value":50,"color":"#3b82f6"}]
```

**themeEight (label,group,value)**. CSV: non-empty label/group, numeric value. JSON: array **or** `{columnBarData:[…]}`; `value` must be `typeof number`.
```csv
label,group,value
Mon,Jan,12
Tue,Jan,8
```

**themeNine (d,o,h,l,c)**. CSV/JSON: `d` must be a parseable date (YYYY-MM-DD, D/M/YYYY…, falls back to `new Date`). o/h/l/c numeric. Rules h ≥ l, h ≥ o and c, l ≤ o and c. JSON numbers must be `typeof number`.
```csv
d,o,h,l,c
2026-03-01,100,110,95,105
```

**themeFive radar (name,color,axiosData,value)**. CSV: header is **case-sensitive** (`axiosData`), one axis per row, grouped by `name`. Groups with fewer than 2 points are dropped. JSON: array of `{name, color, axiosData:[{axis}], data:[{value:number}]}` with equal lengths.
```csv
name,color,axiosData,value
Team A,#3b82f6,Battery,80
Team A,#3b82f6,Speed,60
```
```json
[{"name":"Team A","color":"#3b82f6","axiosData":[{"axis":"Battery"},{"axis":"Speed"}],"data":[{"value":80},{"value":60}]}]
```

**Scatter (name,color,x,y,size,label,singleColor)**. CSV: header must match **exactly, in this order**, and the column count must match per row. `name` and `label` must contain letters (label cannot be digits only). Colors are hex/rgb/CSS. `size` is clamped to 1–5. Rows are grouped by name. JSON: array of series with **exactly** the keys `name,color,data`, and data items with exactly `x,y,size,label,singleColor`.
```csv
name,color,x,y,size,label,singleColor
Product A,#3b82f6,23,45,1.5,iPhone,red
```
```json
[{"name":"Product A","color":"#3b82f6","data":[{"x":23,"y":45,"size":1.5,"label":"iPhone","singleColor":"red"}]}]
```

**Gauge (label,min,max,color)**. CSV header must match exactly in this order. Split is a plain `split(',')`, so `rgb(...)` colors break the column count. JSON: array of items with exactly `min,max,color,label`.
```csv
label,min,max,color
Low,0,30,#ef4444
```

**CommonData (category,series,value[,color])**. CSV rows are converted with `convertRowsToChartData`. JSON is either `{categories:[{id:string,name}], series:[{id:string,name,color}], dataPoints:[{category_id,series_id,value}]}` or a row array `[{category,series,value,color}]`.

The Live Data sheet headers are the same column sets as these CSV formats, so a sheet tab can be pasted from a downloaded sample CSV.

---

## 10. Security summary

- All settings endpoints: nonce plus `manage_options`. The live-values endpoint: separate nonce plus `edit_posts`, and it returns only chart values plus `source`.
- Inputs are whitelisted (`SOURCES`, modes, days, intervals, report keys, themeStyle). Sheet values go through `sanitize_text_field`. Credentials are only checked with `json_decode`, because sanitizing would mangle the PEM.
- Credentials are stored **unencrypted** in the autoloaded `bpbcb_settings` option. They are never echoed back (`hasCredentials` only). Access tokens sit in transients.
- Outbound URLs are fixed Google hosts with `rawurlencode`d IDs, so there is no SSRF to arbitrary hosts.
- Sheet and report values reach the page via `esc_attr(wp_json_encode($attributes))` in render.php. They are not sanitized server-side, so whoever can edit the sheet controls labels and colors rendered by the chart JS.

---

## Gotchas/risks

1. **Front-end latency on cache miss**: `render.php` calls `bpbcb_live_attributes()` synchronously. A public-sheet miss downloads the whole xlsx (30 s timeout) plus gviz CSV (20 s). A Woo miss walks up to 100k orders with offset pagination. There is no stampede lock.
2. **Negative caching of transient failures**: any null (network error, timeout, rate limit) is cached as `'none'` for the full TTL (`class-bpbcb-live-data.php:921`), so charts silently revert to block data.
3. **Public mode depends on `ZipArchive`** (`:466`). Without it the tab list is `[]` and `bpbcb_rows_for_tab` returns null for every tab (`:1000`). Live data never shows, and the Resources badge can still say Connected (the test uses the CSV export, not gviz).
4. **Test ≠ render path**: the Resources "Fetch" reads the gid/first tab (`:402`, `:544`), while charts read tabs by exact title (`:1005`, `:1041`). The rowCount includes the header row, so a header-only sheet shows "Connected".
5. **Formatted values**: Sheets API (default FORMATTED_VALUE) and gviz CSV can return `1,234` or `$1,200`. `(float)` turns these into 1 or 0 (`:1113` etc.).
6. Private range `A1:Z500`: columns after Z are dropped. `truncated` uses `>=` 500 (`:380`), so exactly 500 rows is flagged.
7. `bpbcb_get_live_theme_data` always uses `fresh=true` (`:1283`): every editor load/theme switch by any `edit_posts` user hits Google or scans orders and rewrites the transient. This is an amplification and quota risk.
8. Saved credentials are only checked for being JSON (`:281-287`), not for `client_email`/`private_key`. They are stored plain text in an autoloaded option, and they stay after uninstall unless the user opted into data deletion.
9. The cache key ignores credentials, and changing "Sync every" does not bump the version, so old entries live out their old TTL.
10. `categories_by_month` keys by `M` only (`class-bpbcb-woo-data.php:576`). With the 365-day window the first and last months (the same month, a year apart) merge. `top_products` keys by item name (`:328`).
11. Validators are inconsistent. `validateThemeSevenCSV.js:67` and `themeSevenJSON.js:16` reject labels without letters (e.g. years "2024" on Line/Bar), while the live path accepts them. `validateThemeFiveCSV.js:40-46` has a case-sensitive header and no quote stripping, and its `successCount` (`:132`) subtracts skipped *groups* from row counts. Row numbering is mixed (idx+1 vs idx+2).
12. The Gauge CSV uses a naive `split(',')`, so `rgb(…)` colors fail. Its error example (`GaugeGeneral.js:213`) lists the columns as `min,max,color,label`, which is not the required `label,min,max,color`.
13. *(Fixed 2026-12-06)* The file was `validateThemeFiveCSV .js` (space in the name); renamed to `src/utils/validation/validateThemeFiveCSV.js` and the import in `RadarChartGeneral.js:8` updated.
14. `CommonData.js:370-380` uses template literals inside `__()`, so those strings are untranslatable. Radar and Scatter inline handlers also have `__()` without a text domain.
15. `Resources.js:251-258` destructures `useWPAjax(...)` without `|| {}`. If `wp.ajax` is unavailable, the hook returns `undefined` and the page crashes (Edit.js and General.js guard this).
16. Grouped/stacked Bar and multi-Line are not wrapped by `LiveDataLock` and are never fed live data. render.php still merges `columnBarData` into them, which is harmless but keeps unused data in the attributes.
