# 04 — Block attributes & editor controls (`bpbcb/b-chart`)

Scope: `src/block.json`, `src/Components/Backend/**`, `src/Components/Panelitems/**`, `src/utils/{options,functions,data,barchatFunction,groupchartFunction,stackedFunction}.js`, `src/editor.scss`.
Covered elsewhere (referenced only): chart rendering (`Components/Common/theme/*`, `Common/Style.js`, `utils/style.js` CSS part), Live Data Hub + CSV/JSON import (`Common/FileUploadUtility.js`, `Common/LiveDataLock.js`, `utils/validation/*`, PHP live data), admin dashboard, legacy `b-chart/`.

---

## 1. Chart types (`themeStyle`)

Labels come from `themeOptions` (sidebar select) and `themePreview` (toolbar switcher) in `src/utils/options.js`. The renderer is picked by `Components/Common/theme/Theme.js` in the editor and by `Components/Frontend/Theme.js` on the front end.

| themeStyle | Label | Sub-type switch | Renderer | Data attribute(s) |
|---|---|---|---|---|
| `themeOne` | Bar Chart | `options.chartType`: `column` / `grouped` / `stacked`. For `column`, `options.orientation` is `vertical` or `horizontal` | `BarChartTheme/Condition.js` → `VerticalBarChart`, `HorizontalBarChart`, `GroupChart`, `StackedBarChart` | column: `columnBarData`. grouped/stacked: `categories` + `series` + `dataPoints` |
| `themeTwo` | Pie Chart | (donut / semi-circle are Pro-only) | `PieCharts.js` | `columnBarData` |
| `themeThree` | Line Chart | `options.lineChartType`: `multi` / `simple` | `LineCharTheme/LineCondition.js` → `MultiLineChart` / `SimpleLineChart` | multi: `categories`/`series`/`dataPoints`. simple: `columnBarData` |
| `themeFour` | Scatter Chart | `options.bubbleMode` (bubble chart) | `ScatterCharts.js` | `scatterData` (`{name,color,data:[{x,y,size,label,singleColor}]}`) |
| `themeFive` | Radar Chart | – | `RadarChart.js` | `scatterData`, reused (`{name,color,axiosData:[{axis}],data:[{value}]}`) |
| `themeSix` | Gauge Chart | `gaugeChartOptions.gaugeType`: full/half/quarter/semicircular | `GaugeChartTheme/GaugeChart.js` | `gaugeChartData` (thresholds) + `gaugeChartOptions` |
| `themeSeven` | Funnel Chart | `options.funnelOrientation` | `FunnelChartTheme/FunnelChart.js` | `columnBarData` |
| `themeEight` | Heatmap Chart | – | `HeatmapChartTheme/HeatmapChart.js` | `columnBarData`, with items shaped `{label, group, value}` |
| `themeNine` | Candlestick Chart | `options.candlestickChartType`: candlestick/hollow/ohlc/heikinashi/hlc/line/area | `CandlestickChartTheme/CandlestickChart.js` | `candlestickData` (`{d,o,h,l,c}`) |

Unknown `themeStyle`: the editor shows `<h2>Select a theme</h2>`; the front end falls back to the Bar `Condition`.

---

## 2. `block.json` attributes

Block metadata: apiVersion 3, `"version": "1.0.2"` (it does not match plugin 2.0.1), title `"bChart "` (trailing space), category `widgets`, supports `align: [wide, full]` and `html: false`, dynamic render through `render.php`, `viewScript: view.js`. `editorScript` also loads `wp-util`.

### 2.1 Top-level

