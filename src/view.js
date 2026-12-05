import { createRoot } from 'react-dom/client';
import './style.scss';
import Style from './Components/Common/Style';
import Theme from './Components/Frontend/Theme';

document.addEventListener( 'DOMContentLoaded', () => {
	const blockNameEls = document.querySelectorAll( '.wp-block-bpbcb-b-chart' );
	blockNameEls.forEach( ( blockNameEl ) => {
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
	} );
} );
