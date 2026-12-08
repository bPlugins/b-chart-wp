import './utils/googleFontsOn'; // must run before any chart styles are built
import { createRoot } from 'react-dom/client';
import './style.scss';
import Style from './Components/Common/Style';
import Theme from './Components/Frontend/Theme';

const renderCharts = () => {
	const blockNameEls = document.querySelectorAll( '.wp-block-bpbcb-b-chart' );
	blockNameEls.forEach( ( blockNameEl ) => {
		// Each block is rendered on its own: a block with broken data must not
		// stop the other charts on the page. A block that has already been
		// rendered no longer carries data-attributes, so it is skipped.
		if ( ! blockNameEl.dataset.attributes ) {
			return;
		}

		try {
			const attributes = JSON.parse( blockNameEl.dataset.attributes );

			createRoot( blockNameEl ).render(
				<>
					<Style attributes={ attributes } id={ blockNameEl.id } />

					<div className="bp-bchart-block">
						<Theme { ...{ attributes } } />
					</div>
				</>
			);

			blockNameEl?.removeAttribute( 'data-attributes' );
		} catch ( error ) {
			// eslint-disable-next-line no-console
			console.error( 'bChart: could not render a chart.', error );
		}
	} );
};

// The script is usually loaded before the page has finished parsing, but it can
// also arrive later (deferred or delayed by an optimisation plugin), when
// DOMContentLoaded has already fired.
if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', renderCharts );
} else {
	renderCharts();
}