| Attribute | Type | Default | Purpose |
|---|---|---|---|
| `alignment` | string | `center` | **Unused**: no code reads it |
| `themeStyle` | string | `themeOne` | Chart type (see §1) |
| `columnBarData` | array | 5 items `{label,value,color}` (T-Shirts…"Shoess") | Single-series data for column bar, pie, simple line, funnel and heatmap (heatmap uses `{label,group,value}`) |
| `categories` | array | Jan/Feb/Mar `{id,name,order}` | X categories for grouped/stacked bar and multi line |
| `series` | array | Electronics/Clothing/Home `{id,name,color,order}` | Series for grouped/stacked bar and multi line |
| `dataPoints` | array | 9 `{category_id,series_id,value}` | Value matrix linking a category to a series |
| `scatterData` | array | 2 series (Product A/B) | Scatter series, and also radar series |
| `gaugeChartData` | array | 4 thresholds `{min,max,color,label}` | Gauge colour bands |
| `gaugeChartOptions` | object | `gaugeChartSize{desktop:600,tablet:450,mobile:320}`, `title`, `minValue:0`, `maxValue:100`, `actualValue:75`, `gaugeType:'full'`, `needleStyle:'arrow'`, `showValue:'below'`, `valueFormat:'number'`, `animation:true`, `currencySymbol:''` | Gauge config. Live data merges into it (it is not replaced) |
| `candlestickData` | array | 1 candle (2026-03-01) | OHLC rows |
| `options` | object | see 2.2 | Behaviour, layout and text settings for every chart type, kept in one bag |
| `styles` | object | see 2.3 | Colours and typography |

### 2.2 `options` keys, grouped by purpose

| Group | Keys (block.json default) | Used by |
|---|---|---|
| Sub-type | `chartType:'column'`, `orientation:'vertical'`, `lineChartType:'multi'`, `candlestickChartType`, `funnelOrientation:'vertical'` | Bar, Line, Candlestick, Funnel |
| Titles | `chartTitle`, `chartSubTitle`, `chartTitleShow:false` (column bar and pie), `groupChartTitleShow:false` (all other types), `groupSubTitleShow:false` (every type) | all |
| Axis | `chartLabelShow:true`, `xAxisLabel`, `yAxisLabel`, `tickStep:15`, `showGrid`, `showGridX`, `showGridY`, `groupGridShow`, `xAxisType`, `yAxisType` | Bar, Scatter, Candlestick |
| Values/legend (mostly Pro) | `showValues`, `valueDisplay:'number'`, `groupValue`, `stackedValue`, `showLegend`, `groupShowLegend`, `pieShowLegend`, `showPercentages`, `showlabel`, `downloadButton:false` | Pro toggles. The renderers read them |
| Sizes (responsive `{desktop,tablet,mobile}`) | `barChartWidth`, `barChartHeight`, `groupChartWidth`, `groupChartHeight`, `multiChartWidth`, `multChartHeight` (sic), `pieWidth`, `heatmapWidth`, `heatmapHeight`. Not in block.json, but written by `allStyles`: `radarChartSize`, `candlestickChartWidth`, `candlestickChartHeight` | per type |
| Bar | `borderRadius`, `groupBorderRadius:4`, `stackBorderRadius`, `stackBarSpace` | Bar |
| Pie | `pieChartSize:200`, `startAngle:-90`, `borderSpacing:2`, `labelPosition:'outside'`, `explodedSegments:[]`, `explodeDistance:10`, `donutMode`, `isSemiCircle`, `donutThickness` | Pie |
| Line | `lineChartStyle:'dashed'`, `curveType:'linear'`, `tension:0.4`, `lineWidth:2`, `lineColor`, `pointStyle`, `pointSize`, `fillArea:'none'`, `fillOpacity` | Line (plus Scatter/Radar point keys) |
| Scatter | `pointColor:false`, `bubbleMode:false`, `lineShow`, `showLines`, `singleLinecolor`. Only in allStyles: `bubbleScale` | Scatter |
| Radar | `polygonFill:false`. Only in allStyles: `radarRotation`, `concentricGridLines` | Radar |
| Funnel | `neckWidth:5`, `funnelGap:3`, `funnelShowPercentages`, `funnelShowLabels`. Only in allStyles: `funnelDownText:'Drop'` | Funnel |
| Heatmap | `cellShape:'square'`, `cellSpacing:2`, `colorScale:'sequential'`, `heatmapColors[3]`. Only in allStyles: `showXAxis`, `showYAxis`, `animation` | Heatmap |
| Candlestick | `currencySymbol`, `upColor:'#16a34a'`, `downColor:'#dc2626'` | Candlestick |

### 2.3 `styles` keys

