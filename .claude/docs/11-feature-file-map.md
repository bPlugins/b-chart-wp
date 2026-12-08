# 11 — Feature → file map

Quick lookup. Paths are relative to the plugin root. `bpl-tools/` = the sibling folder `../bpl-tools/`.

## Block core
| Feature | Files |
|---|---|
| Block registration / attributes | `src/block.json`, `src/index.js`, `b-chart-block.php` (onInit) |
| Style cache-busting | `b-chart-block.php` (pinBlockStyleVersions) |
| Editor wiring + live preview merge + ClipBoard | `src/Components/Backend/Edit.js` |
| Server render + live merge | `src/render.php` |
| Frontend hydration | `src/view.js`, `src/Components/Frontend/Theme.js` |
| Editor renderer dispatch | `src/Components/Common/theme/Theme.js` |
| Scoped runtime CSS | `src/Components/Common/Style.js`, `bpl-tools/utils/getCSS` |
| Currency-symbol markup sanitizer | `src/utils/sanitizeMarkup.js` (used by Gauge and Candlestick) |
| Static CSS | `src/style.scss` (front end and editor), `src/editor.scss` |

## Inspector
| Feature | Files |
|---|---|
| Tabs, upsell card | `Settings/Settings.js` (all under `src/Components/Backend/`) |
| Toolbar chart-type switcher | `Settings/BlockPreview/BplBlockPreview.js`, `style.scss` |
| Chart-type switch + presets | `src/utils/functions.js` (updateStyle), `src/utils/style.js` (allStyles), `src/utils/options.js` (themeOptions etc.) |
| General dispatcher + Live Data Hub panel | `Settings/General/General.js` |
| Bar column/grouped/stacked | `Settings/General/BarChartGeneral/{BarChartGeneral,GroupChartGeneral,StackChartGeneral}.js` |
| Category × series data editor | `Settings/General/CommonData/CommonData.js` |
| Pie / Line / Scatter / Radar | `PieChartGeneral/`, `LineChartGeneral/{MultGeneral,SimpleGeneral}.js`, `ScatterChartGeneral/`, `RaderChartGeneral/` |
| Gauge / Funnel / Heatmap / Candlestick | `GaugeChartGeneral/GaugeGeneral.js`, `FunnelChartGeneral/`, `HeatmapGeneral/`, `CandlestickChartGeneral/` |
| Repeater item fields | `src/Components/Panelitems/Panelitems.js`, `CandlestickPanelItems.js` |
| Style tab | `Settings/Style/Style.js` + `Settings/Style/**/*Style.js` |
| Pricing URL | `src/utils/data.js` ← `bpbcbPricingUrl` from `b-chart-block.php` |
| Dashboard pricing / comparison data | `src/admin/utils/product-28502.json` via `tools/static-product-data-loader.js` (no api.bplugins.com request) |
| bpl-tools text domain | `tools/add-text-domain-loader.js` (adds `'b-chart'` at build time) |
| Live Data credentials sanitizing | `includes/class-bpbcb-live-data.php` `bpbcb_clean_credentials()` |

## Renderers (`src/Components/Common/theme/`)
| Chart | Files |
|---|---|
| Bar | `BarChartTheme/{Condition,VerticalBarChart,HorizontalBarChart,GroupChart,StackedBarChart}.js`, `src/utils/{barchatFunction,groupchartFunction,stackedFunction}.js` |
| Pie | `PieCharts.js` |
| Line | `LineCharTheme/{LineCondition,SimpleLineChart,MultiLineChart}.js` |
| Scatter / Radar | `ScatterCharts.js`, `RadarChart.js` |
| Gauge | `GaugeChartTheme/GaugeChart.js` |
| Funnel | `FunnelChartTheme/{FunnelChart,renderVerticalFunnel,renderHorizontalFunnel,funnelHelpers}.js` |
| Heatmap | `HeatmapChartTheme/{HeatmapChart,heatmapHelpers}.js` |
| Candlestick (canvas) | `CandlestickChartTheme/{CandlestickChart,CandlestickRenderer,CandlestickUtils}.js` |

## Data in and out
| Feature | Files |
|---|---|
| CSV/JSON upload | `src/Components/Common/FileUploadUtility.js`, `src/utils/validation/*`, panel validators in GaugeGeneral, CommonData, RadarChartGeneral, ScatterGeneral |
| In-chart download (CSV/PNG/JSON) | `utils/barchatFunction.js`, `groupchartFunction.js`, `heatmapHelpers.js`, `FunnelChart.js`, `CandlestickChart.js` |
| Inspector "Download Sample" | `src/utils/download/DownloadButton.js`, `Dowload.scss` |

## Live Data Hub
| Feature | Files |
|---|---|
| Options + lock | `includes/Options.php` |
| AJAX endpoints | `includes/class-bpbcb-live-data.php`, `includes/Options.php` |
| Editor globals | `b-chart-block.php` (window.bpbcbLiveData), `includes/AdminMenu.php` (data-info) |
| Google public (CSV, xlsx, gviz) | `class-bpbcb-live-data.php` (bpbcb_fetch_public, bpbcb_read_public_tabs, bpbcb_rows_for_tab) |
| Google private (JWT + Sheets API) | `class-bpbcb-live-data.php` (bpbcb_access_token, bpbcb_fetch_private, bpbcb_read_private_tabs) |
| Rows → attributes | `class-bpbcb-live-data.php` (bpbcb_attributes_from_rows, bpbcb_theme_labels) |
| Cache / refresh | `class-bpbcb-live-data.php` (bpbcb_live_attributes, bpbcb_clear_live_data_cache) |
| WooCommerce reports | `includes/class-bpbcb-woo-data.php` |
| Data lock in panels | `src/Components/Common/LiveDataLock.js` |
| Resources settings page | `src/admin/Components/Resources.js`, `bpl-tools/hooks/useWPAjax` |

## Admin, CPT, shortcode
| Feature | Files |
|---|---|
| Dashboard page + assets | `includes/AdminMenu.php`, `src/admin/dashboard.js`, `dashboard.scss` |
| Routes / nav | `src/admin/Components/{App,Layout}.js`, `bpl-tools/Admin/*` |
| Dashboard content / changelog | `src/admin/utils/data.js` |
| Delete data on uninstall | `bpl-tools/Admin/Settings`, `includes/Options.php` (saveUninstallOption), `uninstall.php` |
| CPT + list ShortCode column | `includes/class-bpbcb-CPT.php`, `src/admin/shortcode/post.{js,scss}` |
| Shortcode render | `includes/class-bpbcb-ShortCode.php` |
| Editor ClipBoard | `src/admin/ClipBoard/shortCodeUI/ClipBoardCopy.js` + `ClipBoard.scss` |
| Pro guard (free stays idle while Pro is active) | `b-chart.php` |

## Legacy
| Feature | Files |
|---|---|
| Loader | `includes/class-bpbcb-Block.php` |
| CPT `bchart`, `[bchart]`, admin tweaks | `b-chart/bchart.php` |
| Metabox fields | `b-chart/inc/bchart-options.php`, `vendor/codestar-framework/` (shared bpl-codestar build, never edit here) |
| Rendering | `b-chart/public/assets/js/{chart.min.js (Chart.js 4.6.2),chart-config.js}`, `b-chart/public/assets/css/*` |
| Codestar assets (local) | `vendor/codestar-framework/assets/` (Font Awesome 7.3.1 in `assets/fontawesome/`) |
