const path = require( 'path' );
const webpack = require( 'webpack' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const ESLintPlugin = require( 'eslint-webpack-plugin' );
const StripNoticeHidingRulePlugin = require( './tools/strip-notice-hiding-rule-plugin' );
const AssetPhpGuardPlugin = require( './tools/asset-php-guard-plugin' );
const StripUnusedCssRulesPlugin = require( './tools/strip-unused-css-rules-plugin' );

const MANROPE = /src[\\/]fonts[\\/]manrope[\\/].*\.woff2$/;

const plugins = defaultConfig.plugins.filter( ( p ) => {
	if (
		Object.values( p ).length === 2 &&
		Object.values( p )?.[ 1 ][ 'filename' ] &&
		Object.values( p )?.[ 1 ][ 'filename' ] === '[name]-rtl.css'
	) {
		return false;
	}
	return true;
} );

module.exports = {
	...defaultConfig,
	entry: {
		...defaultConfig.entry(),
		'admin/dashboard': './src/admin/dashboard.js',
		'admin-post': './src/admin/shortcode/post.js',
	},
	module: {
		...defaultConfig.module,
		// bpl-tools/Admin/style.scss (pulled into src/admin/dashboard.scss by Sass) @imports the
		// dashboard's Lato and Roboto from Google Fonts. The same fonts are bundled locally
		// (src/admin/fonts.scss), so a loader placed right after sass-loader (loaders run right
		// to left) drops that @import from the compiled CSS. No other stylesheet has one.
		rules: [
			...defaultConfig.module.rules.map( ( rule ) => {
				if ( String( rule.test ) === String( /\.(woff|woff2|eot|ttf|otf)$/i ) ) {
					return { ...rule, exclude: MANROPE };
				}
				if ( String( rule.test ) !== String( /\.(sc|sa)ss$/ ) || ! Array.isArray( rule.use ) ) {
					return rule;
				}
				const use = [ ...rule.use ];
				use.splice( use.length - 1, 0, path.resolve( __dirname, 'tools/strip-google-fonts-loader.js' ) );
				return { ...rule, use };
			} ),
			// bpl-tools strings have no text domain: add 'b-chart' to every __() / _x() / _n() / _nx()
			// call that lacks one (English text unchanged). See tools/add-text-domain-loader.js.
			{
				test: /\.js$/,
				include: path.resolve( __dirname, '../bpl-tools' ),
				exclude: /node_modules/,
				enforce: 'pre',
				use: [ path.resolve( __dirname, 'tools/add-text-domain-loader.js' ) ],
			},
			// The Pricing and Feature Comparison pages use the product data bundled in
			// src/admin/utils/product-28502.json instead of fetching it from api.bplugins.com.
			// See tools/static-product-data-loader.js.
			{
				test: /bpl-tools[\\/]Admin[\\/](Pricing|FeatureCompare)[\\/]index\.js$/,
				exclude: /node_modules/,
				enforce: 'pre',
				use: [ path.resolve( __dirname, 'tools/static-product-data-loader.js' ) ],
			},
			// Neutral upgrade texts instead of bpl-tools' "unlock" wording (WP.org RDM-1).
			// See tools/reword-bpl-tools-loader.js.
			{
				test: /bpl-tools[\\/](ProControls[\\/]AdvertiseCard|Admin[\\/]Welcome[\\/]ProAds|Admin[\\/]FeatureCompare)[\\/]index\.js$/,
				exclude: /node_modules/,
				enforce: 'pre',
				use: [ path.resolve( __dirname, 'tools/reword-bpl-tools-loader.js' ) ],
			},
			// bChart has no "Our Plugins" page; drop the bpl-tools Header button that linked to it.
			// See tools/strip-our-plugins-button-loader.js.
			{
				test: /bpl-tools[\\/]Admin[\\/]Header[\\/]index\.js$/,
				exclude: /node_modules/,
				enforce: 'pre',
				use: [ path.resolve( __dirname, 'tools/strip-our-plugins-button-loader.js' ) ],
			},
			// The bundled Manrope files are imported by src/utils/localFonts.js, which builds their
			// URLs from the build folder URL printed by PHP. An empty publicPath makes each import
			// the plain "fonts/<file>" path, so view.js needs no webpack publicPath runtime.
			{
				test: MANROPE,
				type: 'asset/resource',
				generator: { filename: 'fonts/[name].[hash:8][ext]', publicPath: '' },
			},
		],
	},
	plugins: [
		...plugins,
		new ESLintPlugin(),
		// bChart never renders bpl-tools' CustomCodeEditor; replacing it keeps the Ace
		// editor (and its remote CDN snippet strings) out of build/index.js.
		new webpack.NormalModuleReplacementPlugin(
			/bpl-tools[\\/]Components[\\/]CustomCodeEditor[\\/]CustomCodeEditor(\.js)?$/,
			path.resolve( __dirname, 'tools/empty-component.js' )
		),
		// bChart never renders bpl-tools' IconLibrary; replacing it keeps its three icon sets
		// (build/bpl-icons-*.js, about 3 MB, never loaded) out of every build, npm start included.
		new webpack.NormalModuleReplacementPlugin(
			/bpl-tools[\\/]Components[\\/]IconLibrary[\\/]IconLibrary(\.js)?$/,
			path.resolve( __dirname, 'tools/empty-component.js' )
		),
		// Other plugins' admin notices stay visible on the dashboard page (bpl-tools hides them).
		new StripNoticeHidingRulePlugin(),
		// The Settings page uses the bpl-tools Settings look without its uninstall Danger Zone: drop those rules.
		new StripUnusedCssRulesPlugin(),
		// ABSPATH guard in every generated *.asset.php.
		new AssetPhpGuardPlugin(),
	],
	optimization: {},
};