`backgroundColor`, `gridColor`, `groupGridLineColor`, `axisLineColor`, `groupAxisLineColor`, `toolTipLineColor`, `titleColor` + `titleTypo`, `groupSubTitleColor` + `groupSubTitleTypo`, `valueColor` + `valueTypo`, `textColor` + `textTypo`, `gridLabelColor` + `gridLabelTypo`, `legendLabelColor` + `legendLabelTypo`, `legendValueColor` + `legendValueTypo`, `statBgColor`, `statTextColor` + `statTextTypo`, `statValueTypo`, `candlestickLabelColor`. Each typo object has the bpl-tools Typography shape: `{fontFamily, fontCategory, fontWeight, fontSize{desktop,tablet,mobile}, fontStyle, textTransform, textDecoration, lineHeight, letterSpace}`.
Pie also uses `pieLabelColor`, `pieLabelTypo` and `pieValueTypo`. These exist only in `allStyles.themeTwo.styles`, not in block.json.

---

## 3. Edit flow (`src/Components/Backend/Edit.js`)

1. `withSelect` injects `device` (from `core/editor.getDeviceType()`, lower-cased), `currentPostId` and `bpivbType` (the post type).
2. Live Data Hub (details in the live-data doc):
   - On every `themeStyle` change, if `window.bpbcbLiveData.themeNonce` is set, it runs `useWPAjax('bpbcb_get_live_theme_data').saveData({themeStyle})` and clears `liveAttributes`.
   - An answer is applied only when `liveThemeData.themeStyle === themeStyle`. This guards against out-of-order replies. The answer also updates `window.bpbcbLiveData.source`.
   - It listens for the window event `bpbcbLiveDataToggled`, which General.js fires: off clears the live values, on re-fetches them.
   - `liveDataReachesLayout()`: live data feeds only `columnBarData`-style layouts. It returns false for `themeOne` + grouped/stacked and for `themeThree` + multi.
   - `viewAttributes = {...attributes, ...liveAttributes}` (with `gaugeChartOptions` deep-merged). This copy is used only for display. It is never written with `setAttributes`.
3. Render:
   - `<Settings attributes setAttributes activeIndex device isLiveData hasLiveData/>`. This holds the InspectorControls and BlockControls. It gets the **real** attributes.
   - Inside `useBlockProps()`:
     - `<Style attributes={attributes} id="block-{clientId}">`, the CSS generator. It gets the real attributes, not the live view.
     - `<ClipBoard shortCode="[bpbcb_chart id=POSTID]">`, shown only when editing a `bpbcb_chart` CPT post.
     - `<div class="bp-bchart-block"><Theme attributes={viewAttributes} setAttributes device/></div>`.
4. `activeIndex` is local state (`useState(0)`) and is passed down to ItemsPanel. Nothing ever calls `setActiveIndex`.

### Settings shell (`Settings/Settings.js`)
- InspectorControls → `TabPanel` (`generalStyleTabs`: General / Style, `tabController` from bpl-tools) → `General` / `Style`, then `<AdvertiseCard planLink={pricingUrl}/>`. The card always shows.
- BlockControls → `BplBlockPreview` (`Settings/BlockPreview/BplBlockPreview.js`): a `ToolbarGroup` with one text button per `themePreview` entry. The active button gets `#146EF5`. Clicking calls `updateStyle()`. The `img` URLs in `themePreview` are not used. `proValues` is empty and `premiumProps` is never passed, so no "Pro" badge appears. Styles are in `BlockPreview/style.scss`, with classes deliberately prefixed `bpbcb` to avoid clashing with bpl-tools' own BplBlockPreview.

### Switching chart type: `updateStyle(newStyle, attributes, setAttributes, allStyles)` (`utils/functions.js`)
Both the sidebar "Chart Type" select and the toolbar call it. For the target theme it **overwrites** `options`, `styles` and that theme's data attributes with `allStyles[newStyle]` (`utils/style.js`):

| Target | Attributes replaced |
|---|---|
| themeOne, themeThree | columnBarData, categories, series, dataPoints, options, styles |
| themeTwo, themeSeven, themeEight | columnBarData, options, styles |
| themeFour, themeFive | scatterData, options, styles |
| themeSix | gaugeChartData, gaugeChartOptions, options, styles |
| themeNine | candlestickData, options, styles |

The `|| attributes.x` fallbacks never run, because every `allStyles` entry defines those keys. Defaults on switch: themeOne → `chartType:'column'`, `orientation:'vertical'`. themeThree → `lineChartType:'multi'`. themeNine → `candlestickChartType:'candlestick'`. A brand-new block uses the block.json defaults, which differ slightly from `allStyles.themeOne` (for example `borderRadius` `''` vs `4`, and tablet `barChartHeight` 500 vs 400).

