# bChart — Claude working rules

This folder is the **long-term development memory** for the bChart plugin
(local folder `b-chart-free`, wp.org/Freemius slug `b-chart`, Freemius ID 28502, version 2.0.1 at time of writing).

## Before any task
1. Read [README.md](README.md) (index) and the `docs/*.md` file(s) relevant to the task.
2. Use [docs/11-feature-file-map.md](docs/11-feature-file-map.md) to jump straight to the code that owns a feature.
3. Check [docs/10-known-issues.md](docs/10-known-issues.md): the bug you are asked about may already be analysed there.

## After any change to the project
1. Update every affected doc in `docs/` (attributes, controls, file paths, flows).
2. Add a dated entry to [CHANGELOG.md](CHANGELOG.md) (what changed, which files, which docs were updated).
3. If a known issue was fixed, move it to the **Resolved** section of `docs/10-known-issues.md`.
4. If a chart type, attribute or data shape changes, walk the "keep in sync" table in `docs/02-architecture.md`.

## Hard facts to remember
- Source is in `src/`, compiled output in `build/`. **build/ is committed and is what WordPress loads** (`register_block_type(__DIR__.'/build')`). `npm run build/start` rewrites build/, so if src is incomplete it overwrites admin bundles with error stubs (restore them with `git checkout -- build/...`).
- `../bpl-tools/` is a **sibling folder** (shared bPlugins library) imported by relative path. It is not an npm package. Changes there affect other plugins.
- Block `bpbcb/b-chart` is dynamic (`save: () => null`): `render.php` → empty div + `data-attributes` → `view.js` hydrates with React. The plugin draws charts with its own SVG; candlestick uses canvas. **No Chart.js in the block**; only the legacy `b-chart/` uses it.
- `themeStyle` themeOne…themeNine = Bar, Pie, Line, Scatter, Radar, Gauge, Funnel, Heatmap, Candlestick. Data attributes are shared between types (columnBarData, scatterData…), and switching type resets data, options and styles via `updateStyle`.
- Never remove block.json attributes or option or style keys that renderers read: old posts and Pro-saved values depend on them.
- Live Data Hub values are merged at render time only (render.php and the Edit.js view). Never write them into saved attributes. Sheet tab names must equal the chart labels in `BPBCB_Live_Data::bpbcb_theme_labels()`.
- Option `bpbcb_settings` (always through `BPBCB_Options::getOptions()`/`updateOptions()`, which locks). CPT `bpbcb_chart`, shortcode `[bpbcb_chart id]`. Legacy CPT `bchart`, shortcode `[bchart id]`.
- Text domain `b-chart`. Prefix `BPBCB_`/`bpbcb`. Constants `BPBCB_VERSION` (time() on localhost), `BPBCB_DIR_URL`, `BPBCB_DIR_PATH`. Freemius lite only.
- Release: bump the version in the `b-chart.php` header, the `BPBCB_VERSION` define and the readme Stable tag.
- When the request is exploration or documentation only, do not edit source code.
