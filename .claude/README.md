# bChart — Knowledge Base Index

Produced from a full A-to-Z exploration of the plugin on **2026-12-05** (plugin v2.0.1). No source code was changed during the exploration. The WordPress.org compliance fix on the same day is logged in IMPLEMENTATION_LOG.md.

| # | Document | What it covers |
|---|----------|----------------|
| — | [CLAUDE.md](CLAUDE.md) | Working rules: read before, update after |
| — | [CHANGELOG.md](CHANGELOG.md) | History of changes to the project and to these docs |
| 01 | [docs/01-overview.md](docs/01-overview.md) | What the plugin is, the 9 chart types, free vs Pro, user-facing surfaces, versions |
| 02 | [docs/02-architecture.md](docs/02-architecture.md) | Folder tree, editor/frontend/shortcode/admin flows, keep-in-sync table |
| 03 | [docs/03-php-backend.md](docs/03-php-backend.md) | Constants, boot sequence, every PHP class/hook/option/AJAX (except hub and legacy), render.php, uninstall |
| 04 | [docs/04-block-attributes-controls.md](docs/04-block-attributes-controls.md) | block.json attributes, Edit.js, General and Style panels per chart type, Panelitems, upsell |
| 05 | [docs/05-chart-themes-rendering.md](docs/05-chart-themes-rendering.md) | SVG/canvas renderers, theme dispatch, CSS generation (Style.js), downloads |
| 06 | [docs/06-live-data-hub-import.md](docs/06-live-data-hub-import.md) | Live Data Hub (Google Sheets public/private, WooCommerce, cache, AJAX), CSV/JSON import and validators with formats |
| 07 | [docs/07-admin-dashboard.md](docs/07-admin-dashboard.md) | React dashboard routes, Resources, Settings, shortcode copy UIs |
| 08 | [docs/08-legacy-bchart.md](docs/08-legacy-bchart.md) | Legacy 1.x `b-chart/` module: CPT `bchart`, `[bchart]`, Codestar metabox, Chart.js |
| 09 | [docs/09-build-dependencies.md](docs/09-build-dependencies.md) | npm scripts, webpack, build outputs, bpl-tools, release checklist, build gotchas |
| 10 | [docs/10-known-issues.md](docs/10-known-issues.md) | Bugs, risks, tech debt (prioritised) + Resolved section |
| 11 | [docs/11-feature-file-map.md](docs/11-feature-file-map.md) | Quick lookup: feature → files/functions |
| 13 | [docs/13-ui-baseline.md](docs/13-ui-baseline.md) | UI/style/behaviour baseline (2026-12-06): editor, frontend, legacy, admin; re-run with `baseline/capture.cjs` + `compare.cjs` |
| — | [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) | One-screen summary: parts, bundled libraries, external services |
| — | [WORDPRESS_REVIEW_ISSUES.md](WORDPRESS_REVIEW_ISSUES.md) | wp.org reviewer items and their status (2026-12-05) |
| — | [WPORG-SHEET-ISSUES-PLAN.md](WPORG-SHEET-ISSUES-PLAN.md) | 57 sheet issues (2026-12-06): status per issue with evidence, fix plan, priorities, open decisions |
| — | [PLUGIN-CHECK-REPORT.md](PLUGIN-CHECK-REPORT.md) | Plugin Check 2.2.0 run (2026-12-06): before/after counts, fixes, remaining items, test evidence |
| — | [CODE_AUDIT.md](CODE_AUDIT.md) | Security and quality audit findings |
| — | [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md) | File-by-file log of the compliance fix |
| — | [TESTING_REPORT.md](TESTING_REPORT.md) | How the fix was verified (before/after, Plugin Check, security probes) |

## 30-second summary
- **Plugin:** "bChart – Interactive Data Charts" by bPlugins. Slug `b-chart` (local folder `b-chart` since 2026-12-06, was `b-chart-free`). No Freemius SDK since 2026-12-06 (checkout product id 28502).
- **Block** `bpbcb/b-chart`: 9 chart types selected by `themeStyle` themeOne…themeNine (Bar, Pie, Line, Scatter, Radar, Gauge, Funnel, Heatmap, Candlestick). The plugin draws them with its own SVG React code; Candlestick uses canvas. There is no chart library.
- **Dynamic block:** `render.php` prints an empty div with JSON attributes and `view.js` hydrates it with React. Scoped CSS is generated at runtime by `Style.js`.
- **Reuse:** the CPT `bpbcb_chart` (one locked block) + `[bpbcb_chart id="N"]`.
- **Live Data Hub (2.0.0):** Google Sheets (each tab named after a chart type) or WooCommerce reports feed charts at render time, cached in transients. It is off by default and never saved into the block.
- **Admin:** "Help And Demo" React dashboard (bpl-tools pages + Resources + Settings). The Black Friday page was removed on 2026-12-06.
- **Legacy:** the old Chart.js plugin (`b-chart/`, CPT `bchart`, `[bchart id]`) still loads alongside. It uses Chart.js 4.6.2 since 2026-12-05, with every Codestar asset local. Codestar is the shared bpl-codestar 2.3.1 build in `vendor/codestar-framework/` since 2026-12-07.
