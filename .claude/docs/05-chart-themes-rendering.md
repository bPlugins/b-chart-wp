# 05 — Chart themes & rendering (bChart 2.0.1, block `bpbcb/b-chart`)

Scope: how the chart is drawn in the editor and on the front end, the nine themes, how CSS is generated, and the download feature.
Related docs (written separately): attributes & inspector controls, Live Data Hub + CSV/JSON import, admin dashboard, legacy `b-chart/` shortcode folder, PHP backend (`03-php-backend.md`), build (`09-build-dependencies.md`).

**No chart library.** `package.json` has only `immer` and `react-router-dom` as dependencies. Every chart is hand-written React that outputs **inline SVG**. The one exception is the candlestick chart, which draws on a **2D `<canvas>`**. All layout maths (scales, ticks, arcs, paths) lives in the components.

---

## 1. Rendering pipeline

### Front end
1. `src/render.php`: `wp_unique_id('BpbcbBChart-')` makes the id. If `BPBCB_Live_Data` exists, live attributes are merged in here (`gaugeChartOptions` is deep-merged, every other key is replaced). The output is an **empty** `<div {get_block_wrapper_attributes()} id="BpbcbBChart-N" data-attributes='{json}'>`. There is no server-side SVG, so search engines and no-JS visitors see no chart.
2. `src/view.js` (block `viewScript`, which also imports `style.scss` → `build/view.css`, the block `style`): on `DOMContentLoaded` (or at once if the DOM is already parsed, since 2026-12-05) it loops over `.wp-block-bpbcb-b-chart`, runs `JSON.parse(dataset.attributes)`, then `createRoot(el).render(<Style attributes id={el.id}/> + <div class="bp-bchart-block"><Theme attributes/></div>)`, then removes `data-attributes`.
3. `src/Components/Frontend/Theme.js`: a `themeMap` object looks up `themeStyle`. An unknown value **falls back to `Condition` (the bar chart)**.
4. No `device` prop reaches the themes on the front end. Each theme works out the device itself from `window.innerWidth` (see Responsive below).

### Editor
- `src/Components/Backend/Edit.js` renders `<Settings/>` (inspector, other doc) and `<div {...useBlockProps()}>` containing `<Style attributes id={"block-"+clientId} device/>` + `<div class="bp-bchart-block"><Theme attributes={viewAttributes} setAttributes device/></div>`.
- `src/Components/Common/theme/Theme.js` dispatches with a `switch`. An unknown value renders `<h2>Select a theme</h2>`, which differs from the front-end fallback.
- `device` = `core/editor` `getDeviceType().toLowerCase()`, so the editor's preview toggle sets the device-specific heights and sizes.
- Live data in the editor: `viewAttributes` = attributes merged with the AJAX result of `bpbcb_get_live_theme_data`. A `bpbcbLiveData` toggle event triggers a refetch. This is display-only and is never saved. `Style` always gets the saved `attributes`, not `viewAttributes`.
- On a `bpbcb_chart` CPT screen a `ClipBoard` shortcode helper is shown above the chart.

### Live data inside themes
There is **none**. Themes are pure functions of their props: no polling, fetch or listeners. Refreshing happens only in `Edit.js` (editor) or at page render in `render.php` (front end, once per request).

---

## 2. Theme dispatch table

