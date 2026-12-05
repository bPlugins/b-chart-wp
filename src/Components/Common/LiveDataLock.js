import { useEffect, useRef } from 'react';
import { __ } from '@wordpress/i18n';

import { Notice } from '../../../../bpl-tools/Components';

/**
 * LiveDataLock
 *
 * Wraps the data-editing part of a chart's General panel. While the Live Data
 * Hub is feeding this chart type, editing these values here would have no
 * effect — render.php merges the live values over them on the front end — so
 * the controls are greyed out and the reason is stated.
 *
 * Only the data section is wrapped: titles, axis labels and sizing stay editable.
 *
 * @props isLiveData (required): whether live data feeds this chart (Boolean)
 * @props children (required): the data controls to lock (Node)
 */
const LiveDataLock = ({ isLiveData, children }) => {
  const lockedRef = useRef(null);

  // `inert` keeps keyboard users out too, which pointer-events alone does not.
  // Set on the node directly: React 18 and 19 disagree on how to spell the prop.
  useEffect(() => {
    const node = lockedRef.current;

    if (!node) {
      return undefined;
    }

    node.setAttribute('inert', '');

    return () => node.removeAttribute('inert');
  }, [isLiveData]);

  if (!isLiveData) {
    return children;
  }

  const { source = '' } = window?.bpbcbLiveData || {};

  return (
    <>
      <Notice status="warning">
        {'woocommerce' === source
          ? __('Live Data Hub is filling this chart from your WooCommerce orders. Turn the hub off, or choose “Do not use” for this chart type on the Resources page, to edit the values here.', 'b-chart')
          : __('Live Data Hub is filling this chart from a sheet tab with the same name. Turn the hub off, or rename that tab, to edit the values here.', 'b-chart')}
      </Notice>

      <div ref={lockedRef} aria-disabled="true" style={{ pointerEvents: 'none', opacity: 0.55 }}>
        {children}
      </div>
    </>
  );
};

export default LiveDataLock;
