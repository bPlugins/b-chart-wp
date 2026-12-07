/**
 * bChart UI baseline capture (read-only).
 *
 * usage:
 *   node capture.cjs <outDir> [sections] [--cookies=path]
 *     sections: comma list of front,interact,editor,admin (default: all)
 *     --pages=176,205 : frontend only these fixture pages, merged into an existing baseline.json
 *     cookies : JSON [{name,value}] auth cookies for an admin (default: $BCHART_COOKIES or ./cookies.json).
 *               Needed for editor/admin only. Frontend is captured logged out.
 *
 * Writes <outDir>/baseline.json and <outDir>/shots/*.png.
 * It never clicks Save/Publish/Update and never toggles settings. The editor
 * section opens post-new.php (creates ONE auto-draft per run, plus one more for
 * the bpbcb_chart CPT screen); their IDs are printed and stored in
 * baseline.json -> meta.autoDrafts so you can delete them with wp-cli.
 */
const PW = process.env.PLAYWRIGHT_PATH || 'D:/Local/close-plugins/app/public/wp-content/plugins/animated-text-block/node_modules/playwright';
const { chromium } = require(PW);
const fs = require('fs');
const path = require('path');

const B = process.env.BCHART_SITE || 'http://close-plugins.local';
const args = process.argv.slice(2);
const OUT = path.resolve(args.find((a) => !a.startsWith('--')) || 'capture-out');
const SECTIONS = (args.filter((a) => !a.startsWith('--'))[1] || 'front,interact,editor,admin').split(',');
const CK = (args.find((a) => a.startsWith('--cookies=')) || '').slice(10) || process.env.BCHART_COOKIES || path.resolve('cookies.json');
const ONLY = ((args.find((a) => a.startsWith('--pages=')) || '').slice(8)).split(',').filter(Boolean);
const SHOTS = path.join(OUT, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const FIXTURES = {
	176: 'B01 bar column vertical', 177: 'B02 bar column horizontal', 178: 'B03 bar grouped', 179: 'B04 bar stacked',
	180: 'B05 pie', 181: 'B06 pie donut (pro value)', 182: 'B07 line multi', 183: 'B08 line simple', 184: 'B09 scatter',
	185: 'B10 scatter bubble (pro value)', 186: 'B11 radar', 187: 'B12 gauge full', 188: 'B13 gauge half', 189: 'B14 gauge quarter',
	190: 'B15 gauge semicircular', 191: 'B16 funnel vertical', 192: 'B17 funnel horizontal', 193: 'B18 heatmap',
	194: 'B19 candle candlestick', 195: 'B20 candle hollow', 196: 'B21 candle ohlc', 197: 'B22 candle heikinashi', 198: 'B23 candle hlc',
	199: 'B24 candle line', 200: 'B25 candle area', 201: 'B26 gauge currency text', 202: 'B27 gauge currency svg',
	203: 'B28 candle currency text', 204: 'B29 candle currency svg', 205: 'B30 bar download on (pro value)', 206: 'B31 default insert (no preset)',
	207: 'B32 gauge currency entity', 208: 'B33 candle currency entity', 211: 'shortcode page', 213: 'legacy L1 line',
	215: 'legacy L2 bar legend left no title', 217: 'legacy L3 pie', 219: 'legacy L4 line loop Linear', 221: 'legacy L5 line loop easeInQuad',
	223: 'legacy L6 bar star points no pstyle', 241: 'three plugins',
};
const RESPONSIVE = [176, 178, 180, 182, 187, 193, 194, 213];
const VIEWPORTS = { desktop: { width: 1440, height: 1000 }, tablet: { width: 768, height: 1024 }, mobile: { width: 375, height: 812 } };

/* ---------------- in-page summariser (runs in the browser) ---------------- */
const SUMMARISE = `(() => {
	const PROPS = ['display','position','width','height','marginTop','marginBottom','marginLeft','paddingTop','paddingLeft','color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','textAlign','borderTopWidth','borderTopStyle','borderTopColor','borderRadius','overflowX','boxShadow','justifyContent','alignItems','flexDirection','gap','fill','stroke','opacity','visibility','cursor'];
	const KEY = ['display','position','color','backgroundColor','fontFamily','fontSize','fontWeight','textAlign','borderTopWidth','borderTopColor','borderRadius','fill','stroke','opacity'];
	const R = (n) => Math.round(n * 10) / 10;
	const rect = (el) => { const r = el.getBoundingClientRect(); return [R(r.x + scrollX), R(r.y + scrollY), R(r.width), R(r.height)]; };
	const full = (el) => { const c = getComputedStyle(el); const o = { rect: rect(el) }; PROPS.forEach((p) => (o[p] = c[p])); return o; };
	const cls = (el) => (el.getAttribute('class') || '').replace(/\\s+/g, ' ').trim();
	window.__bcSummary = (root) => {
		if (!root) return null;
		const q = (s) => root.querySelector(s);
		const qa = (s) => [...root.querySelectorAll(s)];
		const out = { tag: root.tagName, id: root.id, class: cls(root), rect: rect(root), attrs: {} };
		for (const a of root.attributes) if (!['class','id','style'].includes(a.name)) out.attrs[a.name] = a.value.length > 200 ? '[len ' + a.value.length + ']' : a.value;
		out.text = (root.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 800);
		out.classes = [...new Set(qa('*').flatMap((e) => cls(e).split(' ').filter(Boolean)))].sort();
		out.counts = { elements: qa('*').length, svg: qa('svg').length, canvas: qa('canvas').length, path: qa('path').length, rect: qa('rect').length, circle: qa('circle').length, polygon: qa('polygon').length, line: qa('line').length, text: qa('text').length, h2: qa('h2').length, h3: qa('h3').length, button: qa('button').length, select: qa('select').length, style: qa('style').length };
		out.svgs = qa('svg').filter((s) => !s.closest('button')).slice(0, 6).map((s) => ({ class: cls(s), rect: rect(s), w: s.getAttribute('width'), h: s.getAttribute('height'), viewBox: s.getAttribute('viewBox'), kids: s.querySelectorAll('*').length }));
		out.canvases = qa('canvas').map((c) => ({ class: cls(c), w: c.width, h: c.height, rect: rect(c), attrW: c.getAttribute('width'), attrH: c.getAttribute('height') }));
		out.headings = qa('h1,h2,h3,h4').map((h) => ({ tag: h.tagName, class: cls(h), text: h.innerText.trim().slice(0, 120) }));
		const pick = { root, block: q('.bp-bchart-block'), themeWrapper: q('.bp-bchart-block > *'), h2: q('h2'), h3: q('h3'),
			legend: qa('[class*=legend]')[0], legendItem: qa('[class*=legend-item],[class*=legendItem],[class*=LegendItem]')[0],
			download: q('.chart-download-row'), downloadSelect: q('.chart-download-select'), downloadBtn: q('.chart-download-btn'),
			svg: qa('svg').filter((s) => !s.closest('button'))[0], svgText: q('svg text'), canvas: q('canvas'), tooltip: q('[class*=tool-tip],[class*=tooltip],[class*=tools-tip]'),
			stats: q('[class*=stats]'), legacyParent: q('.bChart_parent_contener') || (root.matches('.bChart_parent_contener') ? root : null), legacyContainer: q('.bChart_container') };
		out.styles = {};
		for (const [k, el] of Object.entries(pick)) if (el) out.styles[k] = { tag: el.tagName, class: cls(el), ...full(el) };
		// compact per-element fingerprint (first 700 elements)
		const parentIdx = new Map(); const els = qa('*').slice(0, 700);
		out.elements = els.map((e, i) => { parentIdx.set(e, i); const c = getComputedStyle(e); return [e.tagName.toLowerCase() + (cls(e) ? '.' + cls(e).split(' ').join('.') : ''), parentIdx.has(e.parentElement) ? parentIdx.get(e.parentElement) : -1, rect(e).map(Math.round).join(','), KEY.map((p) => c[p]).join('|')]; });
		return out;
	};
	window.__bcLegacy = (canvas) => {
		try { const ch = window.Chart && Chart.getChart(canvas); if (!ch) return null; const o = ch.options || {}; const pl = o.plugins || {};
			return { type: ch.config.type, labels: ch.data.labels, datasets: ch.data.datasets.map((d) => ({ label: d.label, data: d.data, bg: d.backgroundColor, border: d.borderColor, tension: d.tension, pointStyle: d.pointStyle, pointRadius: d.pointRadius })),
				legend: { display: pl.legend && pl.legend.display, position: pl.legend && pl.legend.position, color: pl.legend && pl.legend.labels && pl.legend.labels.color, usePointStyle: pl.legend && pl.legend.labels && pl.legend.labels.usePointStyle },
				title: pl.title && { display: pl.title.display, text: pl.title.text, color: pl.title.color, size: pl.title.font && pl.title.font.size },
				subtitle: pl.subtitle && { display: pl.subtitle.display, text: pl.subtitle.text, color: pl.subtitle.color, size: pl.subtitle.font && pl.subtitle.font.size },
				animation: o.animations && Object.keys(o.animations), chartVersion: Chart.version, size: [ch.width, ch.height] };
		} catch (e) { return { error: String(e) }; }
	};
})();`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (u) => (u || '').replace(/([?&])ver=[^&]*/g, '$1ver=*');

async function newCtx(browser, vp, auth) {
	const ctx = await browser.newContext({ viewport: vp });
	if (auth) await ctx.addCookies(JSON.parse(fs.readFileSync(CK, 'utf8')).map((c) => ({ name: c.name, value: c.value, domain: new URL(B).hostname, path: '/' })));
	await ctx.addInitScript(SUMMARISE);
	return ctx;
}
function watch(p) {
	const log = { errors: [], warnings: [], failed: [] };
	p.on('pageerror', (e) => log.errors.push('pageerror: ' + String(e).slice(0, 300)));
	p.on('console', (m) => { if (m.type() === 'error') log.errors.push('console: ' + m.text().slice(0, 300)); else if (m.type() === 'warning') log.warnings.push(m.text().slice(0, 200)); });
	p.on('requestfailed', (r) => log.failed.push(r.url().slice(0, 200) + ' ' + (r.failure() || {}).errorText));
	p.on('response', (r) => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url().slice(0, 200)); });
	return log;
}