| themeStyle | Component (src/Components/Common/theme/…) | Sub-dispatch | Render tech | Data attributes used | Key option/style keys |
|---|---|---|---|---|---|
| themeOne | `BarChartTheme/Condition.js` | `options.chartType`: `column` → `orientation` `horizontal` ? `HorizontalBarChart` : `VerticalBarChart`; `grouped` → `GroupChart`; `stacked` → `StackedBarChart` | SVG | column: `columnBarData[{label,value,color}]`; grouped/stacked: `categories[{id,name,order}]`, `series[{id,name,color,order}]`, `dataPoints[{category_id,series_id,value}]` | `barChartHeight[dev]`, `barChartWidth[dev]`, `groupChartHeight/Width[dev]`, `showGrid`, `showValues`, `valueDisplay` (`number`/`percent`), `borderRadius`, `groupBorderRadius`, `stackBorderRadius`, `stackBarSpace`, `stackedValue`, `groupValue`, `groupGridShow`, `showLegend`/`groupShowLegend`, `chartLabelShow`, `x/yAxisLabel`, `chartTitleShow` / `groupChartTitleShow`, `groupSubTitleShow`, `downloadButton`; styles `gridColor`, `valueColor`, `axisLineColor`, `textColor` |
| themeTwo | `PieCharts.js` | `donutMode`, `isSemiCircle` | SVG (viewBox, scales to width) | `columnBarData` | `pieChartSize`, `donutThickness` (%), `startAngle`, `explodedSegments[]`, `explodeDistance`, `borderSpacing`, `labelPosition` (`inside`/`outside`/`none`), `showlabel`, `pieValueDisplay` (`percentage`/`number`/`both`), `pieShowLegend`, `pieWidth[dev]`; styles `pieLabelColor` |
| themeThree | `LineCharTheme/LineCondition.js` | `options.lineChartType === 'multi'` ? `MultiLineChart` : `SimpleLineChart` | SVG | simple: `columnBarData`; multi: `categories`/`series`/`dataPoints` | `multChartHeight[dev]`, `multiChartWidth[dev]`, `curveType` (`linear`/`step`/`smooth`), `tension`, `fillArea` (`none`/`start`/`end`/`between`, where `between` is multi only), `fillOpacity`, `lineWidth`, `lineColor` (simple), `lineChartStyle` (`dashed`/`dotted`), `pointStyle` (`circle`/`square`/`triangle`/`plus`/`star`/`none`), `pointSize`, `showLegend`; styles `axisLineColor`, `toolTipLineColor` |
| themeFour | `ScatterCharts.js` | `bubbleMode` | SVG | `scatterData[{name,color,data[{x,y,size,label,singleColor}]}]` | `multChartHeight[dev]`, `multiChartWidth[dev]`, `x/yAxisType` (`logarithmic`), `pointStyle` (+`diamond`; no default, so an unknown style draws nothing), `pointSize`, `bubbleScale`, `pointColor` (use per-point `singleColor`), `showLines` + `lineShow` (true = one line per series, false = one combined line in `singleLinecolor`), `lineWidth`, `showGridX/Y`, `showLegend` |
| themeFive | `RadarChart.js` | — | SVG + `<foreignObject>` tooltip | **`scatterData`** (shared with scatter) `[{name,color,axiosData[{axis}],data[{value}]}]` | `radarChartSize[dev]` (else ResizeObserver), `radarRotation`, `concentricGridLines` (1–10), `polygonFill`, `pointStyle`, `pointSize`, `showGridX/Y`; styles `axisLineColor` |
| themeSix | `GaugeChartTheme/GaugeChart.js` (named export `GaugeChart`) | `gaugeType` `full`/`half`/`semicircular`/`quarter` | SVG | `gaugeChartOptions{actualValue,minValue,maxValue,chartSize\|gaugeChartSize[dev],gaugeType,needleStyle,showValue,valueFormat,currencySymbol,animation}`, `gaugeChartData[{label,min,max,color}]` (thresholds) | `needleStyle` `arrow`/`line`/`triangle`, `showValue` `inside`/`below`, `valueFormat` `percentage`/`currency` |
| themeSeven | `FunnelChartTheme/FunnelChart.js` → `renderVerticalFunnel.js` / `renderHorizontalFunnel.js`, `funnelHelpers.js` | `funnelOrientation` (default horizontal) | SVG | `columnBarData` | `multChartHeight[dev]`, `multiChartWidth[dev]` (%), `neckWidth` (%), `funnelGap`, `funnelShowLabels`, `funnelShowPercentages`, `funnelDownText`; styles `valueColor` |
| themeEight | `HeatmapChartTheme/HeatmapChart.js` + `heatmapHelpers.js` | — | SVG | `columnBarData[{label (x), group (y), value}]` | `heatmapWidth/Height[dev]`, `colorScale` (`sequential`/`diverging`/`custom`) + `heatmapColors[]` (≥3), `cellShape` (`circle`/`rounded`), `cellSpacing`, `valueFormat` (`percent` = position between min and max), `showValues`, `showXAxis`, `showYAxis`, `showLegend`, `animation`; styles `valueColor`, `backgroundColor`, `legendLabelTypo`/`valueTypo` font sizes (also used in layout maths) |
| themeNine | `CandlestickChartTheme/CandlestickChart.js` (`ChartExplorer`) + `CandlestickRenderer.js` (`drawChart`) + `CandlestickUtils.js` | `candlestickChartType`: `candlestick`/`hollow`/`ohlc`/`hlc`/`line`/`area`/`heikinashi` | **Canvas 2D** (DPR-scaled) | `candlestickData[{d,o,h,l,c}]` (`d` parsed in several date formats by `parseDate`) | `candlestickChartHeight/Width[dev]`, `upColor`/`downColor`, `currencySymbol`, `showGrid`, `chartLabelShow`, `showStats`; styles `gridColor`, `candlestickLabelColor`, `statBgColor`, `statTextColor` |

