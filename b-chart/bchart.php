<?php
if (!defined('ABSPATH')) { exit; }
    // SOME INITIAL SETUP
    define('BPBC_PLUGIN_DIR', plugin_dir_url(__FILE__));
    define('BPBC_VER', '1.0.1');

    // Translations for the b-chart text domain are loaded on demand by WordPress
    // (translate.wordpress.org), so no load_plugin_textdomain() call is needed.

    // CHART ASSETS
    function bpbc_assets()
    {
        // Chart.js is versioned by its own release and the config by the plugin
        // version, so browsers drop cached copies when either one changes.
        $config_ver = defined('BPBCB_VERSION') ? BPBCB_VERSION : BPBC_VER;
        wp_register_script('bpbc-chart', BPBC_PLUGIN_DIR . 'public/assets/js/chart.min.js', [], '4.6.3', true);
        wp_register_script('bpbc-chart-config', BPBC_PLUGIN_DIR . 'public/assets/js/chart-config.js', ['bpbc-chart'], $config_ver, true);

        // Style
        wp_register_style('bpbc-custom-style', plugin_dir_url(__FILE__) . 'public/assets/css/custom-style.css', array(), BPBCB_VERSION);

        // Load the legacy chart assets only where a [bchart] shortcode is used (they used to load on
        // every front-end page). Pages whose content has the shortcode get them here, exactly as before
        // (stylesheet in the head); bpbc_shortcode() also enqueues them for shortcodes elsewhere.
        $post = get_post();
        if (is_singular() && $post && has_shortcode($post->post_content, 'bchart')) {
            bpbc_enqueue_assets();
        }

    }
    add_action('wp_enqueue_scripts', 'bpbc_assets');

    function bpbc_enqueue_assets()
    {
        wp_enqueue_script('bpbc-chart');
        wp_enqueue_script('bpbc-chart-config');
        wp_enqueue_style('bpbc-custom-style');
    }

    // Additional admin style
    function bpbc_admin_style()
    {
        // The styles only target the legacy chart screens (list and edit), so they are
        // not loaded anywhere else in the admin.
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if (!$screen || 'bchart' !== $screen->post_type) {
            return;
        }

        wp_register_style('bpbc-admin-style', plugin_dir_url(__FILE__) . 'public/assets/css/admin-style.css', array(), BPBCB_VERSION);
        wp_enqueue_style('bpbc-admin-style');

        // Edit and new screens: show only Move to Trash and the Save button in the publish box.
        if ('post' === $screen->base) {
            wp_add_inline_style('bpbc-admin-style', '#misc-publishing-actions, #minor-publishing-actions { display: none; }');
        }

        // Shortcode fields (edit screen and list column) select their text on focus.
        wp_register_script('bpbc-admin-script', false, array(), BPBCB_VERSION, true);
        wp_enqueue_script('bpbc-admin-script');
        wp_add_inline_script('bpbc-admin-script', "document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('.bpbc_shortcode_gen input, .bpbc_front_shortcode input')) { e.target.select(); } });");
    }
    add_action('admin_enqueue_scripts', 'bpbc_admin_style');

    function bpbc_shortcode($atts)
    {
        $atts = shortcode_atts([
            'id' => 0,
        ], $atts, 'bchart');

        // Cast to an integer so the value is safe to interpolate into the CSS
        // selector below, and so no arbitrary post ID can be probed for meta.
        $id = absint($atts['id']);

        if (!$id) {
            return '';
        }

        // Only render published charts of this post type — without these checks the
        // shortcode would expose the chart data of drafts, private and trashed posts.
        $post = get_post($id);

        if (!$post || 'bchart' !== $post->post_type || 'publish' !== $post->post_status) {
            return esc_html__('Chart not found or invalid post type.', 'b-chart');
        }

        // A password-protected chart is shown only after the visitor has entered the post's password.
        if (post_password_required($post)) {
            return '';
        }

        $chartDatas = get_post_meta($id, '_bpbcbchart_', true);

        // CSS is not an HTML attribute context, so esc_attr() would not neutralise a
        // value like "100} body{display:none" here. Coerce to a number instead.
        $width = isset($chartDatas['bchart_width']['width']) && is_numeric($chartDatas['bchart_width']['width'])
            ? (float) $chartDatas['bchart_width']['width']
            : 100;

        bpbc_enqueue_assets();

    ob_start(); ?>

    <div class="bChart_parent_contener">
        <!-- Chart Container -->
        <div class="bChart_container" id="bchart_id_<?php echo esc_attr($id); ?>" style="width: <?php echo esc_attr($width); ?>% !important;">
            <canvas class="bChart" width="400" height="400" data-bchart='<?php echo esc_attr(wp_json_encode($chartDatas)); ?>'></canvas>
        </div>
    </div>
    <?php // Hidden end marker. The output used to end with a <style> element, so the chart wrapper was
          // never the last child and block themes' ":last-child { margin-block-end: 0 }" did not remove
          // its 15px bottom margin. This keeps that spacing exactly as it was on existing pages. ?>
    <span class="bChart_end" hidden></span>
<?php

        return ob_get_clean();

    }
    add_shortcode('bchart', 'bpbc_shortcode');

    // Custom post-type
    function bpbc_post_type()
    {
        $labels = [
            'name'           => __('Chart', 'b-chart'),
            'menu_name'      => __('Chart', 'b-chart'),
            'name_admin_bar' => __('B-Chart', 'b-chart'),
            'add_new'        => __('Add New', 'b-chart'),
            'add_new_item'   => __('Add New ', 'b-chart'),
            'new_item'       => __('New Chart ', 'b-chart'),
            'edit_item'      => __('Edit Chart ', 'b-chart'),
            'view_item'      => __('View Chart ', 'b-chart'),
            // 'all_items'             => __('All Charts - Legacy', 'b-chart'),
            'all_items'      => __('Chart - Legacy', 'b-chart'),
            'not_found'      => __('Sorry, we couldn\'t find the Chart you are looking for.', 'b-chart'),
        ];
        $args = [
            'labels'          => $labels,
            'description'     => __('B-Chart Options.', 'b-chart'),
            'public'          => false,
            'show_ui'         => true,
            // 'show_in_menu'       => true,
            'show_in_menu'    => 'edit.php?post_type=bpbcb_chart',
            'menu_icon'       => 'dashicons-chart-line',
            'query_var'       => true,
            'rewrite'         => ['slug' => 'b-chart'],
            'capability_type' => 'post',
            'has_archive'     => false,
            'hierarchical'    => false,
            // 20 is the core Pages position; WordPress moved this menu to the next free slot (21) anyway.
            'menu_position'   => 21,
            'supports'        => ['title'],
        ];
        register_post_type('bchart', $args);
    }
    add_action('init', 'bpbc_post_type');

    /*-------------------------------------------------------------------------------*/
    /*   Include External Files
/*-------------------------------------------------------------------------------*/

    // Option panel
    require_once BPBCB_DIR_PATH . 'vendor/codestar-framework/codestar-framework.php';
    if (class_exists('CSF')) {
        require_once __DIR__ . '/inc/bchart-options.php';
    }

    //
    /*-------------------------------------------------------------------------------*/
    /*   Additional Features
/*-------------------------------------------------------------------------------*/

    // Hide & Disabled View, Quick Edit and Preview Button
    function bpbc_remove_row_actions($idtions, $post = null)
    {
        if ($post instanceof WP_Post && $post->post_type == 'bchart') {
            unset($idtions['view']);
            unset($idtions['inline hide-if-no-js']);
        }
        return $idtions;
    }

    if (is_admin()) {
        add_filter('post_row_actions', 'bpbc_remove_row_actions', 10, 2);
    }

    // The publish box rules (hide everything except Move to Trash and the Save button) are added
    // in bpbc_admin_style() with wp_add_inline_style().

    /*-------------------------------------------------------------------------------*/
    // Remove post update massage and link
    /*-------------------------------------------------------------------------------*/

    function bpbc_updated_messages($messages)
    {
        $messages['bchart'][1] = __('Chart Item updated ', 'b-chart');
        return $messages;
    }
    add_filter('post_updated_messages', 'bpbc_updated_messages');

    /*-------------------------------------------------------------------------------*/
    /* Change publish button to save.
/*-------------------------------------------------------------------------------*/
    add_filter('gettext', 'bpbc_change_publish_button', 10, 2);
    function bpbc_change_publish_button($translation, $text)
    {
        if ('Publish' === $text && 'bchart' === get_post_type()) {
            return 'Save';
        }

        return $translation;
    }

    /*-------------------------------------------------------------------------------*/
    /* Footer Review Request .
/*-------------------------------------------------------------------------------*/

    add_filter('admin_footer_text', 'bpbc_admin_footer');
    function bpbc_admin_footer($text)
    {
        if ('bchart' === get_post_type()) {
            $url  = 'https://wordpress.org/support/plugin/b-chart/reviews/';
            $text = wp_kses(
                /* translators: %s: URL of the plugin's reviews page on WordPress.org. */
                sprintf(__('If you like <strong> B-Chart </strong> please leave us a <a href="%s" target="_blank">&#9733;&#9733;&#9733;&#9733;&#9733;</a> rating. Your Review is very important to us as it helps us to grow more. ', 'b-chart'), esc_url($url)),
                array('strong' => array(), 'a' => array('href' => array(), 'target' => array()))
            );
        }
        return $text;
    }

    /*-------------------------------------------------------------------------------*/
    /* Shortcode Generator area  .
/*-------------------------------------------------------------------------------*/

    add_action('edit_form_after_title', 'bpbc_shortcode_area');
    function bpbc_shortcode_area()
    {
        global $post;
    if ($post instanceof WP_Post && $post->post_type == 'bchart'): ?>

        <div class="bpbc_shortcode_gen">
            <label for="bpbc_shortcode"><?php esc_html_e('Copy this shortcode and paste it into your post, page, text widget content  or custom-template.php', 'b-chart')?>:</label>

            <?php

                    echo '<span><input type="text" readonly="readonly" value="[bchart id=&quot;' . esc_attr($post->ID) . '&quot;]"></span><span>
            <input type="text" readonly="readonly" value="&#60;&#63;php echo do_shortcode( &#39;[bchart id=&quot;' . esc_attr($post->ID) . '&quot;]&#39; ); &#63;&#62;" class="large-text code tlp-code-sc">
            </span>';

                ?>

        </div>
<?php endif;
    }

    // CREATE TWO FUNCTIONS TO HANDLE THE COLUMN
    add_filter('manage_bchart_posts_columns', 'bpbc_columns_head_only', 10);
    add_action('manage_bchart_posts_custom_column', 'bpbc_columns_content_only', 10, 2);

    // CREATE TWO FUNCTIONS TO HANDLE THE COLUMN
    function bpbc_columns_head_only($defaults)
    {
        unset($defaults['date']);
        $defaults['directors_name'] = 'ShortCode';
        $defaults['date']           = 'Date';
        return $defaults;
    }

    function bpbc_columns_content_only($column_name, $post_ID)
    {
        if ($column_name == 'directors_name') {
            echo '<div class="bpbc_front_shortcode"><input style="text-align: center; border: none; outline: none; background-color: #1e8cbe; color: #fff; padding: 4px 10px; border-radius: 3px;" value="[bchart  id=' . "'" . esc_attr($post_ID) . "'" . ']" ></div>';
    }
}
