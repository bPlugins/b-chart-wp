import { useState, useEffect, useRef } from 'react';
import { __ } from '@wordpress/i18n';

import useWPAjax from '../../../../bpl-tools/hooks/useWPAjax';

const ACCENT = 'var(--wp-admin-theme-color, #3858e9)';

const SOURCES = [
  { key: 'google-sheets', label: __('Google Sheets', 'b-chart') },
  { key: 'woocommerce', label: __('WooCommerce', 'b-chart') },
];

const WOO_RANGES = [
  { label: __('Last 7 days', 'b-chart'), value: '7' },
  { label: __('Last 30 days', 'b-chart'), value: '30' },
  { label: __('Last 90 days', 'b-chart'), value: '90' },
  { label: __('Last 12 months', 'b-chart'), value: '365' },
];

const TABS = [
  { key: 'private', label: __('Private', 'b-chart') },
  { key: 'public', label: __('Public', 'b-chart') },
];

// Sections inside the Documentation dialog, one per data source.
const DOC_SECTIONS = [
  { key: 'google-sheets', label: __('Google Sheets', 'b-chart') },
  { key: 'woocommerce', label: __('WooCommerce', 'b-chart') },
];

// The header row each chart type expects from its sheet tab. Kept here rather
// than in prose because it has to match the importer exactly.
const SHEET_HEADERS = [
  { chart: __('Bar Chart', 'b-chart'), header: 'label,value,color' },
  { chart: __('Pie Chart', 'b-chart'), header: 'label,value,color' },
  { chart: __('Line Chart', 'b-chart'), header: 'label,value,color' },
  { chart: __('Funnel Chart', 'b-chart'), header: 'label,value,color' },
  { chart: __('Heatmap Chart', 'b-chart'), header: 'label,group,value' },
  { chart: __('Gauge Chart', 'b-chart'), header: 'label,min,max,color' },
  { chart: __('Scatter Chart', 'b-chart'), header: 'name,color,x,y,size,label,singleColor' },
  { chart: __('Radar Chart', 'b-chart'), header: 'name,color,axiosData,value' },
  { chart: __('Candlestick Chart', 'b-chart'), header: 'd,o,h,l,c' },
];