Several themes share attributes. `columnBarData` feeds bar column, pie, simple line, funnel and heatmap. `scatterData` feeds scatter and radar (different shapes). Switching theme through the toolbar (`BplBlockPreview` → `updateStyle()` in `src/utils/functions.js`) **overwrites** that theme's data, `options` and `styles` with the preset from `src/utils/style.js` (`allStyles`). User data does not survive a theme switch.

---

## 3. Per-chart notes

### Common patterns (all SVG themes)
- **Header**: `<h2>` title and `<h3>` subtitle. The flag names are inconsistent: `chartTitleShow` (bar column and pie) versus `groupChartTitleShow` (the rest). Subtitle is always `groupSubTitleShow`.
- **Legend**: HTML, not SVG, so it is never part of the PNG export.
- **Download**: each theme has its own `<select>` + `<button class="chart-download-btn">`, shown when `options.downloadButton` is on (§5).
- **Tooltips**: an absolutely positioned HTML `<div>` inside a `position:relative` wrapper. It is placed from `clientX/Y − wrapper rect (+ scrollLeft)` and kept inside the edges by hand. Exceptions: radar (SVG `<foreignObject>`), funnel (SVG `<g>` whose transform is set directly on the DOM node), candlestick (HTML over the canvas, with `hoveredIdx` triggering a canvas redraw).
- **Width**: a `ResizeObserver` on the wrapper. When content is wider than the container (fixed bar, point or cell width), the SVG gets wider than the container and the wrapper scrolls horizontally (`overflow-x:auto`).
- **Device detection** (three different implementations):
  - `useFrontendDevice()` in `src/utils/barchatFunction.js`: ≤480 mobile, ≤768 tablet, listens to resize. Used by Vertical/Horizontal bar.
  - `useUnifiedDevice(editorDevice)` in `src/utils/groupchartFunction.js`: ≤640 / ≤1024, uses the editor device if given. Used by GroupChart.
  - `getFrontendDevice()` in `src/utils/stackedFunction.js`: ≤640 / ≤1024, **non-reactive** (read on each render). Used by stacked, line, scatter, radar, gauge, funnel, heatmap.
  - Candlestick uses `device || 'desktop'`, so it is **always desktop on the front end**.
- **Animation**: CSS transitions only (no requestAnimationFrame tweening, except radar hover throttling):
  - Radar: polygons `scale(0→1)` and points fade in 150 ms after a size change, with staggered delays.
  - Funnel: stages fade and slide in 100 ms after mount, staggered by `index*0.1s`.
  - Heatmap: cells fade in, staggered 15 ms each (`options.animation !== false`).
  - Gauge: needle/value tween with `setInterval`, 60 steps over 1 s (`gaugeChartOptions.animation`).
  - Bar tooltip: CSS left/top/opacity transition (`.tools-tip-wapper.hiding`).
  - Bars, pie and line have no entrance animation.

### Bar: column (`VerticalBarChart.js`, `HorizontalBarChart.js`)
- Vertical: height = `barChartHeight[device]` via `useChartDimensions`. Bars are at least 60 px wide with a 20 px gap. 10 grid steps from `maxValue` (minimum 0). Labels are truncated with `<title>` for the full text. The chart is centred with `chartOffsetX` when narrower than the container.
- Horizontal: 30 px thick bars, so height grows with row count. Padding and grid count depend on device. It **ignores the `device` prop** and uses `useFrontendDevice()` even in the editor (window width, not the preview device).
- `formatValue(value,max,'percent')` shows the value as a percentage of the max, not of the total.

