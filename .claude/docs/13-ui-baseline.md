# 13 — UI / style / behaviour baseline (recorded 2026-12-06)

**Purpose:** a reference of how bChart looks and behaves *today*, so any later fix can be checked against it. The user's rule is that fixes must not change existing style, behaviour or UI. Everything below was observed in the running site (http://close-plugins.local, WordPress 7.1.5, plugin 2.0.1, Chromium through Playwright). **No plugin code was changed to record it.**

Machine-readable data and screenshots: [`../baseline/`](../baseline/)
- `baseline.json`: per page/state DOM summary, computed styles, a per-element fingerprint (selector, parent, rect, key styles), block attributes, inspector controls, assets, console errors and failed requests.
- `shots/*.png` (191 files, ~7 MB): 57 `front-<page>-<viewport>*.png` (desktop = chart element, tablet/mobile = full page), 11 `interact-*.png`, 30 `editor-*.png` (chart preview per state + inserter, toolbar, full editor, CPT editor, device previews), 81 `inspector-<state>-<general|style>-<panel#>.png` (one per opened panel), 12 `admin-*.png`.
- `capture.cjs`: re-runs the capture. `compare.cjs`: diffs a new capture against this baseline.

If this doc and the code disagree later, the code changed: check whether that was intended.

---

## 1. How to re-run the check

From the scratchpad folder (`wp.sh` and `cookie.php` live there, see [[bchart-knowledge-base]] memory or CLAUDE.md):

```bash
# 1. temporary admin auth cookie (destroy it afterwards, see step 4)
./wp.sh eval-file cookie.php > cookies.json
# 2. capture into a new folder (front + interactions + editor + admin, about 12 minutes)
node "<plugin>/.claude/baseline/capture.cjs" after --cookies=cookies.json
#    only some sections:  node capture.cjs after front,interact
#    only some pages:     node capture.cjs after front --pages=176,205   (merges into after/baseline.json)
# 3. compare (exit code 1 when something differs)
node "<plugin>/.claude/baseline/compare.cjs" "<plugin>/.claude/baseline" after --pixels
# 4. clean up: delete the auto-drafts printed by capture.cjs (also in after/baseline.json meta.autoDrafts)
./wp.sh post delete <id> <id> --force
#    destroy the session: token = 3rd "|" field of the wordpress_logged_in_* value in cookies.json
./wp.sh eval 'WP_Session_Tokens::get_instance(1)->destroy("<token>");'
```

- The capture never clicks Save/Publish/Update and never touches the Live Data Hub switch or dashboard Settings. The editor section opens `post-new.php` (one auto-draft) and `post-new.php?post_type=bpbcb_chart` (a second auto-draft). It turns autosave off in the page and leaves without saving.
- Frontend is captured **logged out** (visitor view). It retries a page that answers 5xx (Local sometimes returns a 502 under load).
- Playwright comes from `animated-text-block/node_modules/playwright` (override with `PLAYWRIGHT_PATH`). The site URL can be overridden with `BCHART_SITE`.

**Folder rename (2026-12-06):** the plugin folder is now `b-chart` (was `b-chart-free`). `baseline.json` still holds `/plugins/b-chart-free/` asset URLs, so compare against a copy with that string replaced by `/plugins/b-chart/` (otherwise every page reports the asset path). `capture.cjs` finds the plugins.php row under either folder name. Since the 2026-12-06 sheet fixes every block page also has the inline `bpbcb-b-chart-view-script-js-before` script and the CPT editor is no longer template-locked (expected differences). Plugin Check being active adds "Check this plugin" links on plugins.php.

**Known noise in a compare (not regressions):**
- Candlestick canvases can draw before the Manrope web font has loaded, so axis-label pixels differ between two runs of the same code (already noted in TESTING_REPORT).
- Heatmap legend gradient id is random (compare.cjs normalises it). Block ids `BpbcbBChart-N` / `block-<clientId>`, auto-draft ids in `[bpbcb_chart id=N]` and `?ver=` are normalised too.
- Gauge needle animation lasts 1 s and the capture waits 3.5 s, so it is settled. Gauge arcs differ by a few anti-aliased pixels.
- Legacy L4/L5 (pages 219, 221) loop their Chart.js animation forever: their screenshots always differ (~0.1–0.3 %).
- Heatmap cells fade in one by one, so `interact-193-hover-heatmap.png` can differ (~4 %).
- Editor mobile device preview: the iframe scroll offset can move the preview by ~3 px (`editor-bar-preset-mobile.png` ~2 %); compare.cjs ignores rects of zero-size nodes for this reason.
- Dashboard: the pulsing Welcome dot; the header avatar.

