import { createRoot } from 'react-dom/client';

// Local copies of the dashboard fonts that bpl-tools used to load from Google Fonts.
import './fonts.scss';
import './dashboard.scss';
import App from './Components/App';
import { dashboardInfo } from './utils/data';

// Reads the JSON printed on the container, renders into it, then removes the attribute
const mount = ( id, render ) => {
	const el = document.getElementById( id );

	// The container is missing when another screen renders on this page: nothing to mount
	if ( ! el ) {
		return;
	}

	let info = {};
	try {
		const raw = el.dataset.info;
		if ( raw && raw !== 'undefined' && raw !== '' ) {
			info = JSON.parse( raw );
		}
	} catch ( e ) {
		// eslint-disable-next-line no-console
		console.warn( 'bChart: Invalid data JSON', e );
	}

	createRoot( el ).render( render( info ) );

	el.removeAttribute( 'data-info' );
};

document.addEventListener( 'DOMContentLoaded', () => {
	mount( 'bpbcbDashboard', ( info ) => <App { ...dashboardInfo( info ) } /> );
} );
