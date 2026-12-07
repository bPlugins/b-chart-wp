/**
 * Compare a new bChart capture against the recorded baseline.
 *
 * usage:
 *   node compare.cjs <baselineDir> <newDir> [--pixels] [--threshold=0.1] [--max=40]
 *
 * <dir> = a folder written by capture.cjs (baseline.json + shots/).
 * Prints every difference (DOM summary, computed styles, element fingerprints,
 * inspector controls, block attributes, assets, console errors) grouped per
 * page/state, then (with --pixels) the share of changed pixels per screenshot.
 * Pixel diff runs inside Chromium (Playwright), no extra npm packages.
 * Exit code 1 when something differs.
 *
 * Known noise (also listed in docs/13-ui-baseline.md):
 *  - candlestick canvases can draw before the Manrope font loads (axis text pixels);
 *  - heatmap legend gradient id is random (normalised here);
 *  - block ids BpbcbBChart-N, block clientIds / any UUID, blob: URLs (normalised here);
 *  - legacy L4/L5 (pages 219, 221) loop their Chart.js animation forever, so their pixels always differ;
 *  - heatmap cells fade in one by one (interact-193 screenshot), gauge arcs anti-aliasing (a few px);
 *  - editor mobile device preview: the iframe scroll offset can move it by a few px;
 *  - dashboard Welcome pulsing dot, Pricing/Compare remote content.
 */
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const dirs = args.filter((a) => !a.startsWith('--'));
if (dirs.length < 2) { console.log('usage: node compare.cjs <baselineDir> <newDir> [--pixels] [--threshold=0.1] [--max=40]'); process.exit(2); }
const [A, Bd] = dirs.map((d) => path.resolve(d));
const PIX = args.includes('--pixels');
const TH = Number((args.find((a) => a.startsWith('--threshold=')) || '=0.1').split('=')[1]);
const MAX = Number((args.find((a) => a.startsWith('--max=')) || '=40').split('=')[1]);
const load = (d) => JSON.parse(fs.readFileSync(path.join(d, 'baseline.json'), 'utf8'));
const a = load(A), b = load(Bd);

const normStr = (s) => s
	.replace(/BpbcbBChart-\d+/g, 'BpbcbBChart-N')
	.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'UUID')
	.replace(/([A-Za-z]*[Gg]radient)[-_][a-z0-9]{5,}/g, '$1-RND')
	.replace(/([?&])ver=[^&'" ]*/g, '$1ver=*')
	.replace(/post=\d+/g, 'post=N')
	.replace(/bpbcb_chart id=\d+/g, 'bpbcb_chart id=N')
	.replace(/bchart id=\\?"\d+\\?"/g, 'bchart id="N"');
const IGNORE = new Set(['capturedAt', 'autoDrafts', 'shot', 'shots', 'postId', 'clientId', 'warnings', 'shotError']);
const diffs = {};
const add = (group, p, x, y) => { (diffs[group] = diffs[group] || []).push({ path: p, base: x, now: y }); };
const short = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s === undefined ? 'undefined' : s.length > 160 ? s.slice(0, 160) + '…' : s; };

function deep(group, p, x, y) {
	if (typeof x === 'string' && typeof y === 'string') { if (normStr(x) !== normStr(y)) add(group, p, x, y); return; }
	if (typeof x === 'number' && typeof y === 'number') { if (Math.abs(x - y) > 0.6) add(group, p, x, y); return; }
	if (Array.isArray(x) && Array.isArray(y)) {
		if (p.endsWith('.elements')) return elements(group, p, x, y);
		if (x.length !== y.length) add(group, p + '.length', x.length, y.length);
		for (let i = 0; i < Math.min(x.length, y.length); i++) deep(group, `${p}[${i}]`, x[i], y[i]);
		return;
	}
	if (x && y && typeof x === 'object' && typeof y === 'object') {
		for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { if (IGNORE.has(k)) continue; deep(group, p ? `${p}.${k}` : k, x[k], y[k]); }
		return;
	}
	if (JSON.stringify(x) !== JSON.stringify(y)) add(group, p, x, y);
}
function elements(group, p, x, y) {
	// [selector, parentIndex, "x,y,w,h", "key|styles"]
	if (x.length !== y.length) add(group, p + '.count', x.length, y.length);
	let n = 0;
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const [s1, p1, r1, c1] = x[i], [s2, p2, r2, c2] = y[i];
		const q1 = r1.split(','), q2 = r2.split(',');
		const zero = q1[2] == 0 && q1[3] == 0 && q2[2] == 0 && q2[3] == 0; // zero-size nodes (<title>, hidden) only move with scroll
		const rd = !zero && q1.some((v, j) => Math.abs(v - q2[j]) > 1);
		if (normStr(s1) !== normStr(s2) || p1 !== p2 || rd || normStr(c1) !== normStr(c2)) {
			if (n++ < 12) add(group, `${p}[${i}] ${s1}`, `${r1} ${c1}`, `${normStr(s1) !== normStr(s2) ? s2 + ' ' : ''}${r2} ${c2}`);
		}
	}
	if (n > 12) add(group, p + ' (more element diffs)', '', n - 12 + ' more');
}