**Self-check done when recording:** a second full capture of the unchanged code compared with `compare.cjs` gave **0 DOM/style/data differences**; the pixel pass flagged only the noise above (16 of 192 screenshots, all < 0.03 % except 219/221, the heatmap hover and the mobile preview). An injected change (legend colour, one font family, one control value) was reported correctly with exit code 1.

---

## 2. Coverage

| Area | What was recorded |
|---|---|
| Frontend, 1440×1000 | All 41 fixture pages: 176–208 (B01–B33), 211 (shortcodes), 213/215/217/219/221/223 (legacy L1–L6), 241 (three plugins) |
| Frontend, 768×1024 and 375×812 | 8 representative pages: 176 bar, 178 grouped, 180 pie, 182 multi line, 187 gauge, 193 heatmap, 194 candlestick, 213 legacy line (full-page screenshots) |
| Interactions (logged out) | Hover tooltips on 8 chart types, radar legend click, legacy Chart.js legend click and hover tooltip, front download button (CSV/PNG/JSON) on 205 |
| Editor | Inserter preview, toolbar, 25 states: default insert, column horizontal, grouped, stacked, pie, line multi/simple, scatter, radar, gauge full/half/quarter/semicircular, funnel vertical/horizontal, heatmap, candlestick ×7 sub-types, bar preset after a switch back, tablet and mobile device preview. For 14 main states every General and Style panel was opened one by one and dumped (labels, control type, value, options, min/max, Pro notices, buttons) with a panel screenshot |
| CPT editor | `post-new.php?post_type=bpbcb_chart` (shortcode copy UI, template lock) |
| Admin | `bpbcb_chart` list, legacy `bchart` list, legacy edit screen of post 212 (Codestar metabox, view only), dashboard routes #/welcome, #/demos, #/pricing, #/feature-comparison, #/resources, #/settings, plugins.php row, page 211 logged in |

---

## 3. Editor

### 3.1 Inserting the block
- Inserter search "bChart" finds one item, **bChart** (title stored as `"bChart "` with a trailing space; aria-label "Block: bChart "). Hover shows the core preview pane with a live block preview and the description "Easily create and display interactive, responsive data charts with bChart." (`shots/editor-inserter.png`).
- A fresh insert uses the **block.json defaults**: Bar Chart, column, vertical. Legend row on top (5 items T-Shirts, Jeans, Jackets, Hoodies, "Shoess"), dashed horizontal grid, y ticks 0, 8, 16 … 82, value labels above bars, x label "Products", rotated y label "Sales (Units )". Block 645×577 px in the 1440 editor, SVG 633×500. No title or subtitle (both toggles off). Font Manrope throughout (`shots/editor-bar-column-vertical-default.png`, `editor-default-full.png`).
- Block wrapper `.bp-bchart-block` computed in the editor: `color rgb(17,17,17)`, Manrope, font-size 21.29 px, weight 300 (inherited from the editor), cursor grab. `.column-legend`: flex, centred, gap 13 px, margin 16/15 px, padding 8 px.
- Console on the editor screen: **0 errors**. Two pre-existing warnings: "global-styles-css-custom-properties-inline-css was added to the iframe incorrectly" (core) and "Using custom components as toolbar controls is deprecated since version 5.6" (from the chart-type switcher in BlockControls).

