/**
 * Removes the CSS rules of the bpl-tools Settings page's "Delete plugin data on uninstall" Danger Zone
 * from the emitted dashboard CSS.
 *
 * The dashboard Settings page (src/admin/Components/SettingsPage.js) imports the bpl-tools Settings
 * stylesheet for its look, but shows only the "Load Google Fonts" card: bChart has no uninstall
 * routine, so the Danger Zone, its confirm modal and its cleanup list are never rendered.
 * A rule is removed only when EVERY selector in its selector list contains one of these class names,
 * so no rule that can match anything rendered here is touched. bpl-tools itself is not changed.
 *
 * Runs after minification (same stage as StripNoticeHidingRulePlugin).
 */
const UNUSED_CLASSES = [ '.dangerZone', '.dangerBadge', '.cleanupList', '.cleanupLabel', '.settingsWarn', '.settingsConfirmModal' ];

// A rule without nested blocks: "selectors{declarations}", preceded by the start, "{" or "}".
const RULE = /(?<=^|[{}])([^{}@][^{}]*)\{[^{}]*\}/g;

// ".dangerZone" matches the class name only, not ".dangerZoneX" or ".dangerZone-x".
const CLASS_PATTERNS = UNUSED_CLASSES.map( ( cls ) => new RegExp( cls.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) + '(?![\\w-])' ) );

const isUnused = ( selectors ) => selectors.split( ',' ).every( ( selector ) => CLASS_PATTERNS.some( ( pattern ) => pattern.test( selector ) ) );

class StripUnusedCssRulesPlugin {
	apply( compiler ) {
		const { Compilation, sources } = compiler.webpack;

		compiler.hooks.thisCompilation.tap( 'StripUnusedCssRulesPlugin', ( compilation ) => {
			compilation.hooks.processAssets.tap(
				{ name: 'StripUnusedCssRulesPlugin', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_INLINE },
				( assets ) => {
					Object.keys( assets )
						.filter( ( name ) => 'admin/dashboard.css' === name )
						.forEach( ( name ) => {
							const css = assets[ name ].source().toString();
							if ( ! UNUSED_CLASSES.some( ( cls ) => css.includes( cls ) ) ) {
								return;
							}
							const stripped = css.replace( RULE, ( rule, selectors ) => ( isUnused( selectors ) ? '' : rule ) );
							if ( stripped !== css ) {
								compilation.updateAsset( name, new sources.RawSource( stripped ) );
							}
						} );
				}
			);
		} );
	}
}

module.exports = StripUnusedCssRulesPlugin;
