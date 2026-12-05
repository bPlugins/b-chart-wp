import { __, sprintf } from '@wordpress/i18n';

const slug = 'b-chart';

export const dashboardInfo = (info) => {
  const { version, adminUrl = '', deleteDataOnUninstall = false, uninstallNonce = '', liveDataHub = false, liveDataHubNonce = '' } = info;
  return {
    slug,
    version,
    displayOurPlugins: true,
    adminUrl,
    deleteDataOnUninstall,
    uninstallNonce,
    liveDataHub,
    liveDataHubNonce,
    name: 'bChart',
    displayName: 'bChart - Interactive Data Visualization',
    description:
      'bChart is a powerful and flexible chart plugin for WordPress that transforms your data into beautiful, interactive visualizations. bChart offers over 9 chart types, responsive design, and deep customization—all within the native Gutenberg block editor.',
    media: {
      logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`,
      banner: `https://ps.w.org/${slug}/assets/banner-772x250.png`,
      thumbnail: `https://bplugins.com/wp-content/themes/b-technologies/assets/images/products/${slug}.png`,
      proThumbnail: `https://bplugins.com/wp-content/themes/b-technologies/assets/images/products/${slug}-pro.png`,
      // video: 'https://www.youtube.com/watch?v=milYZrqLJsE',
      isYoutube: false,
    },
    pages: {
      org: `https://wordpress.org/plugins/${slug}/`,
      // landing: `https://bplugins.com/products/${slug}/`, //Learn More button aer jonno
      // docs: `https://bplugins.com/docs/${slug}/`,
      pricing: `https://bplugins.com/products/${slug}/pricing`, //Buy Now button aer jonno  Learn More aer pase
    },
    freemius: {
      product_id: '28502',
      plan_id: '46960',
      public_key: 'pk_971a02ed883c8692c41cf1e4cb112',
    },
    changelogs: [
      {
        type: 'new',
        version: '2.0.1 - 02 December, 2026',
        list: [
          'New: Added a Black Friday deal page with live sale prices.',
        ],
      },
      {
        type: 'new',
        version: '2.0.0 - 21 November, 2026',
        list: [
          'New: Live Data Hub — feed charts from Google Sheets (public link or private sheet) or WooCommerce orders.',
          'New: Resources page in the dashboard to connect and test a data source, with a setup guide and a demo sheet.',
          'New: Live Data Hub panel in the block sidebar — on/off switch, sync interval, Refresh now and a link to the setup page.',
          'New: WooCommerce reports for every chart type — top products, sales by category, revenue over time, order funnel, revenue vs target and more.',
          'Improved: A chart showing live data locks its data panel with a notice; its own data is kept and comes back when the hub is off.',
          'Improved: Live values are cached and refreshed on the interval you choose, so pages stay fast.'
        ],
      },
      {
        type: 'update',
        version: '1.0.3 - 9 August, 2026',
        list: [
          'Fixed: Block styles could load from cache after an update — stylesheets now version with the build.',
          'Fixed: Chart type switcher alignment and style conflict inside the block toolbar.',
          'Improved: Shortcodes now preview unpublished charts for editors, and the list table flags a shortcode that is not live yet.',
          'Improved: Clearer shortcode messages for a missing or wrong ID, shown to editors only.'
        ],
      },
      {
        type: 'new', 
        version: '1.0.2 - 11 May, 2026',
        list: ['Added nine new chart types: Bar, Pie, Line, Grouped Bar, Funnel, Stacked, Heatmap, Candle Stick, and Radar Chart.', 'Added ShortCode and Admin Dashboard.'],
      },
      {
        type: 'update',
        version: '1.0.1',
        list: ['Added Pie Chart Option, Improved Settings Panel, More organized Options, Added new Screenshots,Fix mirror issues'],
      },
      {
        type: 'new',
        version: '1.0.0',
        list: [' Initial Release'],
      },
    ],
    proFeatures: [
      'Advanced Controls: Segments Separate, Donut & Semi-circle mode.',
      'Professional Styling: Toggle Legend, Grid & Axis for all charts.',
      'Enhanced Visuals: Customize Point Styles, Fill Area and Curve Types.',
      'Download Button: Toggle show/hide for charts in the frontend UI.',
      'Animation Controls: Full control over chart animations and speed.',
      'Advanced Typography: Custom Google Fonts and multi-device sizing.',
      'Customization: Currency Symbols and Advanced Data Editor.',
    ],

    //Dashboard aer Stat now button ta
    startButton: {
      label: 'Start Now',
      url: `wp-admin/post-new.php?post_type=bpbcb_chart`,
    },
  };
};

// Shown on the Settings page as "what will be permanently deleted".
// Keep in sync with uninstall.php — it is the thing that actually runs.
export const uninstallCleanupItems = [
  'All charts (bpbcb_chart posts) with their meta and revisions',
  'Chart view tracking data (bpbcb_chart_views_count post meta)',
  'Plugin settings and options (bpbcb_settings)',
];

