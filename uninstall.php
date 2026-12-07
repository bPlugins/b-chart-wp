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
$bpbcb_is_delete_data	= isset( $bpbcbSettings['delete_data_on_uninstall'] ) ? $bpbcbSettings['delete_data_on_uninstall'] : false;

if ( ! $bpbcb_is_delete_data ) {
	return;
}

global $wpdb;

// 1. Delete all 'bpbcb_chart' custom post type posts and their meta/revisions efficiently.
// A direct query on purpose: it must find posts in every status, including trash,
// auto-drafts and statuses no longer registered, which WP_Query would skip. It runs
// once, on uninstall, so there is nothing to cache.
// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
$bpbcb_post_ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_type IN (%s, %s)", 'bpbcb_chart','bchart' ) );

if ( ! empty( $bpbcb_post_ids ) ) {
	foreach ( $bpbcb_post_ids as $post_id ) {
		wp_delete_post( $post_id, true ); // Force delete (bypass trash).
	}
}

// 2. Delete post view tracking meta from all posts.
// The meta API with $delete_all = true removes the key from every post and clears the meta cache.
delete_metadata( 'post', 0, 'bpbcb_chart_views_count', '', true );

// 3. Delete plugin options.
delete_option( 'bpbcb_settings' );
