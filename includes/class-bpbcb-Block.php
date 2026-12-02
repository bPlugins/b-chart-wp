<?php
if (!defined('ABSPATH')) { exit; }
if (!class_exists ('BPBCB_BChart') ) {
  class BPBCB_BChart {

    public function __construct(){
      add_action('plugins_loaded', [$this, 'bpbcb_load_dependencies']);
  
    }
    public function bpbcb_load_dependencies(){
      require_once BPBCB_DIR_PATH . 'b-chart-block.php';
      require_once BPBCB_DIR_PATH . 'includes/AdminMenu.php';
      require_once BPBCB_DIR_PATH . 'includes/admin/Deal.php';
      require_once BPBCB_DIR_PATH . 'includes/class-bpbcb-CPT.php';
      require_once BPBCB_DIR_PATH . 'includes/class-bpbcb-ShortCode.php';
      require_once BPBCB_DIR_PATH . 'includes/Options.php';

      // Live Data Hub: WooCommerce reports first, since the hub reads them.
      require_once BPBCB_DIR_PATH . 'includes/class-bpbcb-woo-data.php';
      require_once BPBCB_DIR_PATH . 'includes/class-bpbcb-live-data.php';

      //Load My Pricing Table Pathh
      $b_chart_legacy_path = BPBCB_DIR_PATH . '/b-chart/bchart.php';

      if (file_exists($b_chart_legacy_path)) {
        require_once $b_chart_legacy_path;
      }
    }

  }
}
