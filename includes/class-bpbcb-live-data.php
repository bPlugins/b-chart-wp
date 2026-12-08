<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'BPBCB_Live_Data' ) ) {
	/**
	 * Live Data Hub sources.
	 *
	 * Keeps the Google Sheets connection details inside the existing
	 * `bpbcb_settings` option and fetches rows on demand. Both the public
	 * and the private path run server side, so the browser never talks to Google
	 * directly and no credentials are exposed to it.
	 *
	 * @package bChart
	 */
	class BPBCB_Live_Data {

		/**
		 * Read-only scope requested for service account credentials.
		 */
		const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';

		/**
		 * Upper bound on rows returned to the browser, so a large sheet cannot
		 * produce an unbounded AJAX response.
		 */
		const MAX_ROWS = 500;

		/**
		 * Source cards the UI offers.
		 */
		const SOURCES = [ '', 'google-sheets', 'woocommerce' ];

		/**
		 * How long a tab's rows are cached, so a page view does not call Google.
		 */
		const CACHE_TTL = 300;

		/**
		 * The single instance, so the static resolver can reach the private helpers
		 * without registering the hooks a second time.
		 *
		 * @var BPBCB_Live_Data|null
		 */
		private static $instance = null;

		/**
		 * Tab lists already read during this request, keyed by connection.
		 *
		 * A page with several charts asks for the tab list once per chart type; for
		 * a public sheet that means downloading the whole workbook each time. One
		 * answer per request is enough, since the workbook cannot change mid-request.
		 *
		 * @var array
		 */
		private $tabs_memo = [];

		/**
		 * Access token => the transient it is cached under, for tokens handed out
		 * during this request, so a token Google rejects can be dropped.
		 *
		 * @var array
		 */
		private $token_keys = [];

		/**
		 * Constructor. Registers the Live Data AJAX endpoints.
		 */
		public function __construct() {
			self::$instance = $this;

			add_action( 'wp_ajax_bpbcb_get_live_theme_data', [ $this, 'bpbcb_get_live_theme_data' ] );
			add_action( 'wp_ajax_bpbcb_get_live_data_source', [ $this, 'bpbcb_get_live_data_source' ] );
			add_action( 'wp_ajax_bpbcb_save_live_data_source', [ $this, 'bpbcb_save_live_data_source' ] );
			add_action( 'wp_ajax_bpbcb_save_live_data_selection', [ $this, 'bpbcb_save_live_data_selection' ] );
			add_action( 'wp_ajax_bpbcb_save_live_data_woo', [ $this, 'bpbcb_save_live_data_woo' ] );
			add_action( 'wp_ajax_bpbcb_save_live_data_interval', [ $this, 'bpbcb_save_live_data_interval' ] );
			add_action( 'wp_ajax_bpbcb_clear_live_data_cache', [ $this, 'bpbcb_clear_live_data_cache' ] );
			add_action( 'wp_ajax_bpbcb_fetch_live_data', [ $this, 'bpbcb_fetch_live_data' ] );
		}

		/**
		 * Shared capability check for every endpoint below. Each endpoint verifies
		 * the bpbcb_live_data_hub_nonce nonce itself, right before calling this.
		 *
		 * @return void
		 */
		private function bpbcb_guard() {
			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error( __( 'Permission denied.', 'b-chart' ) );
			}
		}

		/**
		 * Whether WooCommerce reports can be produced.
		 *
		 * Checks the class as well as the store, so a partial update that shipped
		 * without the reports file degrades to "no WooCommerce source" instead of
		 * a fatal error.
		 *
		 * @return bool
		 */
		private static function bpbcb_woo_ready() {
			return class_exists( 'BPBCB_Woo_Data' ) && BPBCB_Woo_Data::bpbcb_woo_active();
		}

		/**
		 * The reports each chart type may use, or an empty list when unavailable.
		 *
		 * @return array
		 */
		private static function bpbcb_woo_choices() {
			return class_exists( 'BPBCB_Woo_Data' ) ? BPBCB_Woo_Data::bpbcb_woo_reports() : [];
		}

		/**
		 * The saved connection details, safe to hand to the browser.
		 *
		 * @return array
		 */
		private function bpbcb_source_state() {
			$options = BPBCB_Options::getOptions();

			return [
				// Which source card is picked and which tab is open, so the page
				// comes back exactly as it was left.
				'source'       => (string) ( isset( $options['live_data_source'] ) ? $options['live_data_source'] : '' ),
				'mode'         => (string) ( isset( $options['live_data_mode'] ) ? $options['live_data_mode'] : 'private' ),
				'publicSheet'  => (string) ( isset( $options['live_data_public_sheet'] ) ? $options['live_data_public_sheet'] : '' ),
				'privateSheet' => (string) ( isset( $options['live_data_private_sheet'] ) ? $options['live_data_private_sheet'] : '' ),
				// Only whether a key is stored — the key itself never goes back to the browser.
				'hasCredentials' => '' !== (string) ( isset( $options['live_data_private_credentials'] ) ? $options['live_data_private_credentials'] : '' ),
				// WooCommerce source. The card is hidden unless the store is active.
				'wooActive'      => self::bpbcb_woo_ready(),
				'wooDays'        => (int) ( isset( $options['live_data_woo_days'] ) ? $options['live_data_woo_days'] : 30 ),
				'wooTarget'      => (float) ( isset( $options['live_data_woo_target'] ) ? $options['live_data_woo_target'] : 0 ),
				'wooReports'     => (object) ( isset( $options['live_data_woo_reports'] ) && is_array( $options['live_data_woo_reports'] ) ? $options['live_data_woo_reports'] : [] ),
				// What each chart type may be fed, so the page can build its dropdowns.
				'wooChoices'     => (object) self::bpbcb_woo_choices(),
				'themeLabels'    => (object) self::bpbcb_theme_labels(),
			];
		}

		/**
		 * Returns the saved connection details.
		 *
		 * @return void
		 */
		public function bpbcb_get_live_data_source() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			wp_send_json_success( $this->bpbcb_source_state() );
		}

		/**
		 * Saves the WooCommerce report chosen for each chart type, and the window.
		 *
		 * @return void
		 */
		public function bpbcb_save_live_data_woo() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$days    = isset( $_POST['days'] ) ? absint( wp_unslash( $_POST['days'] ) ) : 30;
			$allowed = [ 7, 30, 90, 365 ];
			$choices = self::bpbcb_woo_choices();
			$saved   = [];

			// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- each value is checked against the report list below.
			$posted = isset( $_POST['reports'] ) && is_array( $_POST['reports'] ) ? wp_unslash( $_POST['reports'] ) : [];

			foreach ( $posted as $theme_style => $report ) {
				$theme_style = sanitize_text_field( $theme_style );
				$report      = sanitize_text_field( $report );

				if ( ! isset( $choices[ $theme_style ] ) ) {
					continue;
				}

				// 'none' means "leave this chart on its own data".
				if ( 'none' === $report || isset( $choices[ $theme_style ][ $report ] ) ) {
					$saved[ $theme_style ] = $report;
				}
			}

			$target = isset( $_POST['target'] ) ? floatval( wp_unslash( $_POST['target'] ) ) : 0;

			BPBCB_Options::updateOptions( [
				'live_data_woo_reports' => $saved,
				'live_data_woo_days'    => in_array( $days, $allowed, true ) ? $days : 30,
				'live_data_woo_target'  => max( 0, $target ),
			] );

			wp_send_json_success( array_merge(
				$this->bpbcb_source_state(),
				[ 'message' => __( 'Saved.', 'b-chart' ) ]
			) );
		}

		/**
		 * Saves how long sheet values are reused before Google is asked again.
		 *
		 * @return void
		 */
		public function bpbcb_save_live_data_interval() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$seconds = isset( $_POST['seconds'] ) ? absint( wp_unslash( $_POST['seconds'] ) ) : 0;
			$allowed = [ 60, 300, 900, 3600, 21600, 86400 ];

			if ( ! in_array( $seconds, $allowed, true ) ) {
				wp_send_json_error( __( 'Unsupported sync interval.', 'b-chart' ) );
			}

			BPBCB_Options::updateOptions( [ 'live_data_cache_ttl' => $seconds ] );

			wp_send_json_success( [ 'seconds' => $seconds ] );
		}

		/**
		 * Retires every cached sheet value, so the next read goes to Google.
		 *
		 * @return void
		 */
		public function bpbcb_clear_live_data_cache() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$options = BPBCB_Options::getOptions();
			$version = (int) ( isset( $options['live_data_cache_version'] ) ? $options['live_data_cache_version'] : 1 ) + 1;

			BPBCB_Options::updateOptions( [ 'live_data_cache_version' => $version ] );

			wp_send_json_success( [ 'version' => $version ] );
		}

		/**
		 * Saves which source card is picked and which tab is open.
		 *
		 * Kept apart from the connection details so a click on a card or a tab
		 * persists on its own, without touching the sheet or the stored key.
		 *
		 * @return void
		 */
		public function bpbcb_save_live_data_selection() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$source = isset( $_POST['source'] ) ? sanitize_key( wp_unslash( $_POST['source'] ) ) : '';
			$mode   = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : '';

			BPBCB_Options::updateOptions( [
				'live_data_source' => in_array( $source, self::SOURCES, true ) ? $source : '',
				'live_data_mode'   => in_array( $mode, [ 'private', 'public' ], true ) ? $mode : 'private',
			] );

			wp_send_json_success( $this->bpbcb_source_state() );
		}

		/**
		 * Saves the connection details for one tab.
		 *
		 * @return void
		 */
		public function bpbcb_save_live_data_source() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$mode  = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : '';
			$sheet = isset( $_POST['sheet'] ) ? sanitize_text_field( wp_unslash( $_POST['sheet'] ) ) : '';

			if ( 'public' === $mode ) {
				BPBCB_Options::updateOptions( [ 'live_data_public_sheet' => $sheet ] );
			} elseif ( 'private' === $mode ) {
				$update = [ 'live_data_private_sheet' => $sheet ];

				// Credentials are replaced only when a new value is sent, so saving
				// the sheet on its own never wipes a key that is already stored.
				// The JSON is decoded and every value sanitized by bpbcb_clean_credentials(), which
				// stores only the rebuilt, sanitized JSON. A text sanitizer cannot run on the raw
				// string first: it strips the "%40" in the certificate URL and mangles the JSON.
				$raw_credentials = isset( $_POST['credentials'] ) ? trim( wp_unslash( $_POST['credentials'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitized per value in bpbcb_clean_credentials().

				if ( '' !== $raw_credentials ) {
					if ( ! is_array( json_decode( $raw_credentials, true ) ) ) {
						wp_send_json_error( __( 'Credentials must be valid JSON.', 'b-chart' ) );
					}

					$credentials = $this->bpbcb_clean_credentials( $raw_credentials );

					if ( '' === $credentials ) {
						wp_send_json_error( __( 'Paste the whole service account JSON — it needs client_email and private_key.', 'b-chart' ) );
					}

					$update['live_data_private_credentials'] = $credentials;
				}

				BPBCB_Options::updateOptions( $update );
			} else {
				wp_send_json_error( __( 'Unknown source type.', 'b-chart' ) );
			}

			wp_send_json_success( array_merge(
				$this->bpbcb_source_state(),
				[ 'message' => __( 'Saved.', 'b-chart' ) ]
			) );
		}

		/**
		 * Fetches rows from the saved sheet and returns them.
		 *
		 * @return void
		 */
		public function bpbcb_fetch_live_data() {
			check_ajax_referer( 'bpbcb_live_data_hub_nonce', 'nonce' );
			$this->bpbcb_guard();

			$mode    = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : '';
			$options = BPBCB_Options::getOptions();

			// Whatever is typed in the field wins, so Fetch works without saving
			// first; an empty field falls back to the stored sheet.
			$typed = isset( $_POST['sheet'] ) ? sanitize_text_field( wp_unslash( $_POST['sheet'] ) ) : '';

			if ( 'public' === $mode ) {
				$stored = (string) ( isset( $options['live_data_public_sheet'] ) ? $options['live_data_public_sheet'] : '' );
				$result = $this->bpbcb_fetch_public( '' !== $typed ? $typed : $stored );
			} elseif ( 'private' === $mode ) {
				$stored = (string) ( isset( $options['live_data_private_sheet'] ) ? $options['live_data_private_sheet'] : '' );

				// Same rule as the sheet: credentials pasted in the box win, and an
				// empty box falls back to the stored key. Pasted JSON is decoded and
				// sanitized per value by bpbcb_clean_credentials(), like a save.
				$raw_credentials   = isset( $_POST['credentials'] ) ? trim( wp_unslash( $_POST['credentials'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitized per value in bpbcb_clean_credentials().
				$typed_credentials = '' !== $raw_credentials ? $this->bpbcb_clean_credentials( $raw_credentials ) : '';

				if ( '' !== $raw_credentials && '' === $typed_credentials ) {
					wp_send_json_error( __( 'Paste the whole service account JSON — it needs client_email and private_key.', 'b-chart' ) );
				}

				$stored_credentials = (string) ( isset( $options['live_data_private_credentials'] ) ? $options['live_data_private_credentials'] : '' );

				$result = $this->bpbcb_fetch_private(
					'' !== $typed ? $typed : $stored,
					'' !== $typed_credentials ? $typed_credentials : $stored_credentials
				);
			} elseif ( 'woocommerce' === $mode ) {
				if ( ! self::bpbcb_woo_ready() ) {
					wp_send_json_error( __( 'WooCommerce is not active on this site.', 'b-chart' ) );
				}

				// One representative report proves the connection without running all
				// ten. Bar Chart is used because every store has product sales.
				$report = self::bpbcb_woo_report_for( 'themeOne', $options );
				$days   = (int) ( isset( $options['live_data_woo_days'] ) ? $options['live_data_woo_days'] : 30 );
				$data   = '' === $report ? null : BPBCB_Woo_Data::bpbcb_woo_data( 'themeOne', $report, $days );

				// Reaching the store and finding nothing is not a connection failure.
				// It answers success with an empty result, so the page can say "no
				// orders" instead of "disconnected".
				if ( ! is_array( $data ) || empty( $data['rows'] ) ) {
					wp_send_json_success( [
						'mode'      => $mode,
						'rowCount'  => 0,
						'truncated' => false,
						'tabs'      => [],
						'tabCount'  => 0,
						'readTab'   => $report,
						'rows'      => [],
						'empty'     => true,
						'message'   => '' === $report
							? __( 'Connected to WooCommerce. No report is selected for Bar Chart, so there is nothing to read.', 'b-chart' )
							: __( 'Connected to WooCommerce, but there are no orders in this period.', 'b-chart' ),
					] );
				}

				$result = [
					'rows'    => $data['rows'],
					'tabs'    => [],
					'readTab' => $report,
				];
			} else {
				wp_send_json_error( __( 'Unknown source type.', 'b-chart' ) );
			}

			if ( is_wp_error( $result ) ) {
				wp_send_json_error( $result->get_error_message() );
			}

			$rows = $result['rows'];

			wp_send_json_success( [
				'mode'      => $mode,
				'rowCount'  => count( $rows ),
				'truncated' => count( $rows ) >= self::MAX_ROWS,
				// Every tab in the spreadsheet: one entry when there is only one.
				'tabs'      => $result['tabs'],
				'tabCount'  => count( $result['tabs'] ),
				'readTab'   => $result['readTab'],
				'rows'      => $rows,
			] );
		}

		/**
		 * Reads a link-shared sheet through the CSV export endpoint.
		 *
		 * @param string $sheet Sheet link or ID.
		 * @return array|WP_Error `rows`, `tabs` and `readTab` on success.
		 */
		private function bpbcb_fetch_public( $sheet ) {
			$id = $this->bpbcb_sheet_id( $sheet );

			if ( '' === $id ) {
				return new WP_Error( 'bpbcb_no_sheet', __( 'Add a Google Sheets link or ID first.', 'b-chart' ) );
			}

			$url = 'https://docs.google.com/spreadsheets/d/' . rawurlencode( $id ) . '/export?format=csv';
			$gid = $this->bpbcb_sheet_gid( $sheet );

			if ( '' !== $gid ) {
				$url .= '&gid=' . rawurlencode( $gid );
			}

			$response = wp_remote_get( $url, [ 'timeout' => 20 ] );

			if ( is_wp_error( $response ) ) {
				return $response;
			}

			$code = wp_remote_retrieve_response_code( $response );
			$body = wp_remote_retrieve_body( $response );

			// A sheet that is not link-shared answers with an HTML sign-in page
			// rather than an error status, so check the body shape too.
			if ( 200 !== $code || '<' === substr( ltrim( $body ), 0, 1 ) ) {
				return new WP_Error(
					'bpbcb_not_public',
					__( 'Could not read that sheet. Set its sharing to "Anyone with the link", or use the Private tab.', 'b-chart' )
				);
			}

			$tabs = $this->bpbcb_public_tabs( $id );

			return [
				'rows' => $this->bpbcb_parse_csv( $body ),
				'tabs' => $tabs,
				// The CSV export has no gid when the link did not carry one, and it
				// then serves the first tab.
				'readTab' => '' === $gid && ! empty( $tabs ) ? $tabs[0]['title'] : '',
			];
		}

		/**
		 * Lists every tab in a link-shared spreadsheet.
		 *
		 * The CSV export only ever returns one tab, so the workbook is pulled as
		 * xlsx — a zip whose xl/workbook.xml names every sheet. This needs no
		 * credentials, unlike the Sheets API.
		 *
		 * @param string $id Spreadsheet ID.
		 * @return array List of [ 'title' => string, 'gid' => '' ]; empty when unavailable.
		 */
		private function bpbcb_public_tabs( $id ) {
			$memo_key = 'public|' . $id;

			if ( ! isset( $this->tabs_memo[ $memo_key ] ) ) {
				$this->tabs_memo[ $memo_key ] = $this->bpbcb_read_public_tabs( $id );
			}

			return $this->tabs_memo[ $memo_key ];
		}

		/**
		 * Downloads the workbook and reads its tab names. Use bpbcb_public_tabs(),
		 * which remembers the answer for the rest of the request.
		 *
		 * @param string $id Spreadsheet ID.
		 * @return array
		 */
		private function bpbcb_read_public_tabs( $id ) {
			if ( ! class_exists( 'ZipArchive' ) ) {
				return [];
			}

			$response = wp_remote_get(
				'https://docs.google.com/spreadsheets/d/' . rawurlencode( $id ) . '/export?format=xlsx',
				[ 'timeout' => 30 ]
			);

			if ( is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ) {
				return [];
			}

			if ( ! function_exists( 'wp_tempnam' ) ) {
				require_once ABSPATH . 'wp-admin/includes/file.php';
			}

			$tmp = wp_tempnam( 'bpbcb-workbook' );

			if ( ! $tmp ) {
				return [];
			}

			$saved = file_put_contents( $tmp, wp_remote_retrieve_body( $response ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			$xml   = '';

			if ( false !== $saved ) {
				$zip = new ZipArchive();

				if ( true === $zip->open( $tmp ) ) {
					$xml = (string) $zip->getFromName( 'xl/workbook.xml' );
					$zip->close();
				}
			}

			wp_delete_file( $tmp );

			if ( '' === $xml || ! preg_match_all( '~<sheet[^>]*\sname="([^"]*)"~', $xml, $matches ) ) {
				return [];
			}

			$tabs = [];

			foreach ( $matches[1] as $title ) {
				// xlsx stores the workbook as XML, so names arrive entity-encoded.
				$tabs[] = [
					'title' => html_entity_decode( $title, ENT_QUOTES, 'UTF-8' ),
					'gid'   => '',
				];
			}

			return $tabs;
		}

		/**
		 * Reads a sheet through the Sheets API using service account credentials.
		 *
		 * @param string $sheet       Sheet link or ID.
		 * @param string $credentials Service account JSON.
		 * @return array|WP_Error `rows`, `tabs` and `readTab` on success.
		 */
		private function bpbcb_fetch_private( $sheet, $credentials ) {
			$id = $this->bpbcb_sheet_id( $sheet );

			if ( '' === $id ) {
				return new WP_Error( 'bpbcb_no_sheet', __( 'Add a Google Sheets link or ID first.', 'b-chart' ) );
			}

			if ( '' === $credentials ) {
				return new WP_Error( 'bpbcb_no_credentials', __( 'Add service account credentials first.', 'b-chart' ) );
			}

			$token = $this->bpbcb_access_token( $credentials );

			if ( is_wp_error( $token ) ) {
				return $token;
			}

			$url = 'https://sheets.googleapis.com/v4/spreadsheets/' . rawurlencode( $id ) . '/values/A1:Z' . self::MAX_ROWS;

			$response = wp_remote_get( $url, [
				'timeout' => 20,
				'headers' => [ 'Authorization' => 'Bearer ' . $token ],
			] );

			if ( is_wp_error( $response ) ) {
				return $response;
			}

			$payload = json_decode( wp_remote_retrieve_body( $response ), true );

			if ( 200 !== wp_remote_retrieve_response_code( $response ) ) {
				$this->bpbcb_forget_rejected_token( $response, $token );

				return new WP_Error(
					'bpbcb_sheets_api',
					isset( $payload['error']['message'] )
						? $payload['error']['message']
						: __( 'The Google Sheets request failed. Check that the sheet is shared with the service account email.', 'b-chart' )
				);
			}

			// The API answers with a range like "README!A1:L200", so the part before
			// the "!" is the tab the values came from.
			$range    = isset( $payload['range'] ) ? (string) $payload['range'] : '';
			$read_tab = false !== strpos( $range, '!' ) ? trim( substr( $range, 0, strpos( $range, '!' ) ), "'" ) : '';

			return [
				'rows'    => ( isset( $payload['values'] ) && is_array( $payload['values'] ) ) ? $payload['values'] : [],
				'tabs'    => $this->bpbcb_private_tabs( $id, $token ),
				'readTab' => $read_tab,
			];
		}

		/**
		 * Lists every tab in a spreadsheet using service account credentials.
		 *
		 * @param string $id    Spreadsheet ID.
		 * @param string $token Access token.
		 * @return array List of [ 'title' => string, 'gid' => string ]; empty when unavailable.
		 */
		private function bpbcb_private_tabs( $id, $token ) {
			$memo_key = 'private|' . $id . '|' . md5( $token );

			if ( ! isset( $this->tabs_memo[ $memo_key ] ) ) {
				$this->tabs_memo[ $memo_key ] = $this->bpbcb_read_private_tabs( $id, $token );
			}

			return $this->tabs_memo[ $memo_key ];
		}

		/**
		 * Asks the Sheets API for the tab list. Use bpbcb_private_tabs(), which
		 * remembers the answer for the rest of the request.
		 *
		 * @param string $id    Spreadsheet ID.
		 * @param string $token Access token.
		 * @return array
		 */
		private function bpbcb_read_private_tabs( $id, $token ) {
			$response = wp_remote_get(
				'https://sheets.googleapis.com/v4/spreadsheets/' . rawurlencode( $id ) . '?fields=sheets.properties(title,sheetId)',
				[
					'timeout' => 20,
					'headers' => [ 'Authorization' => 'Bearer ' . $token ],
				]
			);

			if ( is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ) {
				$this->bpbcb_forget_rejected_token( $response, $token );

				return [];
			}

			$payload = json_decode( wp_remote_retrieve_body( $response ), true );

			if ( ! isset( $payload['sheets'] ) || ! is_array( $payload['sheets'] ) ) {
				return [];
			}

			$tabs = [];

			foreach ( $payload['sheets'] as $sheet ) {
				if ( ! isset( $sheet['properties']['title'] ) ) {
					continue;
				}

				$tabs[] = [
					'title' => (string) $sheet['properties']['title'],
					'gid'   => (string) ( isset( $sheet['properties']['sheetId'] ) ? $sheet['properties']['sheetId'] : '' ),
				];
			}

			return $tabs;
		}

		/**
		 * Decodes pasted service account JSON and sanitizes every value.
		 *
		 * Keys go through sanitize_key(), client_email through sanitize_email(), the PEM
		 * private_key through sanitize_textarea_field() (keeps its line breaks), URLs
		 * through esc_url_raw() and everything else through sanitize_text_field().
		 *
		 * @param string $raw Service account JSON as pasted.
		 * @return string Sanitized JSON, or '' when it is not JSON or lacks client_email / private_key.
		 */
		private function bpbcb_clean_credentials( $raw ) {
			$decoded = json_decode( (string) $raw, true );

			if ( ! is_array( $decoded ) ) {
				return '';
			}

			$clean = [];

			foreach ( $decoded as $key => $value ) {
				if ( ! is_string( $key ) || ! is_scalar( $value ) ) {
					continue;
				}

				$key   = sanitize_key( $key );
				$value = (string) $value;

				if ( 'client_email' === $key ) {
					$clean[ $key ] = sanitize_email( $value );
				} elseif ( 'private_key' === $key ) {
					// A PEM key is base64 lines between BEGIN/END markers: keep the line breaks,
					// including the final one that sanitize_textarea_field() trims.
					$clean[ $key ] = sanitize_textarea_field( $value ) . ( "\n" === substr( $value, -1 ) ? "\n" : '' );
				} elseif ( preg_match( '#^https?://#i', $value ) ) {
					$clean[ $key ] = esc_url_raw( $value );
				} else {
					$clean[ $key ] = sanitize_text_field( $value );
				}
			}

			if ( empty( $clean['client_email'] ) || empty( $clean['private_key'] ) ) {
				return '';
			}

			return (string) wp_json_encode( $clean );
		}

		/**
		 * Exchanges service account credentials for an access token.
		 *
		 * Signs the standard RS256 JWT assertion by hand rather than pulling in
		 * the Google client library, which would be a large dependency for one call.
		 *
		 * @param string $credentials Service account JSON.
		 * @return string|WP_Error
		 */
		private function bpbcb_access_token( $credentials ) {
			if ( ! function_exists( 'openssl_sign' ) ) {
				return new WP_Error( 'bpbcb_no_openssl', __( 'The OpenSSL PHP extension is required for private credentials.', 'b-chart' ) );
			}

			$creds = json_decode( $credentials, true );

			if ( ! is_array( $creds ) || empty( $creds['client_email'] ) || empty( $creds['private_key'] ) ) {
				return new WP_Error(
					'bpbcb_bad_credentials',
					__( 'Paste the whole service account JSON — it needs client_email and private_key.', 'b-chart' )
				);
			}

			// A token stays valid for an hour, so it is reused rather than minted
			// again for every chart type and every cache miss. Keyed by a hash of the
			// key, so replacing the credentials can never pick up the old token.
			$token_key = 'bpbcb_live_token_' . md5( $credentials );
			$cached    = get_transient( $token_key );

			if ( is_string( $cached ) && '' !== $cached ) {
				$this->token_keys[ $cached ] = $token_key;

				return $cached;
			}

			$now = time();

			$signing_input = $this->bpbcb_base64url( wp_json_encode( [ 'alg' => 'RS256', 'typ' => 'JWT' ] ) )
				. '.'
				. $this->bpbcb_base64url( wp_json_encode( [
					'iss'   => $creds['client_email'],
					'scope' => self::SCOPE,
					'aud'   => 'https://oauth2.googleapis.com/token',
					'iat'   => $now,
					'exp'   => $now + 3600,
				] ) );

			$signature = '';

			if ( ! openssl_sign( $signing_input, $signature, $creds['private_key'], 'sha256WithRSAEncryption' ) ) {
				return new WP_Error( 'bpbcb_sign_failed', __( 'Could not sign the request with that private key.', 'b-chart' ) );
			}

			$response = wp_remote_post( 'https://oauth2.googleapis.com/token', [
				'timeout' => 20,
				'body'    => [
					'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
					'assertion'  => $signing_input . '.' . $this->bpbcb_base64url( $signature ),
				],
			] );

			if ( is_wp_error( $response ) ) {
				return $response;
			}

			$payload = json_decode( wp_remote_retrieve_body( $response ), true );

			if ( empty( $payload['access_token'] ) ) {
				return new WP_Error(
					'bpbcb_token_failed',
					isset( $payload['error_description'] ) ? $payload['error_description'] : __( 'Google rejected those credentials.', 'b-chart' )
				);
			}

			// Expire a minute early, so a token is never handed out on its last breath.
			$lifetime = isset( $payload['expires_in'] ) ? (int) $payload['expires_in'] : 3600;

			set_transient( $token_key, (string) $payload['access_token'], max( 60, min( 3600, $lifetime ) - 60 ) );

			$this->token_keys[ (string) $payload['access_token'] ] = $token_key;

			return $payload['access_token'];
		}

		/**
		 * Drops a cached access token that Google has just refused, so the next
		 * attempt signs a fresh one instead of repeating the failure until the
		 * cached token expires on its own.
		 *
		 * @param array|WP_Error $response The API response.
		 * @param string         $token    The token that was sent.
		 * @return void
		 */
		private function bpbcb_forget_rejected_token( $response, $token ) {
			if ( is_wp_error( $response ) || 401 !== wp_remote_retrieve_response_code( $response ) ) {
				return;
			}

			if ( isset( $this->token_keys[ $token ] ) ) {
				delete_transient( $this->token_keys[ $token ] );
				unset( $this->token_keys[ $token ] );
			}
		}

		/**
		 * Base64url encoding, as JWT requires.
		 *
		 * @param string $value Raw value.
		 * @return string
		 */
		private function bpbcb_base64url( $value ) {
			return rtrim( strtr( base64_encode( $value ), '+/', '-_' ), '=' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode
		}

		/**
		 * Pulls the spreadsheet ID out of a full link, or accepts a bare ID.
		 *
		 * @param string $value Link or ID.
		 * @return string Empty string when nothing usable was found.
		 */
		private function bpbcb_sheet_id( $value ) {
			$value = trim( $value );

			if ( preg_match( '~/spreadsheets/d/([a-zA-Z0-9_-]+)~', $value, $matches ) ) {
				return $matches[1];
			}

			if ( preg_match( '~^[a-zA-Z0-9_-]{20,}$~', $value ) ) {
				return $value;
			}

			return '';
		}

		/**
		 * Pulls the tab id out of a link, so a link to a specific tab reads that tab.
		 *
		 * @param string $value Link or ID.
		 * @return string
		 */
		private function bpbcb_sheet_gid( $value ) {
			return preg_match( '~[?&#]gid=([0-9]+)~', $value, $matches ) ? $matches[1] : '';
		}

		/**
		 * Turns CSV text into rows.
		 *
		 * Splits per line, so a quoted field containing a newline is not supported.
		 *
		 * @param string $text CSV body.
		 * @return array
		 */
		private function bpbcb_parse_csv( $text ) {
			$rows  = [];
			$lines = preg_split( '/\r\n|\n|\r/', $text );

			foreach ( $lines as $line ) {
				if ( '' === trim( $line ) ) {
					continue;
				}

				$rows[] = str_getcsv( $line );

				if ( count( $rows ) >= self::MAX_ROWS ) {
					break;
				}
			}

			return $rows;
		}

		/* -------------------------------------------------------------------
		 * Live data on the chart itself
		 *
		 * A tab whose title matches the chart type's name feeds that chart. The
		 * block's own saved attributes are never touched: the live values are
		 * merged in at render time, so switching the hub off restores them.
		 * ---------------------------------------------------------------- */

		/**
		 * Chart type to the tab title that feeds it.
		 *
		 * @return array
		 */
		public static function bpbcb_theme_labels() {
			return [
				'themeOne'   => 'Bar Chart',
				'themeTwo'   => 'Pie Chart',
				'themeThree' => 'Line Chart',
				'themeFour'  => 'Scatter Chart',
				'themeFive'  => 'Radar Chart',
				'themeSix'   => 'Gauge Chart',
				'themeSeven' => 'Funnel Chart',
				'themeEight' => 'Heatmap Chart',
				'themeNine'  => 'Candlestick Chart',
			];
		}

		/**
		 * The attributes a chart type should render with, or null to leave the
		 * block's own data alone.
		 *
		 * Answers null cheaply when the hub is off, so an install that never turns
		 * it on pays nothing beyond one option read.
		 *
		 * @param string $theme_style Chart type, e.g. `themeOne`.
		 * @param bool   $fresh       Skip the cached copy. The editor passes true so a
		 *                            sheet edit shows up on the next reload instead of
		 *                            up to CACHE_TTL later; the front end never does.
		 * @return array|null
		 */
		public static function bpbcb_live_attributes( $theme_style, $fresh = false ) {
			$options = BPBCB_Options::getOptions();

			if ( empty( $options['live_data_hub'] ) ) {
				return null;
			}

			$source = (string) ( isset( $options['live_data_source'] ) ? $options['live_data_source'] : '' );
			$labels = self::bpbcb_theme_labels();

			if ( ! isset( $labels[ $theme_style ] ) || ! self::$instance ) {
				return null;
			}

			$mode  = (string) ( isset( $options['live_data_mode'] ) ? $options['live_data_mode'] : 'private' );
			$sheet = 'public' === $mode
				? (string) ( isset( $options['live_data_public_sheet'] ) ? $options['live_data_public_sheet'] : '' )
				: (string) ( isset( $options['live_data_private_sheet'] ) ? $options['live_data_private_sheet'] : '' );

			// What identifies this particular connection, so changing it cannot serve
			// a stale answer. WooCommerce reads the local database rather than a
			// sheet, so its signature is the report and the window instead.
			if ( 'woocommerce' === $source ) {
				if ( ! self::bpbcb_woo_ready() ) {
					return null;
				}

				$report = self::bpbcb_woo_report_for( $theme_style, $options );

				if ( '' === $report ) {
					return null;
				}

				$signature = 'woocommerce|' . $report . '|' . (int) ( isset( $options['live_data_woo_days'] ) ? $options['live_data_woo_days'] : 30 )
					. '|' . (float) ( isset( $options['live_data_woo_target'] ) ? $options['live_data_woo_target'] : 0 );
			} elseif ( 'google-sheets' === $source ) {
				if ( '' === $sheet ) {
					return null;
				}

				$signature = 'google-sheets|' . $mode . '|' . $sheet;
			} else {
				return null;
			}

			$ttl     = (int) ( isset( $options['live_data_cache_ttl'] ) ? $options['live_data_cache_ttl'] : self::CACHE_TTL );
			$version = (int) ( isset( $options['live_data_cache_version'] ) ? $options['live_data_cache_version'] : 1 );

			// The version is part of the key, so "Refresh now" retires every cached
			// value by bumping one number instead of hunting transients down.
			$key = 'bpbcb_live_' . md5( $version . '|' . $theme_style . '|' . $signature );

			if ( ! $fresh ) {
				$cached = get_transient( $key );

				if ( false !== $cached ) {
					return is_array( $cached ) ? $cached : null;
				}
			}

			if ( 'woocommerce' === $source ) {
				$attributes = self::bpbcb_woo_attributes( $theme_style, $options );
			} else {
				$rows       = self::$instance->bpbcb_rows_for_tab( $labels[ $theme_style ], $mode, $sheet, $options );
				$attributes = is_array( $rows ) ? self::$instance->bpbcb_attributes_from_rows( $theme_style, $rows ) : null;
			}

			// 'none' rather than null: a null transient is indistinguishable from a miss.
			set_transient( $key, null === $attributes ? 'none' : $attributes, max( 60, $ttl ) );

			return $attributes;
		}

		/**
		 * The report chosen for a chart type, falling back to that type's default.
		 *
		 * @param string $theme_style Chart type.
		 * @param array  $options     Plugin options.
		 * @return string Report key, or '' when the chart type has none.
		 */
		private static function bpbcb_woo_report_for( $theme_style, $options ) {
			$chosen = isset( $options['live_data_woo_reports'] ) && is_array( $options['live_data_woo_reports'] )
				? $options['live_data_woo_reports']
				: [];

			// 'none' is a real choice: it means leave this chart on its own data.
			if ( isset( $chosen[ $theme_style ] ) ) {
				return 'none' === $chosen[ $theme_style ] ? '' : (string) $chosen[ $theme_style ];
			}

			return class_exists( 'BPBCB_Woo_Data' ) ? BPBCB_Woo_Data::bpbcb_woo_default_report( $theme_style ) : '';
		}

		/**
		 * Builds the attributes for a chart type from WooCommerce.
		 *
		 * Reports hand back rows in the same shape a sheet tab would, so the shared
		 * converter does the work. Gauge is the exception and returns attributes of
		 * its own, because its reading is not a table.
		 *
		 * @param string $theme_style Chart type.
		 * @param array  $options     Plugin options.
		 * @return array|null
		 */
		private static function bpbcb_woo_attributes( $theme_style, $options ) {
			$report = self::bpbcb_woo_report_for( $theme_style, $options );

			if ( '' === $report ) {
				return null;
			}

			$days = (int) ( isset( $options['live_data_woo_days'] ) ? $options['live_data_woo_days'] : 30 );
			$target = (float) ( isset( $options['live_data_woo_target'] ) ? $options['live_data_woo_target'] : 0 );
			$data   = self::bpbcb_woo_ready() ? BPBCB_Woo_Data::bpbcb_woo_data( $theme_style, $report, $days, $target ) : null;

			if ( ! is_array( $data ) ) {
				return null;
			}

			if ( isset( $data['attributes'] ) ) {
				return is_array( $data['attributes'] ) ? $data['attributes'] : null;
			}

			return isset( $data['rows'] ) ? self::$instance->bpbcb_attributes_from_rows( $theme_style, $data['rows'] ) : null;
		}

		/**
		 * Reads one named tab, or null when the sheet has no tab by that name.
		 *
		 * @param string $title   Tab title.
		 * @param string $mode    `public` or `private`.
		 * @param string $sheet   Sheet link or ID.
		 * @param array  $options Plugin options.
		 * @return array|null
		 */
		private function bpbcb_rows_for_tab( $title, $mode, $sheet, $options ) {
			$id = $this->bpbcb_sheet_id( $sheet );

			if ( '' === $id ) {
				return null;
			}

			if ( 'public' === $mode ) {
				$titles = wp_list_pluck( $this->bpbcb_public_tabs( $id ), 'title' );

				// Checked first because the gviz endpoint answers with the first tab
				// for a name it does not know, instead of failing.
				if ( ! in_array( $title, $titles, true ) ) {
					return null;
				}

				$response = wp_remote_get(
					'https://docs.google.com/spreadsheets/d/' . rawurlencode( $id ) . '/gviz/tq?tqx=out:csv&sheet=' . rawurlencode( $title ),
					[ 'timeout' => 20 ]
				);

				if ( is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ) {
					return null;
				}

				$body = wp_remote_retrieve_body( $response );

				if ( '<' === substr( ltrim( $body ), 0, 1 ) ) {
					return null;
				}

				return $this->bpbcb_parse_csv( $body );
			}

			$credentials = (string) ( isset( $options['live_data_private_credentials'] ) ? $options['live_data_private_credentials'] : '' );

			if ( '' === $credentials ) {
				return null;
			}

			$token = $this->bpbcb_access_token( $credentials );

			if ( is_wp_error( $token ) ) {
				return null;
			}

			$titles = wp_list_pluck( $this->bpbcb_private_tabs( $id, $token ), 'title' );

			if ( ! in_array( $title, $titles, true ) ) {
				return null;
			}

			$response = wp_remote_get(
				'https://sheets.googleapis.com/v4/spreadsheets/' . rawurlencode( $id ) . '/values/' . rawurlencode( "'" . $title . "'!A1:Z" . self::MAX_ROWS ),
				[
					'timeout' => 20,
					'headers' => [ 'Authorization' => 'Bearer ' . $token ],
				]
			);

			if ( is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ) {
				$this->bpbcb_forget_rejected_token( $response, $token );

				return null;
			}

			$payload = json_decode( wp_remote_retrieve_body( $response ), true );

			return ( isset( $payload['values'] ) && is_array( $payload['values'] ) ) ? $payload['values'] : null;
		}

		/**
		 * Turns a tab's rows into the attributes that chart type renders from.
		 *
		 * The header row must match the chart's CSV format, which is what the
		 * README tab documents. Anything else answers null and the block keeps its
		 * own data.
		 *
		 * @param string $theme_style Chart type.
		 * @param array  $rows        Rows, header first.
		 * @return array|null
		 */
		private function bpbcb_attributes_from_rows( $theme_style, $rows ) {
			if ( count( $rows ) < 2 ) {
				return null;
			}

			$header = array_map(
				function ( $cell ) {
					return strtolower( trim( (string) $cell ) );
				},
				array_shift( $rows )
			);

			$get = function ( $row, $column ) use ( $header ) {
				$index = array_search( $column, $header, true );

				return ( false !== $index && isset( $row[ $index ] ) ) ? trim( (string) $row[ $index ] ) : '';
			};

			$has = function ( ...$columns ) use ( $header ) {
				foreach ( $columns as $column ) {
					if ( ! in_array( $column, $header, true ) ) {
						return false;
					}
				}

				return true;
			};

			// label,value,color — bar, pie, line and funnel
			if ( in_array( $theme_style, [ 'themeOne', 'themeTwo', 'themeThree', 'themeSeven' ], true ) ) {
				if ( ! $has( 'label', 'value', 'color' ) ) {
					return null;
				}

				$data = [];

				foreach ( $rows as $row ) {
					if ( '' === $get( $row, 'label' ) ) {
						continue;
					}

					$data[] = [
						'label' => $get( $row, 'label' ),
						'value' => (float) $get( $row, 'value' ),
						'color' => $get( $row, 'color' ),
					];
				}

				return $data ? [ 'columnBarData' => $data ] : null;
			}

			// label,group,value — heatmap
			if ( 'themeEight' === $theme_style ) {
				if ( ! $has( 'label', 'group', 'value' ) ) {
					return null;
				}

				$data = [];

				foreach ( $rows as $row ) {
					if ( '' === $get( $row, 'label' ) || '' === $get( $row, 'group' ) ) {
						continue;
					}

					$data[] = [
						'label' => $get( $row, 'label' ),
						'group' => $get( $row, 'group' ),
						'value' => (float) $get( $row, 'value' ),
					];
				}

				return $data ? [ 'columnBarData' => $data ] : null;
			}

			// label,min,max,color — gauge
			if ( 'themeSix' === $theme_style ) {
				if ( ! $has( 'label', 'min', 'max', 'color' ) ) {
					return null;
				}

				$data = [];

				foreach ( $rows as $row ) {
					if ( '' === $get( $row, 'label' ) ) {
						continue;
					}

					$data[] = [
						'label' => $get( $row, 'label' ),
						'min'   => (float) $get( $row, 'min' ),
						'max'   => (float) $get( $row, 'max' ),
						'color' => $get( $row, 'color' ),
					];
				}

				return $data ? [ 'gaugeChartData' => $data ] : null;
			}

			// d,o,h,l,c — candlestick
			if ( 'themeNine' === $theme_style ) {
				if ( ! $has( 'd', 'o', 'h', 'l', 'c' ) ) {
					return null;
				}

				$data = [];

				foreach ( $rows as $row ) {
					if ( '' === $get( $row, 'd' ) ) {
						continue;
					}

					$data[] = [
						'd' => $get( $row, 'd' ),
						'o' => (float) $get( $row, 'o' ),
						'h' => (float) $get( $row, 'h' ),
						'l' => (float) $get( $row, 'l' ),
						'c' => (float) $get( $row, 'c' ),
					];
				}

				return $data ? [ 'candlestickData' => $data ] : null;
			}

			// name,color,x,y,size,label,singleColor — scatter
			if ( 'themeFour' === $theme_style ) {
				if ( ! $has( 'name', 'color', 'x', 'y', 'size', 'label', 'singlecolor' ) ) {
					return null;
				}

				$series = [];

				foreach ( $rows as $row ) {
					$name = $get( $row, 'name' );

					if ( '' === $name ) {
						continue;
					}

					if ( ! isset( $series[ $name ] ) ) {
						$series[ $name ] = [
							'name'  => $name,
							'color' => $get( $row, 'color' ),
							'data'  => [],
						];
					}

					$series[ $name ]['data'][] = [
						'x'           => (float) $get( $row, 'x' ),
						'y'           => (float) $get( $row, 'y' ),
						'size'        => min( 5, max( 1, (float) $get( $row, 'size' ) ) ),
						'label'       => $get( $row, 'label' ),
						'singleColor' => $get( $row, 'singlecolor' ),
					];
				}

				return $series ? [ 'scatterData' => array_values( $series ) ] : null;
			}

			// name,color,axiosData,value — radar
			if ( 'themeFive' === $theme_style ) {
				if ( ! $has( 'name', 'color', 'axiosdata', 'value' ) ) {
					return null;
				}

				$series = [];

				foreach ( $rows as $row ) {
					$name = $get( $row, 'name' );
					$axis = $get( $row, 'axiosdata' );

					if ( '' === $name || '' === $axis ) {
						continue;
					}

					if ( ! isset( $series[ $name ] ) ) {
						$series[ $name ] = [
							'name'      => $name,
							'color'     => $get( $row, 'color' ),
							'axiosData' => [],
							'data'      => [],
						];
					}

					$series[ $name ]['axiosData'][] = [ 'axis' => $axis ];
					$series[ $name ]['data'][]      = [ 'value' => (float) $get( $row, 'value' ) ];
				}

				return $series ? [ 'scatterData' => array_values( $series ) ] : null;
			}

			return null;
		}

		/**
		 * Tells the editor whether a chart type has live data, and what it is.
		 *
		 * @return void
		 */
		public function bpbcb_get_live_theme_data() {
			// Its own guard: this returns chart values, not settings or secrets, so
			// anyone who can edit a post needs it — otherwise the editor would show
			// the block's own data while the published page shows live data.
			check_ajax_referer( 'bpbcb_live_theme_nonce', 'nonce' );

			if ( ! current_user_can( 'edit_posts' ) ) {
				wp_send_json_error( __( 'Permission denied.', 'b-chart' ) );
			}

			// Not sanitize_key(): it lowercases, and chart types are camelCase
			// ("themeOne"), so every lookup would miss. Checked against the known
			// list instead, which is stricter anyway.
			$requested   = isset( $_POST['themeStyle'] ) ? sanitize_text_field( wp_unslash( $_POST['themeStyle'] ) ) : '';
			$theme_style = array_key_exists( $requested, self::bpbcb_theme_labels() ) ? $requested : '';
			$attributes  = self::bpbcb_live_attributes( $theme_style, true );

			$options = BPBCB_Options::getOptions();

			wp_send_json_success( [
				'themeStyle' => $theme_style,
				// Lets the editor word its notices for the source actually in use.
				'source'     => (string) $options['live_data_source'],
				'available'  => is_array( $attributes ),
				'attributes' => is_array( $attributes ) ? $attributes : null,
			] );
		}
	}

	new BPBCB_Live_Data();
}