---

## 4. Settings tabs

Most controls write with `setAttributes({ options: updateData(options, val, key[, device]) })` (immer path setter). Responsive controls use the bpl-tools `<Device/>` switcher, which changes the editor preview device. That device is the `device` key written.

### 4.1 General tab (`Settings/General/General.js`)
Always present:
1. **Live Data Hub** panel. Shown only if `bpbcbLiveData.nonce` is set (users with `manage_options`). It has the hub toggle (ajax `bpbcb_save_live_data_hub`), "Sync every" (ajax `bpbcb_save_live_data_interval`, 1 min–24 h), a status text, "Refresh now" (ajax `bpbcb_clear_live_data_cache`) and a "Setup page" link (`pricingUrl` with `#/pricing` replaced by `#/resources`). These are site-wide options, not block attributes.
2. **Chart Type** panel: `SelectControl(themeOptions)` → `updateStyle`, plus a warning Notice about styles reverting when you switch.
3. Panels for the current type:

| Theme / mode | Component(s) | Panels → controls (attribute written) | Free-tier Pro notice lists |
|---|---|---|---|
| themeOne (always) | `BarChartGeneral` | **Bar Chart Type**: type select (`options.chartType`). Column + vertical only: Width UnitControl (`barChartWidth[device]`), Height Range 200–1400 (`barChartHeight[device]`) | – |
| themeOne · column | `BarChartGeneral` | **Bar Chart Settings**: Orientation (`orientation`), Title toggle (`chartTitleShow`), Title (`chartTitle`), Subtitle (`chartSubTitle`), Subtitle toggle (`groupSubTitleShow`), "Axios" toggle (`chartLabelShow`), X/Y axis label (`xAxisLabel`/`yAxisLabel`; the labels swap when horizontal). **Bar Chart Data** (in LiveDataLock): FileUploadUtility (themeSeven validators), DownloadButton, ItemsPanel `columnBarData` → `Panelitems` | Value show, Value format, Grid, Legend, Download button |
| themeOne · grouped | `BarChartGeneral` + `GroupChartGeneral` | `CommonData` (below) plus **Group Chart Settings**: Width % (`groupChartWidth[device]`), Height 0–2000 (`groupChartHeight[device]`), Title (`chartTitle`), Title toggle (`groupChartTitleShow`), Subtitle and its toggle | same as column |
| themeOne · stacked | `BarChartGeneral` + `StackChartGeneral` | `CommonData` plus **Stack Chart Settings**: same controls as Group, writing the same `groupChart*` keys | + Stack space |
| themeTwo | `PieChartGeneral` | **Pie Chart Header**: `chartTitleShow`, `chartTitle`, `groupSubTitleShow`, `chartSubTitle`. **Pie Chart Settings**: Size 200–600 (`pieChartSize`), Width (`pieWidth[device]`), Start Angle 0–360 (`startAngle`, hidden if `isSemiCircle`), Border Spacing 0–10 (`borderSpacing`), Label Position inside/outside (`labelPosition`), one "Segments Separate" checkbox per item (`explodedSegments`, an array of indexes), Distance 0–50 (`explodeDistance`, shown when any segment is exploded). **Pie Chart Data** (locked): upload, download, ItemsPanel `columnBarData` | Legend, Value format, Semi circle, Donut, Download |
| themeThree · multi | `MultGeneral` | **Line Chart Type**: `lineChartType`, `chartTitle`, `groupChartTitleShow`, `chartSubTitle`, `groupSubTitleShow`. **Mult Chart Settings**: Width % (`multiChartWidth[device]`), Height 300–2000 (`multChartHeight[device]`), Line Style (`lineChartStyle`), Line Width 1–10 (`lineWidth`), Curve Type (`curveType`), Tension 0–1 when smooth (`tension`). Then `CommonData`. A `useEffect` resets `fillArea` 'between' → 'none' when the curve is smooth | Legend, Download, Point style/size, Fill area |
| themeThree · simple | `SimpleGeneral` | **Simple Chart Settings**: Width %, Height, Line Style, Line Width (same keys as multi). **Single Chart Data** (locked): upload, download, ItemsPanel `columnBarData`. **No `lineChartType` selector** | Line colour, Curve, Point style/size, Fill area |
| themeFour | `ScatterGeneral` | **Scatter Chart Header**: Width % (`multiChartWidth`), Height (`multChartHeight`), title/subtitle and their toggles (`groupChartTitleShow`/`groupSubTitleShow`). **Scatter Chart Settings**: Point Style (`pointStyle`, `scatterPointStyle`), Point Size 3–10 (`pointSize`, shown only when `bubbleMode === false`). **Single Chart Data** (locked): the component has its own inline `<input type=file>` with `validateCSVFile`/`validateJSONFile`, plus a download button and ItemsPanel `scatterData` | Axis labels, Legend, Download, Show line, Grid X/Y |
| themeFive | `RadarChartGeneral` | **Radar Chart Header**: title/subtitle and their toggles. **Radar Chart Settings**: Size 0–1000 (`radarChartSize[device]`), Point Style (`radarPointStyle`), Point Size 2–10, Rotation 0–180 (`radarRotation`), Polygon Fill (`polygonFill`). **RadarChart Data** (locked): inline upload (`validateThemeFiveCSV`, `themeFiveJSON`), download, ItemsPanel `scatterData`. Exports a `convertRadarData()` helper that nothing uses | Download, Angular/Radial grid lines |
| themeSix | `GaugeGeneral` | **Gauge Chart Settings**: Size 300–800 (`gaugeChartOptions.gaugeChartSize[device]`), Title (`options.chartTitle`), toggles, Gauge Type (`gaugeChartOptions.gaugeType`), Needle Style (`needleStyle`), Min/Max value (`minValue`/`maxValue`). **Gauge Chart Data** (locked): inline upload with its own `validateGaugeJSON`/`parseGaugeCSV` (CSV header must be exactly `label,min,max,color`), download, ItemsPanel `gaugeChartData` (design `all`) | Animate, **Actual value**, Value format, Show value, Download |
| themeSeven | `FunnelChartGeneral` | **Funnel Chart Settings**: title/subtitle and their toggles, Funnel Down Text (`funnelDownText`), Width %, Height (`multiChart*`), Orientation (`funnelOrientation`). **Funnel Chart Stages** (locked): upload (themeSeven validators), download, ItemsPanel `columnBarData` | Labels, Percentages, Gap, Neck width, Download |
| themeEight | `HeatmapGeneral` | **Heatmap Chart Settings**: title/subtitle and their toggles, Cell Shape (`cellShape`), Cell Spacing 0–20, Show X/Y Axis (`showXAxis`/`showYAxis`), Animate (`animation`), Width (`heatmapWidth[device]`), Height 300–1200 (`heatmapHeight[device]`). **Heatmap Data** (locked): upload (themeEight validators; also accepts `{columnBarData:[…]}`), download, ItemsPanel `columnBarData` with items `{label,group,value}` | Values, Value format, Legend, Color scale, Download |
| themeNine | `CandlestickChartGeneral` | **Candlestick Chart Settings**: Chart Type (`candlestickChartType`, 7 options), title/subtitle toggles (these default to on via `!== false`), Show Axis Labels (`chartLabelShow`), Up/Down colour (`upColor`/`downColor`), Width (`candlestickChartWidth[device]`), Height 200–1200 (`candlestickChartHeight[device]`). **Candlestick Chart Data** (locked): upload (themeNine validators), download, ItemsPanel `candlestickData` → `CandlestickPanelItems` | Stats, Grids, Currency, Download |