const DOCS = {
  'google-sheets': {
    intro: __('A sheet tab whose title matches a chart type feeds every chart of that type on your site.', 'b-chart'),
    demo: {
      url: 'https://docs.google.com/spreadsheets/d/1GTYk3Ue_-WjCNYf_XWJ3ZoHqsgVdYAo1q71pHgF_CcM/edit?usp=sharing',
      label: __('Open the demo sheet', 'b-chart'),
      note: __('Lay your own sheet out exactly like this one: one tab per chart type, named after it, with that chart’s header in the first row. The quickest start is File → Make a copy, then replace the values with your own.', 'b-chart'),
    },
    groups: [
      {
        title: __('Setup — a shared sheet (simplest)', 'b-chart'),
        steps: [
          __('In Google Sheets, open your sheet and press Share. Under General access choose “Anyone with the link”, with the Viewer role.', 'b-chart'),
          __('Open the tab you want to read, then copy the address bar. Copying it while that tab is open keeps its #gid, which is how the tab is identified.', 'b-chart'),
          __('On this page pick Google Sheets, open the Public tab, paste the link (or just the sheet ID) and press Save.', 'b-chart'),
        ],
      },
      {
        title: __('Setup — a private sheet', 'b-chart'),
        steps: [
          __('In Google Cloud Console create or pick a project, then enable the Google Sheets API for it.', 'b-chart'),
          __('Create a service account. Open its Keys tab, add a new key of type JSON, and the key file downloads.', 'b-chart'),
          __('Open that file and copy the client_email value. Share your sheet with that address, as Viewer — without this the sheet stays invisible to the plugin.', 'b-chart'),
          __('On this page open the Private tab, paste the sheet link and the whole JSON file, then press Save.', 'b-chart'),
        ],
      },
      {
        title: __('How it works', 'b-chart'),
        steps: [
          __('Name a tab exactly after a chart type — “Bar Chart”, “Pie Chart”, “Line Chart”, “Scatter Chart”, “Radar Chart”, “Gauge Chart”, “Funnel Chart”, “Heatmap Chart” or “Candlestick Chart”. Any other tab name is ignored.', 'b-chart'),
          __('The first row of that tab must be the header the chart expects, in that exact order. The list is below.', 'b-chart'),
          __('Every chart of that type then shows the tab’s values — in the editor and on the published page alike.', 'b-chart'),
          __('If there is no matching tab, or its header does not match, that chart simply keeps its own data. Nothing breaks.', 'b-chart'),
          __('Values are read on the server and cached, so a visitor’s page load never calls Google. Change how often with “Sync every” in the block sidebar, or press “Refresh now” to re-read at once.', 'b-chart'),
          __('While a chart is fed from a sheet, its data fields in the block sidebar are greyed out — editing them there would have no effect. Titles, colours and sizing stay editable.', 'b-chart'),
          __('Switching the Live Data Hub off restores each block’s own data immediately. The sheet never overwrites what the block has saved.', 'b-chart'),
        ],
      },
    ],
    headers: true,
  },
  woocommerce: {
    intro: __('Reports read your store’s orders directly. There are no keys or connections to set up.', 'b-chart'),
    groups: [
      {
        title: __('Setup', 'b-chart'),
        steps: [
          __('Install and activate WooCommerce. Until you do, the WooCommerce card here explains what is missing instead of offering settings.', 'b-chart'),
          __('Pick a date range. Every report reads that same window.', 'b-chart'),
          __('For each chart type choose the report that should feed it, or “Do not use” to leave that chart on its own data.', 'b-chart'),
          __('The Gauge chart also needs a revenue target. Left at 0 the gauge keeps its own data, because a dial scaled to its own reading would never move.', 'b-chart'),
          __('Press Save. The badge at the top then reads Connected, or “No orders found” if the window holds none.', 'b-chart'),
        ],
      },
      {
        title: __('How it works', 'b-chart'),
        steps: [
          __('Charts of a type show their report everywhere they appear — in the editor and on the published page.', 'b-chart'),
          __('Revenue reports count only Processing and Completed orders. Cancelled, on-hold and failed orders are left out, since that money has not arrived. “Orders by status” and the order funnel read every status instead.', 'b-chart'),
          __('Bucket size follows your date range: up to 31 days is read a day at a time, up to 120 days a week at a time, and anything longer a month at a time.', 'b-chart'),
          __('A quiet day, week or month appears as zero rather than disappearing, so a line cannot jump over it and imply sales that never happened.', 'b-chart'),
          __('Reports that rank things are capped for readability: the top 10 products, the top 10 categories with the rest summed into “Others”, the top 20 products for Scatter, and the top 5 categories for Radar.', 'b-chart'),
          __('Orders are read in batches, so a store with a hundred orders and one with a hundred thousand cost the same memory.', 'b-chart'),
          __('Results are cached. Use “Sync every” in the block sidebar to change how often the store is re-read, or “Refresh now” to re-read at once.', 'b-chart'),
          __('While a chart is fed from the store, its data fields in the block sidebar are greyed out. Switching the Live Data Hub off restores each block’s own data immediately.', 'b-chart'),
        ],
      },
    ],
    headers: false,
  },
};

const STEPS = {
  public: [
    __('In Google Sheets: Share → General access → "Anyone with the link" (Viewer).', 'b-chart'),
    __('Copy the link. Open the tab you want first — the link then carries its #gid and that tab is read.', 'b-chart'),
    __('Paste the link (or just the sheet ID) below and press Save.', 'b-chart'),
  ],
  private: [
    __('In Google Cloud Console: create or pick a project, then enable the Google Sheets API.', 'b-chart'),
    __('Create a service account, open its Keys tab, and add a new JSON key — the file downloads.', 'b-chart'),
    __('Share the sheet with the client_email from that file, as Viewer.', 'b-chart'),
    __('Paste the sheet link and the whole JSON below, then press Save.', 'b-chart')
  ],
  woocommerce: [
    __('Pick how far back to look. Every report uses that same window.', 'b-chart'),
    __('Choose which report feeds each chart type, or “Do not use” to leave a chart on its own data.', 'b-chart'),
    __('Press Save. Charts of that type then show store data wherever they appear.', 'b-chart'),
  ],
};

const stepsStyle = {
  margin: '0 0 20px',
  padding: '14px 16px 14px 34px',
  border: '1px solid #dcdcde',
  borderRadius: '4px',
  background: '#f6f7f7',
  fontSize: '12px',
  lineHeight: 1.7,
  color: '#3c434a',
};

const fieldStyle = {
  width: '100%',
  maxWidth: '560px',
  padding: '8px 10px',
  border: '1px solid #dcdcde',
  borderRadius: '3px',
  fontSize: '13px',
};

const labelStyle = { display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600 };

