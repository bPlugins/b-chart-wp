import { useState, useEffect } from 'react';
import { __ } from '@wordpress/i18n';

import useWPAjax from '../../../../bpl-tools/hooks/useWPAjax';

/**
 * "Load Google Fonts" card on the dashboard Settings page (SettingsPage.js).
 * Off by default: a Google font chosen in a chart's Typography loads from Google only after an administrator turns this on.
 * Saved by the AJAX action bpbcb_save_google_fonts (includes/Options.php, saveGoogleFonts). Uses the Settings page's classes.
 */
const GoogleFontsSetting = ( { googleFonts = false, googleFontsNonce = '' } ) => {
	const [ enabled, setEnabled ] = useState( true === googleFonts );
	const [ notice, setNotice ] = useState( '' );

	const { data, saveData, isLoading, error } = useWPAjax( 'bpbcb_save_google_fonts', { nonce: googleFontsNonce }, false ) || {};

	useEffect( () => {
		if ( data ) {
			setEnabled( true === data.enabled );
			setNotice( data.message || '' );
		}
	}, [ data ] );

	useEffect( () => {
		if ( error ) {
			setNotice( __( 'Failed to save setting.', 'b-chart' ) );
		}
	}, [ error ] );

	const toggle = () => {
		if ( isLoading || ! saveData ) {
			return;
		}
		setNotice( '' );
		saveData( { enabled: String( ! enabled ) } );
	};

	return <section className='settingsCard'>
		<header className='settingsCardHead'>
			<div>
				<h2>{ __( 'Load Google Fonts', 'b-chart' ) }</h2>
				<p>{ __( 'When this is on, a Google font chosen for a chart title or subtitle in the block\'s Typography is loaded from Google Fonts (fonts.googleapis.com and fonts.gstatic.com) on the pages that show the chart and in the editor. Each visitor\'s browser then sends its IP address and the requested font to Google. When it is off, nothing is loaded from Google and the text uses the font only if the theme or the visitor\'s device has it. The default chart font, Manrope, is bundled with the plugin and always works.', 'b-chart' ) }</p>
			</div>
		</header>

		<footer className='settingsCardFoot'>
			<div className='toggleRow'>
				<label className='settingsToggle'>
					<input type='checkbox' checked={ enabled } onChange={ toggle } disabled={ isLoading } aria-label={ __( 'Load Google Fonts', 'b-chart' ) } />
					<span className='toggleSlider' />
				</label>

				<div className='toggleLabel'>
					<strong>{ enabled ? __( 'Google Fonts are ON', 'b-chart' ) : __( 'Google Fonts are OFF', 'b-chart' ) }</strong>
					<span>{ notice || ( enabled ? __( 'Chosen fonts load from Google', 'b-chart' ) : __( 'Nothing is loaded from Google', 'b-chart' ) ) }</span>
				</div>
			</div>

			{ isLoading && <span className='settingsSaving'>{ __( 'Saving…', 'b-chart' ) }</span> }
		</footer>
	</section>;
};

export default GoogleFontsSetting;