**Data repeaters**
- `ItemsPanel` (bpl-tools, `design="sortable"`) handles add, remove, duplicate and drag-sort on `attributes[arrKey]`. Per-item fields come from `ItemSettings`:
  - `Components/Panelitems/Panelitems.js`:
    - column bar, pie, funnel, heatmap, simple line: Name, Group (heatmap only), Value, Color (not shown for heatmap).
    - themeFour: Name, a `pointColor` toggle (per-point `singleColor` vs series `color`), a `bubbleMode` toggle (note: these write `options`, not the item), per-point Bubble Size, X, Y and Label, Duplicate/Remove/Add point.
    - themeFive: Name, Color, per-axis Axis Name (`axiosData[i].axis`) and Value (`data[i].value`), Duplicate/Remove/Add axis.
    - themeSix: Label, Min, Max, Color.
  - `CandlestickPanelItems.js`: Date `d`, Open/High/Low/Close (cast with `Number`).
- `Settings/General/CommonData/CommonData.js` is the matrix editor for grouped/stacked bar and multi line:
  - **Add or Remove Datasets** panel: upload/download (its own `validateCommonCSV`/`validateCommonJSON`, accepting `{categories,series,dataPoints}` or row arrays `[{category,series,value,color}]`, which `convertRowsToChartData` turns into safe ids). Then rename, remove or duplicate each category. "Add New Dataset" adds a category, filling values `(i+1)*10`. Then one collapsible panel per category with a NumberControl per series (`dataPoints` value, `parseInt`).
  - **Series (Bars/Lines)** panel: Name, Color, Remove, Duplicate. "Add New Series" fills every category with 35 and picks a palette colour.

