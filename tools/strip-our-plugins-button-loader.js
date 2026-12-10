/**
 * Webpack loader (see webpack.config.js) for bpl-tools/Admin/Header/index.js.
 *
 * bChart has no "Our Plugins" page: that bpl-tools page installed and activated other plugins
 * from the dashboard, which the WordPress.org guidelines do not allow. bChart no longer passes
 * `displayOurPlugins`, so the Header never shows its "Our Plugins" button; this loader also
 * removes that button's code from the bundle. The rest of the Header is unchanged.
 * bpl-tools itself is not edited (other products use it).
 */
const BUTTON = /\{displayOurPlugins && \(\s*isPremium \?[\s\S]*?href='#our-plugins'>\{__\('Our Plugins'(?:,\s*'b-chart')?\)\}<\/a>\s*\)\}/;

module.exports = function stripOurPluginsButton( source ) {
	if ( ! BUTTON.test( source ) ) {
		this.emitWarning( new Error( `strip-our-plugins-button-loader: the "Our Plugins" button was not found in ${ this.resourcePath }` ) );
		return source;
	}

	return source.replace( BUTTON, '' );
};
