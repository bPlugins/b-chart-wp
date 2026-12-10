=== bChart ===
Contributors: bplugins, shihabshamim, abuhayat
Tags: chart, graph, chart js, data visualization, block
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 2.1.1
Donate link: https://www.buymeacoffee.com/abuhayat
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Create and display a Data Chart on your site within a few clicks. Easily visualize your data!


== Description ==

Create and display a Data Chart on your site within a few clicks. Easily visualize your data! bChart is a powerful and flexible chart plugin for WordPress that transforms your data into beautiful, interactive visualizations.

**[Live Demo](https://bblockswp.com/demo/bar-chat-all-demo/) | [Support](https://bplugins.com/support/)**

= Key Features – Free Version =
* **9+ Chart Types:** Create **Bar, Pie, Line, Scatter, Radar, Gauge, Heatmap, Candlestick, Funnel, Stacked,** and **Grouped Bar** charts.
* **Custom Dimensions:** Easily set the chart width and height for perfect layout integration.

* **Visual Customization:**
    - **Pointer Styles:** Choose from 10+ pointer styles (Circle, Cross, Star, Triangle, and more).
    - **Pointer Size:** Customize pointer size and hover radius for better interactivity.
    - **Grid Controls:** Set custom grid line colors and label colors to match your site's theme.
    - **Chart Controls:** Separate pie segments, show or hide axes, line curve type and tension, Radar polygon fill and Heatmap cell animation.

* **Advanced Data Management:**
    - **CSV & JSON Import:** Effortlessly import large datasets directly from CSV or JSON files.
    - **Export Capability:** Export your charts as high-resolution **PNG images** or download data in **CSV/JSON** formats.
    - **Manual Data:** Enter and edit data directly in the block editor.
    - **Typography:** Fonts, font weights and responsive font sizes for titles, labels and legends.

* **Live Data Hub (New in 2.0.0):**
    - **Google Sheets:** Feed charts from a public sheet link or a private sheet (service account) — each chart reads the tab named after its chart type.
    - **WooCommerce:** Turn your store's orders into charts — top products, sales by category, revenue over time, order funnel, revenue vs target and more.
    - **Auto Sync:** Choose how often live values refresh (1 minute to 24 hours), or refresh them on demand.
    - **Resources Page:** Connect and test a data source from the dashboard, with a step-by-step guide and a demo sheet.
    - **Safe by Design:** Off by default. A chart keeps its own data, and gets it back the moment the hub is turned off.

* **Legend Styling:** Customize legend text colors and typography.
* **Shortcode Support:** Use charts anywhere in your site using the easy-to-use shortcode generator.
* **Responsive Design:** All charts are fully responsive and work perfectly on all devices.

= Pro Version =
* **Pie Modes:** Donut and Semi-circle pie charts.
* **Legend & Grid Toggles:** Show or hide the legend and grid lines on every chart.
* **Fill Area:** Filled area under line charts.
* **Download Button:** A show/hide download button on charts in the front end.
* **Animation Controls:** Chart animation speed and easing.
* **Customization:** Currency symbols and formatting, color scales for Heatmaps and an Advanced Data Editor.
* **Priority Support:** Direct access to our technical support team.


= How To Use? =

* Install and activate the **bChart** plugin.
* Open a post or page in the Gutenberg editor.
* Click the **+** icon and search for **bChart**.
* Add the **bChart Block** and configure your chart settings directly inside the editor.

OR

* Go to **Chart > Add New** in the WordPress admin menu.
* Configure the chart according to your preference.
* Copy the generated shortcode from the chart edit screen and paste it into a Shortcode block in a post or page.
* Enjoy creating beautiful interactive charts!


= ⭐ Checkout our other WordPress Plugins =

🔥 **[Html5 Audio Player](https://audioplayerwp.com/)** – Best audio player plugin for WordPress.

🔥 **[Html5 Video Player](https://wpvideoplayer.com/)** – Best video player plugin for WordPress.

🔥 **[PDF Poster](http://pdfposter.com/)** – A fully-featured PDF Viewer Plugin for WordPress.

🔥 **[StreamCast](https://wordpress.org/plugins/streamcast)** – A fully-featured Radio Player Plugin for WordPress.

🔥 **[3D Viewer](https://3d-viewer.bplugins.com/)** – Display interactive 3D models on the web.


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

= Google Fonts (off by default; only after an administrator turns it on) =

The default chart font (Manrope) and the admin dashboard fonts (Lato and Roboto) are bundled with the plugin and never load from Google. The block's Typography controls also let you pick a Google font. Fonts are loaded from Google only after an administrator turns on "Load Google Fonts" in Chart > Help And Demo > Settings. Then, when a different Google font is chosen for a chart title or subtitle (with the block's "Load Google Font" on), the browser loads that font's stylesheet from `https://fonts.googleapis.com` and its font files from `https://fonts.gstatic.com`, in the editor and on pages that show that chart. While the setting is off (the default on a new site), nothing is loaded from Google: the chosen font family is still applied and shows if the theme or the visitor's device has it.

Sites updated from an earlier version that already showed a Google font in a chart title or subtitle start with the setting on, so their pages look the same after the update. It can be turned off at any time in the same place.

* Data sent: while the setting is on, the font family and the standard request data of the visitor's browser (IP address, user agent, referring page).
* How to avoid it: leave "Load Google Fonts" off (the default), or keep the default font (Manrope).
* Google Fonts Terms: [https://developers.google.com/fonts/terms](https://developers.google.com/fonts/terms)
* Google Privacy Policy: [https://policies.google.com/privacy](https://policies.google.com/privacy)

= bPlugins demo site (bblockswp.com) =
* **Service URL:** [https://bblockswp.com](https://bblockswp.com)
* **Purpose:** On Chart > Help And Demo > Demos, each demo card is a link that opens the live demo page on `https://bblockswp.com/demo/...` in a new browser tab. The dashboard itself never loads the demo site (no frame), so nothing is loaded unless you click a demo card. The dashboard is visible to administrators only.
* **Data Sent:** The standard request data of the administrator's browser (IP address, user agent). The link uses rel="noopener noreferrer", so the site address is not sent as the referrer. No site data is sent.
* **Terms of Service:** [https://bplugins.com/terms-of-service/](https://bplugins.com/terms-of-service/)
* **Privacy Policy:** [https://bplugins.com/privacy-policy/](https://bplugins.com/privacy-policy/)

= Freemius Checkout (checkout.freemius.com) =
* **Endpoint:** https://checkout.freemius.com/
* **Used for:** When you choose to buy a plan from the Pricing or Feature Comparison page, the buy button is a link that opens the Freemius hosted checkout page in a new browser tab. No Freemius script is included in the plugin, and nothing is sent before you click a buy button.
* **Data sent:** The checkout receives what you type into it.
* **Terms of Service:** [https://freemius.com/terms/](https://freemius.com/terms/)
* **Privacy Policy:** [https://freemius.com/privacy/](https://freemius.com/privacy/)

== Source Code ==

The JavaScript and CSS in the `build/` folder are compiled. Their complete, human-readable source code is public:

* **bChart source:** [https://github.com/bPlugins/b-chart-wp](https://github.com/bPlugins/b-chart-wp) (clone with `git clone https://github.com/bPlugins/b-chart-wp.git`). The `src/` folder holds the block (`src/index.js`, `src/view.js` for the front end, and `src/Components/`), the admin dashboard (`src/admin/dashboard.js`) and the shortcode copy script (`src/admin/shortcode/post.js`, built to `build/admin-post.js`).
* **Shared bPlugins library:** [https://github.com/bPlugins/bpl-tools](https://github.com/bPlugins/bpl-tools). The block and dashboard import it from a `bpl-tools` folder placed next to the plugin folder. Every file in `build/` is built with bpl-tools 2.0.1 ([https://github.com/bPlugins/bpl-tools/tree/v2.0.1](https://github.com/bPlugins/bpl-tools/tree/v2.0.1)).

To build it yourself:

1. Clone `b-chart-wp`, and clone `bpl-tools` into the same parent folder (so the two folders sit side by side).
2. In the `b-chart-wp` folder, run `npm install`.
3. Run `npm run build` (or `npm run start` while developing). The output is written to `build/`. `webpack.config.js` and the small helpers in `tools/` adjust `bpl-tools` for bChart: they leave out its Google Fonts import and its code editor component, remove its rule that hides admin notices, add the `b-chart` text domain to its strings, and give the Pricing and Feature Comparison pages the bundled product data instead of a request to bPlugins servers.

= Shared library: bpl-tools =

* **Source / GitHub:** https://github.com/bPlugins/bpl-tools
* **License:** GPL-2.0-or-later – https://www.gnu.org/licenses/gpl-2.0.html
* **Purpose:** Shared utility library providing admin dashboard components and common Gutenberg editor controls.
* **External Services:** In bChart the library contacts no service by itself: the Freemius checkout buttons and the bblockswp.com demo cards are plain links that open in a new tab. The Pricing and Feature Comparison pages use plan and price data bundled with the plugin (`src/admin/utils/product-28502.json`), so they make no request to bPlugins servers. Library details: https://github.com/bPlugins/bpl-tools#external-requests--why-they-are-made

= Bundled third-party libraries =

* **Chart.js 4.6.3** (MIT): `b-chart/public/assets/js/chart.min.js`, used by legacy charts made with the `[bchart]` shortcode. Source: [https://github.com/chartjs/Chart.js](https://github.com/chartjs/Chart.js)
* **Manrope** (SIL OFL 1.1): `src/fonts/manrope/`, built to `build/fonts/`, the default chart font. Source: [https://github.com/googlefonts/manrope](https://github.com/googlefonts/manrope)
* **React Router 7.18.7** (MIT): bundled in `build/admin/dashboard.js` for the dashboard pages. Source: [https://github.com/remix-run/react-router](https://github.com/remix-run/react-router)
* **Immer 11.2.14** (MIT): bundled in `build/index.js` and `build/view.js` for immutable chart-data updates. Source: [https://github.com/immerjs/immer](https://github.com/immerjs/immer)
* **@dnd-kit** (core 6.3.1, sortable 10.0.0, utilities 3.2.2, modifiers 9.0.0; MIT): bundled in `build/index.js` from bpl-tools, for drag-and-drop ordering of chart items in the block settings. Source: [https://github.com/clauderic/dnd-kit](https://github.com/clauderic/dnd-kit)
* **Lato** and **Roboto** (SIL OFL 1.1): `src/admin/fonts/`, built to `build/fonts/`, the admin dashboard fonts. Sources: [https://github.com/latofonts/lato-source](https://github.com/latofonts/lato-source), [https://github.com/googlefonts/roboto-classic](https://github.com/googlefonts/roboto-classic)

= Codestar Framework 2.3.1 =

* **Folder:** `vendor/codestar-framework/`
* **Purpose:** The settings box of legacy charts made with the `[bchart]` shortcode (the "B Chart Options" box on the legacy chart edit screen). It loads only on that screen.
* **Source:** Premium edition from [https://codestarframework.com/](https://codestarframework.com/) (free edition: [https://github.com/Codestar/codestar-framework](https://github.com/Codestar/codestar-framework)), modified by bPlugins (build v2.3.1-bpl.2). The unminified source ships in the folder, and `vendor/codestar-framework/CHANGES.md` lists every change from upstream.
* **License:** GPLv2 – [https://github.com/Codestar/codestar-framework/blob/master/LICENSE.md](https://github.com/Codestar/codestar-framework/blob/master/LICENSE.md)
* **Changes in this copy:** Font Awesome 7.3.1 ships locally instead of loading from a CDN; remote web fonts are not loaded; handlers check capability and nonce; output is escaped where it is printed; assets load only on screens with its fields. Map, typography, code editor, icon and link fields, the welcome page and the Customizer, widget, menu, profile, taxonomy, comment and shortcode option classes are left out. Also left out in this plugin, because bChart does not use them: the `accordion`, `background`, `backup`, `border`, `callback`, `checkbox`, `color_group`, `content`, `date`, `datetime`, `fieldset`, `gallery`, `heading`, `image_select`, `link_color`, `media`, `palette`, `radio`, `repeater`, `slider`, `sortable`, `sorter`, `spacing`, `subheading`, `submessage`, `tabbed`, `textarea`, `upload` and `wp_editor` fields.
* **Bundled in it:** flatpickr 4.6.13, Chosen 1.8.7, Chosen Order 1.2.1, ajax-chosen, jQuery Interdependencies (all MIT), jQuery serializeObject 2.5.0 (BSD), Font Awesome Free 7.3.1 (icons CC BY 4.0, fonts SIL OFL 1.1, code MIT).


== Installation ==

1. In WordPress, go to Plugins > Add New, search for "bChart", then install and activate it. Or upload the `b-chart` folder to `/wp-content/plugins/` and activate it on the Plugins screen.
2. In the block editor, add the **bChart** block to any post or page, pick a chart type and enter your data.
3. To reuse a chart, create it under **Chart > Add New** and paste its shortcode, for example `[bpbcb_chart id="123"]`, into any post, page or widget.
4. In a theme template, use `<?php echo do_shortcode( '[bpbcb_chart id="123"]' ); ?>`.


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
9. Line Chart Types: Multi Line/Single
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
22. Funnel Chart Types: Horizontal/Vertical
23. Funnel Chart Settings One
24. Funnel Chart Settings Two
25. Heatmap Chart Preview
26. Heatmap Chart Settings One
27. Heatmap Chart Settings Two
28. Candlestick Chart Types: Candlestick/Hollow
29. Candlestick Chart Types: HLC/OHLC
30. Candlestick Chart Types: Heikin-Ashi/Line
31. Candlestick Chart Types: Area
32. Candlestick Chart Settings One
33. Candlestick Chart Settings Two


== Changelog ==

= 2.1.1 = December 10 2026
* New: "Load Google Fonts" setting (Chart > Help And Demo > Settings). It is off by default, so a Google font chosen in a chart's Typography loads from Google only after an administrator turns it on. Sites that already show a Google font in a chart start with it on, so their charts look the same. The default chart font, Manrope, is bundled and always works.
* Removed: The "Our Plugins" page of the admin dashboard, which could install and activate other plugins.
* Removed: The "Delete data on uninstall" setting. Deleting the plugin now keeps your charts and settings.
* Improved: The Free and Pro feature lists in the readme and the dashboard (Welcome, Pricing, Feature Comparison) name only what each edition includes.
* Improved: Two block settings labels can now be translated.
* Improved: The readme lists every bundled library with its version, including @dnd-kit.
* Updated: React Router 7.18.7 and Immer 11.2.14.
* Fixed: The legacy chart module loads its files by absolute path.
* Tested with WordPress 7.2.

= 2.1.0 = December 07 2026
* Removed: The Black Friday deal page, the promotional banner and the bundled Freemius SDK.
* Improved: Demos in the admin dashboard open on the demo site in a new tab instead of inside the dashboard.
* Improved: Buy buttons open the Freemius hosted checkout in a new tab (no checkout script is bundled anymore).
* Improved: WordPress.org guideline fixes.
* Improved: The settings box of legacy charts uses an updated, trimmed Codestar Framework 2.3.1 (in `vendor/codestar-framework/`). Saved chart settings are unchanged.
* Improved: The Pricing and Feature Comparison pages use plan data bundled with the plugin and no longer contact bPlugins servers.
* Improved: Fewer upgrade notices in the block settings sidebar.
* Improved: Service account credentials for private Google Sheets are sanitized before they are saved.
* Improved: All plugin strings use the b-chart text domain, and admin styles and scripts are enqueued instead of printed inline.
* Updated: Chart.js 4.6.3 for legacy charts.

= 2.0.1 = December 02 2026
* New: Added a Black Friday deal page with live sale prices.

= 2.0.0 = November 21 2026
* New: Live Data Hub — feed charts from Google Sheets (public link or private sheet) or WooCommerce orders.
* New: Resources page in the dashboard to connect and test a data source, with a setup guide and a demo sheet.
* New: Live Data Hub panel in the block sidebar — on/off switch, sync interval, Refresh now and a link to the setup page.
* New: WooCommerce reports for every chart type — top products, sales by category, revenue over time, order funnel, revenue vs target and more.
* Improved: A chart showing live data greys out its data fields with a notice; its own data is kept and comes back when the hub is off.
* Improved: Live values are cached and refreshed on the interval you choose, so pages stay fast.

= 1.0.4 = August 9 2026
* Fixed: Block styles could load from cache after an update — stylesheets now version with the build.
* Fixed: Chart type switcher alignment and style conflict inside the block toolbar.
* Improved: Shortcodes now preview unpublished charts for editors, and the list table flags a shortcode that is not live yet.
* Improved: Clearer shortcode messages for a missing or wrong ID, shown to editors only.

= 1.0.3 = June 13 2026
* Improved the admin dashboard experience and performance.

= 1.0.2 = May 11 2026
* Added 9 new bChart chart styles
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
This version adds 9 new chart styles, an admin dashboard and shortcode support. Please update for the best experience.