### 4.2 Style tab (`Settings/Style/Style.js`)
Every panel starts with a Bg Color control (`SolidBackground` → `styles.backgroundColor`). The Title and Subtitle colour/typography controls appear only when the matching show-toggle is on.

| Theme / mode | Component | Controls → `styles` keys (unless noted) |
|---|---|---|
| themeOne · column | `BarChartStyle` | bg. Title (`titleColor`/`titleTypo`, needs `chartTitleShow`). Subtitle (`groupSubTitle*`, needs `groupSubTitleShow`). `gridColor`, `axisLineColor`, "Axis Color" `valueColor` + `valueTypo`, `textColor` + `textTypo`, Radius → `options.borderRadius` 0–100 |
| themeOne · grouped | `GroupChartStyle` | bg, title (needs `groupChartTitleShow`), subtitle, `gridLabelColor`/`gridLabelTypo`, `groupAxisLineColor`, `groupGridLineColor`, Radius → `options.groupBorderRadius` |
| themeOne · stacked | `StackedChartStyle` | same as Group. Radius → `options.stackBorderRadius` |
| themeTwo | `PieChartStyle` | `pieLabelColor`, `pieLabelTypo`, `pieValueTypo`, title (needs `chartTitleShow`), subtitle, "Legend Bg Color" → `backgroundColor`, `gridLabelColor`/`gridLabelTypo` |
| themeThree · multi | `MultiStyle` | bg, title, subtitle, `legendLabelColor`/`Typo`, `groupAxisLineColor`, `gridLabelColor`/`Typo`, `toolTipLineColor`, plus an info Notice "check the frontend" |
| themeThree · simple | `SimpleStyle` | bg, title, subtitle, `legendLabel*`, `axisLineColor`, `valueColor`/`valueTypo` |
| themeFour | `ScatterChartStyle` | bg, title, subtitle, `legendLabel*`, "Axis Grid Color" `axisLineColor`, `valueColor`/`valueTypo` |
| themeFive | `RaderChartStyle` | same set as Scatter |
| themeSix | `GaugeChartStyle` | bg, title, subtitle, `legendValueColor`/`Typo`, `legendLabelColor`/`Typo`, "Actual Value" `valueTypo`/`valueColor` |
| themeSeven | `FunnelChartStyle` | bg, title, subtitle, `legendLabel*`, `legendValue*`, "Drop Rate" `valueTypo`/`valueColor` |
| themeEight | `HeatmapChartStyle` | bg, title, subtitle, "Axis Label" → `legendLabelColor`/`Typo`, "Cell Value" → `valueColor`/`Typo` |
| themeNine | `CandlestickChartStyle` | bg, title, subtitle, `gridColor`, "Axis Text" `candlestickLabelColor`, `statBgColor`, `statTextColor`, `statTextTypo`, `statValueTypo`. The PanelBody has no `bPlPanelBody` class |

No Style-tab control writes `styles.textColor`/`textTypo`, `toolTipLineColor` or `legendValue*`, except the panels listed above.

---

## 5. Helper utils

