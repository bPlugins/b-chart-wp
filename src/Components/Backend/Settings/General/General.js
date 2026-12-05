import { useState, useEffect } from 'react';
import { __ } from '@wordpress/i18n';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { allStyles } from '../../../../utils/style';
import { updateStyle } from '../../../../utils/functions';
import BarChartGeneral from './BarChartGeneral/BarChartGeneral';
import { themeOptions } from '../../../../utils/options';
import GroupChartGeneral from './BarChartGeneral/GroupChartGeneral';
import StackChartGeneral from './BarChartGeneral/StackChartGeneral';
import PieChartGeneral from './PieChartGeneral/PieChartGeneral';
import MultGeneral from './LineChartGeneral/MultGeneral';
import SimpleGeneral from './LineChartGeneral/SimpleGeneral';
import ScatterGeneral from './ScatterChartGeneral/ScatterGeneral';
import RadarChartGeneral from './RaderChartGeneral/RadarChartGeneral';
import GaugeGeneral from './GaugeChartGeneral/GaugeGeneral';
import FunnelChartGeneral from './FunnelChartGeneral/FunnelChartGeneral';
import HeatmapGeneral from './HeatmapGeneral/HeatmapGeneral';
import CandlestickChartGeneral from './CandlestickChartGeneral/CandlestickChartGeneral';
import { Notice } from '../../../../../../bpl-tools/Components';
import useWPAjax from '../../../../../../bpl-tools/hooks/useWPAjax';
import { pricingUrl } from '../../../../utils/data';

const LIVE_INTERVALS = [
  { label: __('1 minute', 'b-chart'), value: '60' },
  { label: __('5 minutes', 'b-chart'), value: '300' },
  { label: __('15 minutes', 'b-chart'), value: '900' },
  { label: __('1 hour', 'b-chart'), value: '3600' },
  { label: __('6 hours', 'b-chart'), value: '21600' },
  { label: __('24 hours', 'b-chart'), value: '86400' },
];

const liveButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '6px 12px',
  border: '1px solid var(--wp-admin-theme-color, #3858e9)',
  borderRadius: '2px',
  background: 'transparent',
  color: 'var(--wp-admin-theme-color, #3858e9)',
  fontSize: '12px',
  fontWeight: 500,
  lineHeight: 1.4,
  textDecoration: 'none',
  cursor: 'pointer',
};

