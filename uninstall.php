<?php
/**
 * Uninstall handler for bChart.
 *
 * Cleans up plugin data when the plugin is deleted from the admin.
 * Only runs if the user has opted in via the "Delete data on uninstall" setting.
 *
 * @package bChart
 */

// Exit if not called by WordPress.
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

$bpbcbSettings	= get_option( 'bpbcb_settings', [] );
$isDeleteData	= isset( $bpbcbSettings['delete_data_on_uninstall'] ) ? $bpbcbSettings['delete_data_on_uninstall'] : false;

if ( ! $isDeleteData ) {
	return;
}

global $wpdb;

// 1. Delete all 'bpbcb_chart' custom post type posts and their meta/revisions efficiently.
$bpbcb_post_ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_type IN (%s, %s)", 'bpbcb_chart','bchart' ) );

if ( ! empty( $bpbcb_post_ids ) ) {
	foreach ( $bpbcb_post_ids as $post_id ) {
		wp_delete_post( $post_id, true ); // Force delete (bypass trash).
	}
}

// 2. Delete post view tracking meta from all posts.
$wpdb->delete( $wpdb->postmeta, [ 'meta_key' => 'bpbcb_chart_views_count' ] ); // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key

// 3. Delete plugin options.
delete_option( 'bpbcb_settings' );