| File | Exports | Notes |
|---|---|---|
| `utils/options.js` | `generalStyleTabs`, `themeOptions`, `barChartType`, `barChartOptions`, `barChartValueFormat`, `pieChartValueFormat` (inside/outside), `pieValueDisplayOptions`, `lineChartType`, `lineChartStyle`, `curveType`, `pointStyle`, `fillAreaType`, `singleFillAreaType`, `scatterPointStyle`, `radarPointStyle`, `gaugeChartType`, `needleStyle`, `showValue`, `gaugeChartValueFormat`, `cellShape`, `colorScale`, `heatmapValueFormat`, `themePreview` | Several lists are used only by Pro controls |
| `utils/functions.js` | `updateData(attr, value, ...path)` (immer; creates missing objects along the path), `updateStyle()` (§3) | Bar and Heatmap style panels import the **bpl-tools** `updateData` instead |
| `utils/data.js` | `pricingUrl` | Reads the global `bpbcbPricingUrl` (was `bpcbpricingurl`) (printed by `b-chart-block.php`), else `'#'` |
| `utils/barchatFunction.js` | `useFrontendDevice` (≤480 mobile, ≤768 tablet), `useChartDimensions(ref,{barChartHeight})` (ResizeObserver width), `formatValue(v,max,'percent'\|…)`, `downloadCSV(data, themeStyle, chartType)`, `downloadJSON`, `downloadPNG(svgRef)` | Download helpers for single-series, scatter, radar, gauge and candlestick |
| `utils/groupchartFunction.js` | `getNiceStep`, `useUnifiedDevice(editorDevice)` (≤640/≤1024), `downloadCSV(categories,series,dataPoints)`, `downloadJSON`, `downloadPNG(svgEl)` | Used for grouped/stacked/multi data and for funnel/heatmap PNG |
| `utils/stackedFunction.js` | `getFrontendDevice()` (≤640/≤1024), `dedupeData(points)`, `getTooltipX/Y` | `getTooltipX/Y` are unused |
| `utils/download/DownloadButton.js` | Editor-side "download sample data" button. It uses the two download sets above | (not in scope; referenced) |
| `editor.scss` | Inspector styles scoped to `.wp-block-bpbcb-b-chart`: upload/download box, `.bpl-error` message box, scatter point action buttons | `$primaryColor` is declared but unused |

---

## 6. Pro / upsell points (free build)

- `<AdvertiseCard planLink={pricingUrl}/>` is shown at the bottom of every inspector (`Settings.js`).
- Every settings panel has a `<Notice status="premium">` listing Pro-only controls (see the §4.1 table). The free code does not render those controls, but the renderers still read the keys (for example `options.downloadButton`, `showValues`, `donutMode`), so data imported from Pro would still take effect.
- `BplBlockPreview` has a `proValues` mechanism. The array is empty, so no chart types are locked.
- `Panelitems.js` has `proThemes = ['themeSeven','themeEight']` / `isProTheme`. Both branches render identical, fully editable controls, so this is a leftover with no effect.
- `premiumProps` is passed through `Style.js` to every style panel but is always `undefined`. No `isPremium` check exists anywhere in scope.
- `LiveDataLock` is not a Pro lock. It greys out and `inert`s the data panels while the Live Data Hub feeds the chart (`isLiveData`).

---

## 7. Gotchas, risks and bugs