// Props consumed by the shared bpl-tools Welcome page. Spread alongside
// dashboardInfo: <Welcome {...props} {...welcomeInfo(adminUrl)} />
export const welcomeInfo = (adminUrl = '') => ({
  // Hero card keyword chips
  keywords: ['Bar', 'Pie', 'Line', 'Radar', 'Funnel', 'Heatmap', 'Candlestick', 'Gauge'],
  keywordsLabel: 'Chart Types',

  // Getting Started tabbed steps
  gettingStarted: {
    tabs: [
      {
        key: 'gutenberg',
        label: 'Gutenberg',
        steps: [
          {
            num: 1,
            title: 'Add the Block',
            body: 'Open the block editor. Click <strong>+</strong> or type <strong>/bChart</strong>.',
            link: { url: `${adminUrl}post-new.php`, label: 'Open Editor' },
          },
          {
            num: 2,
            title: 'Pick a Chart Type',
            body: 'Choose from <strong>Bar</strong>, <strong>Pie</strong>, <strong>Line</strong>, <strong>Radar</strong>, <strong>Funnel</strong>, <strong>Heatmap</strong>, <strong>Candlestick</strong>, or <strong>Gauge</strong>.',
          },
          {
            num: 3,
            title: 'Enter Your Data',
            body: 'Add labels and values in the data editor, or paste an existing dataset.',
          },
          {
            num: 4,
            title: 'Style & Publish',
            body: 'Adjust colors, legend, axes, and typography, then publish.',
          },
        ],
      },
      {
        key: 'shortcode',
        label: 'Shortcode',
        steps: [
          {
            num: 1,
            title: 'Create a Chart',
            body: 'Go to <strong>bChart</strong> in your admin menu and click <strong>Add New</strong>.',
            link: { url: `${adminUrl}post-new.php?post_type=bpbcb_chart`, label: 'Add New Chart' },
          },
          {
            num: 2,
            title: 'Build & Publish',
            body: 'Configure the chart, then publish it so the shortcode becomes available.',
          },
          {
            num: 3,
            title: 'Copy the Shortcode',
            body: 'Go to <strong>bChart -> All Charts</strong> to find and copy your chart shortcode (e.g. <code>[bpbcb_chart id="123"]</code>).',
            link: { url: `${adminUrl}edit.php?post_type=bpbcb_chart`, label: 'All Charts' },
          },
          {
            num: 4,
            title: 'Paste & Display',
            body: 'Paste the shortcode into any post, page, widget, or page builder layout where you want the chart to render.',
          },
        ],
      },
      {
        key: 'elementor',
        label: 'Elementor',
        steps: [
          {
            num: 1,
            title: 'Create a Chart',
            body: 'Go to <strong>bChart -> Add New</strong> to configure and publish a chart, then copy its shortcode.',
            link: { url: `${adminUrl}post-new.php?post_type=bpbcb_chart`, label: 'Add New Chart' },
          },
          {
            num: 2,
            title: 'Edit with Elementor',
            body: 'Open any post or page in the <strong>Elementor</strong> editor.',
          },
          {
            num: 3,
            title: 'Add Shortcode Widget',
            body: 'Search for the <strong>Shortcode</strong> widget in the Elementor elements panel and drag it into your layout.',
          },
          {
            num: 4,
            title: 'Paste Shortcode',
            body: 'Paste your chart shortcode (e.g., <code>[bpbcb_chart id="123"]</code>) into the widget input field and save your changes.',
          },
        ],
      },
      {
        key: 'php',
        label: 'PHP',
        steps: [
          {
            num: 1,
            title: 'Get Chart ID',
            body: 'Go to <strong>bChart -> All Charts</strong> and note the <strong>ID</strong> of the chart you want to embed.',
            link: { url: `${adminUrl}edit.php?post_type=bpbcb_chart`, label: 'All Charts' },
          },
          {
            num: 2,
            title: 'Copy PHP Function',
            body: 'Copy the WordPress <code>do_shortcode</code> function: <pre><code>&lt;?php echo do_shortcode(\'[bpbcb_chart id="YOUR_ID"]\'); ?&gt;</code></pre>',
          },
          {
            num: 3,
            title: 'Insert in Template',
            body: 'Open your theme or template files (e.g., <code>single.php</code>, <code>page.php</code>) in an editor.',
          },
          {
            num: 4,
            title: 'Replace ID & Save',
            body: 'Paste the code into your PHP file and replace <code>YOUR_ID</code> with the actual ID of your chart.',
          },
        ],
      },
    ],
  },
});

