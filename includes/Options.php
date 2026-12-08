<?php
if ( !defined( 'ABSPATH' ) ) { exit; }

/**
 * Options class
 * Handles plugin options and related AJAX requests.
 * 
 * @package bChart
 */
class BPBCB_Options {
	/**
	 * Constructor.
	 * Registers options-related hooks.
	 */
	public function __construct() {
		add_action( 'wp_ajax_bpbcbSaveUninstallOption', [ $this, 'saveUninstallOption' ] );
		add_action( 'wp_ajax_bpbcb_save_live_data_hub', [ $this, 'saveLiveDataHub' ] );
	}

	/**
	 * Retrieves all plugin options, merged with defaults.
	 *
	 * @return array The plugin options.
	 */
	public static function getOptions() {
		$defaults = [
			'delete_data_on_uninstall'      => false,
			// Live Data Hub. Off by default, so existing sites render exactly as before.
			'live_data_hub'                 => false,
			'live_data_source'              => '',
			'live_data_mode'                => 'private',
			'live_data_public_sheet'        => '',
			'live_data_private_sheet'       => '',
			'live_data_private_credentials' => '',
			// WooCommerce source: which report feeds each chart type, and how far back to look.
			'live_data_woo_reports'         => [],
			'live_data_woo_days'            => 30,
			// Revenue target for the gauge report. 0 means the gauge stays off.
			'live_data_woo_target'          => 0,
			// How long sheet values are reused before Google is asked again.
			'live_data_cache_ttl'           => 300,
			// Bumped by "Refresh now" to retire every cached value at once.
			'live_data_cache_version'       => 1,
		];

		$options = get_option( 'bpbcb_settings', [] );

		return wp_parse_args( $options, $defaults );
	}

	/**
	 * Updates plugin options.
	 *
	 * @param array $new_options The options to update.
	 * @return bool True on success, false on failure.
	 */
	public static function updateOptions( $new_options ) {
		global $wpdb;

		// The Resources page can send two saves at once (e.g. the hub toggle and a
		// source pick). Each one merges into the whole settings array, so they take
		// turns under a short database lock and re-read the stored value rather
		// than the copy cached when the request started — otherwise one save would
		// quietly undo the other. Without lock support it simply runs unlocked.
		$lock   = $wpdb->prefix . 'bpbcb_settings';
		// MySQL named locks (GET_LOCK/RELEASE_LOCK) have no WordPress API, and a lock
		// must never be cached, so these two queries go to the database directly.
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
		$locked = '1' === (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 5)', $lock ) );

		wp_cache_delete( 'alloptions', 'options' );
		wp_cache_delete( 'notoptions', 'options' );
		wp_cache_delete( 'bpbcb_settings', 'options' );

		$options = self::getOptions();
		$updated_options = array_merge( $options, $new_options );
		$result = update_option( 'bpbcb_settings', $updated_options );

		if ( $locked ) {
			$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- releases the named lock taken above.
		}

		return $result;
	}

	/**
	 * Saves the "delete data on uninstall" option via AJAX.
	 *
	 * @return void
	 */
	public function saveUninstallOption() {
		check_ajax_referer( 'bpbcb_uninstall_nonce', 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( __( 'Permission denied.', 'b-chart' ) );
		}

		$enabled = isset( $_POST['enabled'] ) && 'true' === sanitize_text_field( wp_unslash( $_POST['enabled'] ) );

		self::updateOptions( [ 'delete_data_on_uninstall' => $enabled ] );

		wp_send_json_success( [
			'enabled' => $enabled,
			'message' => $enabled
				? __( 'All plugin data will be deleted when uninstalled.', 'b-chart' )
				: __( 'Plugin data will be preserved when uninstalled.', 'b-chart' )
		] );
	}

	/**
	 * Saves the "Live Data Hub" toggle via AJAX.
	 *
	 * @return void
	 */
	public function saveLiveDataHub() {
		check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( __( 'Permission denied.', 'b-chart' ) );
		}

		$enabled = isset( $_POST['enabled'] ) && 'true' === sanitize_text_field( wp_unslash( $_POST['enabled'] ) );

		self::updateOptions( [ 'live_data_hub' => $enabled ] );

		wp_send_json_success( [
			'enabled' => $enabled,
			'message' => $enabled
				? __( 'Live Data Hub enabled.', 'b-chart' )
				: __( 'Live Data Hub disabled.', 'b-chart' )
		] );
	}
}
new BPBCB_Options();