1. **Switching chart type destroys data and settings.** `updateStyle` (`utils/functions.js:22-94`) replaces `options`, `styles` **and** the data arrays with `allStyles` defaults. The `||` fallbacks never fire. The Notice in `General.js:201-206` says changes "are not lost and will be restored when the page is reloaded", which holds only if the post is not saved after switching. Data (for example `columnBarData`) is lost as well, not just style and text. Pie/Funnel/Heatmap/Column/Simple line all share `columnBarData`, so moving between them also swaps the data shape (heatmap uses `{label,group,value}`).
2. **Simple line is a dead end.** `SimpleGeneral.js` has no `lineChartType` selector (only `MultGeneral.js:34-45` has one). After choosing "Simple", the only way back to Multi is switching chart type away and back, which resets everything (see #1).
3. **Unsafe nested reads crash the inspector** when a key is missing: `options?.barChartWidth[device]` (`BarChartGeneral.js:44,59`), `groupChartWidth/Height[device]` (`GroupChartGeneral.js:21,36`, `StackChartGeneral.js:20,35`), `multiChartWidth/multChartHeight[device]` (`SimpleGeneral.js:28,43`, `MultGeneral.js:105,120`, `ScatterGeneral.js:136,151`, `FunnelChartGeneral.js:86,101`), `pieWidth[device]` (`PieChartGeneral.js:104`), `radarChartSize[device]` (`RadarChartGeneral.js:191`). They are safe only while `options` comes from `allStyles` or block.json. Live, imported or legacy data without those keys throws a TypeError.
4. `radarChartSize` default has only `desktop` (`utils/style.js` themeFive). Tablet and mobile start undefined, and the control shows an empty slider.
5. `Panelitems.js:73` decides which fields to show from `options.chartType === 'column'` or `options.lineChartType === 'simple'`, regardless of `themeStyle`. It relies on `updateStyle` having swapped the whole `options` object. `Panelitems.js:17` (`scatterData[index]` → `item.data`) crashes if `index` is out of range.
6. Scatter and radar number inputs store **strings**: `updateData(scatterData, v, …,'x'|'y'|'value')` with no `Number()` (`Panelitems.js:288,298,399`). Gauge min/max use `parseFloat(val)`, so an empty input stores `NaN` (`Panelitems.js:472,485`). `CommonData` stores `parseInt`, which drops decimals (`CommonData.js:132`).
7. `CommonData.updateDataPoint` silently ignores a category/series pair that has no `dataPoints` row (`CommonData.js:129`). After an upload with missing cells, those cells can't be edited.
8. Scatter toggle label is inverted or confusing: "SingleColor" shows when `pointColor` is true, which actually enables per-point colours (`Panelitems.js:209`). New scatter points and items use the key `color`, while existing data uses `singleColor` (`Panelitems.js:344`, `ScatterGeneral.js:399,406`).
9. Radar new-item colour ``#${Math.floor(Math.random()*16777215).toString(16)}`` can produce fewer than 6 hex digits, which is an invalid colour (`RadarChartGeneral.js:285`). Random values are also generated on every render.
10. React key problems: fragments in `.map` have no key (`CommonData.js:537-539`, where the key sits on the inner `PanelRow` along with a stray boolean prop `components-panel__row`; `Panelitems.js:384`, where the key sits on the inner div).
11. i18n: `__()` is called with template literals (`CommonData.js:370,375,380,385,540,564,570`, `Panelitems.js:209,284,294`), so those strings can't be translated. Wrong text domains: `'grouped-bar-chart'` (`CommonData.js:522`) and `'image-viewer'` (`PieChartGeneral.js:193`). Some `__()` calls have no domain (`ScatterGeneral.js:109,116`, `RadarChartGeneral.js:111,118`).
12. `handleDataUpdate` in several panels does `setAttributes({...attributes, columnBarData})` (for example `BarChartGeneral.js:18`, `PieChartGeneral.js:28`, `ScatterGeneral.js:57`, `GaugeGeneral.js:166`). This rewrites every attribute. In the editor, `attributes` is the real (non-live) set, so it is harmless today, but it is fragile.
13. `Style` (the CSS generator) gets the raw `attributes` while `Theme` gets `viewAttributes` (`Edit.js:111,114`). Live values never affect CSS. That is fine today, but keep it in mind if styles ever depend on data.
14. `activeIndex` is never updated (`Edit.js:36`). The `alignment` attribute is unused. `convertRadarData` (`RadarChartGeneral.js:13`) and `getTooltipX/Y` are unused. The `themePreview` image URLs are unused.
15. Device breakpoints disagree: `useFrontendDevice` uses 480/768 (`barchatFunction.js:5-6`), while `useUnifiedDevice`/`getFrontendDevice` use 640/1024. The same page can pick a different device per chart type.
16. Heatmap Height fallback is 600/450/320 (`HeatmapGeneral.js:170`) while the defaults are 350/300/250. Heatmap's "Width(%)" label sits on a multi-unit control. Candlestick title/subtitle toggles read `!== false`, so they show as on when the key is missing, unlike every other theme.
17. Two different `updateData` implementations are in use (local `utils/functions.js` vs bpl-tools in `BarChartStyle.js:4` and `HeatmapChartStyle.js:4`). They behave slightly differently around arrays.
18. `block.json` `"version": "1.0.2"` is out of step with plugin 2.0.1. That affects asset cache-busting if it is used as the script version. The title has a trailing space, and the sample label "Shoess" is misspelled.
19. Gauge "Actual Value" (`gaugeChartOptions.actualValue`) can't be edited in the free UI (Pro). Only the default 75 or a Live Data value applies.
