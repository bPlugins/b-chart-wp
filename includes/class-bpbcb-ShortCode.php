<?php
if (!defined('ABSPATH')) { exit; }
if (!class_exists('BPBCB_ShortCode')) {
  class BPBCB_ShortCode{
    public function __construct(){
      add_shortcode('bpbcb_chart', [$this, 'bpbcb_shortcode']);
      add_action('admin_enqueue_scripts', [$this, 'bpbcb_adminEnqueueScripts']);
    }
    public function bpbcb_shortcode($atts) {
      $atts    = shortcode_atts([ 'id' => 0 ], (array) $atts, 'bpbcb_chart');
      $post_id = absint($atts['id']);
      $post    = $post_id ? get_post($post_id) : null;

      if (! $post_id) {
        return $this->bpbcb_shortcodeNotice(__('No chart ID given. Use [bpbcb_chart id=123].', 'b-chart'));
      }

      if (! $post || 'bpbcb_chart' !== $post->post_type) {
        /* translators: %d: the ID used in the shortcode. */
        return $this->bpbcb_shortcodeNotice(sprintf(__('No chart found with ID %d.', 'b-chart'), $post_id));
      }

      // Drafts still render for anyone who can edit them, so the shortcode can be
      // previewed before publishing. Visitors only ever see published charts.
      if ('publish' !== $post->post_status && ! current_user_can('edit_post', $post->ID)) {
        return $this->bpbcb_shortcodeNotice(__('This chart is not published yet.', 'b-chart'));
      }

      // A password-protected chart is only shown once WordPress's own password check
      // passes (or to users who can edit it), like the content of any protected post.
      if (post_password_required($post) && ! current_user_can('edit_post', $post->ID)) {
        return $this->bpbcb_shortcodeNotice(__('This chart is password protected.', 'b-chart'));
      }

      foreach (parse_blocks($post->post_content) as $block) {
        if ($block['blockName'] === 'bpbcb/b-chart') {
          return render_block($block);
        }
      }

      return $this->bpbcb_shortcodeNotice(__('This chart has no chart block to display.', 'b-chart'));
    }

    /**
     * Shortcode problems are an authoring mistake, so the message goes to users who
     * can act on it. Visitors get an empty string rather than broken-looking text.
     *
     * @param string $message Notice to show to editors.
     * @return string
     */
    private function bpbcb_shortcodeNotice($message) {
      if (! current_user_can('edit_posts')) {
        return '';
      }

      return '<p class="bpbcbShortcodeNotice">' . esc_html($message) . '</p>';
    }
    public function bpbcb_adminEnqueueScripts( $hook ){
      // global $pagenow;
      if( 'edit.php' === $hook || 'post.php' === $hook ){
        // Only the chart list and chart edit screens use the shortcode copy script.
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if ( ! $screen || 'bpbcb_chart' !== $screen->post_type ) {
          return;
        }

        wp_enqueue_style( 'bpbcb-admin-post', BPBCB_DIR_URL . 'build/admin-post.css', [], BPBCB_VERSION );
        // admin-post.js calls wp.i18n.__() for its copy tooltip, so it needs wp-i18n.
        wp_enqueue_script( 'bpbcb-admin-post', BPBCB_DIR_URL . 'build/admin-post.js', [ 'wp-i18n' ], BPBCB_VERSION, true );
        wp_set_script_translations( 'bpbcb-admin-post', 'b-chart', BPBCB_DIR_PATH . 'languages' );
      }
	  }
  }
  new BPBCB_ShortCode();
}