### 3.2 Block toolbar
`bChart` (block icon/transform), `Align` (wide/full), then nine text buttons `.bpbcbTypeSwitcher-btn`: Bar Chart, Pie Chart, Line Chart, Scatter Chart, Radar Chart, Gauge Chart, Funnel Chart, Heatmap Chart, Candlestick Chart, then `Options`. The active button has `.bpbcbTypeSwitcher-btn--active`: white text on `rgb(20,110,245)` (#146EF5); others `rgb(30,30,30)` on transparent, 13 px. No preview images and no Pro badges (`shots/editor-toolbar.png`). Clicking a button runs `updateStyle` (same as the sidebar select).

### 3.3 Inspector shell
- Block card (icon, "bChart", description), then tabs **General** (selected, orange underline) / **Style**, then the **"RECOMMENDED · Go for Pro Plan · Remove barriers and unlock premium features. · Get Pro Access"** card at the bottom of every tab, then core **Advanced** (Additional CSS class(es), Additional CSS).
- **Panels behave like an accordion**: opening one panel closes the others in that tab. On first open of a fresh block, *Live Data Hub* and *Chart Type* are open. After a sub-type change the panel that held the control stays open. Switching General → Style → General resets the open state.
- **Live Data Hub** panel (admins only): one toggle "Live Data Hub", off on this site. Never toggled during the capture.
- **Chart Type** panel: unlabeled select with the nine types, then a yellow warning notice: "If you change a style/text and save it, then switch to another style, and then switch back to that style, you may temporarily revert to the default style/text state. However, these saved changes are not lost and will be restored when the page is reloaded." (Known issue: data *is* replaced, see docs/10 High-2.)

### 3.4 General tab per chart type (control · default after switching to the type)
Responsive controls show a Desktop | Tablet | Mobile switcher. "Pro" lists are `<Notice>` texts, no controls behind them.

| Type | Panels and controls (defaults) | Pro notice text |
|---|---|---|
| Bar · column (fresh insert) | **Bar Chart Type**: select Column/Grouped/Stacked = column; Width number (empty) + unit % (%, px, vh, rem, vw); Height range 200–1400 = 500. **Bar Chart Settings**: Choose Orientation Vertical/Horizontal; Chart Title Show/Hide off; Chart Title "Product Sales Comparison "; Sub Title Name "Comparison of Electronics, Clothing, and Home products"; Sub Title Show/Hide off; "Axios Show/Hide" on; X Axis Label "Products"; Y Axis Label "Sales (Units )" (labels swap when horizontal). **Bar Chart Data**: file upload, "Download Sample", items (Name/Value/Color: T-Shirts 40, Jeans 67, Jackets 38, Hoodies 82, Shoess 78), Duplicate/Remove, "Add New Bar", note "You can edit the sample file and re upload above." | "Value Show/Hide, Value Format, Grid Show/Hide, Legend Show/Hide, Show Download Button are available in Premium Version." |
| Bar · grouped | Bar Chart Type (select only); **Add or Remove Datasets**: upload, Download Sample, category names January/February/March, Duplicate Category, Add New Dataset, one sub-panel per category ("January 1:" Electronics 30, Clothing 45, Home & Garden 25); **Series (Bars)**: Series Name ×3, Remove, Duplicate, Add New Series; **Group Chart Settings**: Width range 0–100 = 100, Height 0–2000 = 400, Title Name, Title Show/Hide off, Sub Title Name, Sub Title Show/Hide off | same as column |
| Bar · stacked | same as grouped, panel "Stack Chart Settings" | "Stack Space Show/Hide, Value Show/Hide, Value Format, Grid Show/Hide, Legend Show/Hide, Show Download Button …" |
| Pie | **Pie Chart Header**: Chart Title Show/Hide off, "Smartphone Market Share", Sub Title Show/Hide off, "Percentage of total sales captured by each brand". **Pie Chart Settings**: Size 200–600 = 200; Width 100 %; Start Angle 0–360 = 0; Border Spacing 0–10 = 2; Label Position Inside/Outside = outside; one "Segments Separate" checkbox per slice (iPhone, Samsung, Xiaomi, OnePlus, Vivo, all off). **Pie Chart Data**: upload, Download Sample, items, Add New Pie | "Legend Show/Hide, Value Format, Semi Circle Mode, Legend Show/Hide, Donut Mode Show/Hide Show Download Button …" (Legend listed twice, missing comma) |
| Line · multi | **Line Chart Type**: select Simple/Multi = multi, Title Name "Product Sales Comparison", Title Show/Hide off, Sub Title, Sub Title Show/Hide off. **Mult Chart Settings**: Width 0–100 = 100, Height 300–2000 = 400, Line Style Solid/Dashed/Dotted = dashed, Line Width 1–10 = 2, Curve Type Linear/Smooth/Step = linear. **Add or Remove Datasets**, **Series (Lines)** as grouped | "Legend Show/Hide, Show Download Button …" and "Point Style, Point Size, Fill Area …" |
| Line · simple | **Simple Chart Settings**: Width, Height, Line Style, Line Width (no type selector: known dead end). **Single Chart Data**: upload, items, "Add New Bar" | "Line Color, Curve Type, Point Style, Point Size, Fill Area …" |
| Scatter | **Scatter Chart Header**: Width 100, Height 300–2000 = 400, Title "Product Price vs Sales Comparison", Sub Title, toggles off. **Scatter Chart Settings**: Point Style Circle/Square/Triangle/Plus/Star/Diamond = circle, Point Size 3–10 = 6. **Single Chart Data**: per series "Separate Color" off, "Bubble Mode" off, per point "Price(X) Value n", "Sales(Y) Value n", "Label" (IPhone 23/45, Vivo 33/50, Samsung 36/55; Tv 45/60, Fridge 20/40, Washing Machine 10/20), Add New Point, Add New Scatter | "Y Axis Label, X Axis Label, Legend Show/Hide, Show Download Button …"; "Show Line, Grid Line (Y), Grid Line(x) …" |
| Radar | **Radar Chart Header**: "Title:" "Product Performance Comparison", "Sub Title :", toggles off. **Radar Chart Settings**: Size 0–1000 = 600, Point Style Circle/Square/Triangle/Star, Point Size 2–10 = 4, Rotation (Deg) 0–180 = 0, Polygon Fill off. **RadarChart Data**: per series Name, Color, 6 "Axis Name :" + values, "Add New Axios" (sic), "Add New Feature" | "Show Download Button …"; "Angular Grid Lines, Radial Grid Lines, Grid Lines …" |
| Gauge | **Gauge Chart Settings**: Size 300–800 = 600, Title Name "Performance Score", Sub Title "Comparison of Performance Score", toggles off, Gauge Type Full/Half/Quarter/Semi Circular = full, Needle Style Line/Arrow/Triangle = arrow, MinValue 0, MaxValue 100. **Gauge Chart Data**: upload, Download Sample, "Threshold n:" sub-panels (Label Low, Min 0, Max 30, Color …), Duplicate/Remove, Add New Threshold | "Animate Needle/Value, Actual Value, Value Format, Show Value, Show Download Button …" |
| Funnel | **Funnel Chart Settings**: Title Name "Sales Funnel Overview", Sub Title "Conversion flow from visits to completed purchases", toggles off, Funnel Down Text "Drop", Width 100, Height 300–2000 = 500, Orientation Vertical/"Horizantal" (sic) = vertical. **Funnel Chart Stages**: upload, items, Add New Stages | "Show Labels, Show Percentages, Funnel Gap, Neck Width(%), Show Download Button …" |
| Heatmap | **Heatmap Chart Settings**: Title "Sales Heatmap", Sub Title "Monthly sales performance by day", toggles off, Cell Shape Square/Circle/Rounded = square, Cell Spacing 0–20 = 2, Show X Axis on, Show Y Axis on, Animate Cells on, Width (empty) + unit, Height(Px) 300–1200 = 350. **Heatmap Data**: items Name/Group/Value, Add New Cells | "Show Values, Value Format, Show Legend, Color Scale, Show Download Button …" |
| Candlestick | **Candlestick Chart Settings**: Chart Type Candlestick/Hollow/OHLC/Heikin-Ashi/HLC/Line/Area = candlestick, Title "Stock Price Movement", Sub Title "Daily Open, High, Low, Close (OHLC)", toggles, Show Axis Labels, Up/Down colour, Width, Height 200–1200. **Candlestick Chart Data**: upload, items Date/Open/High/Low/Close | "Stats, Grids, Currency, Show Download Button …" |

Full lists (every control, value, option, min/max, button) are in `baseline.json → editor.states.<state>.general.panels`.

### 3.5 Style tab per chart type (labels in order; colour pickers + bpl-tools Typography)
| Type | Panel → controls |
|---|---|
| Bar column | **Bar Chart Styles**: Bg Color, Grid Line Color, Axis line Color, Axis Color, Axis Typography, Text Color, Text Typography, Radius 0–100 (= 0 on fresh insert because block.json `borderRadius` is `""`; = 4 after a type switch) |
| Bar grouped / stacked | **Group/Stack Chart Styles**: Bg Color, Label Color, Label Typography, Axis Line Color, Grid Line Color, Radius = 4 |
| Pie | **Pie Chart Styles**: Legend Color, Legend Typography, Legend Value Typography, Legend Bg Color, Label Color, Label Typography |
| Line multi | **Mult Chart Styles**: Bg Color, Legend Text Color, Legend Text Typography, Axis Line Color, Label Color, Label Typography, ToolsTip Line Color, notice "Please check the frontend to view the output." |
| Line simple | **Simple Chart Styles**: Bg Color, Legend Text Color/Typography, Axis line Color, Axis Color, Axis Typography |
| Scatter, Radar | **Scatter / Radar Chart Styles**: Bg Color, Legend Text Color/Typography, Axis Grid Color, Axis Color, Axis Typography |
| Gauge | **Gauge Chart Styles**: Bg Color, Legend Value Color/Typography, Legend Text Color/Typography, Actual Value Typography, Actual Value Color |
| Funnel | **Funnel Chart Styles**: Bg Color, Legend Text Color/Typography, Legend Value Color/Typography, Drop Rate Typography, Drop Rate Color |
| Heatmap | **Heatmap Chart Styles**: Bg Color, Axis Label Color/Typography, Cell Value Color/Typography |
| Candlestick | **Candlestick Style**: Bg Color, Grid Line Color, Axis Text Color, Stat Bg Color, Stat Text Color, Stat Typography, Stat Value Typography |
Title/Subtitle colour and typography appear only when the matching show-toggle is on (all off in the presets, so not in the dumps).

### 3.6 Editor previews per type (all 645 px wide in the 1440 editor)
| State | Preview |
|---|---|
| bar column vertical | see 3.1; 645×577 |
| bar column horizontal | 30 px bars, value labels at bar ends, labels swapped; 645×434, SVG wider than the box (scrolls) |
| bar grouped | 3 series × 3 months, legend Electronics/Clothing/Home & Garden; 645×447 |
| bar stacked | totals above bars (100/125/130); 645×490 |
| pie | outside labels with leader lines and %; a large empty gap, then legend cards (name + %) below; 645×852 |
| line multi / simple | dashed lines, legend above; 645×487 / 645×513 |
| scatter | legend lists every (x, y) pair; 645×531 |
| radar | hexagon grid 20–100, 3 series, legend below; 645×690 |
| gauge full / half / quarter / semicircular | full ring with needle at 75 % (pointing left), "0" and "100" labels, big "75", legend Low/Medium/High/Very High; half = **left** half ring, quarter = left quarter, semicircular = top half (645×472, others 645×684) |
| funnel vertical / horizontal | 6 stages (preset contains "Checkout Started" twice), red "Drop n%" on the left, name + value + % on the right; 645×548 |
| heatmap | 7×6 blue grid with values, gradient legend 12…90; 645×458 |
| candlestick ×7 | canvas, stats row Open/High/Low/Close-Change in grey cards; 645×630 |
| tablet / mobile device preview | bar preset 645×477 (tablet height 400) and 419×376 (mobile 300) |

**Switching type side effects (current behaviour, keep):** switching replaces `options`, `styles` and that type's data with the preset; data of other types stays in the attributes (e.g. after Gauge → … → Bar, `gaugeChartOptions.gaugeType` stays "semicircular" and `scatterData` keeps the radar data). The Bar preset differs from the fresh-insert defaults: `borderRadius ""`→4, `barChartHeight` tablet/mobile 500/450 → 400/300, `chartTitle` loses its trailing space, `yAxisLabel` "Sales (Units )" → "Sales (Units)", and all non-bar option keys disappear. Bar → grouped keeps `orientation` as it was.

### 3.7 CPT editor (`post-new.php?post_type=bpbcb_chart`)
One locked `bpbcb/b-chart` block (template lock `all`, sidebar tab "Chart"). Above the chart: a light box `.bpbcbFrontShortCodeInputWrapper` (white, 1px `#e2e8f0` border, 4 px padding, 240×44) with a read-only input `[bpbcb_chart id=<post id>]`, a blue copy icon button, and the text "Copy the shortcode and use it anywhere." The chart below is the default bar (`shots/editor-cpt-new.png`). 0 console errors.

---

## 4. Frontend (logged out)

### 4.1 Common facts
- Server output: `<div class="wp-block-bpbcb-b-chart" id="BpbcbBChart-N" data-attributes='…'>` (empty). `view.js` hydrates it into `<style>` + `.bp-bchart-block > .<theme wrapper>`; `data-attributes` is removed after hydration.
- Every page (block or not) loads `build/view.js`, `build/view.css` *only where the block is used*, and the legacy `b-chart/public/assets/js/chart.min.js`, `chart-config.js`, `css/custom-style.css` on **every** front page (known issue).
- All charts sit in a 645 px content column at 1440 and 768, 315 px at 375 (Twenty-Twenty-Five-like theme).
- **Console: 0 errors, 0 warnings, 0 failed requests on all 41 pages** (one Local 502 during the final run on 205 was a server hiccup; the page was re-captured).

### 4.2 Per fixture (1440 px)
| Page | Fixture | Server themeStyle | Theme wrapper class | Block h (px) | SVG / canvas | Visible text (start) / legacy config |
|---|---|---|---|---|---|---|
| 176 | B01 bar column vertical | themeOne | `bpl-vertical-wapper` | 577 | svg 633×500 | T-Shirts Jeans Jackets Hoodies Shoess 0 8 16 … 82 |
| 177 | B02 bar column horizontal | themeOne | `bpl-vertical-wapper` | 435 | svg 750×350 (scrolls) | same legend, horizontal bars |
| 178 | B03 bar grouped | themeOne | `group-two-wrapper` | 447 | svg 621×400 | Electronics Clothing Home & Garden 0 10 … 60 |
| 179 | B04 bar stacked | themeOne | `bchart-stacked-main-wapper` | 491 | svg 621×400 | totals 100 / 125 / 130 |
| 180 | B05 pie | themeTwo | `bc-PieChartswrapper` | 853 | svg 605×605 | iPhone 22.5% Samsung 33.7% Xiaomi 21.3% OnePlus 12.4% Vivo 10.1% |
| 181 | B06 pie donut (pro value) | themeTwo | `bc-PieChartswrapper` | 889 | svg 605×605 | donut + H3 "Smartphone Market Share" |
| 182 | B07 line multi | themeThree | `bclineChartMinWapper` | 487 | svg 625×400 | 0 11 22 … 55 |
| 183 | B08 line simple | themeThree | `bcSingleLineChartwapper` | 514 | svg 605×400 | Samsung Redmi OnePlus IPhone Vivo |
| 184 | B09 scatter | themeFour | `bcScatterChartMainWapper` | 532 | svg 587×400 | Phone (23, 45) … |
| 185 | B10 scatter bubble (pro value) | themeFour | `bcScatterChartMainWapper` | 532 | svg 587×400 | bubbles |
| 186 | B11 radar | themeFive | `bcRadarChartMainWapper` | 690 | svg 589×600 | 20 … 100, 6 axes, 3 series |
| 187 | B12 gauge full | themeSix | `bcGaugeChartWapper` | 684 | svg 552×552 | 0 100 75 Low Medium High Very High |
| 188 | B13 gauge half | themeSix | `bcGaugeChartWapper` | 684 | svg 552×552 | left half ring |
| 189 | B14 gauge quarter | themeSix | `bcGaugeChartWapper` | 684 | svg 552×552 | left quarter ring |
| 190 | B15 gauge semicircular | themeSix | `bcGaugeChartWapper` | 472 | svg 552×340 | top half ring |
| 191 | B16 funnel vertical | themeSeven | `bcFunnelChartWapper` | 548 | svg 597×500 | Website Visits 10,000 (100.0%) … Drop 35.0% |
| 192 | B17 funnel horizontal | themeSeven | `bcFunnelChartWapper` | 548 | svg 840×500 (scrolls) | horizontal stages |
| 193 | B18 heatmap | themeEight | `bcHeatmapChartWapper` | 458 | svg 597×410 | Jan–Jun × Mon–Sun |
| 194–200 | B19–B25 candle candlestick/hollow/ohlc/heikinashi/hlc/line/area | themeNine | `chart-candlestick-wrap` | 630 | canvas 645×500 | stats Open 174 High 176 Low 170 Close/Change 172 (-1.15%); Heikin-Ashi: Open 169.03 … 173 (1.17%) |
| 201 | B26 gauge currency text | themeSix | `bcGaugeChartWapper` | 684 | svg 552×552 | €0 €100 €75 |
| 202 | B27 gauge currency svg | themeSix | `bcGaugeChartWapper` | 626 | svg 552×552 + icon svg 49×49 | SVG symbol before 75 |
| 203 | B28 candle currency text | themeNine | `chart-candlestick-wrap` | 630 | canvas 645×500 | $174 … |
| 204 | B29 candle currency svg | themeNine | `chart-candlestick-wrap` | 630 | 4 icon svgs 15×15 + canvas | SVG symbol in each stat |
| 205 | B30 bar download on (pro value) | themeOne | `bpl-vertical-wapper` | 614 | svg 633×500 | download row (select + button) above chart |
| 206 | B31 default insert (no preset) | themeOne | `bpl-vertical-wapper` | 577 | svg 633×500 | identical to 176 |
| 207 | B32 gauge currency entity | themeSix | `bcGaugeChartWapper` | 684 | svg 552×552 | €0 €100 €75 |
| 208 | B33 candle currency entity | themeNine | `chart-candlestick-wrap` | 630 | canvas 645×500 | $174 … |
| 211 | shortcode page | themeOne | `bchart-stacked-main-wapper` | 491 | svg 621×400 | only the published CPT 209 renders for visitors; draft 210 and missing id 999999 print nothing |
| 213 | legacy L1 line | – | `bChart_parent_contener` | 645 | canvas 645×645 | line, legend top, title "Selling Report of Company" + "Subtitle" |
| 215 | legacy L2 bar legend left no title | – | `bChart_parent_contener` | 387 | canvas 387×387 (60 % width) | bar, legend left, no title, subtitle shown |
| 217 | legacy L3 pie | – | `bChart_parent_contener` | 645 | canvas 645×645 | pie, legend bottom |
| 219 | legacy L4 line loop Linear | – | `bChart_parent_contener` | 645 | canvas 645×645 | line, looping tension animation |
| 221 | legacy L5 line loop easeInQuad | – | `bChart_parent_contener` | 645 | canvas 645×645 | line, looping animation |
| 223 | legacy L6 bar star points | – | `bChart_parent_contener` | 645 | canvas 645×645 | bar |
| 241 | three plugins | themeOne | `bpl-vertical-wapper` | 577 | svg 633×500 | bChart default bar next to ATB and SSB blocks |

Logged in (admin) page 211 shows **two** charts (published 209 and draft 210) and the notice "No chart found with ID 999999." (`shots/admin-front-211-logged-in.png`).

Computed styles of `root`, `.bp-bchart-block`, theme wrapper, h2/h3, legend, legend item, download row/select/button, svg, first svg text, canvas, tooltip and stats are in `baseline.json → front.<page>@<viewport>.blocks[0].styles`.

### 4.3 Responsive (block w×h)
| Page | 1440 | 768 | 375 | chart element at 375 |
|---|---|---|---|---|
| 176 bar | 645×577 | 645×477 | 315×406 | svg 480×300 (wider than box, scrolls; tablet height 400, mobile 300) |
| 178 grouped | 645×447 | 645×447 | 315×605 | svg 451×530 (scrolls) |
| 180 pie | 645×853 | 645×852 | 315×708 | svg 275×275 |
| 182 multi line | 645×487 | 645×487 | 315×514 | svg 295×400 |
| 187 gauge | 645×684 | 645×526 | 315×415 | svg 267×267 |
| 193 heatmap | 645×458 | 645×392 | 315×350 | svg 360×310 (scrolls) |
| 194 candlestick | 645×630 | 645×697 | 315×822 | canvas 520×500 (scrolls; stats wrap to 2 rows) |
| 213 legacy line | 645×645 | 645×645 | 315×315 | canvas 315×315 |

### 4.4 Interactions
| Where | Action | Result today |
|---|---|---|
| 176 bar | hover a bar | `.tools-tip-wapper` goes from `hiding` (opacity 0) to visible: "T-Shirts 40" |
| 178 grouped | hover a bar | `.group-tooltip`: "January · Electronics: 30" |
| 180 pie | hover a slice | `.pie-custom-tooltip`: "iPhone 22.5%" |
| 182 multi line | move over the SVG | `.bcToolstipShowWapper` lists all series: "● Electronics: 40 ● Clothing: 50 ● Home & Garden : 35" + dashed guide line |
| 184 scatter | hover a point | `.scatter-tooltip`: series "Phone", label "IPhone", X: 23, Y: 45 |
| 191 funnel | hover a stage | SVG `<g>` tooltip (shows the stage %, e.g. "35.0%"); not an HTML element |
| 193 heatmap | hover a cell | `.heatmap-tooltip` "Mon × Jan 12" (a tooltip element is present before hover too) |
| 194 candlestick | hover the canvas | `.tooltip` "12/03/2026 Open 162 High 168 Low 160 Close 166" + highlighted column |
| 186 radar | click the first legend item | the other two series disappear from the SVG, their legend items drop to opacity 0.35 |
| 213 legacy | click the first legend item | Chart.js hides dataset 0 (`[false, true]`), legend text struck through |
| 213 legacy | hover a point | Chart.js tooltip " February" / "T-Shirt: 19" |
| 205 download | select (Select Format / CSV / PNG / JSON) + button | button disabled until a format is chosen. CSV `bar-chart-data.csv` (111 B, header `Label,Value,Color`), PNG `bar-chart-data.png` (~24 KB), JSON `bar-chart-data.json` (366 B) |

---

## 5. Legacy `[bchart]` (Chart.js 4.6.2)
- Markup `.bChart_parent_contener > .bChart_container#bchart_id_N > canvas.bChart`; width from `bchart_width` (L2 = 60 % → 387 px canvas), square canvas.
- Config read back from `Chart.getChart()` is stored per page (`front.<page>@desktop.legacy[0].chart`): type, labels (L1: "January", " February", " March", "" — the trailing comma in the labels field makes an empty 4th label and an empty x slot), datasets (values are strings, colours rgba 0.3 fill / 0.9 border), legend position/colour/usePointStyle, title "Selling Report of Company" #000 16, subtitle "Subtitle" #333.
- Title and subtitle render in a **serif** font (Chart.js asks for Roboto, which is not loaded) while ticks/legend use Chart.js' default sans font.
- Admin: list "Chart – Legacy" (columns Title, ShortCode, Date; row actions Edit | Trash only). Edit screen (post 212, viewed only): two purple read-only shortcode boxes (`[bchart id="212"]` and the PHP snippet), metabox **"B Chart Options"** (`#_bpbcbchart_`, section "B-CHART SETTINGS"), 24 visible fields of 78: Chart Width, Chart Type (Pie | Line | Bar), Chart Labels, Chart Data (repeater), Tension (red note "Tension will not work properly if animation loop enabled"), Chart Pointer Style, Pointer Size, Pointer Hover Size, Chart Grid Color, Chart Grid Label Color, Legend Position, legend Color, legend Point Style, Title Content, Title, Title Color, Title Font-Size, SubTitle Content, Subtitle, Subtitle Color, Subtitle Font-Size, Animation Loop. Publish box titled "Save" with "Update"; footer "If you like B-Chart please leave us a ★★★★★ rating…".

---

## 6. Admin
- Menu **Chart**: All Charts, Add New Chart, Chart – Legacy, Help And Demo.
- `bpbcb_chart` list: columns Title, ShortCode, Date. Draft row shows "Publish to make this shortcode work." Row actions Edit | Quick Edit | Trash.
- **Help And Demo** dashboard (header "bChart v2.0.1", buttons "Our Plugins", "Upgrade Pro"; nav Welcome, Demos, Pricing, Feature Comparison, Resources, Settings; active item marked):
  - #/welcome: "PLUGIN ACTIVE · FREE PLAN · v2.0.1", "Welcome to bChart", chart-type chips (Bar Pie Line Radar Funnel Heatmap Candlestick Gauge), Start Now / Upgrade to Pro, Getting Started tabs Gutenberg / Shortcode / Elementor / PHP (4 steps each).
  - #/demos: "See the bChart in action", category chips, **23 demos**, cards open the iframe preview modal.
  - #/pricing: Single Site $29.99, 3 Sites $79.99 (MOST POPULAR), Unlimited $199.99, one-time; Buy Now buttons (Freemius Checkout).
  - #/feature-comparison: "Free vs Pro at a glance", "11 features are exclusive to Pro", Free $0 / Pro $29.99.
  - #/resources: "Live Data Hub · Setup Guidelines" with the hub switch (off; not touched).
  - #/settings: "Manage plugin preferences", DANGER ZONE "Delete plugin data on uninstall" with the 3 cleanup items, "Deletion is OFF".
- plugins.php row: "bChart", "Version 2.0.1 | By bPlugins", description "Create beautiful, interactive, and responsive data charts with bChart. …", action link **Deactivate** only.
- 0 console errors on all admin screens.

---

## 7. Pre-existing oddities seen while recording (not fixed; keep unless a task says otherwise)
- Typos visible in the UI: "Axios Show/Hide", "Add New Axios", "Horizantal", "Mult Chart Settings", "ToolsTip Line Color", sample label "Shoess", Pie Pro notice lists "Legend Show/Hide" twice.
- Fresh insert vs type-switch preset differ (radius 0 vs 4, tablet/mobile heights, trailing spaces), see 3.6.
- Chart Type notice claims nothing is lost; switching does replace the type's data (docs/10 High-2).
- Pie: large empty gap between the pie and the legend cards (`front-180-desktop.png`).
- Gauge half/quarter are left-side arcs while 0/100 labels stay at the bottom corners.
- Funnel preset repeats the stage "Checkout Started".
- Bar and heatmap Width number fields are empty by default (value `""`).
- Legacy titles render in serif; empty 4th label from the trailing comma.
- Editor warning "Using custom components as toolbar controls is deprecated since version 5.6" comes from the chart-type switcher.

## 8. Doc mismatches noticed (code is right)
- docs/04 §2.2 lists `startAngle:-90` as the default: true for a fresh insert (block.json), but the Pie preset applied on a type switch has Start Angle 0 (what users see after choosing Pie).
- docs/04 §3: "Settings shell … proValues is empty": confirmed; toolbar buttons are plain text (no images), matching the doc.
- docs/04 §4.1 does not mention that the inspector panels behave as an accordion (only one open at a time).
- docs/04 §4.1 Pie row: there is no separate "Distance" control until a segment is exploded (confirmed); scatter toggle label is "Separate Color", not "SingleColor" (docs/04 §7.8 mentions "SingleColor").

## 2026-12-07 note: dashboard rebuilt with bpl-tools v2.0.0 (high-risk audit fix)
Only the admin dashboard bundle changed. Intended dashboard differences against this baseline: Demos cards read "Open demo ↗" and open bblockswp.com in a new tab (no iframe/modal; subtitle "click any card to open the live demo in a new tab"); Pricing/Feature Comparison buy buttons are `checkout.freemius.com` links (same look, 1-2 px shift); FAQ "Yes — " became "Yes - " (bpl-tools text); dashboard root font-family has system fallbacks after Roboto (Roboto still renders); version badge and changelog. Editor and frontend bundles are byte-identical to the previous build, so their values must not change. Do not re-record the whole baseline for this; treat these as expected.
