=== bChart - Interactive Data Charts ===
Contributors: bplugins, shihabshamim, abuhayat, 
Tags: chart, graph, chart js, data visualization, block
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 2.0.1
Donate link: https://www.buymeacoffee.com/abuhayat
License: GPLv2 or later
License URI: http://www.gnu.org/licenses/gpl-2.0.html

Create and display a Data Chart on your site within a few clicks. Easily visualize your data!


== Description ==

Create and display a Data Chart on your site within a few clicks. Easily visualize your data! bChart is a powerful and flexible chart plugin for WordPress that transforms your data into beautiful, interactive visualizations.

**[bChart Block](https://bplugins.com/products/b-chart/) | [Live Demo](https://bblockswp.com/demo/bar-chat-all-demo/) | [Support](https://bplugins.com/support/)**

== Key Features – Free Version  ==
* **9+ Premium Chart Types:** Access advanced visualizations including **Bar, Pie, Line, Scatter, Rader, Gauge, Heatmap, Candlestick, Funnel, Stacked,** and **Grouped Bar** charts.
* **Custom Dimensions:** Easily set the chart width and height for perfect layout integration.

* **Visual Customization:**
    - **Pointer Styles:** Choose from 10+ pointer styles (Circle, Cross, Star, Triangle, and more).
    - **Pointer Size:** Customize pointer size and hover radius for better interactivity.
    - **Grid Controls:** Set custom grid line colors and label colors to match your site's theme.

* **Advanced Data Management:**
    - **CSV & JSON Import:** Effortlessly import large datasets directly from CSV or JSON files.
    - **Export Capability:** Export your charts as high-resolution **PNG images** or download data in **CSV/JSON** formats.
   - **Manual data:**Manual data entry and editing directly from the Gutenberg editor.
    - **Advanced Typography:** Full control over Google Fonts, font weights, and responsive font sizes for titles, labels, and legends.
    - **Custom Currency Support:** Add any currency symbol ($, €, £, etc.) and format data for global financial reporting.
    - **Specialized Scales:** Custom color scales and diverging palettes for Heatmaps and multi-series charts.

* **Live Data Hub (New in 2.0.0):**
    - **Google Sheets:** Feed charts from a public sheet link or a private sheet (service account) — each chart reads the tab named after its chart type.
    - **WooCommerce:** Turn your store's orders into charts — top products, sales by category, revenue over time, order funnel, revenue vs target and more.
    - **Auto Sync:** Choose how often live values refresh (1 minute to 24 hours), or refresh them on demand.
    - **Resources Page:** Connect and test a data source from the dashboard, with a step-by-step guide and a demo sheet.
    - **Safe by Design:** Off by default. A chart keeps its own data, and gets it back the moment the hub is turned off.

* **Legend Options:** Control legend position (Top, Left, Bottom, Right) and customize label colors.
* **Shortcode Support:** Use charts anywhere in your site using the easy-to-use shortcode generator.
* **Responsive Design:** All charts are fully responsive and work perfectly on all devices.
* **Priority Support:** Get direct access to our technical support team for fast troubleshooting and feature requests.

== Pro Version – Unlock Premium  ==
* **Advanced Controls:**  Segments Separate, Donut & Semi-circle mode.
* **Professional Styling:** Toggle Legend, Grid & Axis for all charts.
* **Enhanced Visuals:** Customize Point Styles, Fill Area, and Curve Types.
* **Download Button:** Toggle show/hide for charts in the frontend UI.
* **Animation Controls:** Full control over chart animations and speed.
* **Advanced Typography:** Custom Google Fonts and multi-device sizing.
* **Customization:** Currency Symbols and Advanced Data Editor.


= How To Use? =

* Install and activate the **bChart Block** plugin.
* Open a post or page in the Gutenberg editor.
* Click the **+** icon and search for **bChart**.
* Add the **bChart Block** and configure your chart settings directly inside the editor.

OR

* Go to -> bChart from Dashboard menu -> Add New Chart.
* Configure the Chart according to your preference
* Copy the Generated shortcode from the chart edit screen and paste in shortcode block in the edit screen of a post or page.
*  Enjoy creating beautiful interactive charts!!!!


= ⭐ Checkout our other WordPress Plugins =

🔥 **[Html5 Audio Player](https://audioplayerwp.com/)** – Best audio player plugin for WordPress.

🔥 **[Html5 Video Player](https://wpvideoplayer.com/)** – Best video player plugin for WordPress.

🔥 **[PDF Poster](http://pdfposter.com/)** – A fully-featured PDF Viewer Plugin for WordPress.

🔥 **[StreamCast](https://wordpress.org/plugins/streamcast)** – A fully-featured Radio Player Plugin for WordPress.

🔥 **[3D Viewer](https://3d-viewer.bplugins.com/)** – Display interactive 3D models on the webs.


== External services ==

This plugin connects to the external services listed below. Every request is described with when it happens, what is sent and what comes back.

= Google Sheets (Live Data Hub) =

The Live Data Hub can fill charts with values from a Google Sheet. It is **off by default**. Nothing is sent to Google until an administrator turns the hub on, picks Google Sheets as the source on the Resources page (Chart > Help And Demo > Resources) and saves a sheet link.

All Google requests are made by your web server, not by your visitors' browsers. They happen:

* when an administrator connects or tests a sheet on the Resources page;
* when someone edits a post that contains a chart in the block editor (to preview the live values);
* when a page with a chart is viewed and the cached values have expired. Values are cached for the sync interval chosen on the Resources page (1 minute to 24 hours, 5 minutes by default), and "Refresh now" clears the cache.

**Public sheets** (shared with "anyone with the link"; no authentication):

* `https://docs.google.com/spreadsheets/d/{sheet ID}/export?format=csv`: reads the sheet when you test the connection.
* `https://docs.google.com/spreadsheets/d/{sheet ID}/export?format=xlsx`: reads the workbook to list its tab names.
* `https://docs.google.com/spreadsheets/d/{sheet ID}/gviz/tq?tqx=out:csv&sheet={tab name}`: reads the values of the tab named after a chart type (for example "Bar Chart").
* Data sent: the spreadsheet ID and tab name in the URL, plus the standard request data any web request carries (your server's IP address and user agent). No personal data and no WordPress data is sent.

**Private sheets** (service account; authentication required):

* `https://oauth2.googleapis.com/token`: requests a read-only access token (scope `spreadsheets.readonly`). The plugin sends a token request signed with the service account's private key; it contains the service account e-mail, the scope and a timestamp. The private key itself is never sent. The token is kept for up to an hour.
* `https://sheets.googleapis.com/v4/spreadsheets/{sheet ID}`: reads the tab names (sheet titles and IDs only).
* `https://sheets.googleapis.com/v4/spreadsheets/{sheet ID}/values/...`: reads the cell values (rows 1 to 500, columns A to Z) of the tab that feeds a chart.
* Data sent: the spreadsheet ID, the tab name and the access token. The service account JSON you paste is stored in your WordPress database (`bpbcb_settings` option) and is only used to sign the token request.

**Data received:** tab names and cell values. They are cached in your WordPress database (transients) and shown in your charts. A chart's own saved data is never changed, and it comes back as soon as the hub is turned off.

* Google Terms of Service: [https://policies.google.com/terms](https://policies.google.com/terms)
* Google APIs Terms of Service: [https://developers.google.com/terms](https://developers.google.com/terms)
* Google Privacy Policy: [https://policies.google.com/privacy](https://policies.google.com/privacy)

The WooCommerce source of the Live Data Hub reads orders from your own database and sends nothing to any outside service.

= Google Fonts =

Chart titles, labels and values can use Google Fonts (the default chart styles use the Manrope font). When a page shows such a chart, the visitor's browser loads the font stylesheet from `https://fonts.googleapis.com` and the font files from `https://fonts.gstatic.com`. The plugin's admin dashboard also loads its interface font from Google Fonts.

* Data sent: the font family and the standard request data of the visitor's browser (IP address, user agent, referring page).
* Google Fonts Terms: [https://developers.google.com/fonts/terms](https://developers.google.com/fonts/terms)
* Google Privacy Policy: [https://policies.google.com/privacy](https://policies.google.com/privacy)

= bPlugins API and images =

* **Service URL:** [https://api.bplugins.com](https://api.bplugins.com)
* **Purpose:** The plugin's admin dashboard fetches product comparison data and pricing information to display relevant upgrade options and feature details. The dashboard also shows product images from `https://bplugins.com`, and the chart type switcher in the block editor shows preview images from `https://templates.bplugins.com`.
* **Data Sent:** Only the plugin slug is transmitted; no personal or site data is collected. Loading an image sends the standard request data of the browser (IP address, user agent).
* **Terms of Service:** [https://bplugins.com/terms-of-service/](https://bplugins.com/terms-of-service/)
* **Privacy Policy:** [https://bplugins.com/privacy-policy/](https://bplugins.com/privacy-policy/)

= Freemius (wp.freemius.com) =
* **Endpoint:** https://wp.freemius.com/
* **Used for:** Processing plugin opt-in consent form submissions. When you choose to buy a plan from the Pricing or Black Friday page, the Freemius checkout (`https://checkout.freemius.com`) opens in a window on that page.
* **Data sent:** Only after explicit user opt-in — user name, email, site URL, WP/PHP version, plugin version. The checkout receives what you type into it.
* **Terms of Service:** [https://freemius.com/terms/](https://freemius.com/terms/)
* **Privacy Policy:** [https://freemius.com/privacy/](https://freemius.com/privacy/)

= WordPress.org Plugins API =

* **Service URL:** [https://api.wordpress.org/plugins/info/1.2/](https://api.wordpress.org/plugins/info/1.2/)
* **Purpose:** The admin dashboard queries the official WordPress.org Plugins API to retrieve and display a curated list of other plugins by the same author ("Our Plugins" section).
* **Data Sent:** Plugin slugs and author name; no personal or site data is collected.
* **Terms of Service:** [https://wordpress.com/tos/](https://wordpress.com/tos/)
* **Privacy Policy:** [https://wordpress.org/about/privacy/](https://wordpress.org/about/privacy/)

= Third-Party Libraries / bpl tools =

* **Source / GitHub:** https://github.com/bPlugins/bpl-tools
* **License:** GPL-2.0-or-later – https://www.gnu.org/licenses/gpl-2.0.html
* **Purpose:** Shared utility library providing admin dashboard components and common Gutenberg editor controls.
* **External Services:** The library may connect to bPlugins, WordPress.org, and Freemius services for product data and checkout functionality. See full details: https://github.com/bPlugins/bpl-tools#external-requests--why-they-are-made

== Source Code ==

The JavaScript and CSS in the `build/` folder are compiled. Their complete, human-readable source code is public:

* **bChart source:** [https://github.com/bPlugins/b-chart-wp](https://github.com/bPlugins/b-chart-wp) (clone with `git clone https://github.com/bPlugins/b-chart-wp.git`). The `src/` folder holds the block (`src/index.js`, `src/view.js` for the front end, and `src/Components/`), the admin dashboard (`src/admin/dashboard.js`) and the shortcode copy script (`src/admin/shortcode/post.js`, built to `build/admin-post.js`).
* **Shared bPlugins library:** [https://github.com/bPlugins/bpl-tools](https://github.com/bPlugins/bpl-tools). The block and dashboard import it from a `bpl-tools` folder placed next to the plugin folder.

To build it yourself:

1. Clone `b-chart-wp`, and clone `bpl-tools` into the same parent folder (so the two folders sit side by side).
2. In the `b-chart-wp` folder, run `npm install`.
3. Run `npm run build` (or `npm run start` while developing). The output is written to `build/`.

= Bundled third-party libraries =

* **Chart.js 4.6.2** (MIT): `b-chart/public/assets/js/chart.min.js`, used by legacy charts made with the `[bchart]` shortcode. Source: [https://github.com/chartjs/Chart.js](https://github.com/chartjs/Chart.js)
* **Codestar Framework** (GPL-2.0-or-later): `b-chart/inc/codestar/`, the settings box of legacy charts. Source: [https://github.com/Codestar/codestar-framework](https://github.com/Codestar/codestar-framework)
* **Font Awesome Free 5.15.1** (icons CC BY 4.0, fonts SIL OFL 1.1, code MIT): `b-chart/inc/codestar/assets/vendor/fontawesome/`. Source: [https://github.com/FortAwesome/Font-Awesome](https://github.com/FortAwesome/Font-Awesome)
* **CodeMirror 5.58.2** (MIT): `b-chart/inc/codestar/assets/vendor/codemirror/`. Source: [https://github.com/codemirror/codemirror5](https://github.com/codemirror/codemirror5)
* **Leaflet 1.7.1** (BSD-2-Clause): `b-chart/inc/codestar/assets/vendor/leaflet/`. Source: [https://github.com/Leaflet/Leaflet](https://github.com/Leaflet/Leaflet)
* **Web Font Loader 1.6.28** (Apache-2.0): `b-chart/inc/codestar/assets/vendor/webfontloader/`. Source: [https://github.com/typekit/webfontloader](https://github.com/typekit/webfontloader)


== Installation ==

This section describes how to install the plugin and get it working.

e.g.

1. Upload `plugin-directory` to the `/wp-content/plugins/` directory
2. Activate the plugin through the 'Plugins' menu in WordPress
3. Use shortcode in page, post or in widgets.
4. If you want player in your theme php, Place `<?php echo do_shortcode('YOUR_SHORTCODE'); ?>` in your templates


== Frequently Asked Questions ==

= Is bChart free to use? =
Yes, bChart offers a powerful free version with essential chart types. We also have a Pro version with advanced styles and features.

= Does it work with the Gutenberg block editor? =
Absolutely! bChart is built specifically for the Gutenberg editor, allowing you to create and customize charts visually.

= Are the charts responsive? =
Yes, all charts generated by bChart are fully responsive and will adapt to any screen size, including mobile and tablets.

= How do I add a chart to my page? =
You can simply search for the "bChart" block in the Gutenberg editor or use the generated shortcode in any post or page.

== Screenshots ==

1. Bar Chart Preview
2. Bar Chart Settings One
3. Bar Chart Settings Two
4. Bar Chart Settings Three
5. Bar Chart Settings Four
6. Pie Chart Preview
7. Pie Chart Settings One
8. Pie Chart Settings Two
9. Line Chart Types: MultLine/Single
10. Line Chart Settings One
11. Line Chart Settings Two
12. Line Chart Settings Three
13. Scatter Chart Preview
14. Scatter Chart Settings One
15. Scatter Chart Settings Two
16. Radar Chart Preview
17. Radar Chart Settings One
18. Radar Chart Settings Two
19. Gauge Chart Types
20. Gauge Chart Settings One
21. Gauge Chart Settings Two
22. Funnel Chart Types: Horizantal/ Vertical
23. Funnel Chart Settings One
24. Funnel Chart Settings Two
25. Heatmap Chart Preview
26. Heatmap Chart Settings One
27. Heatmap Chart Settings Two
28. Candlestick Chart Types: Candlestick/Hollow
29. Candlestick Chart Types: HLC/OHLC
30. Candlestick Chart Types: Heikin-Aswhi/Line
31. Candlestick Chart Types: Area
32. Candlestick Chart Settings One
33. Candlestick Chart Settings Two


== Changelog ==

= 2.0.1 = December 02 2026
* New: Added a Black Friday deal page with live sale prices.

= 2.0.0 = November 21 2026
* New: Live Data Hub — feed charts from Google Sheets (public link or private sheet) or WooCommerce orders.
* New: Resources page in the dashboard to connect and test a data source, with a setup guide and a demo sheet.
* New: Live Data Hub panel in the block sidebar — on/off switch, sync interval, Refresh now and a link to the setup page.
* New: WooCommerce reports for every chart type — top products, sales by category, revenue over time, order funnel, revenue vs target and more.
* Improved: A chart showing live data locks its data panel with a notice; its own data is kept and comes back when the hub is off.
* Improved: Live values are cached and refreshed on the interval you choose, so pages stay fast.

= 1.0.3 = August 9 2026
* Fixed: Block styles could load from cache after an update — stylesheets now version with the build.
* Fixed: Chart type switcher alignment and style conflict inside the block toolbar.
* Improved: Shortcodes now preview unpublished charts for editors, and the list table flags a shortcode that is not live yet.
* Improved: Clearer shortcode messages for a missing or wrong ID, shown to editors only.

= 1.0.3 = June 13 2026
* Improved the admin dashboard experience and performance.

= 1.0.2 = May 11 2026
* Added New 9 Premium bChart Styles
* Added ShortCode
* Added Admin Dashboard

= 1.0.1 =
* Added Pie Chart Option
* Improved Settings Panel
* More organized Options
* Added new Screenshots
* Fix mirror issues

= 1.0.0 =
* Initial Release

== Upgrade Notice ==

= 2.0.0 = November 21 2026
Adds the Live Data Hub: feed charts from Google Sheets or WooCommerce. It is off by default, so your existing charts stay exactly as they are.

= 1.0.4 = August 9 2026
* Fixed: Block styles could load from cache after an update.
* Fixed: Chart type switcher alignment and style conflict inside the block toolbar.

= 1.0.3 = June 13 2026
* Improved the admin dashboard experience and performance.

= 1.0.2 = May 11 2026
This version includes new premium styles, admin dashboard improvements, and shortcode support. Please update for the best experience.