for (const sec of ['front', 'interact', 'editor', 'admin']) {
	if (!a[sec] && !b[sec]) continue;
	if (!a[sec] || !b[sec]) { add(sec, '(section)', !!a[sec], !!b[sec]); continue; }
	const keys = sec === 'editor' ? null : new Set([...Object.keys(a[sec]), ...Object.keys(b[sec])]);
	if (sec === 'editor') {
		for (const k of new Set([...Object.keys(a.editor.states || {}), ...Object.keys(b.editor.states || {})])) deep('editor:' + k, '', (a.editor.states || {})[k], (b.editor.states || {})[k]);
		for (const k of Object.keys(a.editor)) if (k !== 'states') deep('editor:' + k, '', a.editor[k], b.editor[k]);
		continue;
	}
	for (const k of keys) deep(`${sec}:${k}`, '', a[sec][k], b[sec][k]);
}

let total = 0;
for (const [g, list] of Object.entries(diffs)) {
	total += list.length;
	console.log(`\n## ${g}  (${list.length} differences)`);
	for (const d of list.slice(0, MAX)) console.log(`  ${d.path}\n     base: ${short(d.base)}\n     now : ${short(d.now)}`);
	if (list.length > MAX) console.log(`  … ${list.length - MAX} more`);
}
console.log(`\nDOM/style/data differences: ${total} in ${Object.keys(diffs).length} groups`);

(async () => {
	let pixBad = 0;
	if (PIX) {
		const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'D:/Local/close-plugins/app/public/wp-content/plugins/animated-text-block/node_modules/playwright');
		const br = await chromium.launch(); const pg = await br.newPage();
		const sa = path.join(A, 'shots'), sb = path.join(Bd, 'shots');
		const names = fs.readdirSync(sa).filter((f) => f.endsWith('.png'));
		console.log('\n## pixels (threshold ' + TH + ')');
		for (const f of names) {
			if (!fs.existsSync(path.join(sb, f))) { console.log('  MISSING in new:', f); pixBad++; continue; }
			const r = await pg.evaluate(async ({ x, y, th }) => {
				const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
				const [i1, i2] = await Promise.all([img(x), img(y)]);
				if (i1.width !== i2.width || i1.height !== i2.height) return { size: [i1.width, i1.height, i2.width, i2.height] };
				const c = document.createElement('canvas'); c.width = i1.width; c.height = i1.height; const g = c.getContext('2d');
				g.drawImage(i1, 0, 0); const d1 = g.getImageData(0, 0, c.width, c.height).data;
				g.clearRect(0, 0, c.width, c.height); g.drawImage(i2, 0, 0); const d2 = g.getImageData(0, 0, c.width, c.height).data;
				let n = 0; const lim = th * 255;
				for (let k = 0; k < d1.length; k += 4) if (Math.abs(d1[k] - d2[k]) > lim || Math.abs(d1[k + 1] - d2[k + 1]) > lim || Math.abs(d1[k + 2] - d2[k + 2]) > lim || Math.abs(d1[k + 3] - d2[k + 3]) > lim) n++;
				return { n, total: d1.length / 4 };
			}, { x: 'data:image/png;base64,' + fs.readFileSync(path.join(sa, f)).toString('base64'), y: 'data:image/png;base64,' + fs.readFileSync(path.join(sb, f)).toString('base64'), th: TH });
			if (r.size) { console.log(`  SIZE ${f}: ${r.size[0]}x${r.size[1]} -> ${r.size[2]}x${r.size[3]}`); pixBad++; }
			else if (r.n) { console.log(`  DIFF ${f}: ${r.n} px (${((r.n / r.total) * 100).toFixed(3)}%)`); pixBad++; }
		}
		console.log(`  ${names.length} screenshots compared, ${pixBad} differ`);
		await br.close();
	}
	process.exit(total || pixBad ? 1 : 0);
})();