const hintStyle = { margin: '6px 0 0', fontSize: '12px', color: '#646970' };


// Three outcomes, not two. "empty" means the source answered and had nothing to
// give, which is a different thing from not reaching it at all.
const BADGE = {
  connected: { label: __('Connected', 'b-chart'), fg: '#116329', bg: '#eaf7ee', border: '#a8d5b5', dot: '#1a7f37' },
  empty: { label: __('No data found', 'b-chart'), fg: '#50575e', bg: '#f0f0f1', border: '#c3c4c7', dot: '#8c8f94' },
  disconnected: { label: __('Disconnected', 'b-chart'), fg: '#8a1f11', bg: '#fcf0f1', border: '#f0c2c0', dot: '#c9372c' },
  checking: { label: __('Checking…', 'b-chart'), fg: '#6d5100', bg: '#fdf6e3', border: '#e6d08a', dot: '#bf8700' },
};

// The same "nothing came back" state reads differently per source.
const emptyLabel = (source) => ('woocommerce' === source ? __('No orders found', 'b-chart') : __('No data found', 'b-chart'));

const badgeStyle = (state) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '4px 12px',
  border: `1px solid ${BADGE[state].border}`,
  borderRadius: '999px',
  background: BADGE[state].bg,
  color: BADGE[state].fg,
  fontSize: '12px',
  fontWeight: 600,
  lineHeight: 1.6,
  whiteSpace: 'nowrap',
});

const dotStyle = { width: '8px', height: '8px', borderRadius: '50%' };

const warningBoxStyle = {
  display: 'flex',
  gap: '12px',
  maxWidth: '560px',
  padding: '16px 18px',
  border: '1px solid #e6d08a',
  borderLeft: '4px solid #bf8700',
  borderRadius: '4px',
  background: '#fdf6e3',
  color: '#3c434a',
};

const buttonStyle = (primary) => ({
  padding: '8px 16px',
  border: `1px solid ${ACCENT}`,
  borderRadius: '3px',
  background: primary ? ACCENT : 'transparent',
  color: primary ? '#fff' : ACCENT,
  fontSize: '13px',
  fontWeight: 500,
  cursor: 'pointer',
});

/**
 * Resources
 *
 * The Live Data Hub. The toggle is stored in the `bpbcb_settings` option
 * under `live_data_hub`; the Google Sheets connection details live in the same
 * option and are read back on mount, so they survive a reload and can be edited.
 *
 * Fetching runs server side (see includes/class-bpbcb-live-data.php); the page
 * only reports the outcome through the status badge and the notice line.
 */