const General = ({ attributes, setAttributes, activeIndex, device, isLiveData = false, hasLiveData = false }) => {
  const { themeStyle, options } = attributes;

  // Live Data Hub is a site-wide setting, not a block attribute. `bpbcbLiveData`
  // is injected editor-side by BPBCB_B_Chart::enqueueBlockEditorAssets(); the
  // nonce is empty for users who lack `manage_options`, and without it the panel
  // is hidden.
  const { enabled: liveDataHubSaved = false, nonce: liveDataHubNonce = '', interval: liveIntervalSaved = 300, source: liveSource = '' } = window?.bpbcbLiveData || {};
  const [liveDataHub, setLiveDataHub] = useState(!!liveDataHubSaved);
  const [liveInterval, setLiveInterval] = useState(String(liveIntervalSaved));

  const { data: savedInterval, saveData: saveLiveInterval, isLoading: isSavingInterval, error: intervalError } = useWPAjax('bpbcb_save_live_data_interval', { nonce: liveDataHubNonce }, false) || {};
  const { data: clearedCache, saveData: clearLiveCache, isLoading: isClearingCache } = useWPAjax('bpbcb_clear_live_data_cache', { nonce: liveDataHubNonce }, false) || {};
  const { data: liveDataHubRes, saveData: saveLiveDataHub, isLoading: isSavingLiveDataHub, error: liveDataHubError } = useWPAjax('bpbcb_save_live_data_hub', { nonce: liveDataHubNonce }, false) || {};

  // Once the cache is cleared, tell every chart to read its source again.
  useEffect(() => {
    if (clearedCache) {
      window.dispatchEvent(new CustomEvent('bpbcbLiveDataToggled', { detail: { enabled: true } }));
    }
  }, [clearedCache]);

  // Keep the shared copy in step only once the server has accepted the interval,
  // so every block's sidebar shows the value that is actually stored.
  useEffect(() => {
    if (savedInterval?.seconds) {
      window.bpbcbLiveData = { ...window.bpbcbLiveData, interval: parseInt(savedInterval.seconds, 10) };
    }
  }, [savedInterval]);

  // Rejected, so the stored interval never changed — show it again.
  useEffect(() => {
    if (intervalError) {
      setLiveInterval(String(window?.bpbcbLiveData?.interval || 300));
    }
  }, [intervalError]);

  useEffect(() => {
    if (liveDataHubRes) {
      setLiveDataHub(liveDataHubRes.enabled);
      window.bpbcbLiveData = { ...window.bpbcbLiveData, enabled: liveDataHubRes.enabled };

      // Tell every chart on the page to re-read its data. Announced only once the
      // server has confirmed the new setting, so the charts never show a state
      // that was not actually saved. Edit.js listens for this.
      window.dispatchEvent(new CustomEvent('bpbcbLiveDataToggled', { detail: { enabled: liveDataHubRes.enabled } }));
    }
  }, [liveDataHubRes]);

  // The request failed, so the stored value never changed — put the switch back.
  useEffect(() => {
    if (liveDataHubError) {
      setLiveDataHub(!!window?.bpbcbLiveData?.enabled);
    }
  }, [liveDataHubError]);

  const toggleLiveDataHub = (val) => {
    setLiveDataHub(val); // optimistic, reconciled by the effects above
    saveLiveDataHub?.({ enabled: String(val) });
  };

  const changeLiveInterval = (val) => {
    setLiveInterval(val);
    saveLiveInterval?.({ seconds: val });
  };

  // Reuse the dashboard URL PHP already hands the editor for the pricing link, so
  // a site with a custom admin path still resolves instead of a hardcoded /wp-admin/.
  const liveDataSetupUrl = pricingUrl.replace('#/pricing', '#/resources');

  // The sheet tab that feeds this chart is named after the chart type, so the
  // dropdown's own label is exactly the tab name to look for.
  const themeLabel = themeOptions.find((option) => option.value === themeStyle)?.label || themeStyle;

  const liveStatus = (() => {
    if (hasLiveData && !isLiveData) {
      return __('This layout keeps its own data. Live values fill the single-series layout of this chart only — switch to it to show them.', 'b-chart');
    }

    if ('woocommerce' === liveSource) {
      return isLiveData
        ? __('Reading live data from your WooCommerce orders.', 'b-chart')
        : /* translators: %s: chart type name. */
          __('Using this chart’s own data. Pick a WooCommerce report for “%s” on the setup page to feed it.', 'b-chart').replace('%s', themeLabel);
    }

    if ('google-sheets' === liveSource) {
      return isLiveData
        ? /* translators: %s: sheet tab name. */
          __('Reading live data from the “%s” tab.', 'b-chart').replace('%s', themeLabel)
        : /* translators: %s: sheet tab name. */
          __('Using this chart’s own data. For live data the sheet needs a “%s” tab with the header this chart expects.', 'b-chart').replace('%s', themeLabel);
    }

    return __('Using this chart’s own data. Choose a data source on the setup page to feed it live.', 'b-chart');
  })();

  return (
    <>
      {liveDataHubNonce && (
        <PanelBody className="bPlPanelBody" title={__('Live Data Hub', 'b-chart')} initialOpen={true}>
          <ToggleControl
            label={__('Live Data Hub', 'b-chart')}
            checked={liveDataHub}
            disabled={isSavingLiveDataHub}
            onChange={toggleLiveDataHub}
            __nextHasNoMarginBottom
          />

          {liveDataHub && (
            <SelectControl
              label={__('Sync every', 'b-chart')}
              help={
                'woocommerce' === liveSource
                  ? __('How long report values are reused before the store is read again. The editor always reads the latest.', 'b-chart')
                  : __('How long sheet values are reused before the sheet is read again. The editor always reads the latest.', 'b-chart')
              }
              value={liveInterval}
              disabled={isSavingInterval}
              options={LIVE_INTERVALS}
              onChange={changeLiveInterval}
              __next40pxDefaultSize
              __nextHasNoMarginBottom
            />
          )}

          {liveDataHub && <p style={{ margin: '12px 0 0', fontSize: '12px', color: '#646970' }}>{liveStatus}</p>}

          {liveDataHub && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
              <button type="button" disabled={isClearingCache} onClick={() => clearLiveCache?.({})} style={liveButtonStyle}>
                {isClearingCache ? __('Refreshing…', 'b-chart') : __('Refresh now', 'b-chart')}
              </button>

              {/* Opens in a new tab on purpose — leaving the editor would drop unsaved block changes. */}
              <a href={liveDataSetupUrl} target="_blank" rel="noopener noreferrer" style={liveButtonStyle}>
                {__('Setup page', 'b-chart')}
                <span aria-hidden="true">&#8599;</span>
              </a>
            </div>
          )}
        </PanelBody>
      )}

      <PanelBody className="bPlPanelBody" title={__('Chart Type', 'b-chart')} initialOpen={true}>
        <SelectControl
          className="help"
          value={themeStyle}
          options={themeOptions}
          onChange={(val) => updateStyle(val, attributes, setAttributes, allStyles)}
          __next40pxDefaultSize
          __nextHasNoMarginBottom
        />
        <Notice status="warning">
          {__(
            'If you change a style/text and save it, then switch to another style, and then switch back to that style, you may temporarily revert to the default style/text state. However, these saved changes are not lost and will be restored when the page is reloaded.',
            'b-chart'
          )}
        </Notice>
      </PanelBody>

      {themeStyle === 'themeOne' && <BarChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}

      {themeStyle === 'themeOne' && options?.chartType === 'grouped' && <GroupChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}

      {themeStyle === 'themeOne' && options?.chartType === 'stacked' && <StackChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      
      {themeStyle === 'themeTwo' && <PieChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeThree' && (
        <>
          {options?.lineChartType === 'multi' ? (
            <MultGeneral
              {...{
                attributes,
                setAttributes,
                activeIndex,
                device,
              }}
            />
          ) : (
            <SimpleGeneral
              {...{
                attributes,
                setAttributes,
                activeIndex,
                device,
                isLiveData,
              }}
            />
          )}
        </>
      )}
      {themeStyle === 'themeFour' && <ScatterGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeFive' && <RadarChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeSix' && <GaugeGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeSeven' && <FunnelChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeEight' && <HeatmapGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
      {themeStyle === 'themeNine' && <CandlestickChartGeneral {...{ attributes, setAttributes, activeIndex, device, isLiveData }} />}
    </>
  );
};

export default General;