### Bar: grouped (`GroupChart.js`)
- Categories and series are sorted by `order`. Values are looked up in `dataMap["cat-series"]`. The y axis uses `getNiceStep(max/10)` ticks. Fixed 35 px bars switch to scrolling when they don't fit, otherwise bars use 70% of the category width.
- `percent` = share of the category total. Axis and grid colours come from CSS (`.axis-line`, `.grid-line`); the inline `stroke` values are fallbacks.

### Bar: stacked (`StackedBarChart.js`)
- Data is deduplicated with `dedupeData`. The y scale uses the largest category total. `stackBarSpace` leaves a 2 px gap between segments. `percent` mode prints the percentage inside segments taller than 14 px. `number` mode prints the total above the bar.
- Width = `groupChartWidth[dev]`% of the container (at least 70 px per category). The tooltip lists every series for the hovered category.
- Categories and series are **not** sorted by `order` (unlike grouped).

### Pie (`PieCharts.js`)
- Fixed geometry: `radius = pieChartSize`, padding 125, viewBox `(size+125)*2`. The SVG scales to the width given by `max-width` on `.pieChartSection`.
- Semi-circle spans −π…0 and the viewBox is cropped. Inside labels on more than 5 slices show the value only. Outside labels get a leader line.
- The legend's `both` mode prints only the percentage (the tooltip and slices print both).

### Line: simple / multi (`SimpleLineChart.js`, `MultiLineChart.js`)
- At least 80 px (simple) or 60 px (multi) per x step. X labels rotate −45° above 8 points (≥5 on mobile for multi).
- Simple: y max = `max*1.1`, min = `min(…,0)`. Hover snaps to the nearest index on a transparent overlay `<rect>`, with a dashed guide line.
- Multi: y range = `[min(0,…), max(10,…)]`. Fills are drawn largest series first. `between` fills against the previous series. The tooltip lists every series.
- Smooth curves use cubic Béziers with horizontal control points (`tension`, default 0.4).

### Scatter (`ScatterCharts.js`)
- Linear or log10 axes from the data min/max (no padding, so edge points sit on the axes). `formatNumber` abbreviates to K/M.
- The legend also lists every `(x, y)` pair.
- The tooltip is positioned at the centre of the hovered point's bounding box.

### Radar (`RadarChart.js`)
- Axis labels come from the **first** series' `axiosData` (or the hovered/selected one). Max = `ceil(max(values,100)/10)*10`, so the scale is never below 100.
- Clicking a legend item isolates that series (`selectedSeries`). Hovering dims the others. The tooltip finds the nearest point within 30 px, throttled with requestAnimationFrame.
- Size: `radarChartSize[dev]` if > 0, otherwise the container width (at least 220).

### Gauge (`GaugeChart.js`)
- Angles in degrees: full is 0–360, half 180–360, semicircular 270–450, quarter 225–315. Threshold arcs are bands 62 px thick from `valueToAngle(min..max)`. The value is clamped to [min, max].
- Size = `chartSize|gaugeChartSize` (a number or a `[dev]` object), capped at the container width.
- A `currencySymbol` containing `<svg` is injected as HTML (`dangerouslySetInnerHTML`) **after `src/utils/sanitizeMarkup.js`** (since 2026-12-05), inside a `<foreignObject>` when the value is shown inside the gauge.

### Funnel (`FunnelChart.js` + renderers)
- `getResponsiveMetrics(device)` supplies padding, font sizes and the default height: 420 / 500 / 900 for vertical, and for horizontal a height that grows with the stage count. Horizontal width is at least about 120 px per stage (`getHorizontalMinWidth`), so it scrolls.
- Each stage is a trapezoid `<polygon>`, width ∝ value/max. The last stage narrows to `neckWidth`%.
- Conversion = value ÷ first stage. Drop = change from the previous stage.
- Vertical funnels on mobile hide the side labels.

