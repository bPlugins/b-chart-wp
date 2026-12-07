# 01 — Overview

**bChart – Interactive Data Charts** by bPlugins. Version **2.1.0** (2026-12-07). WP 6.5+, PHP 7.4+, tested up to 7.1.
Local folder `b-chart-free`, wp.org slug `b-chart` (Freemius checkout product id 28502; the Freemius-lite SDK was removed on 2026-12-06), text domain `b-chart`, prefix `BPBCB` / `bpbcb`.

## What it is
A Gutenberg block **`bpbcb/b-chart`** ("bChart") that draws 9 chart types with the plugin's **own SVG/canvas React code** (no Chart.js in the block). Charts can be placed:
1. directly in any post or page as a block, or
2. in a **`bpbcb_chart`** CPT post (locked to one block) and embedded anywhere with **`[bpbcb_chart id="N"]`**.

Data can be typed in the editor, imported from CSV/JSON, or (since 2.0.0) fed live from **Google Sheets** or **WooCommerce** through the **Live Data Hub**. The hub is off by default and never changes saved block data.

## Chart types (`attributes.themeStyle`)
| themeStyle | Chart | Sub-types | Data attribute |
|---|---|---|---|
| themeOne | Bar | column (vertical/horizontal), grouped, stacked | `columnBarData`; grouped/stacked use `categories`+`series`+`dataPoints` |
| themeTwo | Pie | pie / donut (donut mode is Pro) | `columnBarData` |
| themeThree | Line | multi, simple | multi: `categories/series/dataPoints`; simple: `columnBarData` |
| themeFour | Scatter | scatter / bubble | `scatterData` |
| themeFive | Radar | — | `scatterData` |
| themeSix | Gauge | 4 gauge types | `gaugeChartData` + `gaugeChartOptions` |
| themeSeven | Funnel | vertical / horizontal | `columnBarData` |
| themeEight | Heatmap | — | `columnBarData` |
| themeNine | Candlestick (canvas) | 7 types: candlestick, hollow, HLC, OHLC, Heikin-Ashi, line, area | `candlestickData` |

All other settings live in two big object attributes, **`options`** and **`styles`** (see doc 04).

## Free vs Pro
- This is the free codebase. Pro-only controls are **not rendered** in the sidebar. Each General panel shows a notice listing what Pro adds, and `AdvertiseCard` links to `pricingUrl` (`…page=block-dashboard#/pricing`). Theme renderers still read the Pro keys, so values saved by Pro still render.
- Pro features per readme: segment separation, donut and semi-circle, toggling legend/grid/axis, point styles, fill area, curve types, frontend download button toggle, animation controls, advanced typography, currency symbols, advanced data editor.
- There are no licence checks in this code (the last one, in `Deal::isActive()`, was removed on 2026-12-06; the Deal page itself was removed the same day).

## User-facing surfaces
| Surface | Where |
|---|---|
| Block in the editor | inserter "bChart" (category widgets) |
| Chart CPT | admin menu **Chart** (`edit.php?post_type=bpbcb_chart`), list with a ShortCode copy column |
| Help And Demo dashboard | `…&page=block-dashboard#/welcome`: Welcome, Demos, Pricing, Feature Comparison, **Resources (Live Data Hub setup)**, Settings (delete data on uninstall) |
| Legacy "Chart - Legacy" | old 1.x Chart.js CPT `bchart` + `[bchart id]` shortcode (`b-chart/` folder) |

## Version history (readme)
- 1.0.0 initial, 1.0.1 pie, 1.0.2 nine styles + shortcode + dashboard, 1.0.3/1.0.4 fixes (style versioning, shortcode previews)
- **2.0.0** (2026-11-21) Live Data Hub + Resources page
- **2.1.0** (2026-12-07) deal page/banner/Freemius SDK removed; demos and checkout open in a new tab; WP.org fixes
- **2.0.1** (2026-12-02) Black Friday deal page
