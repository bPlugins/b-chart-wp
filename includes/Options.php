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
		add_action( 'wp_ajax_bpbcb_save_live_data_hub', [ $this, 'saveLiveDataHub' ] );

		// "Load Google Fonts" setting (off by default): first value, and the dashboard toggle.
		add_action( 'init', [ $this, 'maybeAddGoogleFontsOption' ], 5 );
		add_action( 'wp_ajax_bpbcb_save_google_fonts', [ $this, 'saveGoogleFonts' ] );
	}

	/**
	 * Retrieves all plugin options, merged with defaults.
	 *
	 * @return array The plugin options.
	 */
	public static function getOptions() {
		$defaults = [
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
			// Whether a Google font chosen in a chart's Typography loads from Google. Off on a new site;
			// see maybeAddGoogleFontsOption() for sites updated from an earlier version.
			'google_fonts'                  => false,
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

	/**
	 * Whether a Google font chosen in a chart's Typography loads from Google (fonts.googleapis.com).
	 * Off unless an administrator turned it on (Chart > Help And Demo > Settings). The bundled Manrope
	 * never comes from Google, whatever this says.
	 *
	 * @return bool
	 */
	public static function googleFonts() {
		return (bool) self::getOptions()['google_fonts'];
	}

	/**
	 * Gives the "Load Google Fonts" setting its first value, once per site (runs until the key exists).
	 *
	 * A new site starts with Google Fonts off. A site that used bChart before the setting existed and
	 * already shows a Google font in a chart starts with it on, so its pages look the same after the update.
	 *
	 * @return void
	 */
	public function maybeAddGoogleFontsOption() {
		$stored = get_option( 'bpbcb_settings', [] );

		if ( is_array( $stored ) && array_key_exists( 'google_fonts', $stored ) ) {
			return;
		}

		self::updateOptions( [ 'google_fonts' => $this->siteShowsGoogleFont() ] );
	}

	/**
	 * True when a saved bChart block (post, page, chart, pattern, template or block widget) loads a Google font.
	 *
	 * @return bool
	 */
	private function siteShowsGoogleFont() {
		global $wpdb;

		// One-time scan when the setting is first added, so no cache.
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
		$ids = $wpdb->get_col( $wpdb->prepare(
			"SELECT ID FROM {$wpdb->posts} WHERE post_content LIKE %s AND post_type <> 'revision' AND post_status NOT IN ( 'trash', 'auto-draft' )",
			'%' . $wpdb->esc_like( '<!-- wp:bpbcb/b-chart' ) . '%'
		) );

		foreach ( $ids as $id ) {
			$post = get_post( $id );
			if ( $post && $this->blocksShowGoogleFont( parse_blocks( $post->post_content ) ) ) {
				return true;
			}
		}

		foreach ( (array) get_option( 'widget_block', [] ) as $widget ) {
			if ( is_array( $widget ) && ! empty( $widget['content'] ) && is_string( $widget['content'] ) && $this->blocksShowGoogleFont( parse_blocks( $widget['content'] ) ) ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Same test as the chart styles (src/Components/Common/Style.js): only the title and subtitle
	 * typographies print a Google Fonts import, when a family other than Default and Manrope (bundled)
	 * is chosen and "Load Google Font" was not turned off. A block without saved styles uses the
	 * block.json defaults, which are Manrope.
	 *
	 * @param array $blocks Parsed blocks.
	 * @return bool
	 */
	private function blocksShowGoogleFont( $blocks ) {
		foreach ( (array) $blocks as $block ) {
			if ( ! is_array( $block ) ) {
				continue;
			}

			if ( 'bpbcb/b-chart' === ( $block['blockName'] ?? '' ) && isset( $block['attrs']['styles'] ) && is_array( $block['attrs']['styles'] ) ) {
				foreach ( [ 'titleTypo', 'groupSubTitleTypo' ] as $key ) {
					$typo = $block['attrs']['styles'][ $key ] ?? null;
					if ( ! is_array( $typo ) ) {
						continue;
					}

					$family = array_key_exists( 'fontFamily', $typo ) ? $typo['fontFamily'] : 'Default';
					$upload = array_key_exists( 'isUploadFont', $typo ) ? $typo['isUploadFont'] : true;

					if ( $upload && is_string( $family ) && '' !== $family && ! in_array( $family, [ 'Default', 'Manrope' ], true ) ) {
						return true;
					}
				}
			}

			if ( ! empty( $block['innerBlocks'] ) && $this->blocksShowGoogleFont( $block['innerBlocks'] ) ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Saves the dashboard "Load Google Fonts" toggle via AJAX: reads $_POST['nonce'] and $_POST['enabled'].
	 *
	 * @return void
	 */
	public function saveGoogleFonts() {
		check_ajax_referer( 'bpbcb_google_fonts_nonce', 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( __( 'Permission denied.', 'b-chart' ), 403 );
		}

		$enabled = isset( $_POST['enabled'] ) && 'true' === sanitize_text_field( wp_unslash( $_POST['enabled'] ) );

		self::updateOptions( [ 'google_fonts' => $enabled ] );

		wp_send_json_success( [
			'enabled' => $enabled,
			'message' => $enabled
				? __( 'Google Fonts are on. Fonts chosen in a chart now load from Google.', 'b-chart' )
				: __( 'Google Fonts are off. Nothing is loaded from Google.', 'b-chart' ),
		] );
	}
}
new BPBCB_Options();
