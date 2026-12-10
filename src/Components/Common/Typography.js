import { __ } from '@wordpress/i18n';

import { Typography as BplTypography } from '../../../../bpl-tools/Components';
import { isGoogleFontsOn } from '../../../../bpl-tools/utils/googleFonts';

/**
 * bpl-tools <Typography /> with a bChart note for Manrope.
 *
 * While the "Load Google Fonts" setting is off (src/utils/googleFonts.js), bpl-tools shows a note under the
 * font family saying the font shows only if the theme or the device has it. That is not true of Manrope, the
 * default chart font: it is bundled with the plugin (src/utils/localFonts.js). So for Manrope this note says so.
 * Any other font keeps the bpl-tools note, and while the setting is on nothing changes (the "Load Google Font"
 * toggle shows, as before). The font family is read the same way as in bpl-tools (value, then defaults).
 */
const Typography = ( props ) => {
	const { value, defaults = {}, googleFontsNote = '' } = props;

	const family = undefined === value?.fontFamily ? defaults?.fontFamily || 'Default' : value?.fontFamily;

	const manropeNote = ! isGoogleFontsOn() && 'Manrope' === family ? __( 'Manrope, the default chart font, is bundled with bChart and is not loaded from Google.', 'b-chart' ) : '';

	return <BplTypography { ...props } googleFontsNote={ googleFontsNote || manropeNote } />;
};

export default Typography;