export const demoInfo = {
  allInOneLabel: 'See All Demos',
  allInOneLink: 'https://bblockswp.com/demo/bar-chat-all-demo/',
  demos: [
    {
      icon: '',
      title: 'Bar Charts',
      children: [
        {
          title: 'Vertical Bar Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/b-chart/',
        },
        {
          title: 'Horizontal Bar Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/horizontal-bar-chart/',
        },
        {
          title: 'Grouped Bar Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/grouped-bar-chart/',
        },
        {
          title: 'Stacked Bar Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/stacked-bar-chart/',
        },
      ],
    },
    {
      icon: '',
      title: 'Pie Chart',
      type: 'iframe',
      url: 'https://bblockswp.com/demo/pie-chart/',
    },
    {
      icon: '',
      title: 'Line Charts',
      children: [
        {
          title: 'Multiple Line Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/multiple-line-chart/',
        },
        {
          title: 'Single Line Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/single-line-chart/',
        },
      ],
    },
    {
      icon: '',
      title: 'Scatter Chart',
      type: 'iframe',
      url: 'https://bblockswp.com/demo/scatter-chart/',
    },
    {
      icon: '',
      title: 'Radar Chart',
      type: 'iframe',
      url: 'https://bblockswp.com/demo/radar-chart/',
    },
    {
      icon: '',
      title: 'Gauge Chart',
      children: [
        {
          title: 'Full Gauge Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/full-gauge-chart/',
        },
        {
          title: 'Half Circle Gauge Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/half-circle-gauge-chart/',
        },
        {
          title: 'Quarter Circle Gauge Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/quarter-circle-gauge-chart/',
        },
        {
          title: 'Semi Circle Gauge Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/semi-circle-gauge-chart/',
        },
      ],
    },
    {
      icon: '',
      title: 'Funnel Chart',
      children: [
        {
          title: 'Vertical Funnel Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/vertical-funnel-chart/',
        },
        {
          title: 'Horizontal Funnel Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/horizontal-funnel-chart/',
        },
      ],
    },
    {
      icon: '',
      title: 'Heatmap Chart',
      type: 'iframe',
      url: 'https://bblockswp.com/demo/heatmap-chart/',
    },
    {
      icon: '',
      title: 'Candlestick Chart',
      children: [
        {
          title: 'Candlestick Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/candlestick-chart/',
        },
        {
          title: 'Hollow Candlestick Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/hollow-candlestick-chart/',
        },
        {
          title: 'OHLC Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/ohlc-chart/',
        },
        {
          title: 'Heikin-Ashi Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/heikin-ashi-chart/',
        },
        {
          title: 'HLC Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/hlc-chart/',
        },
        {
          title: 'Line Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/line-chart/',
        },
        {
          title: 'Area Chart',
          type: 'iframe',
          url: 'https://bblockswp.com/demo/area-chart/',
        },
      ],
    },
  ],
};

export const pricingInfo = {
  logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`, // Optional
  pluginId: 28502,
  planId: 46960,
  licenses: [1, 3, null],
  button: {
    label: 'Buy Now ➜',
  },
  featured: {
    selected: 3, // choose from licenses item
  },
};

// Sale page (the "Black Friday" submenu). Dates, discount and coupon come from PHP (BPBCB\Admin\Deal).
export const dealPageInfo = (info) => {
  const { version, endTime = 0, discount = 0, upTo = 0, coupon = '', dashboardUrl = '' } = info;
  const { media, freemius } = dashboardInfo({ version });
  const utm = 'utm_source=admin&utm_medium=deal-page&utm_campaign=bfcm2026';

  const endDate = new Date(endTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

  return {
    name: 'bChart',
    version,
    media,
    freemius,
    deal: {
      endTime,
      discount,
      upTo,
      coupon,
      label: __('Black Friday · Cyber Monday', 'b-chart'),
      licenses: [1, 3, null],
      featured: 'unlimited',
      cycles: ['lifetime'],
      hero: {
        description: __('You are on the free version. Upgrade at our lowest price of the year and unlock donut and semi-circle charts, chart animation controls and the advanced data editor.', 'b-chart')
      },
      spotlight: {
        licenses: 1,
        cycle: 'lifetime',
        items: [
          { title: __('Donut & Semi-circle Modes', 'b-chart'), description: __('Turn pie charts into donut or gauge shapes', 'b-chart') },
          { title: __('Separate Segment Control', 'b-chart'), description: __('Pull pie slices apart to highlight a value', 'b-chart') },
          { title: __('Toggle Legend, Grid & Axis', 'b-chart'), description: __('Show or hide each part on every chart', 'b-chart') },
          { title: __('Point Styles, Fill & Curves', 'b-chart'), description: __('Custom points, filled areas and smooth lines', 'b-chart') },
          { title: __('Chart Animation Control', 'b-chart'), description: __('Set animation effects and their speed', 'b-chart') },
          { title: __('Advanced Data Editor', 'b-chart'), description: __('Edit data and currency formats with ease', 'b-chart') }
        ]
      },
      pricingUrl: `https://bplugins.com/products/b-chart/pricing/?${utm}`,
      supportUrl: 'https://bplugins.com/support/',
      dashboardUrl,
      terms: sprintf(
        /* translators: %s: Last day of the sale. */
        __('Sale ends %s. Prices are in USD.', 'b-chart'),
        endDate
      )
    }
  };
};