### Heatmap (`HeatmapChart.js` + helpers)
- Distinct `label` values give the x axis and distinct `group` values the y axis. A duplicate label+group pair gets a ` (n)` suffix and shows as an extra column.
- Colour: linear RGB interpolation across the colour stops by `(v−min)/(max−min)`. Cell text switches between dark and light by luminance unless `styles.valueColor` is set.
- Cell width is at least 40 / 50 / 60 px, otherwise the chart scrolls (`.heatmap-scroll-container`). X labels rotate when there are more than 8 columns or they don't fit.
- The gradient legend uses a random-id `<linearGradient>`.

### Candlestick (`CandlestickChart.js`, `CandlestickRenderer.js`)
- `drawChart` sizes the canvas from `getBoundingClientRect() × devicePixelRatio`, then draws a 6-row y grid, about 8 x date labels, a hover column, and bodies/wicks, OHLC ticks, a line or an area. Heikin-Ashi is computed in `getHeikinAshiData`.
- It redraws whenever `plotData`, `hoveredIdx`, the size, `options` or `styles` change. The canvas is at least `n*MIN_CELL_WIDTH+80` px wide (`.canvas-wapper`).
- **Empty data → `generateDummyData(40)`**, a random walk that is regenerated on every load, front end included.
- Title and subtitle show unless the flag is explicitly `false`, with a hard-coded fallback text ("Product Sales Comparison…").
- A stats row shows the last O/H/L/C and the % change from the previous close.

---

## 4. CSS generation

### `src/Components/Common/Style.js`
- Returns one `<style dangerouslySetInnerHTML>`, rendered **inside the block root** (`#BpbcbBChart-N` on the front end, `#block-{clientId}` in the editor).
- Selectors are built as strings: `mainSl = #id`, `blockSl = #id .bp-bchart-block`, then per-theme wrapper chains, for example `#id .bp-bchart-block .group-two-wrapper .chart-container .chart-header .chart-h2`. Every rule is therefore id-scoped, so several charts on one page don't clash.
- Typography: `getTypoCSS(selector, styles.xxxTypo)` from `bpl-tools/utils/getCSS.js` (shared sibling folder `wp-content/plugins/bpl-tools`). It outputs font family, weight, size, style, transform, decoration, line height and letter spacing, plus tablet and mobile font sizes in media queries. The typo keys used are `titleTypo`, `groupSubTitleTypo`, `valueTypo`, `textTypo`, `gridLabelTypo`, `pieLabelTypo`, `pieValueTypo`, `legendLabelTypo`, `legendValueTypo`, `statTextTypo` and `statValueTypo`.
- Colours: raw `styles.*` values are interpolated straight into the CSS: `backgroundColor` (gradients pass through), `titleColor`, `groupSubTitleColor`, `valueColor`, `gridLabelColor`, `legendLabelColor`, `legendValueColor`, `groupAxisLineColor`, `groupGridLineColor`, `axisLineColor`, `statBgColor`, `statTextColor`. SVG text uses `fill`, HTML uses `color`.
- Widths: `barChartWidth[dev]` (a raw CSS value), and `groupChartWidth`, `multiChartWidth`, `pieWidth` (all `%`). Tablet and mobile values go under `tabBreakpoint` (`max-width:1024px`) and `mobileBreakpoint` (`max-width:640px`) from `bpl-tools/utils/data.js`. The `device` prop is accepted but **unused**. The editor preview relies on the iframe's media queries.
- Heatmap and candlestick heights and widths are inline styles in the components, not here.

### `src/utils/style.js`
This is **not CSS**. It exports `allStyles`, the per-theme preset object `{themeOne…themeNine: {data…, options, styles, gaugeChartOptions?}}` that `updateStyle()` applies on a theme switch. It is also imported by `Settings/General/General.js`.

### `src/style.scss` → `build/view.css` (loaded in editor and front end)
- Everything is nested under `.wp-block-bpbcb-b-chart .bp-bchart-block`. There is one top-level block per theme wrapper:
  - `.bpl-vertical-wapper` (column)
  - `.group-two-wrapper`
  - `.bchart-stacked-main-wapper`
  - `.bc-PieChartswrapper`
  - `.bclineChartMinWapper` (multi line)
  - `.bcSingleLineChartwapper` (simple line)
  - `.bcScatterChartMainWapper`
  - `.bcRadarChartMainWapper`
  - `.bcGaugeChartWapper`
  - `.bcFunnelChartWapper`
  - `.bcHeatmapChartWapper`
  - `.chart-candlestick-wrap`
