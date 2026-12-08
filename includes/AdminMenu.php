<?php
if (!defined('ABSPATH')) { exit; }
if (!class_exists('BPBCB_Admin_Menu')) {
  class BPBCB_Admin_Menu{
    public function __construct(){
      add_action('admin_menu', [$this, 'bpbcb_adminMenu']);
      add_action( 'admin_enqueue_scripts', [ $this, 'bpbcb_admin_EnqueueScripts' ] );
    }
    public function bpbcb_adminMenu() {
          add_submenu_page(
            'edit.php?post_type=bpbcb_chart',
            __('Help And Demo', 'b-chart'),
            __('Help And Demo', 'b-chart'),
            'manage_options',
            'block-dashboard',
            [$this, 'renderDashboardPage'],
            100
          );
    }
    //dashboard page render
		public function renderDashboardPage(){
      ?>
      <div id='bpbcbDashboard'
            data-info='<?php echo esc_attr( wp_json_encode( [
            'version' => BPBCB_VERSION,
            'adminUrl' => admin_url(),
            'pluginUrl' => BPBCB_DIR_URL,
            'deleteDataOnUninstall' => BPBCB_Options::getOptions()['delete_data_on_uninstall'],
            'uninstallNonce' => wp_create_nonce('bpbcb_uninstall_nonce'),
            'liveDataHub' => (bool) BPBCB_Options::getOptions()['live_data_hub'],
            'liveDataHubNonce' => wp_create_nonce('bpbcb_live_data_hub_nonce')
          ] ) ); ?>'
      > 
      </div>
		  <?php
		}
    //scss load admin
    public function bpbcb_admin_EnqueueScripts( $screen ){
      if (0 === strpos($screen, 'bpbcb_chart_page_block-dashboard')) {
        wp_enqueue_style('bpbcb-admin-dashboard-style', BPBCB_DIR_URL . 'build/admin/dashboard.css', [], BPBCB_VERSION);
        // Dependencies come from the build's asset file (wp-api-fetch, wp-data, …), plus the
        // two the dashboard always had.
        $asset = include BPBCB_DIR_PATH . 'build/admin/dashboard.asset.php';
        $deps  = array_values(array_unique(array_merge(
          is_array($asset) && isset($asset['dependencies']) ? $asset['dependencies'] : [],
          ['react', 'react-dom', 'wp-components', 'wp-util', 'wp-i18n']
        )));
        wp_enqueue_script('bpbcb-admin-dashboard-script', BPBCB_DIR_URL . 'build/admin/dashboard.js', $deps, BPBCB_VERSION, true);
        wp_set_script_translations('bpbcb-admin-dashboard-script', 'b-chart', BPBCB_DIR_PATH . 'languages');
      }

	  }
    
  }

  new BPBCB_Admin_Menu();
}
