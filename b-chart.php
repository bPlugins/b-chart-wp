<?php
/**
 * Plugin Name: bChart
 * Description: Create beautiful, interactive, and responsive data charts with bChart. A powerful WordPress chart plugin and Gutenberg block for data visualization.
 * Version: 2.1.0
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: bPlugins
 * Author URI: https://bplugins.com
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: b-chart
 */

// ABS PATH
if (!defined('ABSPATH')) {
    exit;
}

// When bChart Pro is active it replaces this free plugin, so the free code does not load.
$bpbcb_pro_basenames = array_diff(['b-chart-pro/b-chart.php', 'b-chart/b-chart.php'], [plugin_basename(__FILE__)]);
$bpbcb_active_plugins = array_merge((array) get_option('active_plugins', []), is_multisite() ? array_keys((array) get_site_option('active_sitewide_plugins', [])) : []);
if (! array_intersect($bpbcb_pro_basenames, $bpbcb_active_plugins)) {
    // Constant
    $bpbcb_http_host = isset($_SERVER['HTTP_HOST']) ? sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])) : '';
    // Local hosts carry a port (Studio serves on localhost:PORT), so an exact
    // 'localhost' comparison never matched and asset versions stayed frozen.
    $bpbcb_is_local = (bool) preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/', $bpbcb_http_host);
    define('BPBCB_VERSION', $bpbcb_is_local ? time() : '2.1.0');
    define('BPBCB_DIR_URL', plugin_dir_url(__FILE__));
    define('BPBCB_DIR_PATH', plugin_dir_path(__FILE__));
    define('BPBCB_HAS_PRO', (plugin_basename(__FILE__) === 'b-chart/b-chart.php'));


    // ... Your plugin's main file logic ...
    require_once BPBCB_DIR_PATH . 'includes/class-bpbcb-Block.php';
    new BPBCB_BChart();
}