- Shared download UI: `.chart-download-row`, `.chart-download-select`, `.chart-download-btn`.
- Class naming is mixed: kebab-case (`chart-h2`, `stack-tooltip`), camelCase with a `bc` prefix (`bcSingleValue`, `bcGaugeChartWapper`), and typos that are now part of the API (`wapper`, `barchat`, `axios` for axis, `Rander`, `Ponit`). **Renaming any class means changing the component, `Style.js` and `style.scss` together.**
- Generic names inside the block (`.tooltip`, `.legend`, `.btn`, `.toolbar`, `.stats`, `.desc`) can pick up global theme or Bootstrap CSS.
- `src/utils/download/Dowload.scss` styles only the inspector's "Download Sample" dropdown (`.download-dropdown-container`, `.download-button`, `.dropdown-menu`), and is bundled with the editor.

---

## 5. Download feature

### A) Front-end / in-chart (`options.downloadButton`)
Each theme has its own `<select>` (CSV / PNG / JSON) and button.

| Theme | CSV | JSON | PNG |
|---|---|---|---|
| Column bar, pie, simple line, scatter, radar, gauge | `downloadCSV(data, themeStyle, type)` in `utils/barchatFunction.js` (columns chosen by `themeStyle`) | `downloadJSON` | `downloadPNG(svgRef)`: XMLSerializer → Blob URL → `<img>` → canvas with white background and 20 px left padding → `toDataURL` |
| Grouped, stacked, multi line | `downloadCSV(categories, series, dataPoints)` in `utils/groupchartFunction.js` (Category, Series, Value, Color) | `{categories,series,dataPoints}` | `downloadPNG(svgEl)`: data-URI SVG → canvas at the bounding box size |
| Funnel | inline, with quoted labels | `{funnelData}` | groupchart `downloadPNG` |
| Heatmap | `handleHeatmapDownload` (all fields quoted) | `{columnBarData}` | groupchart `downloadPNG` |
| Candlestick | barchat `downloadCSV` (`d,o,h,l,c`) | raw array | `canvas.toDataURL` |

The PNG export serialises the SVG element only:
- Title, legend and HTML tooltips are not included.
- Styles set through CSS classes (`Style.js` typography and colours, `style.scss`) are **not inlined**, so text falls back to browser defaults and black fill.
- Only presentation attributes written inline in the JSX survive.

### B) Inspector "Download Sample" (`src/utils/download/DownloadButton.js`)
- Used in every `Settings/General/*General.js`. It routes on `themeStyle` / `chartType` / `lineChartType` to the same helpers.
- For PNG it runs `document.querySelector` (inside `iframe[name="editor-canvas"]` when present) with a theme-specific selector, and takes the **first** match in the whole editor.

---

## 6. Gotchas / risks

1. *(FIXED 2026-12-05: guard wrapper + inner `*View` component in all three.)* **Rules of Hooks broken**: an early `return null` came before later hooks.
   - `RadarChart.js:202`, with later hooks at :205 `useCallback` and :254 `useState`
   - `FunnelChart.js:54`, with :60 `useMemo` and :106 `useState`
   - `GaugeChart.js:7`, before every hook

   If data goes from empty to non-empty (or back) while mounted, for example by deleting the last row in the editor, React throws "Rendered more/fewer hooks" and the block crashes.
2. **Multi-line series mismatch**: `MultiLineChart.js:37-38` builds `values` in series **sorted by `order`**, but lines (:463), fills (:450) and the tooltip (:482) iterate the **unsorted** `series` by index. When array order ≠ `order`, colours and names attach to the wrong data.
3. *(FIXED 2026-12-05: `sanitizeMarkup`.)* **HTML injection**: `currencySymbol` goes into `dangerouslySetInnerHTML` on the front end (`GaugeChart.js:186`, `CandlestickChart.js:17`). A user who can edit the block, even without `unfiltered_html`, can store markup that runs for visitors (for example an `<img onerror>`). `Style.js` also interpolates raw `styles.*` colour values into CSS (CSS injection only).
4. **Divide-by-zero / NaN cases**:
   - Grouped with all values 0: `getNiceStep(0)` → NaN axis (`GroupChart.js:63-65`, `groupchartFunction.js:12-15`).
   - Scatter when all x or all y values are equal, or there is one point (`ScatterCharts.js:54,65`).
   - Simple line with empty data: `Math.max()` = −Infinity (`SimpleLineChart.js:45-46`).
   - Candlestick when high = low across all data (`CandlestickRenderer.js:37`).
   - Funnel conversion when the first value is 0 (`funnelHelpers.js:113-114`).
   - Pie or gauge band covering 100% / 360°: the arc start equals the end, so nothing is drawn (`PieCharts.js:99-102`, `GaugeChart.js:219`).
