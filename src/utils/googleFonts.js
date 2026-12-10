/**
 * Google Fonts follow the "Load Google Fonts" setting (Chart > Help And Demo > Settings), which is
 * off unless an administrator turned it on (WordPress.org guideline 7: no request to another
 * server without consent). A site that already showed a Google font in a chart before the setting
 * existed starts with it on (includes/Options.php, maybeAddGoogleFontsOption), so its pages look
 * the same after the update.
 *
 * b-chart-block.php prints window.bpbcbGoogleFonts before the editor script ({ enabled, settingsUrl })
 * and before the view script ({ enabled }). Where it is missing, Google Fonts stay off.
 * While off, bpl-tools prints no fonts.googleapis.com @import and its Typography shows a note instead
 * of the "Load Google Font" toggle; the chosen font-family is still applied.
 *
 * The default chart font, Manrope, is bundled and never comes from Google, whatever this setting
 * says (src/utils/localFonts.js).
 *
 * Imported first by src/index.js (editor) and src/view.js (front end).
 */
import { setGoogleFonts } from '../../../bpl-tools/utils/googleFonts';

const { enabled = false, settingsUrl = '' } = ( 'undefined' !== typeof window && window.bpbcbGoogleFonts ) || {};

setGoogleFonts( {
	enabled: true === enabled,
	settingsUrl: 'string' === typeof settingsUrl ? settingsUrl : '',
} );
