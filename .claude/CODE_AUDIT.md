# Code audit (security and quality): 2026-12-05

Scope: the whole plugin (`b-chart.php`, `includes/`, `src/` → `build/`, `b-chart/` with Codestar, readme). `../bpl-tools` was only read; it is a shared library, not changed here.
Tools: manual review, Plugin Check (wp-cli `plugin check`), `php -l` on PHP 8.2, runtime checks with wp-cli and curl, Playwright before/after comparison.

## Security

| Area | Finding | Status |
|---|---|---|
| Block front end | `currencySymbol` (gauge and candlestick) was injected with `dangerouslySetInnerHTML` as-is, so an author-level user could store script markup that runs for visitors. | FIXED: new `src/utils/sanitizeMarkup.js` (DOMParser, removes script/iframe/object/form/style/animate…, `on*` attributes, `javascript:`/`data:` URLs, unsafe style). Text and entities pass unchanged; SVG icons still render. |
| Block front end | `view.js` parsed each block with no try/catch, so one bad block stopped every chart after it. It only rendered on `DOMContentLoaded`, so charts were blank when the script was deferred or delayed. | FIXED: per-block try/catch, skips already-hydrated blocks, runs immediately when the DOM is already parsed. |
| Codestar admin options save | Only a nonce was checked, no capability. | FIXED: plus `current_user_can()` with the page's `menu_capability`, defaulting to `manage_options`. |
| Codestar taxonomy, nav-menu and shortcode AJAX, icon AJAX | No capability checks. | FIXED: `edit_term`, `edit_theme_options`, `edit_posts`. |
| Codestar import, reset, export, chosen | Nonce + `csf_backup_can_manage` / capability already present. | VERIFIED |
| Live Data Hub AJAX (8 actions) | Each calls `check_ajax_referer` (in the handler since 2026-12-06) then `bpbcb_guard()` = `manage_options`. Theme data needs a nonce + `edit_posts`. No `nopriv` hooks. | VERIFIED (Plugin Check's NonceVerification warnings there are false positives: it cannot see the helper) |
| Options / uninstall AJAX | Nonce + `manage_options`. | VERIFIED |
| Anonymous AJAX probe | All 9 plugin actions return HTTP 400 `0` to anonymous requests. | VERIFIED |
| Legacy shortcode `[bchart id]` | `id` goes through `absint`, then a check for post type `bchart` and status `publish` (already in 2.0.1). A script-like id renders nothing; a missing chart renders a short notice. | VERIFIED |
| `render.php` | Attributes are output through `esc_attr( wp_json_encode() )`; `get_block_wrapper_attributes()` is core-escaped (phpcs annotation added). | VERIFIED |
| Codestar output escaping | Plugin Check reports ~213 `EscapeOutput.OutputNotEscaped`, all inside the upstream Codestar 2.2.1 field classes. They echo markup built by `field_attributes()`/`esc_attr` helpers. Rewriting the framework would risk breaking the legacy metabox. | NEEDS ATTENTION (long term: replace Codestar in `b-chart/`, or update to a newer Codestar release) |
| Service-account JSON | Stored in plain text in the autoloaded `bpbcb_settings` option. Admin-only. | NEEDS ATTENTION (product decision: encrypt at rest or non-autoload) |
| Live data at render time | A cache miss can run a Google fetch or WooCommerce scan inside a page request (docs/10 High-6). | NEEDS ATTENTION (performance, not a compliance blocker) |

## PHP robustness
- `bpbc_remove_row_actions()` / metabox callbacks: guarded against `global $post` being null, and against `$post` not being a `WP_Post`. **FIXED**
- PHP 8.2 "Creation of dynamic property" deprecations in `CSF_Metabox` (`$post_formats`, `$page_templates`) and `CSF_Fields` (`$field`, `$value`, `$unique`, `$where`, `$parent`, on every field render): the properties are now declared. All 43 field classes render. **FIXED**
- Missing asset versions on legacy styles and the Codestar Gutenberg script: versions added (`BPBCB_VERSION`, `CSF::$version`). **FIXED**
- Missing `translators:` comments (2): added. **FIXED**

## JavaScript robustness
- Rules-of-Hooks crashes (early `return null` before hooks) in `RadarChart.js`, `FunnelChart.js` and `GaugeChart.js`: split into a guard wrapper and an inner `*View` component. Same output and same props. **FIXED**
- Legacy `chart-config.js` leaked globals and had no error isolation: now uses locals and a per-chart try/catch, with the same Chart.js config. **FIXED**
- `admin-post.js` used `wp.i18n` without declaring it: it is now enqueued with `wp-i18n`. **FIXED**

## Not changed on purpose (would change behaviour or design)
Listed in `docs/10-known-issues.md`: the type switch resets data, the multi-line order mismatch, divide-by-zero edge cases, the legacy Chart.js loading on every front-end page, and others. These are product bugs, not review blockers. Fixing them changes what existing users see, so each needs its own task.
