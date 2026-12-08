<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'BPBCB_Woo_Data' ) ) {
	/**
	 * WooCommerce reports for the Live Data Hub.
	 *
	 * Every report returns rows in the same header-first shape a sheet tab would,
	 * so BPBCB_Live_Data::bpbcb_attributes_from_rows() converts them
	 * with no changes. Gauge is the one exception and is handled separately,
	 * because its reading lives in gaugeChartOptions rather than in rows.
	 *
	 * Nothing here runs unless WooCommerce is active.
	 *
	 * @package bChart
	 */
	class BPBCB_Woo_Data {

		/**
		 * Colours handed to reports, since WooCommerce data carries none.
		 */
		const PALETTE = [ '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#ed42b0', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16', '#ec4899' ];

		/**
		 * Orders held in memory at once. Reports read in batches this size, so a
		 * store with any number of orders costs the same memory.
		 */
		const BATCH = 250;

		/**
		 * Safety stop on the batch loop: 400 x 250 is 100,000 orders in one window,
		 * far past any real report, but it guarantees the loop always ends.
		 */
		const MAX_BATCHES = 400;

		/**
		 * Rows a report may return, mirroring BPBCB_Live_Data::MAX_ROWS so a
		 * report cannot hand back more than the block will accept.
		 */
		const MAX_ROWS = 500;

		/**
		 * Whether WooCommerce is available to report on.
		 *
		 * @return bool
		 */
		public static function bpbcb_woo_active() {
			return class_exists( 'WooCommerce' ) && function_exists( 'wc_get_orders' );
		}

		/**
		 * Reports offered for each chart type, in the order the dropdown shows them.
		 *
		 * The first entry of each list is that chart type's default.
		 *
		 * @return array themeStyle => [ report key => label ]
		 */
		public static function bpbcb_woo_reports() {
			$sales = [
				'top_products'      => __( 'Top 10 products by revenue', 'b-chart' ),
				'sales_by_category' => __( 'Sales by category (top 10 + Others)', 'b-chart' ),
				'revenue_by_month'  => __( 'Revenue over time', 'b-chart' ),
				'orders_by_month'   => __( 'Order count over time', 'b-chart' ),
				'orders_by_status'  => __( 'Orders by status', 'b-chart' ),
			];

			return [
				'themeOne'   => $sales,
				'themeTwo'   => [ 'sales_by_category' => $sales['sales_by_category'] ] + $sales,
				'themeThree' => [ 'revenue_by_month' => $sales['revenue_by_month'] ] + $sales,
				'themeSeven' => [ 'status_funnel' => __( 'Order funnel (placed → paid → completed)', 'b-chart' ) ] + $sales,
				'themeEight' => [ 'sales_weekday_hour' => __( 'Sales by weekday and time of day', 'b-chart' ) ],
				'themeFour'  => [ 'price_vs_units' => __( 'Top 20 products: price vs units sold', 'b-chart' ) ],
				'themeFive'  => [ 'categories_by_month' => __( 'Top 5 categories over time', 'b-chart' ) ],
				'themeSix'   => [ 'revenue_vs_target' => __( 'Revenue vs target (set a target below)', 'b-chart' ) ],
				// Weekly first, and so the default: a single day rarely holds enough
				// orders for a candle to have a body, let alone a wick.
				'themeNine'  => [
					'weekly_revenue_ohlc' => __( 'Weekly revenue (open/high/low/close)', 'b-chart' ),
					'daily_order_values'  => __( 'Daily order values (open/high/low/close)', 'b-chart' ),
				],
			];
		}

		/**
		 * The report used for a chart type when the user has not chosen one.
		 *
		 * @param string $theme_style Chart type.
		 * @return string Report key, or '' when the chart type has none.
		 */
		public static function bpbcb_woo_default_report( $theme_style ) {
			$reports = self::bpbcb_woo_reports();

			if ( empty( $reports[ $theme_style ] ) ) {
				return '';
			}

			// First key of the array (works on every PHP version the plugin supports, 7.4+).
			$keys = array_keys( $reports[ $theme_style ] );

			return isset( $keys[0] ) ? (string) $keys[0] : '';
		}

		/**
		 * Builds a report.
		 *
		 * @param string $theme_style Chart type the rows are for.
		 * @param string $report      Report key.
		 * @param int    $days        How far back to look.
		 * @param float  $target      Revenue target, used only by the gauge report.
		 * @return array|null `rows` for the shared converter, or `attributes` to use as-is.
		 */
		public static function bpbcb_woo_data( $theme_style, $report, $days, $target = 0 ) {
			if ( ! self::bpbcb_woo_active() ) {
				return null;
			}

			// Gauge sets a reading rather than a table, so it never goes through rows.
			if ( 'revenue_vs_target' === $report ) {
				$gauge = self::bpbcb_woo_gauge( $days, $target );

				return is_array( $gauge ) ? [ 'attributes' => $gauge ] : null;
			}

			$rows = self::bpbcb_woo_rows( $report, $days );

			return $rows ? [ 'rows' => $rows ] : null;
		}

		/**
		 * Orders in the window, newest last.
		 *
		 * Uses wc_get_orders() rather than a query of its own, so stores running
		 * High-Performance Order Storage are read correctly.
		 *
		 * @param int   $days     Window length.
		 * @param array $statuses Order statuses to include.
		 * @return array
		 */
		private static function bpbcb_woo_orders( $days, $statuses = [ 'wc-processing', 'wc-completed' ] ) {
			// A bare Y-m-d is compared against the order's local date, so the cut-off
			// is worked out in the site's timezone too. "Last 7 days" is today plus
			// the six days before it — the same span the daily buckets cover — so no
			// order is counted in a ranking yet missing from the time series.
			$since  = wp_date( 'Y-m-d', time() - ( ( max( 1, (int) $days ) - 1 ) * DAY_IN_SECONDS ) );
			$offset = 0;

			// A generator, so `foreach` reads one batch at a time and the whole
			// store never sits in memory. Callers must not count() the result or
			// walk it twice.
			for ( $batch_number = 0; $batch_number < self::MAX_BATCHES; $batch_number++ ) {
				$batch = wc_get_orders( [
					'limit'        => self::BATCH,
					'offset'       => $offset,
					'status'       => $statuses,
					'date_created' => '>=' . $since,
					'orderby'      => 'date',
					'order'        => 'ASC',
				] );

				if ( ! is_array( $batch ) || ! $batch ) {
					return;
				}

				foreach ( $batch as $order ) {
					yield $order;
				}

				if ( count( $batch ) < self::BATCH ) {
					return;
				}

				$offset += self::BATCH;
			}
		}

		/**
		 * A colour for the row at this position.
		 *
		 * @param int $index Row index.
		 * @return string
		 */
		private static function bpbcb_woo_colour( $index ) {
			return self::PALETTE[ $index % count( self::PALETTE ) ];
		}

		/**
		 * Bucket size for a window: days for a short one, weeks for a middling one,
		 * months for a long one.
		 *
		 * A month bucket over a 7-day window would draw a single bar, and a day
		 * bucket over a year would draw 365 of them.
		 *
		 * @param int $days Window length.
		 * @return string `day`, `week` or `month`.
		 */
		private static function bpbcb_woo_bucket_size( $days ) {
			if ( $days <= 31 ) {
				return 'day';
			}

			return $days <= 120 ? 'week' : 'month';
		}

		/**
		 * Every bucket in the window, in order, pre-set to zero.
		 *
		 * Building the span up front is what keeps a quiet day, week or month in
		 * the series as a zero instead of letting it disappear.
		 *
		 * @param int $days Window length.
		 * @return array label => 0, oldest first.
		 */
		private static function bpbcb_woo_time_buckets( $days ) {
			$size    = self::bpbcb_woo_bucket_size( $days );
			$now     = current_time( 'timestamp' ); // phpcs:ignore WordPress.DateTime.CurrentTimeTimestamp.Requested -- matched to date_i18n below.
			$buckets = [];

			if ( 'day' === $size ) {
				for ( $i = max( 1, (int) $days ) - 1; $i >= 0; $i-- ) {
					$buckets[ date_i18n( 'M j', $now - ( $i * DAY_IN_SECONDS ) ) ] = 0;
				}

				return $buckets;
			}

			if ( 'week' === $size ) {
				$weeks = (int) ceil( $days / 7 );

				for ( $i = $weeks - 1; $i >= 0; $i-- ) {
					$stamp   = $now - ( $i * WEEK_IN_SECONDS );
					$weekday = (int) date_i18n( 'N', $stamp );
					$monday  = $stamp - ( ( $weekday - 1 ) * DAY_IN_SECONDS );

					$buckets[ date_i18n( 'M j', $monday ) ] = 0;
				}

				return $buckets;
			}

			$months = (int) ceil( $days / 30 );

			for ( $i = $months - 1; $i >= 0; $i-- ) {
				// First of the month, then step back whole months, so month lengths
				// cannot make the sequence drift.
				$buckets[ date_i18n( 'M Y', strtotime( "-$i month", strtotime( date_i18n( 'Y-m-01', $now ) ) ) ) ] = 0;
			}

			return $buckets;
		}

		/**
		 * The bucket an order belongs to, labelled the same way as the span above.
		 *
		 * @param WC_DateTime $created Order date.
		 * @param int         $days    Window length.
		 * @return string
		 */
		private static function bpbcb_woo_bucket_key( $created, $days ) {
			$size = self::bpbcb_woo_bucket_size( $days );

			if ( 'month' === $size ) {
				return $created->date_i18n( 'M Y' );
			}

			if ( 'day' === $size ) {
				return $created->date_i18n( 'M j' );
			}

			$stamp   = $created->getTimestamp() + (int) ( get_option( 'gmt_offset' ) * HOUR_IN_SECONDS );
			$weekday = (int) gmdate( 'N', $stamp );

			return date_i18n( 'M j', $stamp - ( ( $weekday - 1 ) * DAY_IN_SECONDS ) );
		}

		/**
		 * Turns a label => number map into `label,value,color` rows, largest first.
		 *
		 * @param array $totals Label to number.
		 * @param int   $limit  Keep at most this many.
		 * @return array
		 */
		private static function bpbcb_woo_ranked_rows( $totals, $limit = 10 ) {
			arsort( $totals );

			// Everything past the cut is summed into one "Others" entry rather than
			// dropped. A pie works out its percentages from the rows it is handed,
			// so dropping the tail would make every slice read larger than it is.
			$remainder = 0;

			if ( count( $totals ) > $limit ) {
				$kept      = array_slice( $totals, 0, $limit - 1, true );
				$remainder = array_sum( array_slice( $totals, $limit - 1, null, true ) );
				$totals    = $kept;
			}

			$rows  = [ [ 'label', 'value', 'color' ] ];
			$index = 0;

			foreach ( $totals as $label => $value ) {
				$rows[] = [ (string) $label, round( (float) $value, 2 ), self::bpbcb_woo_colour( $index ) ];
				$index++;
			}

			if ( $remainder > 0 ) {
				$rows[] = [ __( 'Others', 'b-chart' ), round( (float) $remainder, 2 ), '#9ca3af' ];
			}

			return count( $rows ) > 1 ? $rows : [];
		}

		/**
		 * Builds the rows for one report.
		 *
		 * @param string $report Report key.
		 * @param int    $days   Window length.
		 * @return array
		 */
		private static function bpbcb_woo_rows( $report, $days ) {
			switch ( $report ) {
				case 'top_products':
					$totals = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						foreach ( $order->get_items() as $item ) {
							$name = $item->get_name();

							if ( ! isset( $totals[ $name ] ) ) {
								$totals[ $name ] = 0;
							}

							$totals[ $name ] += (float) $item->get_total();
						}
					}

					return self::bpbcb_woo_ranked_rows( $totals );

				case 'sales_by_category':
					$totals = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						foreach ( $order->get_items() as $item ) {
							$terms = get_the_terms( $item->get_product_id(), 'product_cat' );

							if ( ! is_array( $terms ) ) {
								continue;
							}

							// Split across categories so a product in two of them is not counted twice.
							$share = (float) $item->get_total() / count( $terms );

							foreach ( $terms as $term ) {
								if ( ! isset( $totals[ $term->name ] ) ) {
									$totals[ $term->name ] = 0;
								}

								$totals[ $term->name ] += $share;
							}
						}
					}

					return self::bpbcb_woo_ranked_rows( $totals );

				case 'revenue_by_month':
				case 'orders_by_month':
					$buckets = self::bpbcb_woo_time_buckets( $days );

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						$created = $order->get_date_created();

						if ( ! $created ) {
							continue;
						}

						$key = self::bpbcb_woo_bucket_key( $created, $days );

						// Anything outside the prepared span is ignored rather than
						// appended, so the series cannot end up out of order.
						if ( ! isset( $buckets[ $key ] ) ) {
							continue;
						}

						$buckets[ $key ] += ( 'revenue_by_month' === $report ) ? (float) $order->get_total() : 1;
					}

					// Chronological and gap-free: a quiet period must read as zero,
					// not vanish and let the line jump straight over it.
					$rows  = [ [ 'label', 'value', 'color' ] ];
					$index = 0;

					foreach ( $buckets as $label => $value ) {
						$rows[] = [ (string) $label, round( (float) $value, 2 ), self::bpbcb_woo_colour( $index ) ];
						$index++;
					}

					return count( $rows ) > 1 ? $rows : [];

				case 'orders_by_status':
					$totals   = [];
					$statuses = wc_get_order_statuses();

					foreach ( self::bpbcb_woo_orders( $days, array_keys( $statuses ) ) as $order ) {
						$label = isset( $statuses[ 'wc-' . $order->get_status() ] ) ? $statuses[ 'wc-' . $order->get_status() ] : $order->get_status();

						if ( ! isset( $totals[ $label ] ) ) {
							$totals[ $label ] = 0;
						}

						$totals[ $label ]++;
					}

					return self::bpbcb_woo_ranked_rows( $totals );

				case 'status_funnel':
					$statuses = wc_get_order_statuses();

					$placed    = 0;
					$paid      = 0;
					$completed = 0;

					// Counted while walking, because the order list is a generator
					// and cannot be counted up front.
					foreach ( self::bpbcb_woo_orders( $days, array_keys( $statuses ) ) as $order ) {
						$placed++;

						if ( $order->is_paid() ) {
							$paid++;
						}

						if ( 'completed' === $order->get_status() ) {
							$completed++;
						}
					}

					if ( ! $placed ) {
						return [];
					}

					// Each stage is a subset of the one above it, which is what makes
					// this a funnel rather than a bar chart on its side.
					return [
						[ 'label', 'value', 'color' ],
						[ __( 'Orders placed', 'b-chart' ), $placed, self::bpbcb_woo_colour( 0 ) ],
						[ __( 'Paid', 'b-chart' ), $paid, self::bpbcb_woo_colour( 1 ) ],
						[ __( 'Completed', 'b-chart' ), $completed, self::bpbcb_woo_colour( 2 ) ],
					];

				case 'sales_weekday_hour':
					$blocks = [
						'00-04' => 0,
						'04-08' => 4,
						'08-12' => 8,
						'12-16' => 12,
						'16-20' => 16,
						'20-24' => 20,
					];

					$grid = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						$created = $order->get_date_created();

						if ( ! $created ) {
							continue;
						}

						$day  = $created->date_i18n( 'D' );
						$hour = (int) $created->date_i18n( 'G' );
						$slot = '20-24';

						foreach ( $blocks as $name => $start ) {
							if ( $hour >= $start && $hour < $start + 4 ) {
								$slot = $name;
								break;
							}
						}

						$key = $day . '|' . $slot;

						if ( ! isset( $grid[ $key ] ) ) {
							$grid[ $key ] = 0;
						}

						$grid[ $key ] += (float) $order->get_total();
					}

					if ( ! $grid ) {
						return [];
					}

					// A heatmap needs the whole grid in a fixed order, not just the
					// slots that happened to sell: missing cells leave holes, and
					// insertion order would put the weekdays in whatever order the
					// orders arrived. Day names come from date_i18n so they match
					// the labels used above in the site's own language.
					$monday = strtotime( 'monday this week' );
					$rows   = [ [ 'label', 'group', 'value' ] ];

					for ( $day_index = 0; $day_index < 7; $day_index++ ) {
						$day = date_i18n( 'D', $monday + ( $day_index * DAY_IN_SECONDS ) );

						foreach ( array_keys( $blocks ) as $slot ) {
							$key    = $day . '|' . $slot;
							$rows[] = [ $day, $slot, isset( $grid[ $key ] ) ? round( $grid[ $key ], 2 ) : 0 ];
						}
					}

					return $rows;

				case 'price_vs_units':
					$products = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						foreach ( $order->get_items() as $item ) {
							$id = $item->get_product_id();

							if ( ! $id ) {
								continue;
							}

							if ( ! isset( $products[ $id ] ) ) {
								$products[ $id ] = [ 'name' => $item->get_name(), 'units' => 0, 'revenue' => 0 ];
							}

							$products[ $id ]['units']   += (int) $item->get_quantity();
							$products[ $id ]['revenue'] += (float) $item->get_total();
						}
					}

					if ( ! $products ) {
						return [];
					}

					uasort( $products, function ( $a, $b ) {
						return $b['revenue'] <=> $a['revenue'];
					} );

					$products = array_slice( $products, 0, 20, true );
					$max      = max( array_column( $products, 'revenue' ) );
					$rows     = [ [ 'name', 'color', 'x', 'y', 'size', 'label', 'singleColor' ] ];
					$index    = 0;

					foreach ( $products as $id => $product ) {
						$price  = $product['units'] ? $product['revenue'] / $product['units'] : 0;
						$colour = self::bpbcb_woo_colour( $index );

						$rows[] = [
							__( 'Products', 'b-chart' ),
							self::bpbcb_woo_colour( 0 ),
							round( $price, 2 ),
							$product['units'],
							// Bubble size is clamped to 1-5 by the converter anyway.
							$max ? round( 1 + ( $product['revenue'] / $max ) * 4, 2 ) : 1,
							$product['name'],
							$colour,
						];

						$index++;
					}

					return $rows;

				case 'categories_by_month':
					$grid   = [];
					$months = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						$created = $order->get_date_created();

						if ( ! $created ) {
							continue;
						}

						$month           = $created->date_i18n( 'M' );
						$months[ $month ] = true;

						foreach ( $order->get_items() as $item ) {
							$terms = get_the_terms( $item->get_product_id(), 'product_cat' );

							if ( ! is_array( $terms ) ) {
								continue;
							}

							$share = (float) $item->get_total() / count( $terms );

							foreach ( $terms as $term ) {
								if ( ! isset( $grid[ $term->name ][ $month ] ) ) {
									$grid[ $term->name ][ $month ] = 0;
								}

								$grid[ $term->name ][ $month ] += $share;
							}
						}
					}

					if ( ! $grid || ! $months ) {
						return [];
					}

					// Radar needs every series on the same axes, so each category is
					// written out against the full month list, zero included.
					$months = array_keys( $months );

					uasort( $grid, function ( $a, $b ) {
						return array_sum( $b ) <=> array_sum( $a );
					} );

					$grid  = array_slice( $grid, 0, 5, true );
					$rows  = [ [ 'name', 'color', 'axiosData', 'value' ] ];
					$index = 0;

					foreach ( $grid as $category => $values ) {
						foreach ( $months as $month ) {
							$rows[] = [
								(string) $category,
								self::bpbcb_woo_colour( $index ),
								$month,
								round( isset( $values[ $month ] ) ? $values[ $month ] : 0, 2 ),
							];
						}

						$index++;
					}

					return $rows;

				case 'weekly_revenue_ohlc':
					// The series being charted is daily revenue; each candle covers
					// one week of it. A week is used rather than a day because a
					// single day usually holds one order, which would collapse
					// open/high/low/close onto the same number and draw a bare dash.
					$daily = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						$created = $order->get_date_created();

						if ( ! $created ) {
							continue;
						}

						$key = $created->date_i18n( 'Y-m-d' );

						if ( ! isset( $daily[ $key ] ) ) {
							$daily[ $key ] = 0;
						}

						$daily[ $key ] += (float) $order->get_total();
					}

					if ( ! $daily ) {
						return [];
					}

					ksort( $daily );

					$weeks = [];

					foreach ( $daily as $date => $revenue ) {
						// Monday of that date's week, by arithmetic rather than a
						// relative date string, so the result cannot shift.
						$stamp    = strtotime( $date . ' 00:00:00 UTC' );
						$weekday  = (int) gmdate( 'N', $stamp );
						$monday   = gmdate( 'Y-m-d', $stamp - ( ( $weekday - 1 ) * DAY_IN_SECONDS ) );

						$weeks[ $monday ][] = $revenue;
					}

					ksort( $weeks );

					$rows       = [ [ 'd', 'o', 'h', 'l', 'c' ] ];
					$prev_close = null;

					foreach ( $weeks as $monday => $values ) {
						// A week opens where the last one closed, the way a price
						// series does — that continuity is what makes the candles
						// read as a trend instead of unrelated bars. The very first
						// week has nothing before it, so it opens on its own value.
						$open  = ( null === $prev_close ) ? $values[0] : $prev_close;
						$close = $values[ count( $values ) - 1 ];

						// open is included so high/low always enclose the body, which
						// is what the chart's own validator requires.
						$high = max( max( $values ), $open );
						$low  = min( min( $values ), $open );

						$rows[] = [ $monday, round( $open, 2 ), round( $high, 2 ), round( $low, 2 ), round( $close, 2 ) ];

						$prev_close = $close;

						if ( count( $rows ) >= self::MAX_ROWS ) {
							break;
						}
					}

					return $rows;

				case 'daily_order_values':
					$days_map = [];

					foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
						$created = $order->get_date_created();

						if ( ! $created ) {
							continue;
						}

						$key   = $created->date_i18n( 'Y-m-d' );
						$total = (float) $order->get_total();

						if ( ! isset( $days_map[ $key ] ) ) {
							$days_map[ $key ] = [ 'o' => $total, 'h' => $total, 'l' => $total, 'c' => $total ];
							continue;
						}

						$days_map[ $key ]['h'] = max( $days_map[ $key ]['h'], $total );
						$days_map[ $key ]['l'] = min( $days_map[ $key ]['l'], $total );
						$days_map[ $key ]['c'] = $total; // orders arrive in date order
					}

					if ( ! $days_map ) {
						return [];
					}

					ksort( $days_map );

					$rows = [ [ 'd', 'o', 'h', 'l', 'c' ] ];

					foreach ( $days_map as $date => $values ) {
						$rows[] = [ $date, round( $values['o'], 2 ), round( $values['h'], 2 ), round( $values['l'], 2 ), round( $values['c'], 2 ) ];
					}

					return $rows;
			}

			return [];
		}

		/**
		 * Gauge: revenue in the window against a target.
		 *
		 * Returns attributes rather than rows because the reading lives in
		 * gaugeChartOptions, while gaugeChartData only holds the colour bands.
		 * Only the keys that must change are returned; the merge keeps the rest.
		 *
		 * @param int $days Window length.
		 * @return array|null
		 */
		private static function bpbcb_woo_gauge( $days, $target = 0 ) {
			$target = (float) $target;

			// Without a target the dial cannot mean anything. Scaling it to the
			// revenue itself, as this once did, pins the needle at the same spot
			// forever — it looks like a measurement and is not one.
			if ( $target <= 0 ) {
				return null;
			}

			$revenue = 0;

			foreach ( self::bpbcb_woo_orders( $days ) as $order ) {
				$revenue += (float) $order->get_total();
			}

			if ( $revenue <= 0 ) {
				return null;
			}

			$step = $target / 4;

			// The dial always ends at the target, so the four bands keep the same
			// meaning every time it is read: a quarter of target, half, three
			// quarters, then target. Beating the target pins the needle at the far
			// end — GaugeChart.js clamps it — while actualValue stays the real
			// figure, so the number on screen is never understated.
			return [
				'gaugeChartData'    => [
					[ 'label' => __( 'Low', 'b-chart' ), 'min' => 0, 'max' => round( $step, 2 ), 'color' => '#ef4444' ],
					[ 'label' => __( 'Fair', 'b-chart' ), 'min' => round( $step, 2 ), 'max' => round( $step * 2, 2 ), 'color' => '#f59e0b' ],
					[ 'label' => __( 'Good', 'b-chart' ), 'min' => round( $step * 2, 2 ), 'max' => round( $step * 3, 2 ), 'color' => '#10b981' ],
					[ 'label' => __( 'Target met', 'b-chart' ), 'min' => round( $step * 3, 2 ), 'max' => round( $target, 2 ), 'color' => '#006BA1' ],
				],
				// Merged into the block's own options, never replacing them.
				'gaugeChartOptions' => [
					'minValue'    => 0,
					'maxValue'    => round( $target, 2 ),
					'actualValue' => round( $revenue, 2 ),
				],
			];
		}
	}
}
