/**
 * Release check for build/ (run `npm run check:build` before every commit or upload).
 *
 * `npm start` writes a development build into build/: unminified bundles with a webpack
 * bootstrap, sourceMappingURL lines for .map files that never ship, and the bpl-tools icon
 * chunks (build/bpl-icons-*.js, about 3 MB) that bChart never loads. WordPress.org flagged
 * that build (review LIB-4 / TRL-4). This script fails when any of it is in build/; run
 * `npm run build` to replace it with a production build.
 */
const fs = require( 'fs' );
const path = require( 'path' );

const BUILD = path.resolve( __dirname, '../build' );
const problems = [];

const walk = ( dir ) =>
	fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( entry ) => {
		const full = path.join( dir, entry.name );
		return entry.isDirectory() ? walk( full ) : [ full ];
	} );

if ( ! fs.existsSync( BUILD ) ) {
	problems.push( 'build/ does not exist: run npm run build.' );
} else {
	for ( const file of walk( BUILD ) ) {
		const rel = path.relative( BUILD, file ).split( path.sep ).join( '/' );
		if ( rel.endsWith( '.map' ) ) {
			problems.push( `${ rel }: source map file` );
		} else if ( /(^|\/)bpl-icons-[^/]*\.js$/.test( rel ) ) {
			problems.push( `${ rel }: unused bpl-tools icon chunk` );
		} else if ( /\.(js|css)$/.test( rel ) ) {
			const text = fs.readFileSync( file, 'utf8' );
			if ( text.includes( 'webpackBootstrap' ) ) {
				problems.push( `${ rel }: development (unminified) bundle` );
			}
			if ( /sourceMappingURL=/.test( text ) ) {
				problems.push( `${ rel }: sourceMappingURL line` );
			}
		}
	}
}

if ( problems.length ) {
	console.error( 'build/ is not a release build:\n  - ' + problems.join( '\n  - ' ) + '\nRun `npm run build` (stop `npm start` first).' );
	process.exit( 1 );
}
console.log( 'build/ is a clean production build.' );
