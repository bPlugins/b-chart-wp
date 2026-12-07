<?php
if (!defined('ABSPATH')) { exit; }
$id = wp_unique_id( 'BpbcbBChart-' );

/**
 * Live Data Hub: when a sheet tab (or a WooCommerce report) feeds this chart
 * type, its values are merged in here. The block's saved attributes are left
 * alone, so switching the hub off brings the block's own data straight back.
 * Answers null and costs one option read when the hub is off.
 */
$bpbcb_attributes = $attributes;

if ( class_exists( 'BPBCB_Live_Data' ) ) {
	$bpbcb_live = BPBCB_Live_Data::bpbcb_live_attributes(
		isset( $bpbcb_attributes['themeStyle'] ) ? $bpbcb_attributes['themeStyle'] : 'themeOne'
	);

	if ( is_array( $bpbcb_live ) ) {
		// gaugeChartOptions is merged into rather than replaced: a live source only
		// sets the reading and the scale, and the block's size, type and title must
		// survive. Every other attribute is replaced whole.
		if ( isset( $bpbcb_live['gaugeChartOptions'], $bpbcb_attributes['gaugeChartOptions'] )
			&& is_array( $bpbcb_live['gaugeChartOptions'] ) && is_array( $bpbcb_attributes['gaugeChartOptions'] ) ) {
			$bpbcb_live['gaugeChartOptions'] = array_merge(
				$bpbcb_attributes['gaugeChartOptions'],
				$bpbcb_live['gaugeChartOptions']
			);
		}

		$bpbcb_attributes = array_merge( $bpbcb_attributes, $bpbcb_live );
	}
}
?>
<div <?php echo get_block_wrapper_attributes(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- core returns escaped attributes. ?> id='<?php echo esc_attr( $id ); ?>' data-attributes='<?php echo esc_attr( wp_json_encode( $bpbcb_attributes ) ); ?>'></div>


