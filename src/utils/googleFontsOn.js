/**
 * Keeps bChart's typography working as it always has.
 *
 * Since bpl-tools 2.0.0, getTypoCSS() returns no googleFontLink until the plugin turns Google
 * Fonts on with setGoogleFonts(). bChart needs that link for two things:
 * - the bundled Manrope (src/utils/localFonts.js) is declared from it, with no request to
 *   Google, so without it the default chart font is missing on themes that do not ship Manrope;
 * - a Google font a user picked in Typography (with "Load Google Font" on, the default) is
 *   loaded from Google, as in every earlier bChart version and as the readme documents.
 * It also brings back the "Load Google Font" toggle in the Typography control.
 *
 * Imported first by src/index.js (editor) and src/view.js (front end).
 */
import { setGoogleFonts } from '../../../bpl-tools/utils/googleFonts';

setGoogleFonts( true );