5. **Crash on missing fields**:
   - `FunnelChart.js:10` destructures `styles` with no default.
   - `funnelHelpers.js:30` reads `item?.label.length`.
   - Funnel and heatmap call `.toLocaleString()` / `.toString()` on values that may be undefined.
6. **Inconsistent breakpoints**: CSS uses 1024/640 (bpl-tools). JS uses 768/480 (`barchatFunction.js:5-6`) or 1024/640 (`stackedFunction.js:3-4`, `groupchartFunction.js:6-7`). A 700 px viewport is "tablet" for the bar column chart but "mobile" for the others. Candlestick is always desktop on the front end (`CandlestickChart.js:26`). Horizontal bar ignores the editor device (`HorizontalBarChart.js:4,9`).
7. *(FIXED 2026-12-05: guard, try/catch, readyState check.)* **`view.js`**:
   - `JSON.parse(undefined)` throws if `data-attributes` is missing, for example after a script re-runs or when HTML is cached with the attribute already removed. That stops hydration of every later block in the loop.
   - Only `DOMContentLoaded` is used. If the script runs after that event (async/defer optimisers, blocks injected by AJAX) nothing renders.
8. **Download issues**:
   - CSV cells are not escaped in barchat/groupchart `downloadCSV` (`barchatFunction.js:109`), so commas or quotes in labels corrupt the file.
   - Object URLs are never revoked.
   - Wrong file names: grouped CSV/JSON save as `multi-line-chart.*` and stacked as `single-line-chart.*` (`groupchartFunction.js:65,79`). `sactter-chart-data.png` (`barchatFunction.js:186`).
   - Heatmap CSV exports a value of `0` as an empty string (`heatmapHelpers.js:217`, `DownloadButton.js:68`).
   - Inspector PNG grabs the first matching element in the editor (`DownloadButton.js:149`), which is the wrong chart when there are several. It checks `options.chartType` before `themeStyle` (:119).
   - Inspector CSV/JSON do nothing for simple line unless `lineChartType === 'simple'` exactly (:42,:95), but the renderer treats anything ≠ `multi` as simple.
9. **Fonts**: in `Style.js`, the `@import` Google-font lines only work at the very top of the stylesheet. Only the `titleTypo` and `groupSubTitleTypo` imports (lines 181-182) are effective. The repeated imports later (195-196, 208-209) are ignored. **Custom families for value, legend, grid and other typos are never loaded.** About 40 `getTypoCSS('', …)` calls emit selector-less rules that do nothing (dead CSS).
10. **Shared / overwritten data**: radar and scatter both use `scatterData`, and five themes share `columnBarData`. `updateStyle()` replaces data, options and styles with presets on every theme switch (`functions.js:22-93`), so user data is lost.
11. **Candlestick shows random dummy data** on the front end when `candlestickData` is empty (`CandlestickChart.js:73`), and shows hard-coded title text unless the flags are explicitly `false` (:154-155).
12. Minor:
   - `GroupChart.js:270` uses an unkeyed fragment in `.map` (React key warning).
   - Stacked max uses raw rather than deduplicated `dataPoints` (`StackedBarChart.js:34-40`).
   - Radar's requestAnimationFrame isn't cancelled on unmount.
   - Radar's legend index ≠ filtered index while a series is selected.
   - The scatter "star" inner radius is larger than the outer one.
   - The pie legend ignores the `both` mode.
   - `block.json` `version` is 1.0.2 while the plugin is 2.0.1.
   - No server-side or fallback markup (SEO and no-JS).