const Resources = ({ liveDataHub, liveDataHubNonce }) => {
  const [enabled, setEnabled] = useState(liveDataHub);
  const savedEnabled = useRef(liveDataHub);
  const [source, setSource] = useState('');
  const [activeTab, setActiveTab] = useState(TABS[0].key);

  const [publicSheet, setPublicSheet] = useState('');
  const [privateSheet, setPrivateSheet] = useState('');
  const [credentials, setCredentials] = useState('');
  const [hasCredentials, setHasCredentials] = useState(false);
  const [notice, setNotice] = useState(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [docsTab, setDocsTab] = useState(DOC_SECTIONS[0].key);
  // 'connected' | 'empty' | 'disconnected', from the last read.
  const [connected, setConnected] = useState('disconnected');

  // WooCommerce source. `wooChoices` and `themeLabels` come from the server, so the
  // report list stays in one place instead of being repeated here.
  const [wooActive, setWooActive] = useState(false);
  const [wooDays, setWooDays] = useState('30');
  const [wooTarget, setWooTarget] = useState('0');
  const [wooReports, setWooReports] = useState({});
  const [wooChoices, setWooChoices] = useState({});
  const [themeLabels, setThemeLabels] = useState({});
  // Nothing is fetched until the saved state has arrived, so the first fetch
  // uses the stored selection rather than the empty defaults.
  const [ready, setReady] = useState(false);

  const { data, saveData, isLoading, error } = useWPAjax('bpbcb_save_live_data_hub', { nonce: liveDataHubNonce }, false);

  // Saved selection and connection details, loaded once on mount.
  const { data: sourceData } = useWPAjax('bpbcb_get_live_data_source', { nonce: liveDataHubNonce }, true);
  const { data: savedSource, saveData: saveSource, isLoading: isSavingSource, error: saveSourceError } = useWPAjax('bpbcb_save_live_data_source', { nonce: liveDataHubNonce }, false);
  const { saveData: saveSelection } = useWPAjax('bpbcb_save_live_data_selection', { nonce: liveDataHubNonce }, false);
  const { data: savedWoo, saveData: saveWoo, isLoading: isSavingWoo, error: saveWooError } = useWPAjax('bpbcb_save_live_data_woo', { nonce: liveDataHubNonce }, false);
  const { data: fetched, saveData: fetchRows, isLoading: isFetching, error: fetchError } = useWPAjax('bpbcb_fetch_live_data', { nonce: liveDataHubNonce }, false);

  const applySourceState = (state) => {
    setPublicSheet(state.publicSheet || '');
    setPrivateSheet(state.privateSheet || '');
    setHasCredentials(!!state.hasCredentials);
    setWooActive(!!state.wooActive);
    setWooDays(String(state.wooDays || 30));
    setWooTarget(String(state.wooTarget || 0));
    setWooReports(state.wooReports || {});
    setWooChoices(state.wooChoices || {});
    setThemeLabels(state.themeLabels || {});
  };

  useEffect(() => {
    if (sourceData) {
      applySourceState(sourceData);
      setSource(sourceData.source || '');
      setActiveTab(sourceData.mode || TABS[0].key);
      setReady(true);
    }
  }, [sourceData]);

  // Whatever is selected fetches itself. Deliberately keyed on the selection only:
  // typing in a field must not fire a request on every keystroke.
  useEffect(() => {
    if (!ready || !enabled || !source) {
      return;
    }

    if ('woocommerce' === source) {
      if (!wooActive) {
        setConnected('disconnected'); // WooCommerce itself is missing
        return;
      }

      setNotice(null);
      fetchRows({ mode: 'woocommerce' });
      return;
    }

    if ('google-sheets' !== source) {
      return;
    }

    // Nothing configured for this tab yet, so stay quiet instead of greeting a
    // first-time user with an error.
    const configured = 'public' === activeTab ? !!publicSheet : !!privateSheet && (!!credentials || hasCredentials);

    if (!configured) {
      setConnected('disconnected'); // nothing to connect to yet
      return;
    }

    setNotice(null);
    fetchRows({
      mode: activeTab,
      sheet: 'public' === activeTab ? publicSheet : privateSheet,
      credentials: 'private' === activeTab ? credentials : '',
    });
  }, [ready, enabled, source, activeTab]);

  useEffect(() => {
    if (savedSource) {
      applySourceState(savedSource);
      setCredentials(''); // stored now; no reason to keep the key in the field
      setNotice({ type: 'success', text: savedSource.message });

      // Pull the data straight away with what was just stored, so saving is the
      // only action needed — empty values make the server read the saved ones.
      fetchRows({ mode: activeTab, sheet: '', credentials: '' });
    }
  }, [savedSource]);

  useEffect(() => {
    if (fetched) {
      // A reply for a source or tab the user has since moved away from would
      // paint the wrong badge, so only the answer for what is shown now counts.
      const expectedMode = 'woocommerce' === source ? 'woocommerce' : activeTab;

      if (fetched.mode && fetched.mode !== expectedMode) {
        return;
      }

      // Reached the source. Rows means connected; none means it answered but had
      // nothing — a different state from failing to reach it.
      setConnected(fetched.rowCount > 0 ? 'connected' : 'empty');

      // Reached it, nothing there. Neutral, not an error — the server explains why.
      if (fetched.empty) {
        setNotice({ type: 'muted', text: fetched.message });
        return;
      }

      setNotice({
        type: 'success',
        text: (fetched.truncated
          ? __('Fetched the first %d rows from %s tab(s)', 'b-chart')
          : __('Fetched %d rows from %s tab(s)', 'b-chart')
        )
          .replace('%d', fetched.rowCount)
          .replace('%s', fetched.tabCount),
      });
    }
  }, [fetched]);

  useEffect(() => {
    if (savedWoo) {
      applySourceState(savedWoo);
      setNotice({ type: 'success', text: savedWoo.message });

      // Read the store straight away so the badge reflects what was just saved.
      fetchRows({ mode: 'woocommerce' });
    }
  }, [savedWoo]);

  useEffect(() => {
    const failure = saveSourceError || saveWooError || fetchError;

    if (failure) {
      // wp.ajax rejects with whatever wp_send_json_error() was given, so for these
      // endpoints that is the message string itself, not an object.
      const text = 'string' === typeof failure ? failure : failure?.message || __('Request failed.', 'b-chart');

      if (fetchError) {
        setConnected('disconnected'); // could not reach the source
      }

      setNotice({ type: 'error', text });
    }
  }, [saveSourceError, saveWooError, fetchError]);

  useEffect(() => {
    if (data) {
      savedEnabled.current = data.enabled;
      setEnabled(data.enabled);
    }
  }, [data]);

  // The request failed, so the stored value never changed — put the switch back
  // to the last value the server confirmed (not the one the page loaded with).
  useEffect(() => {
    if (error) {
      setEnabled(savedEnabled.current);
    }
  }, [error]);

  // Escape closes the dialog, which people expect of anything modal.
  useEffect(() => {
    if (!docsOpen) {
      return;
    }

    const onKeyDown = (event) => {
      if ('Escape' === event.key) {
        setDocsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docsOpen]);

  const handleToggle = () => {
    const newValue = !enabled;

    setEnabled(newValue); // optimistic, reconciled by the effects above
    saveData({ enabled: String(newValue) });
  };

  // Clicking the selected source again clears it, which hides the tabs.
  const handleSelectSource = (key) => {
    const next = source === key ? '' : key;

    setSource(next);
    setNotice(null);
    saveSelection({ source: next, mode: activeTab });
  };

  const handleSelectTab = (key) => {
    setActiveTab(key);
    setNotice(null);
    saveSelection({ source, mode: key });
  };

  // The report chosen for a chart type, or that type's default when untouched.
  const wooReportFor = (theme) => wooReports[theme] ?? Object.keys(wooChoices[theme] || {})[0] ?? 'none';

  const handleWooReport = (theme, report) => setWooReports((prev) => ({ ...prev, [theme]: report }));

  const handleSaveWoo = () => {
    setNotice(null);

    // Send every chart type, not just the touched ones, so a default the user
    // never changed is written down rather than left to drift later.
    const reports = {};

    Object.keys(wooChoices).forEach((theme) => {
      reports[theme] = wooReportFor(theme);
    });

    saveWoo({ days: wooDays, target: wooTarget, reports });
  };

  const handleSave = (mode) => {
    setNotice(null);
    saveSource({
      mode,
      sheet: 'public' === mode ? publicSheet : privateSheet,
      // Sent only for the private tab, and only when the box has something in it,
      // so saving the sheet alone never clears a stored key.
      credentials: 'private' === mode ? credentials : '',
    });
  };

  const busy = isSavingSource || isFetching;

  const connectionState = isFetching ? 'checking' : connected;

  const renderSteps = (mode) => (
    <ol style={stepsStyle}>
      {STEPS[mode].map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );

  const renderActions = (mode) => (
    <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
      <button type="button" style={buttonStyle(true)} disabled={busy} onClick={() => handleSave(mode)}>
        {isSavingSource ? __('Saving…', 'b-chart') : __('Save', 'b-chart')}
      </button>

      {isFetching && <span style={{ alignSelf: 'center', fontSize: '12px', color: '#646970' }}>{__('Fetching…', 'b-chart')}</span>}
    </div>
  );

  return (
    <div className="bpbcbLiveDataHub bPlDashboardCard">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <label className="toggleControl">
          <input type="checkbox" checked={enabled} onChange={handleToggle} disabled={isLoading} />

          <span className="toggleSlider" />
        </label>

        <span className="toggleLabel">{__('Live Data Hub', 'b-chart')}</span>

        {/* Grouped so the badge keeps its place on the right once the button
            sits beside it. */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
          <button type="button" style={buttonStyle(false)} onClick={() => setDocsOpen(true)}>
            {__('Setup Guidelines', 'b-chart')}
          </button>

          {enabled && (
            <span style={badgeStyle(connectionState)}>
              <span style={{ ...dotStyle, background: BADGE[connectionState].dot }} aria-hidden="true" />
              {'empty' === connectionState ? emptyLabel(source) : BADGE[connectionState].label}
            </span>
          )}
        </div>
      </div>

      {docsOpen && (
        // Clicking the backdrop closes it, so the panel stops the click from
        // reaching the backdrop and shutting itself.
        <div
          role="presentation"
          onClick={() => setDocsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(0, 0, 0, 0.5)',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bpbcbDocsTitle"
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '80vh',
              borderRadius: '6px',
              background: '#fff',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px', borderBottom: '1px solid #dcdcde' }}>
              <h2 id="bpbcbDocsTitle" style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
                {__('Documentation', 'b-chart')}
              </h2>

              <button
                type="button"
                aria-label={__('Close', 'b-chart')}
                onClick={() => setDocsOpen(false)}
                style={{
                  marginLeft: 'auto',
                  width: '28px',
                  height: '28px',
                  border: 'none',
                  borderRadius: '3px',
                  background: 'transparent',
                  color: '#50575e',
                  fontSize: '20px',
                  lineHeight: 1,
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', fontSize: '13px', lineHeight: 1.7, color: '#3c434a' }}>
              {/* One button per source, styled the way the source cards on the
                  page are, so the selected one is obvious. */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
                {DOC_SECTIONS.map(({ key, label }) => {
                  const isSelected = docsTab === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setDocsTab(key)}
                      style={{
                        padding: '8px 16px',
                        border: `1px solid ${isSelected ? ACCENT : '#dcdcde'}`,
                        borderRadius: '4px',
                        background: isSelected ? 'rgba(56, 88, 233, 0.06)' : '#fff',
                        color: isSelected ? ACCENT : 'inherit',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <p style={{ margin: '0 0 18px', color: '#50575e' }}>{DOCS[docsTab].intro}</p>

              {/* Shown before the steps: seeing a finished sheet makes the rest
                  of the instructions read much faster. */}
              {DOCS[docsTab].demo && (
                <div
                  style={{
                    marginBottom: '22px',
                    padding: '14px 16px',
                    border: '1px solid #dcdcde',
                    borderLeft: `4px solid ${ACCENT}`,
                    borderRadius: '4px',
                    background: '#f6f7f7',
                  }}
                >
                  <a
                    href={DOCS[docsTab].demo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: ACCENT,
                      fontSize: '13px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    {DOCS[docsTab].demo.label}
                    <span aria-hidden="true">&#8599;</span>
                  </a>

                  <p style={{ margin: '8px 0 0', fontSize: '12px', lineHeight: 1.7, color: '#3c434a' }}>{DOCS[docsTab].demo.note}</p>
                </div>
              )}

              {DOCS[docsTab].groups.map(({ title, steps }) => (
                <div key={title} style={{ marginBottom: '22px' }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 600 }}>{title}</h3>

                  <ol style={{ margin: 0, paddingLeft: '22px', lineHeight: 1.75 }}>
                    {steps.map((step) => (
                      <li key={step} style={{ marginBottom: '6px' }}>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}

              {DOCS[docsTab].headers && (
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 600 }}>{__('First row of each tab', 'b-chart')}</h3>

                  <div style={{ border: '1px solid #dcdcde', borderRadius: '4px', overflow: 'hidden' }}>
                    {SHEET_HEADERS.map(({ chart, header }, index) => (
                      <div
                        key={chart + header}
                        style={{
                          display: 'flex',
                          gap: '12px',
                          padding: '8px 12px',
                          background: index % 2 ? '#fff' : '#f6f7f7',
                          fontSize: '12px',
                        }}
                      >
                        <span style={{ flex: '0 0 150px', fontWeight: 500 }}>{chart}</span>
                        <code style={{ background: 'none', padding: 0, fontSize: '12px', wordBreak: 'break-word' }}>{header}</code>
                      </div>
                    ))}
                  </div>

                  <p style={{ ...hintStyle, marginTop: '10px' }}>
                    {__('Names and order must match exactly. Colours may be hex, rgb() or a CSS colour name.', 'b-chart')}
                  </p>
                </div>
              )}
            </div>

            <div style={{ padding: '14px 20px', borderTop: '1px solid #dcdcde', textAlign: 'right' }}>
              <button type="button" style={buttonStyle(true)} onClick={() => setDocsOpen(false)}>
                {__('Close', 'b-chart')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Switched off, this page would otherwise be a lone toggle with no clue
          what it is for. */}
      {!enabled && (
        <div
          // style={{
          //   marginTop: '20px',
          //   maxWidth: '620px',
          //   padding: '16px 18px',
          //   border: '1px solid #dcdcde',
          //   borderRadius: '4px',
          //   background: '#f6f7f7',
          //   fontSize: '13px',
          //   lineHeight: 1.7,
          //   color: '#3c434a',
          // }}
        >
          {/* <p style={{ margin: '0 0 10px', fontWeight: 600 }}>{__('Live Data Hub is off', 'b-chart')}</p>

          <p style={{ margin: '0 0 10px' }}>
            {__('Turn it on and your charts pull numbers straight from a Google Sheet or your WooCommerce orders, instead of you typing them into every block.', 'b-chart')}
          </p>

          <p style={{ margin: 0 }}>
            {__('Whatever you have already put in a block stays there, so you can switch back any time. Setup Guidelines above shows you how.', 'b-chart')}
          </p> */}
          <small>{__(`Pull chart data directly from Google Sheets or WooCommerce orders instead of entering it manually.`, 'b-chart')}</small>

        </div>
      )}

      {enabled && (
        <div style={{ marginTop: '24px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 600 }}>{__('Data source', 'b-chart')}</h3>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {/* Every card is offered. Picking one whose requirement is unmet
                explains what is missing, which is more use than hiding it. */}
            {SOURCES.map(({ key, label }) => {
              const isSelected = source === key;

              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectSource(key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 16px',
                    border: `1px solid ${isSelected ? ACCENT : '#dcdcde'}`,
                    borderRadius: '4px',
                    background: isSelected ? 'rgba(56, 88, 233, 0.06)' : '#fff',
                    color: isSelected ? ACCENT : 'inherit',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                  {isSelected && <span aria-hidden="true">&#10003;</span>}
                </button>
              );
            })}
          </div>

          {'google-sheets' === source && (
            <div style={{ marginTop: '20px' }}>
              <div
                role="tablist"
                aria-label={__('Google Sheets connection type', 'b-chart')}
                style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #dcdcde' }}
              >
                {TABS.map(({ key, label }) => {
                  const isActive = activeTab === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      id={`bpbcbLiveDataTab-${key}`}
                      aria-selected={isActive}
                      aria-controls={`bpbcbLiveDataPanel-${key}`}
                      onClick={() => handleSelectTab(key)}
                      style={{
                        padding: '10px 18px',
                        border: 'none',
                        borderBottom: `2px solid ${isActive ? ACCENT : 'transparent'}`,
                        marginBottom: '-1px',
                        background: 'none',
                        color: isActive ? ACCENT : 'inherit',
                        fontSize: '13px',
                        fontWeight: isActive ? 600 : 500,
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div
                role="tabpanel"
                id="bpbcbLiveDataPanel-private"
                aria-labelledby="bpbcbLiveDataTab-private"
                hidden={'private' !== activeTab}
                style={{ padding: '20px 0' }}
              >
                {renderSteps('private')}

                <label style={labelStyle} htmlFor="bpbcbPrivateSheet">
                  {__('Sheet link or ID', 'b-chart')}
                </label>

                <input
                  id="bpbcbPrivateSheet"
                  type="text"
                  style={fieldStyle}
                  value={privateSheet}
                  onChange={(e) => setPrivateSheet(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/…"
                />

                <label style={{ ...labelStyle, marginTop: '16px' }} htmlFor="bpbcbCredentials">
                  {__('Service account credentials (JSON)', 'b-chart')}
                </label>

                <textarea
                  id="bpbcbCredentials"
                  rows={6}
                  style={{ ...fieldStyle, fontFamily: 'monospace', resize: 'vertical' }}
                  value={credentials}
                  onChange={(e) => setCredentials(e.target.value)}
                  placeholder={hasCredentials ? __('Credentials saved. Paste a new key here to replace them.', 'b-chart') : '{ "type": "service_account", … }'}
                />

                <p style={hintStyle}>
                  {hasCredentials
                    ? __('Credentials are stored. They are never sent back to this page — leave the box empty to keep them.', 'b-chart')
                    : __('Share the sheet with the service account email, then paste its JSON key here.', 'b-chart')}
                </p>

                {renderActions('private')}
              </div>

              <div
                role="tabpanel"
                id="bpbcbLiveDataPanel-public"
                aria-labelledby="bpbcbLiveDataTab-public"
                hidden={'public' !== activeTab}
                style={{ padding: '20px 0' }}
              >
                {renderSteps('public')}

                <label style={labelStyle} htmlFor="bpbcbPublicSheet">
                  {__('Sheet link or ID', 'b-chart')}
                </label>

                <input
                  id="bpbcbPublicSheet"
                  type="text"
                  style={fieldStyle}
                  value={publicSheet}
                  onChange={(e) => setPublicSheet(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/…"
                />

                <p style={hintStyle}>{__('The sheet must be shared as "Anyone with the link". A link to a specific tab reads that tab.', 'b-chart')}</p>

                {renderActions('public')}
              </div>
            </div>
          )}

          {/* Waits for `ready` so an active store never flashes this warning while
              the saved state is still loading. */}
          {'woocommerce' === source && ready && !wooActive && (
            <div style={{ padding: '20px 0' }}>
              <div style={warningBoxStyle}>
                <span aria-hidden="true" style={{ fontSize: '18px', lineHeight: 1.3 }}>
                  &#9888;
                </span>

                <div>
                  <p style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: 600 }}>{__('WooCommerce is not active', 'b-chart')}</p>

                  <p style={{ margin: '0 0 12px', fontSize: '13px', lineHeight: 1.6 }}>
                    {__('This source reads your store’s orders, so WooCommerce has to be installed and activated first. Once it is, come back here and the report settings will appear.', 'b-chart')}
                  </p>

                  {/* Relative on purpose: it resolves against /wp-admin/ wherever
                      the admin lives, so a custom admin path still works. */}
                  <a
                    href="plugin-install.php?s=woocommerce&tab=search&type=term"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      border: `1px solid ${ACCENT}`,
                      borderRadius: '3px',
                      color: ACCENT,
                      fontSize: '12px',
                      fontWeight: 500,
                      textDecoration: 'none',
                    }}
                  >
                    {__('Install WooCommerce', 'b-chart')}
                    <span aria-hidden="true">&#8594;</span>
                  </a>

                  <a
                    href="plugins.php"
                    style={{ marginLeft: '14px', fontSize: '12px', color: '#646970' }}
                  >
                    {__('Already installed? Activate it', 'b-chart')}
                  </a>
                </div>
              </div>
            </div>
          )}

          {'woocommerce' === source && wooActive && (
            <div style={{ padding: '20px 0' }}>
              {renderSteps('woocommerce')}

              <label style={labelStyle} htmlFor="bpbcbWooRange">
                {__('Date range', 'b-chart')}
              </label>

              <select id="bpbcbWooRange" style={{ ...fieldStyle, maxWidth: '260px' }} value={wooDays} onChange={(e) => setWooDays(e.target.value)}>
                {WOO_RANGES.map(({ label, value }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <p style={{ ...labelStyle, marginTop: '20px' }}>{__('Which report feeds each chart type', 'b-chart')}</p>

              <div style={{ display: 'grid', gap: '10px', maxWidth: '560px' }}>
                {Object.keys(wooChoices).map((theme) => (
                  <div key={theme} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ flex: '0 0 150px', fontSize: '13px' }}>{themeLabels[theme] || theme}</span>

                    <select
                      aria-label={themeLabels[theme] || theme}
                      style={{ ...fieldStyle, maxWidth: 'none', flex: 1 }}
                      value={wooReportFor(theme)}
                      onChange={(e) => handleWooReport(theme, e.target.value)}
                    >
                      {Object.entries(wooChoices[theme] || {}).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                      <option value="none">{__('Do not use — keep this chart’s own data', 'b-chart')}</option>
                    </select>
                  </div>
                ))}
              </div>

              <label style={{ ...labelStyle, marginTop: '20px' }} htmlFor="bpbcbWooTarget">
                {__('Revenue target for the Gauge chart', 'b-chart')}
              </label>

              <input
                id="bpbcbWooTarget"
                type="number"
                min="0"
                step="any"
                style={{ ...fieldStyle, maxWidth: '260px' }}
                value={wooTarget}
                onChange={(e) => setWooTarget(e.target.value)}
                placeholder="0"
              />

              <p style={hintStyle}>
                {__('The gauge needs a target to measure against. Leave it at 0 and the Gauge chart keeps its own data — a dial scaled to its own reading would sit in the same place forever.', 'b-chart')}
              </p>

              <p style={{ ...hintStyle, marginTop: '16px' }}>
                {__('Charts read the store directly, so no keys are needed. Results are cached — use “Sync every” in the block sidebar to change how often the store is re-read.', 'b-chart')}
              </p>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="button" style={buttonStyle(true)} disabled={isSavingWoo || isFetching} onClick={handleSaveWoo}>
                  {isSavingWoo ? __('Saving…', 'b-chart') : __('Save', 'b-chart')}
                </button>

                {isFetching && <span style={{ alignSelf: 'center', fontSize: '12px', color: '#646970' }}>{__('Checking…', 'b-chart')}</span>}
              </div>
            </div>
          )}

          {notice && (
            <p
              style={{
                margin: '4px 0 0',
                padding: '10px 14px',
                borderRadius: '4px',
                background: 'error' === notice.type ? '#fcf0f1' : 'muted' === notice.type ? '#f0f0f1' : '#f0fdf4',
                color: 'error' === notice.type ? '#8a1f11' : 'muted' === notice.type ? '#50575e' : '#166534',
                fontSize: '13px',
              }}
            >
              {notice.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default Resources;
