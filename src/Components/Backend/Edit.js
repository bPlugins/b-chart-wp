import { useBlockProps } from '@wordpress/block-editor';
import { withSelect } from '@wordpress/data';
import Settings from './Settings/Settings';
import Style from '../Common/Style';
import Theme from '../Common/theme/Theme';
import { useState, useEffect } from 'react';
import ClipBoard from '../../admin/ClipBoard/shortCodeUI/ClipBoardCopy';
import useWPAjax from '../../../../bpl-tools/hooks/useWPAjax';

/**
 * Whether live values can reach the layout this block is set to.
 *
 * A live source fills the single-series data (`columnBarData`). Grouped and
 * stacked bars and multi-line charts draw from categories / series instead, so
 * for those the block keeps showing — and editing — its own data.
 */
const liveDataReachesLayout = ({ themeStyle, options }) => {
  if ('themeOne' === themeStyle && ['grouped', 'stacked'].includes(options?.chartType)) {
    return false;
  }

  if ('themeThree' === themeStyle && 'multi' === options?.lineChartType) {
    return false;
  }

  return true;
};

const Edit = (props) => {
  const { attributes, setAttributes, clientId, currentPostId, bpivbType, device } = props;
  const { themeStyle } = attributes;

  //shortCode
  const isBlockEditor = window?.wp?.blockEditor;
  // const shortcode = `[bpbcb_chart id=${currentPostId}]`;
  const [activeIndex, setActiveIndex] = useState(0);

  // Live Data Hub. A sheet tab named after this chart type (or a WooCommerce
  // report) feeds it; the values are merged for display only, never written back
  // with setAttributes, so the block keeps its own data and gets it back the
  // moment the hub is switched off. render.php does the same merge on the front end.
  const { themeNonce: liveThemeNonce = '' } = window?.bpbcbLiveData || {};
  const [liveAttributes, setLiveAttributes] = useState(null);
  const { data: liveThemeData, saveData: requestLiveTheme } = useWPAjax('bpbcb_get_live_theme_data', { nonce: liveThemeNonce }, false) || {};

  useEffect(() => {
    if (!liveThemeNonce || !themeStyle) {
      return;
    }

    setLiveAttributes(null); // drop the previous chart type's data while the new one loads
    requestLiveTheme?.({ themeStyle });
  }, [themeStyle]);

  useEffect(() => {
    // Answers can arrive out of order when the chart type is switched quickly;
    // only the one for the current type is applied.
    if (liveThemeData && liveThemeData.themeStyle === themeStyle) {
      if (liveThemeData.source !== undefined && window.bpbcbLiveData) {
        window.bpbcbLiveData.source = liveThemeData.source;
      }

      setLiveAttributes(liveThemeData.available ? liveThemeData.attributes : null);
    }
  }, [liveThemeData]);

  // Switching the hub on or off (or "Refresh now") in the sidebar re-reads the
  // chart straight away, so the preview matches without reloading the editor.
  useEffect(() => {
    const onHubToggled = (event) => {
      if (!liveThemeNonce || !themeStyle) {
        return;
      }

      // Off: back to the block's own data at once. On (or "Refresh now"): keep
      // what is on screen until the fresh answer replaces it, so the chart does
      // not flash the block's own data while the source is being re-read.
      if (!event?.detail?.enabled) {
        setLiveAttributes(null);
        return;
      }

      requestLiveTheme?.({ themeStyle });
    };

    window.addEventListener('bpbcbLiveDataToggled', onHubToggled);

    return () => window.removeEventListener('bpbcbLiveDataToggled', onHubToggled);
  }, [themeStyle]);

  const hasLiveData = !!liveAttributes;
  const isLiveData = hasLiveData && liveDataReachesLayout(attributes);

  // gaugeChartOptions is merged into rather than replaced — a live source only sets
  // the reading and the scale, and the block's size, type and title must survive.
  // Everything else is replaced whole. render.php does the same on the front end.
  const viewAttributes = hasLiveData
    ? {
        ...attributes,
        ...liveAttributes,
        ...(liveAttributes.gaugeChartOptions && attributes.gaugeChartOptions
          ? { gaugeChartOptions: { ...attributes.gaugeChartOptions, ...liveAttributes.gaugeChartOptions } }
          : {}),
      }
    : attributes;

  return (
    <>
      <Settings attributes={attributes} setAttributes={setAttributes} activeIndex={activeIndex} setActiveIndex={setActiveIndex} device={device} isLiveData={isLiveData} hasLiveData={hasLiveData} />
      <div {...useBlockProps({})}>
        <Style attributes={attributes} id={`block-${clientId}`} device={device} />
        {isBlockEditor && bpivbType === 'bpbcb_chart' && <ClipBoard shortCode={`[bpbcb_chart id=${currentPostId}]`} />}
        <div className="bp-bchart-block">
          <Theme {...{ attributes: viewAttributes, setAttributes, device }} />
        </div>
      </div>
    </>
  );
};
export default withSelect((select) => {
  const { getDeviceType } = select('core/editor');
  const currentPostId = select('core/editor').getCurrentPostId();
  const bpivbType = select('core/editor').getCurrentPostType?.();
  return {
    device: getDeviceType()?.toLowerCase(),
    currentPostId,
    bpivbType,
  };
})(Edit);
