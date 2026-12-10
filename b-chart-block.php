<?php
if (!defined('ABSPATH')) { exit; }
if (!class_exists('BPBCB_B_Chart')) {
    class BPBCB_B_Chart{
      function __construct(){
        add_action( 'init', [ $this, 'onInit' ] );
        add_action( 'enqueue_block_editor_assets', [$this, 'enqueueBlockEditorAssets'] );
        add_action( 'enqueue_block_assets', [ $this, 'pinBlockStyleVersions' ], 5 );
        }

        /**
         * Version the block's stylesheets against the build instead of block.json.
         *
         * WordPress versions block.json-registered styles with the static "version"
         * field, so index.css kept loading as ?ver=1.0.2 across rebuilds. index.js
         * meanwhile busts correctly from the content hash in index.asset.php, so the
         * editor could end up running new markup against a stale cached stylesheet.
         *
         * @return void
         */
        public function pinBlockStyleVersions(){
          $handles = [ 'bpbcb-b-chart-editor-style', 'bpbcb-b-chart-style' ];
          $styles  = wp_styles();

          foreach ( $handles as $handle ) {
            if ( isset( $styles->registered[ $handle ] ) ) {
              $styles->registered[ $handle ]->ver = BPBCB_VERSION;
            }
          }
        }
        public function enqueueBlockEditorAssets(){
          wp_add_inline_script( 'wp-data', sprintf(
              'const bpbcbPricingUrl = %s;',
              wp_json_encode( admin_url( 'edit.php?post_type=bpbcb_chart&page=block-dashboard#/pricing' ) )
          ), 'before' );

          // "Load Google Fonts" setting for the editor (src/utils/googleFonts.js). While it is off, the
          // Typography note links administrators to the dashboard Settings page; other users get no link.
          $bpbcb_google_fonts = class_exists( 'BPBCB_Options' ) && BPBCB_Options::googleFonts();
          wp_add_inline_script( 'bpbcb-b-chart-editor-script', 'window.bpbcbGoogleFonts = ' . wp_json_encode( [
            'enabled'     => $bpbcb_google_fonts,
            'settingsUrl' => ! $bpbcb_google_fonts && current_user_can( 'manage_options' ) ? admin_url( 'edit.php?post_type=bpbcb_chart&page=block-dashboard#/settings' ) : '',
          ] ) . ';', 'before' );

          // Live Data Hub. Editor-only on purpose, so the nonce never reaches the
          // front end. The settings nonce is withheld from users who could not save
          // anyway, and the General panel hides the hub controls when it is absent.
          if ( class_exists( 'BPBCB_Options' ) ) {
            wp_enqueue_script( 'wp-util' ); // useWPAjax needs wp.ajax

            $bpbcb_options = BPBCB_Options::getOptions();

            $bpbcb_live_data = [
              'enabled'    => (bool) $bpbcb_options['live_data_hub'],
              'source'     => (string) $bpbcb_options['live_data_source'],
              'interval'   => (int) $bpbcb_options['live_data_cache_ttl'],
              'nonce'      => current_user_can( 'manage_options' ) ? wp_create_nonce( 'bpbcb_live_data_hub_nonce' ) : '',
              // Separate nonce: reading a chart's live values is allowed for every
              // editor, while changing the hub setting is not.
              'themeNonce' => wp_create_nonce( 'bpbcb_live_theme_nonce' ),
            ];

            wp_add_inline_script(
              'wp-util',
              'window.bpbcbLiveData = ' . wp_json_encode( $bpbcb_live_data ) . ';',
              'after'
            );
          }
        }
      function onInit(){
        register_block_type( __DIR__ . '/build' );

        // The chart scripts load the bundled Manrope font from build/fonts/ (it used to come
        // from Google Fonts). Give them the build folder URL, so the files are found even when
        // an optimisation plugin combines or moves the scripts.
        $build_url = 'window.bpbcbBuildUrl = ' . wp_json_encode( BPBCB_DIR_URL . 'build/' ) . ';';
        foreach ( [ 'bpbcb-b-chart-editor-script', 'bpbcb-b-chart-view-script' ] as $handle ) {
          wp_add_inline_script( $handle, $build_url, 'before' );
        }

        // The front-end script builds the chart CSS too, so it needs the "Load Google Fonts" flag
        // (src/utils/googleFonts.js; never the settings URL). The editor gets its own in enqueueBlockEditorAssets().
        wp_add_inline_script( 'bpbcb-b-chart-view-script', 'window.bpbcbGoogleFonts = ' . wp_json_encode( [
          'enabled' => class_exists( 'BPBCB_Options' ) && BPBCB_Options::googleFonts(),
        ] ) . ';', 'before' );
      }

    }
    new BPBCB_B_Chart();
}
