<?php
if (!defined('ABSPATH')) { exit; }
if (! class_exists('BPBCB_CPT')) {
    class BPBCB_CPT
    {
        public function __construct()
        {
            add_action('init', [$this, 'bpbcb_register_CPT']);
            add_filter('manage_bpbcb_chart_posts_columns', [$this, 'bpbcb_b_chartBlockManageColumns'], 10);
            add_action('manage_bpbcb_chart_posts_custom_column', [$this, 'bpbcb_b_chartBlockManageCustomColumns'], 10, 2);
            add_action('admin_head', [$this, 'bpbcb_hide_view_links']);
        }
        public function bpbcb_register_CPT()
        {
            register_post_type('bpbcb_chart', [
                'labels'        => [
                    'name'               => __('Chart', 'b-chart'),
                    'singular_name'      => __('Chart', 'b-chart'),
                    'add_new'            => __('Add New ', 'b-chart'),
                    'add_new_item'       => __('Add New Chart', 'b-chart'),
                    'edit_item'          => __('Edit Chart', 'b-chart'),
                    'not_found'          => __('Sorry, we couldn\'t find the Charts you are looking for.', 'b-chart'),
                    'search_items'       => __('Search Charts', 'b-chart'),
                    'new_item'           => __('New Chart', 'b-chart'),
                    'menu_name'          => __('Chart', 'b-chart'),
                    'all_items'          => __('All Charts', 'b-chart'),
                    'not_found_in_trash' => __('No Chart found in trash', 'b-chart'),
                    'item_updated'       => __('Chart updated', 'b-chart'),
                ],

                // Core Settings
                'public'             => true,
                'publicly_queryable' => false,
                'has_archive'        => false, 
                "show_in_rest"       => true,
                "template_lock"      => "all",
                'menu_icon'          => 'dashicons-chart-line',
                "template"           => [["bpbcb/b-chart"]],
                'show_in_menu'       => true,
            ]);
        }
        public function bpbcb_b_chartBlockManageColumns($defaults)
        {
            unset($defaults['date']);
            $defaults['shortcode'] = 'ShortCode';
            $defaults['date']      = 'Date';
            return $defaults;

        }
        public function bpbcb_b_chartBlockManageCustomColumns($column_name, $post_ID)
        {
            if ($column_name == 'shortcode') {
              // A shortcode pointing at a draft renders nothing for visitors, so flag that
              // here instead of letting it be copied into a page that comes out blank.
              $is_published = 'publish' === get_post_status($post_ID);

              echo '<div class="bPbcAdminShortcode' . ($is_published ? '' : ' bPbcAdminShortcode--unpublished') . '" id="bPbcAdminShortcode-' . esc_attr($post_ID) . '">
                      <input readonly value="[bpbcb_chart id=' . esc_attr($post_ID) . ']"
                      onclick="copyBPbcAdminShortcode(\'' . esc_attr($post_ID) . '\')">
                      <span class="tooltip">' . esc_html__('Copy To Clipboard', 'b-chart') . '</span>
				         </div>';

              if (! $is_published) {
                echo '<span class="bPbcAdminShortcodeHint">' . esc_html__('Publish to make this shortcode work.', 'b-chart') . '</span>';
              }
            }
        }

        /**
         * Best Production Version: Hides all "View" links for this CPT.
         */
        public function bpbcb_hide_view_links()
        {
            if (! function_exists('get_current_screen')) {
                return;
            }

            $screen = get_current_screen();
            
            // Only apply on the bpbcb_chart post type screen to prevent CSS leakage
            if ($screen && 'bpbcb_chart' === $screen->post_type) {
                ?>
                <style id="bpbcb-hide-view-links-css">
                    /* Hide "View" link in List Table */
                    .post-type-bpbcb_chart .row-actions .view,
                    /* Hide Preview/View in Gutenberg Header */
                    .post-type-bpbcb_chart .editor-post-preview,
                    .post-type-bpbcb_chart .editor-post-view,
                    .post-type-bpbcb_chart .edit-post-header__settings a[href*="post="],
                    /* Hide View link in snackbar notices */
                    .post-type-bpbcb_chart .components-snackbar__content a,
                    /* Hide View submenu item */
                    #adminmenu .wp-submenu li a[href*="post_type=bpbcb_chart"] + li {
                        display: none !important;
                    }
                </style>
                <?php
            }
        }
    }
    new BPBCB_CPT();
}
