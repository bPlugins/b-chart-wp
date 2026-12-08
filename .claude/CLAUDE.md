# bChart — Claude working rules

This folder is the **long-term development memory** for the bChart plugin
(local folder `b-chart` since 2026-12-06, was `b-chart-free`, wp.org slug `b-chart`, Freemius product ID 28502 (used only by the Pricing/Feature Comparison checkout), version 2.1.0 since 2026-12-07).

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
- Text domain `b-chart`. Prefix `BPBCB_`/`bpbcb`. Constants `BPBCB_VERSION` (fixed '2.1.0', no time() since 2026-12-08), `BPBCB_DIR_URL`, `BPBCB_DIR_PATH`. No Freemius SDK (Freemius-lite removed 2026-12-06); the Pricing/Feature Comparison buy buttons are hosted-checkout links (new tab) from bpl-tools v2.0.0; every file in `build/` is built with bpl-tools v2.0.0 (since 2026-12-08). The dashboard Pricing/Feature Comparison pages use bundled data (`src/admin/utils/product-28502.json`) instead of api.bplugins.com, and `tools/add-text-domain-loader.js` adds `'b-chart'` to bpl-tools strings at build time (see docs/09). No Deal page (removed 2026-12-06). Never edit bpl-tools for plugin-only tasks.
- Codestar (legacy `bchart` settings box) is the shared bPlugins build in `vendor/codestar-framework/` (tag `v2.3.1-bpl.2` of the private `bPlugins/bpl-codestar`, sibling folder `../bpl-codestar`), since 2026-12-07; the old `b-chart/inc/codestar/` copy is gone. **Never edit it in the plugin or in bpl-codestar**: report needed fixes (file, line, why) for the bpl-codestar maintainer, then re-sync with its `bin/sync.sh` (needs rsync) and the same `--exclude` list (readme entry lists it). Plugin Check skips `vendor/`. A legacy-box change must still save the same `_bpbcbchart_` bytes (see docs/08).
- Release: bump the version in the `b-chart.php` header, the `BPBCB_VERSION` define and the readme Stable tag.
- When the request is exploration or documentation only, do not edit source code.