/* ---------------- frontend ---------------- */
async function captureFront(browser, data) {
	data.front = ONLY.length && data.front ? data.front : {};
	for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
		const ctx = await newCtx(browser, vp, false);
		const p = await ctx.newPage();
		const ids = (vpName === 'desktop' ? Object.keys(FIXTURES) : RESPONSIVE.map(String)).filter((x) => !ONLY.length || ONLY.includes(x));
		for (const id of ids) {
			const log = watch(p);
			const url = `${B}/?page_id=${id}`;
			// server output before hydration
			let resp = await ctx.request.get(url);
			for (let t = 0; t < 3 && resp.status() >= 500; t++) { await wait(3000); resp = await ctx.request.get(url); }
			const raw = await resp.text();
			const server = [...raw.matchAll(/<div ([^>]*class="[^"]*wp-block-bpbcb-b-chart[^"]*"[^>]*)>/g)].map((m) => {
				const a = m[1]; const g = (n) => ((a.match(new RegExp(n + "=(['\"])(.*?)\\1")) || [])[2] || null);
				const da = g('data-attributes') || '';
				let themeStyle = null; try { themeStyle = JSON.parse(da.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')).themeStyle; } catch (e) { themeStyle = 'unparsed'; }
				return { class: g('class'), id: g('id'), dataAttrLen: da.length, themeStyle };
			});
			const legacyServer = [...raw.matchAll(/<div class="bChart_parent_contener">[\s\S]*?<\/canvas>/g)].map((m) => m[0].replace(/data-bchart='[^']*'/, "data-bchart='…'").replace(/\s+/g, ' ').slice(0, 300));
			let nav = await p.goto(url, { waitUntil: 'load' });
			for (let t = 0; t < 3 && nav && nav.status() >= 500; t++) { await wait(3000); log.errors.length = 0; log.failed.length = 0; nav = await p.goto(url, { waitUntil: 'load' }); }
			await p.waitForTimeout(3500);
			const r = await p.evaluate(() => {
				const blocks = [...document.querySelectorAll('.wp-block-bpbcb-b-chart')].map((el) => window.__bcSummary(el));
				const legacy = [...document.querySelectorAll('.bChart_parent_contener')].map((el) => ({ ...window.__bcSummary(el), chart: window.__bcLegacy(el.querySelector('canvas')) }));
				const assets = { scripts: [...document.scripts].map((s) => s.src || (s.id ? '#' + s.id : '')).filter((s) => /b-chart|bpbc|bpbcb/i.test(s)), styles: [...document.querySelectorAll('link[rel=stylesheet],style[id]')].map((l) => l.href || '#' + l.id).filter((s) => /b-chart|bpbc|bpbcb/i.test(s)) };
				const notice = [...document.querySelectorAll('.entry-content, main')].map((e) => e.innerText).join(' ').match(/Chart not found[^.]*\.|not published[^.]*\.|[^.]*shortcode[^.]*\./gi);
				return { title: document.title, blocks, legacy, assets, notice, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight };
			});
			r.assets.scripts = r.assets.scripts.map(norm); r.assets.styles = r.assets.styles.map(norm);
			const key = `${id}@${vpName}`;
			data.front[key] = { page: Number(id), name: FIXTURES[id], viewport: vpName, server, legacyServer, ...r, console: log };
			// screenshots: each chart element, or full page if none
			const els = await p.$$('.wp-block-bpbcb-b-chart, .bChart_parent_contener');
			const shots = [];
			if (vpName === 'desktop' && els.length) {
				for (let i = 0; i < els.length; i++) { const f = `front-${id}-${vpName}${els.length > 1 ? '-' + i : ''}.png`; await els[i].screenshot({ path: path.join(SHOTS, f) }); shots.push(f); }
			} else {
				const f = `front-${id}-${vpName}-page.png`; await p.screenshot({ path: path.join(SHOTS, f), fullPage: true }); shots.push(f);
			}
			data.front[key].shots = shots;
			p.removeAllListeners('pageerror'); p.removeAllListeners('console'); p.removeAllListeners('requestfailed'); p.removeAllListeners('response');
			process.stdout.write(`front ${key} blocks=${r.blocks.length} legacy=${r.legacy.length} err=${log.errors.length}\n`);
		}
		await ctx.close();
	}
}

/* ---------------- interactions (frontend, logged out) ---------------- */
async function captureInteract(browser, data) {
	data.interact = {};
	const ctx = await newCtx(browser, VIEWPORTS.desktop, false);
	const p = await ctx.newPage();
	const go = async (id) => { await p.goto(`${B}/?page_id=${id}`, { waitUntil: 'load' }); await p.waitForTimeout(3000); };
	const tipState = () => p.evaluate(() => [...document.querySelectorAll('.wp-block-bpbcb-b-chart [class*=tooltip i], .wp-block-bpbcb-b-chart [class*=toolstip i], .wp-block-bpbcb-b-chart [class*=tools-tip i], .wp-block-bpbcb-b-chart foreignObject')].filter((t) => !t.parentElement.closest('[class*=tooltip i], [class*=toolstip i], [class*=tools-tip i]')).map((t) => { const c = getComputedStyle(t); return { class: (t.getAttribute('class') || ''), text: t.textContent.replace(/\s+/g, ' ').trim().slice(0, 150), opacity: c.opacity, visibility: c.visibility, display: c.display }; }));
	const hoverCase = async (id, sel, label) => {
		const log = watch(p);
		await go(id);
		const before = await tipState();
		const textOf = () => p.evaluate(() => { const b = document.querySelector('.wp-block-bpbcb-b-chart'); return { text: b.innerText.replace(/\s+/g, ' ').trim().slice(-200), elements: b.querySelectorAll('*').length }; });
		const blockBefore = await textOf();
		const el = p.locator(sel).first();
		let ok = (await el.count()) > 0;
		if (ok) { await el.hover({ force: true }).catch(() => (ok = false)); await p.waitForTimeout(700); }
		const after = await tipState();
		const blockAfter = await textOf();
		const f = `interact-${id}-${label}.png`;
		const blk = p.locator('.wp-block-bpbcb-b-chart').first();
		await blk.screenshot({ path: path.join(SHOTS, f) }).catch(() => {});
		data.interact[`${id}-${label}`] = { selector: sel, found: ok, before, after, blockBefore, blockAfter, shot: f, errors: log.errors };
		p.removeAllListeners('pageerror'); p.removeAllListeners('console');
	};
	await hoverCase(176, '.wp-block-bpbcb-b-chart svg rect[fill]:not([fill="none"]):not([fill="transparent"])', 'hover-bar');
	await hoverCase(178, '.wp-block-bpbcb-b-chart svg rect[fill]:not([fill="none"]):not([fill="transparent"])', 'hover-grouped');
	await hoverCase(180, '.wp-block-bpbcb-b-chart svg path', 'hover-pie');
	await hoverCase(182, '.wp-block-bpbcb-b-chart svg.lineChartSvg', 'hover-multiline');
	await hoverCase(184, '.wp-block-bpbcb-b-chart svg circle', 'hover-scatter');
	await hoverCase(191, '.wp-block-bpbcb-b-chart svg polygon', 'hover-funnel');
	await hoverCase(193, '.wp-block-bpbcb-b-chart svg rect[fill]:not([fill="none"])', 'hover-heatmap');
	await hoverCase(194, '.wp-block-bpbcb-b-chart canvas', 'hover-candle');

	// radar legend click isolates a series
	{
		await go(186);
		const items = p.locator('.wp-block-bpbcb-b-chart .bcLegendNameText');
		const n = await items.count();
		const snap = () => p.evaluate(() => ({ seriesShapes: [...document.querySelectorAll('.wp-block-bpbcb-b-chart svg path, .wp-block-bpbcb-b-chart svg polygon')].filter((x) => x.getAttribute('stroke') && x.getAttribute('stroke') !== 'none').map((x) => x.getAttribute('stroke') + '@' + getComputedStyle(x).opacity).join(' '), legend: [...document.querySelectorAll('.wp-block-bpbcb-b-chart .bcLegendNameText')].map((x) => x.innerText.trim() + '@' + getComputedStyle(x).opacity) }));
		const before = await snap();
		if (n) { await items.first().click(); await p.waitForTimeout(600); }
		const after = await snap();
		await p.locator('.wp-block-bpbcb-b-chart').first().screenshot({ path: path.join(SHOTS, 'interact-186-legend-click.png') });
		data.interact['186-legend-click'] = { legendItems: n, before, after, shot: 'interact-186-legend-click.png' };
	}
	// legacy Chart.js legend click toggles a dataset; hover tooltip
	{
		await go(213);
		const box = await p.locator('.bChart_parent_contener canvas').first().boundingBox();
		const st = await p.evaluate(() => { const ch = Chart.getChart(document.querySelector('.bChart_parent_contener canvas')); const l = ch.legend.legendItems.map((it, i) => ({ text: it.text, hidden: it.hidden, box: ch.legend.legendHitBoxes[i] })); return { l }; });
		let after = null;
		if (st.l.length && st.l[0].box) {
			const hb = st.l[0].box;
			await p.mouse.click(box.x + hb.left + hb.width / 2, box.y + hb.top + hb.height / 2); await p.waitForTimeout(800);
			after = await p.evaluate(() => { const ch = Chart.getChart(document.querySelector('.bChart_parent_contener canvas')); return ch.data.datasets.map((d, i) => ch.isDatasetVisible(i)); });
		}
		await p.locator('.bChart_parent_contener').first().screenshot({ path: path.join(SHOTS, 'interact-213-legend-click.png') });
		await go(213);
		const pt = await p.evaluate(() => { const ch = Chart.getChart(document.querySelector('.bChart_parent_contener canvas')); const el = ch.getDatasetMeta(0).data[1]; return el ? { x: el.x, y: el.y } : null; });
		if (pt) await p.mouse.move(box.x + pt.x, box.y + pt.y); else await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await p.waitForTimeout(800);
		const tip = await p.evaluate(() => { const ch = Chart.getChart(document.querySelector('.bChart_parent_contener canvas')); return { active: ch.tooltip.getActiveElements().length, title: ch.tooltip.title, body: (ch.tooltip.body || []).map((b) => b.lines.join(' ')) }; });
		await p.locator('.bChart_parent_contener').first().screenshot({ path: path.join(SHOTS, 'interact-213-hover.png') });
		data.interact['213-legacy'] = { legend: st.l.map((x) => x.text), visibleAfterLegendClick: after, hoverTooltip: tip, shots: ['interact-213-legend-click.png', 'interact-213-hover.png'] };
	}
	// download button (pro-value fixture 205)
	{
		await go(205);
		const sel = p.locator('.wp-block-bpbcb-b-chart .chart-download-select').first();
		const res = { present: (await sel.count()) > 0, downloads: {} };
		if (res.present) {
			res.options = await sel.evaluate((s) => [...s.options].map((o) => o.value + '|' + o.textContent.trim()));
			res.btnDisabledInitially = await p.locator('.wp-block-bpbcb-b-chart .chart-download-btn').first().isDisabled();
			for (const v of res.options.map((o) => o.split('|')[0]).filter(Boolean)) {
				await sel.selectOption(v);
				const dl = await Promise.all([p.waitForEvent('download', { timeout: 6000 }).catch(() => null), p.locator('.wp-block-bpbcb-b-chart .chart-download-btn').first().click()]).then((x) => x[0]);
				if (dl) { const fp = await dl.path().catch(() => null); res.downloads[v] = { file: dl.suggestedFilename(), bytes: fp ? fs.statSync(fp).size : null, head: fp && v !== 'png' ? fs.readFileSync(fp, 'utf8').slice(0, 160) : undefined }; } else res.downloads[v] = null;
			}
		}
		data.interact['205-download'] = res;
	}
	await ctx.close();
	console.log('interact done', Object.keys(data.interact).length);
}

/* ---------------- editor ---------------- */
const DUMP_INSPECTOR = `(() => {
	const root = document.querySelector('.block-editor-block-inspector');
	if (!root) return null;
	const labelOf = (el) => {
		if (el.id) { const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) return l.innerText.trim(); }
		const bc = el.closest('.components-base-control, .components-toggle-control, .components-checkbox-control, .components-range-control, .components-unit-control-wrapper, .bPlPanelRow, .components-panel__row');
		if (bc) { const l = bc.querySelector('label, .components-base-control__label, .components-input-control__label'); if (l) return l.innerText.trim(); }
		return el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
	};
	const panels = [...root.querySelectorAll('.components-panel__body')].map((pb) => {
		const title = (pb.querySelector(':scope > .components-panel__body-title') || {}).innerText || '';
		const depth = (() => { let d = 0, e = pb.parentElement; while (e && e !== root) { if (e.classList.contains('components-panel__body')) d++; e = e.parentElement; } return d; })();
		const own = (sel) => [...pb.querySelectorAll(sel)].filter((x) => x.closest('.components-panel__body') === pb);
		const controls = own('input, select, textarea').filter((i) => i.type !== 'hidden').map((i) => {
			const o = { label: labelOf(i), kind: i.tagName === 'SELECT' ? 'select' : (i.type || i.tagName.toLowerCase()) };
			if (i.type === 'checkbox' || i.type === 'radio') o.checked = i.checked; else o.value = (i.value || '').slice(0, 80);
			if (i.tagName === 'SELECT') o.options = [...i.options].map((x) => x.value + '=' + x.textContent.trim());
			if (i.type === 'range' || i.type === 'number') { o.min = i.min; o.max = i.max; o.step = i.step; }
			if (i.disabled) o.disabled = true;
			return o;
		});
		const buttons = own('button').filter((b) => !b.classList.contains('components-panel__body-toggle')).map((b) => (b.innerText.trim() || b.getAttribute('aria-label') || '').slice(0, 60)).filter(Boolean);
		const notices = own('.components-notice, .bPlNotice, [class*=premium], [class*=notice]').map((n) => n.innerText.replace(/\\s+/g, ' ').trim().slice(0, 400)).filter(Boolean);
		const colors = own('.components-color-indicator, .component-color-indicator, [class*=ColorIndicator], [class*=colorIndicator]').map((c) => getComputedStyle(c).backgroundColor + ' ' + (c.style.background || ''));
		const lbls = own('label, .components-base-control__label, .bPlLabel, h3, h4').map((l) => l.innerText.trim()).filter(Boolean);
		return { title: title.trim(), depth, opened: pb.classList.contains('is-opened'), labels: [...new Set(lbls)], controls, buttons: [...new Set(buttons)], notices: [...new Set(notices)], colors };
	});
	const tabs = [...root.querySelectorAll('[role=tab]')].map((t) => t.innerText.trim() + (t.getAttribute('aria-selected') === 'true' ? '*' : ''));
	const advert = root.querySelector('[class*=dvertise], [class*=Advertise]');
	return { tabs, panels, advert: advert ? advert.innerText.replace(/\\s+/g, ' ').trim() : null, text: root.innerText.slice(0, 200) };
})()`;

async function markTop(p) {
	// tag top-level inspector panels with data-bc-top=<index>; returns their titles
	return p.evaluate(() => {
		const root = document.querySelector('.block-editor-block-inspector');
		if (!root) return [];
		const tops = [...root.querySelectorAll('.components-panel__body')].filter((pb) => !pb.parentElement.closest('.components-panel__body'));
		tops.forEach((pb, i) => pb.setAttribute('data-bc-top', i));
		return tops.map((pb) => ({ title: ((pb.querySelector(':scope > .components-panel__body-title') || {}).innerText || '').trim(), opened: pb.classList.contains('is-opened') }));
	});
}
async function openTop(p, i) {
	// panels behave like an accordion (opening one closes the others); never clicks inputs
	const pb = p.locator(`.block-editor-block-inspector [data-bc-top="${i}"]`);
	if (!(await pb.count())) return false;
	if (!(await pb.evaluate((e) => e.classList.contains('is-opened')))) { await pb.locator(':scope > .components-panel__body-title > button').click().catch(() => {}); await p.waitForTimeout(350); }
	return pb.evaluate((e) => e.classList.contains('is-opened'));
}
async function dumpTab(p, key, tab, shots) {
	await clickTab(p, tab);
	const initial = await markTop(p);
	const res = { initialOpen: initial.filter((x) => x.opened).map((x) => x.title), panels: [] };
	const first = await p.evaluate(DUMP_INSPECTOR);
	res.tabs = first.tabs; res.advert = first.advert;
	for (let i = 0; i < initial.length; i++) {
		await markTop(p);
		const opened = await openTop(p, i);
		await openFirstNested(p);
		const d = await p.evaluate(DUMP_INSPECTOR);
		// panel i and its nested panels
		let idx = -1, n = -1;
		for (let k = 0; k < d.panels.length; k++) { if (d.panels[k].depth === 0) n++; if (n === i && d.panels[k].depth === 0) { idx = k; break; } }
		if (idx >= 0) { res.panels.push({ ...d.panels[idx], openedByClick: opened }); for (let k = idx + 1; k < d.panels.length && d.panels[k].depth > 0; k++) res.panels.push(d.panels[k]); }
		if (shots && initial[i].title && initial[i].title !== 'Advanced') {
			const f = `inspector-${key}-${tab.toLowerCase()}-${i}.png`;
			await p.locator(`.block-editor-block-inspector [data-bc-top="${i}"]`).screenshot({ path: path.join(SHOTS, f) }).then(() => (res.panels[res.panels.length - 1].shotFile = f)).catch(() => {});
		}
	}
	return res;
}
async function openFirstNested(p) {
	// open the first nested item panel of each opened top panel (repeater item fields)
	await p.evaluate(() => {
		document.querySelectorAll('.block-editor-block-inspector .components-panel__body.is-opened').forEach((pb) => {
			if (pb.parentElement.closest('.components-panel__body')) return;
			const nested = [...pb.querySelectorAll('.components-panel__body')].filter((n) => n.parentElement.closest('.components-panel__body') === pb);
			if (nested[0] && !nested[0].classList.contains('is-opened')) { const b = nested[0].querySelector(':scope > .components-panel__body-title > button'); b && b.click(); }
		});
	});
	await p.waitForTimeout(300);
}
async function clickTab(p, name) {
	const t = p.locator('.block-editor-block-inspector [role=tab]', { hasText: name }).first();
	if (await t.count()) { await t.click(); await p.waitForTimeout(500); }
}
async function chooseOption(p, value, labelHint) {
	// pick a <select> in the inspector that offers this option value
	await clickTab(p, 'General');
	const tops = await markTop(p);
	const look = () => p.evaluate(({ value, labelHint }) => {
		document.querySelectorAll('[data-bc-pick]').forEach((e) => e.removeAttribute('data-bc-pick'));
		const sels = [...document.querySelectorAll('.block-editor-block-inspector select')].filter((s) => [...s.options].some((o) => o.value === value));
		let s = sels[0];
		if (labelHint && sels.length > 1) s = sels.find((x) => { const bc = x.closest('.components-base-control'); return bc && bc.innerText.toLowerCase().includes(labelHint.toLowerCase()); }) || s;
		if (!s) return false;
		s.setAttribute('data-bc-pick', '1');
		return true;
	}, { value, labelHint });
	let found = await look();
	for (let i = 0; !found && i < tops.length; i++) { await markTop(p); await openTop(p, i); found = await look(); }
	if (!found) { console.log('  option not found', value); return false; }
	await p.locator('[data-bc-pick]').selectOption(value);
	await p.waitForTimeout(300);
	return true;
}

async function captureEditor(browser, data) {
	data.editor = { states: {} };
	const ctx = await newCtx(browser, VIEWPORTS.desktop, true);
	const p = await ctx.newPage();
	const log = watch(p);
	await p.goto(`${B}/wp-admin/post-new.php`, { waitUntil: 'load' });
	await p.waitForFunction(() => window.wp && wp.data && wp.data.select('core/editor') && wp.data.select('core/editor').getCurrentPostId());
	await p.waitForTimeout(2500);
	const postId = await p.evaluate(() => wp.data.select('core/editor').getCurrentPostId());
	data.meta.autoDrafts.push(postId);
	console.log('EDITOR auto-draft post id', postId);
	// no autosave while we look around
	await p.evaluate(() => { try { wp.data.dispatch('core/editor').updateEditorSettings({ autosaveInterval: 100000, localAutosaveInterval: 100000 }); } catch (e) {} });
	const guide = p.locator('.components-modal__frame.edit-post-welcome-guide, .edit-post-welcome-guide');
	if (await guide.count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
	const frame = () => p.frame({ name: 'editor-canvas' });

	// inserter preview
	{
		const ins = p.locator('button[aria-label="Block Inserter"], button[aria-label="Toggle block inserter"], .editor-document-tools__inserter-toggle').first();
		if (await ins.count()) {
			await ins.click(); await p.waitForTimeout(800);
			const search = p.locator('.block-editor-inserter__search input, input[type=search]').first();
			await search.fill('bChart'); await p.waitForTimeout(1200);
			const item = p.locator('.block-editor-block-types-list__item', { hasText: 'bChart' }).first();
			const found = await item.count();
			if (found) { await item.hover(); await p.waitForTimeout(1500); }
			const prevInfo = await p.evaluate(() => { const pv = document.querySelector('.block-editor-inserter__preview-container, .block-editor-inserter__preview'); const it = document.querySelector('.block-editor-block-types-list__item'); return { items: [...document.querySelectorAll('.block-editor-block-types-list__item')].map((x) => x.innerText.trim()), preview: pv ? pv.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null, previewHasBlock: !!(pv && pv.querySelector('iframe, .block-editor-block-preview__container')), icon: it ? (it.querySelector('svg') || {}).outerHTML?.slice(0, 200) : null }; });
			await p.screenshot({ path: path.join(SHOTS, 'editor-inserter.png') });
			data.editor.inserter = { found, ...prevInfo, shot: 'editor-inserter.png' };
			await p.keyboard.press('Escape'); await ins.click().catch(() => {}); await p.waitForTimeout(500);
			if (await p.locator('.block-editor-inserter__menu, .editor-inserter-sidebar').count()) await ins.click().catch(() => {});
		}
	}
	// insert block (same as clicking it in the inserter)
	await p.evaluate(() => { const bl = wp.blocks.createBlock('bpbcb/b-chart'); wp.data.dispatch('core/block-editor').insertBlocks(bl); wp.data.dispatch('core/block-editor').selectBlock(bl.clientId); window.__bcClient = bl.clientId; });
	await p.waitForTimeout(3500);
	const blockType = await p.evaluate(() => { const t = wp.blocks.getBlockType('bpbcb/b-chart'); return { name: t.name, title: t.title, category: t.category, apiVersion: t.apiVersion, supports: t.supports, keywords: t.keywords, description: t.description, attributeKeys: Object.keys(t.attributes) }; });
	data.editor.blockType = blockType;
	await p.screenshot({ path: path.join(SHOTS, 'editor-default-full.png') });

	const toolbar = async () => p.evaluate(() => [...document.querySelectorAll('.block-editor-block-toolbar button')].map((x) => { const c = getComputedStyle(x); return { label: x.getAttribute('aria-label') || x.textContent.trim(), active: x.className.includes('active'), class: x.className.replace(/components-button\s*/, '').trim(), color: c.color, bg: c.backgroundColor, fontSize: c.fontSize }; }));
	data.editor.toolbar = await toolbar();
	const tb = p.locator('.block-editor-block-toolbar').first();
	if (await tb.count()) await tb.screenshot({ path: path.join(SHOTS, 'editor-toolbar.png') });

	const record = async (key, { inspector = true, styleTab = true } = {}) => {
		await p.waitForTimeout(2500);
		const st = { attrs: await p.evaluate(() => wp.data.select('core/block-editor').getBlockAttributes(window.__bcClient)) };
		st.preview = await frame().evaluate(() => window.__bcSummary(document.querySelector('.wp-block-bpbcb-b-chart')));
		const f = `editor-${key}.png`;
		await frame().locator('.wp-block-bpbcb-b-chart').first().screenshot({ path: path.join(SHOTS, f) }).catch((e) => (st.shotError = String(e).slice(0, 100)));
		st.shot = f;
		st.toolbarActive = (await toolbar()).filter((x) => x.active).map((x) => x.label);
		if (inspector) {
			st.general = await dumpTab(p, key, 'General', true);
			if (styleTab) st.style = await dumpTab(p, key, 'Style', true);
			await clickTab(p, 'General');
		}
		data.editor.states[key] = st;
		console.log('editor', key, 'svg', st.preview && st.preview.counts.svg, 'canvas', st.preview && st.preview.counts.canvas, 'panels', st.general ? st.general.panels.filter((x) => !x.depth).map((x) => x.title).join('/') : '-', st.style ? st.style.panels.filter((x) => !x.depth).length : '');
	};
	const toolbarSwitch = async (label) => { await p.locator('.block-editor-block-toolbar button.bpbcbTypeSwitcher-btn', { hasText: label }).first().click(); };

	await record('bar-column-vertical-default');
	await chooseOption(p, 'horizontal', 'orientation'); await record('bar-column-horizontal');
	await chooseOption(p, 'grouped', 'type'); await record('bar-grouped');
	await chooseOption(p, 'stacked', 'type'); await record('bar-stacked');
	await toolbarSwitch('Pie Chart'); await record('pie');
	await toolbarSwitch('Line Chart'); await record('line-multi');
	await chooseOption(p, 'simple', 'type'); await record('line-simple');
	await toolbarSwitch('Scatter Chart'); await record('scatter');
	await toolbarSwitch('Radar Chart'); await record('radar');
	await toolbarSwitch('Gauge Chart'); await record('gauge-full');
	for (const g of ['half', 'quarter', 'semicircular']) { if (await chooseOption(p, g, 'gauge')) await record('gauge-' + g, { inspector: false }); }
	await toolbarSwitch('Funnel Chart'); await record('funnel');
	const fo = await p.evaluate(() => wp.data.select('core/block-editor').getBlockAttributes(window.__bcClient).options.funnelOrientation);
	const other = fo === 'horizontal' ? 'vertical' : 'horizontal';
	if (await chooseOption(p, other, 'orientation')) await record('funnel-' + other, { inspector: false });
	await toolbarSwitch('Heatmap Chart'); await record('heatmap');
	await toolbarSwitch('Candlestick Chart'); await record('candle-candlestick');
	for (const c of ['hollow', 'ohlc', 'heikinashi', 'hlc', 'line', 'area']) { if (await chooseOption(p, c, 'chart type')) await record('candle-' + c, { inspector: false }); }
	// back to bar through the sidebar "Chart Type" select (preset, not block.json default)
	await chooseOption(p, 'themeOne', 'chart type'); await record('bar-preset-after-switch', { styleTab: false });
	// editor device preview (tablet / mobile) of the bar preset
	for (const dev of ['Tablet', 'Mobile']) {
		const ok = await p.evaluate((d) => { try { const ed = wp.data.dispatch('core/editor'); if (ed.setDeviceType) { ed.setDeviceType(d); return true; } wp.data.dispatch('core/edit-post').__experimentalSetPreviewDeviceType(d); return true; } catch (e) { return String(e); } }, dev);
		await p.waitForTimeout(2500);
		const f = `editor-bar-preset-${dev.toLowerCase()}.png`;
		await p.screenshot({ path: path.join(SHOTS, f) });
		data.editor.states['bar-preset-' + dev.toLowerCase()] = { device: dev, ok, preview: await frame().evaluate(() => window.__bcSummary(document.querySelector('.wp-block-bpbcb-b-chart'))).catch(() => null), shot: f };
	}
	await p.evaluate(() => { const ed = wp.data.dispatch('core/editor'); ed.setDeviceType ? ed.setDeviceType('Desktop') : 0; });
	data.editor.console = { errors: [...log.errors], warnings: [...new Set(log.warnings)].slice(0, 30) };
	data.editor.dirtyAfter = await p.evaluate(() => wp.data.select('core/editor').isEditedPostDirty());
	// leave without saving: drop the beforeunload prompt
	p.on('dialog', (d) => d.accept().catch(() => {}));
	await p.evaluate(() => { window.onbeforeunload = null; try { wp.data.dispatch('core/editor').resetEditorBlocks([]); } catch (e) {} });

	// CPT editor (shortcode copy UI) — observe only
	{
		const p2 = await ctx.newPage(); const log2 = watch(p2);
		p2.on('dialog', (d) => d.accept().catch(() => {}));
		await p2.goto(`${B}/wp-admin/post-new.php?post_type=bpbcb_chart`, { waitUntil: 'load' });
		await p2.waitForFunction(() => window.wp && wp.data && wp.data.select('core/editor') && wp.data.select('core/editor').getCurrentPostId());
		await p2.evaluate(() => { try { wp.data.dispatch('core/editor').updateEditorSettings({ autosaveInterval: 100000, localAutosaveInterval: 100000 }); } catch (e) {} });
		await p2.waitForTimeout(4000);
		const cptId = await p2.evaluate(() => wp.data.select('core/editor').getCurrentPostId());
		data.meta.autoDrafts.push(cptId);
		console.log('CPT auto-draft post id', cptId);
		const fr = p2.frame({ name: 'editor-canvas' });
		const info = await fr.evaluate(() => {
			const blk = document.querySelector('.wp-block-bpbcb-b-chart');
			const inp = [...document.querySelectorAll('input, code, span, div')].find((e) => /bpbcb_chart id/.test(e.value || '') || (/^\[bpbcb_chart id/.test((e.textContent || '').trim()) && e.children.length === 0));
			const clip = inp ? (inp.parentElement.parentElement || inp.parentElement) : null;
			const st = (e) => { if (!e) return null; const c = getComputedStyle(e); return { class: e.getAttribute('class'), text: e.innerText.trim().slice(0, 200), color: c.color, bg: c.backgroundColor, fontSize: c.fontSize, border: c.border, padding: c.padding, rect: [e.getBoundingClientRect().width, e.getBoundingClientRect().height].map(Math.round) }; };
			return { blocks: document.querySelectorAll('.wp-block').length, chart: !!blk, shortcodeField: inp ? { tag: inp.tagName, value: (inp.value || inp.textContent).trim(), readOnly: !!inp.readOnly } : null, clip: st(clip), clipHtml: clip ? clip.outerHTML.slice(0, 1200) : null, summary: window.__bcSummary(blk) };
		});
		const tpl = await p2.evaluate(() => ({ template: wp.data.select('core/block-editor').getTemplate && wp.data.select('core/block-editor').getTemplate(), lock: wp.data.select('core/block-editor').getTemplateLock && wp.data.select('core/block-editor').getTemplateLock(), blocks: wp.data.select('core/block-editor').getBlocks().map((b) => b.name) }));
		await p2.screenshot({ path: path.join(SHOTS, 'editor-cpt-new.png') });
		data.editor.cpt = { postId: cptId, ...info, ...tpl, console: log2, shot: 'editor-cpt-new.png' };
		await p2.evaluate(() => { window.onbeforeunload = null; });
		await p2.close();
	}
	await ctx.close();
}

/* ---------------- admin ---------------- */
async function captureAdmin(browser, data) {
	data.admin = {};
	const ctx = await newCtx(browser, VIEWPORTS.desktop, true);
	const p = await ctx.newPage();
	p.on('dialog', (d) => d.dismiss().catch(() => {}));
	const A = `${B}/wp-admin/`;
	const D = A + 'edit.php?post_type=bpbcb_chart&page=block-dashboard';
	const PAGES = {
		'list-bpbcb_chart': A + 'edit.php?post_type=bpbcb_chart',
		'list-bchart-legacy': A + 'edit.php?post_type=bchart',
		'legacy-edit-212': A + 'post.php?post=212&action=edit',
		'dash-welcome': D + '#/welcome', 'dash-demos': D + '#/demos', 'dash-pricing': D + '#/pricing',
		'dash-feature-comparison': D + '#/feature-comparison', 'dash-resources': D + '#/resources', 'dash-settings': D + '#/settings',
		plugins: A + 'plugins.php',
		'front-211-logged-in': `${B}/?page_id=211`,
	};
	for (const [k, url] of Object.entries(PAGES)) {
		const log = watch(p);
		await p.goto(url, { waitUntil: 'load' });
		await p.waitForTimeout(/pricing|comparison/.test(k) ? 5000 : 2500);
		const r = await p.evaluate((k) => {
			const body = document.querySelector('#wpbody-content');
			const o = { title: document.title.replace(/\s+/g, ' '), h1: [...document.querySelectorAll('#wpbody-content h1')].map((h) => h.innerText.trim()) };
			const menu = document.querySelector('#menu-posts-bpbcb_chart');
			o.menu = menu ? [...menu.querySelectorAll('a')].map((a) => a.innerText.trim().replace(/\s+/g, ' ')) : null;
			if (k.startsWith('list')) { o.columns = [...document.querySelectorAll('.wp-list-table thead th')].map((t) => t.innerText.trim()); o.rows = [...document.querySelectorAll('.wp-list-table tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)); o.rowActions = [...new Set([...document.querySelectorAll('.row-actions span')].map((s) => s.className))]; }
			if (k.startsWith('legacy')) {
				const mb = document.querySelector('.postbox[id*=bpbcbchart], .csf-metabox');
				o.metabox = mb ? { id: mb.id, title: (mb.querySelector('h2, .hndle') || {}).innerText, fieldTitles: [...mb.querySelectorAll('.csf-field > .csf-title h4')].filter((t) => t.offsetParent).map((t) => t.innerText.trim()).filter(Boolean).slice(0, 80), fieldCount: mb.querySelectorAll('.csf-field').length, visibleFields: [...mb.querySelectorAll('.csf-field')].filter((f) => f.offsetParent).length } : null;
				o.shortcodeInputs = [...document.querySelectorAll('.bpbc_shortcode_gen input, input[readonly]')].map((i) => i.value).slice(0, 4);
				o.publishBtn = (document.querySelector('#publish') || {}).value;
				o.footer = (document.querySelector('#footer-left') || {}).innerText;
			}
			if (k.startsWith('dash')) { const root = document.querySelector('#bpbcbDashboard'); o.nav = [...document.querySelectorAll('.bPlDashboardNav a')].map((a) => a.innerText.trim() + (a.className.includes('active') ? '*' : '')); o.text = root ? root.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500) : null; o.buttons = root ? [...root.querySelectorAll('a, button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 60) : null;
				o.switches = root ? [...root.querySelectorAll('input[type=checkbox]')].map((c) => ({ checked: c.checked, label: (c.closest('label, div') || {}).innerText?.trim().slice(0, 80) })) : null; }
			if (k.startsWith('front')) { const c = document.querySelector('.entry-content, .wp-block-post-content, main'); o.content = c ? c.innerText.replace(/\s+/g, ' ').trim().slice(0, 600) : null; o.charts = document.querySelectorAll('.wp-block-bpbcb-b-chart').length; o.noticeEls = [...document.querySelectorAll('[class*=bpbcb] p, .bpbcb-notice, [class*=notice]')].map((e) => (e.getAttribute('class') || e.tagName) + ': ' + e.innerText.trim().slice(0, 120)).slice(0, 5); }
			if (k === 'plugins') { const tr = document.querySelector('tr[data-plugin="b-chart/b-chart.php"], tr[data-plugin^="b-chart-free/"]'); o.row = tr ? { actions: [...tr.querySelectorAll('.row-actions a, .row-actions span')].map((a) => a.innerText.trim()).filter(Boolean), desc: tr.querySelector('.plugin-description')?.innerText.trim(), meta: tr.querySelector('.plugin-version-author-uri')?.innerText.trim(), name: tr.querySelector('.plugin-title strong')?.innerText.trim() } : null; }
			return o;
		}, k);
		const f = `admin-${k}.png`;
		await p.screenshot({ path: path.join(SHOTS, f), fullPage: k !== 'plugins' });
		if (k === 'plugins') { const tr = p.locator('tr[data-plugin="b-chart/b-chart.php"], tr[data-plugin^="b-chart-free/"]').first(); if (await tr.count()) await tr.screenshot({ path: path.join(SHOTS, 'admin-plugins-row.png') }); }
		data.admin[k] = { url: url.replace(B, ''), ...r, console: log, shot: f };
		p.removeAllListeners('pageerror'); p.removeAllListeners('console'); p.removeAllListeners('requestfailed'); p.removeAllListeners('response');
		console.log('admin', k, 'err', log.errors.length);
	}
	await ctx.close();
}

(async () => {
	const browser = await chromium.launch();
	const out = path.join(OUT, 'baseline.json');
	const data = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
	if (ONLY.length && data.meta) data.meta.partialRuns = [...(data.meta.partialRuns || []), { at: new Date().toISOString(), sections: SECTIONS, pages: ONLY }];
	else data.meta = { capturedAt: new Date().toISOString(), site: B, sections: SECTIONS, autoDrafts: [] };
	data.meta.autoDrafts = data.meta.autoDrafts || [];
	try {
		if (SECTIONS.includes('front')) await captureFront(browser, data);
		if (SECTIONS.includes('interact')) await captureInteract(browser, data);
		if (SECTIONS.includes('editor')) await captureEditor(browser, data);
		if (SECTIONS.includes('admin')) await captureAdmin(browser, data);
	} finally {
		fs.writeFileSync(out, JSON.stringify(data, null, 1));
		await browser.close();
		console.log('written', out, 'autoDrafts', data.meta.autoDrafts);
	}
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
