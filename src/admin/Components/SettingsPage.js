import { __, sprintf } from '@wordpress/i18n';

import { shieldIcon } from '../../../../bpl-tools/Admin/utils/icons';
import GoogleFontsSetting from './GoogleFontsSetting';

// The look of the bpl-tools Settings page (same classes), without its "Delete plugin data on uninstall" Danger Zone:
// bChart has no uninstall routine, so deleting it keeps charts and settings. The Danger Zone rules are left out of
// the build by tools/strip-unused-css-rules-plugin.js.
import '../../../../bpl-tools/Admin/Settings/style.scss';

const SettingsPage = ( props ) => {
	const { name, version } = props;

	return <div className='bPlDashboardSettings'>
		<header className='settingsHero'>
			<span className='settingsEyebrow'>{ __( 'Settings', 'b-chart' ) }</span>
			<h1>{ __( 'Manage plugin preferences', 'b-chart' ) }</h1>
			<p>{ sprintf(
				/* translators: %s: Plugin name. */
				__( 'Control how %s behaves on your site.', 'b-chart' ),
				name
			) }</p>
		</header>

		<section className='settingsStatus'>
			<div className='settingsStatusIcon'>
				{ shieldIcon }
			</div>

			<div className='settingsStatusBody'>
				<h2>{ __( 'Your data is protected', 'b-chart' ) }</h2>
				<p>{ __( 'Even if you deactivate or uninstall the plugin, your charts and settings stay intact.', 'b-chart' ) }</p>
			</div>

			{ version && <span className='settingsVer'>v{ version }</span> }
		</section>

		<GoogleFontsSetting { ...props } />
	</div>;
};

export default SettingsPage;
