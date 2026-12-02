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
            'Help And Demo',
            'Help And Demo',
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
      // Prefix match: also loads on the Black Friday page (BPBCB\Admin\Deal::SLUG = block-dashboard-deal).
      if (0 === strpos($screen, 'bpbcb_chart_page_block-dashboard')) {
        wp_enqueue_style('bpbcb-admin-dashboard-style', BPBCB_DIR_URL . 'build/admin/dashboard.css', [], BPBCB_VERSION);
        wp_enqueue_script('bpbcb-admin-dashboard-script', BPBCB_DIR_URL . 'build/admin/dashboard.js', ['react', 'react-dom', "wp-components", "wp-util", "wp-i18n"], BPBCB_VERSION, true);
      }

	  }
    
  }

  new BPBCB_Admin_Menu();
}
