'use strict';
'require baseclass';
'require fs';

document.head.append(E('style', {'type': 'text/css'},
`
.cpu-status-switch {
	--sw-off: #616161; --sw-off-hover: #575757; --sw-off-press: #4d4d4d;
	--sw-on: #0f6cbd;
	--sw-thumb-on: #fff; --sw-focus: #000;
	--sw-ease: cubic-bezier(.33, 0, .67, 1);
	position: relative; display: inline-flex; align-items: center;
	width: auto; float: none; margin: 0 0 1em; padding: 0;
	font-weight: normal; cursor: pointer; user-select: none;
}
.cpu-status-switch-dark {
	--sw-off: #adadad; --sw-off-hover: #bdbdbd; --sw-off-press: #b3b3b3;
	--sw-on: #479ef5;
	--sw-thumb-on: #242424; --sw-focus: #fff;
}
/* the invisible input covers the whole switch, without any checkbox style of the theme */
.cpu-status-switch-input {
	position: absolute; top: 0; left: 0; width: 100%; height: 100%;
	margin: 0; padding: 0; opacity: 0; z-index: 1; cursor: inherit;
	-webkit-appearance: none; appearance: none;
}
.cpu-status-switch-track {
	position: relative; flex-shrink: 0; box-sizing: border-box;
	width: 40px; height: 20px; border-radius: 9999px;
	border: 1px solid var(--sw-off); background: transparent;
	transition: background-color .2s var(--sw-ease), border-color .2s var(--sw-ease);
}
.cpu-status-switch-track::after {
	content: ''; position: absolute; top: 2px; left: 2px;
	width: 14px; height: 14px; border-radius: 50%; background: var(--sw-off);
	transition: transform .2s var(--sw-ease), background-color .2s var(--sw-ease);
}
.cpu-status-switch-label { padding-left: 8px; line-height: 20px; }
.cpu-status-switch:hover  .cpu-status-switch-track { border-color: var(--sw-off-hover); }
.cpu-status-switch:hover  .cpu-status-switch-track::after { background: var(--sw-off-hover); }
.cpu-status-switch:active .cpu-status-switch-track { border-color: var(--sw-off-press); }
.cpu-status-switch:active .cpu-status-switch-track::after { background: var(--sw-off-press); }
.cpu-status-switch-input:checked + .cpu-status-switch-track {
	background: var(--sw-on); border-color: transparent;
}
.cpu-status-switch-input:checked + .cpu-status-switch-track::after {
	background: var(--sw-thumb-on); transform: translateX(20px);
}
.cpu-status-switch:hover  .cpu-status-switch-input:checked + .cpu-status-switch-track { filter: brightness(.92); }
.cpu-status-switch:active .cpu-status-switch-input:checked + .cpu-status-switch-track { filter: brightness(.84); }
/* the focus ring only for the keyboard */
.cpu-status-switch-input:focus-visible + .cpu-status-switch-track {
	outline: 2px solid var(--sw-focus); outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
	.cpu-status-switch-track, .cpu-status-switch-track::after { transition: none; }
}
.cpu-status-pie {
	padding-bottom: 18px;
	font-variant-numeric: tabular-nums;
}
.cpu-status-pie-grid {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-evenly;
	gap: 22px 4px;
	/* undo the shift made to align with the title: the rings are centered in the whole card */
	margin-left: calc(-1 * var(--cpu-pie-shift, 0px));
}

.cpu-status-pie-item {
	position: relative;
	width: 116px;
	text-align: center;
}
.cpu-status-pie-item svg {
	display: block;
	margin: 0 auto;
}
.cpu-status-pie-track {
	stroke: rgba(128, 128, 128, 0.18);
}
.cpu-status-pie-item svg text {
	fill: currentColor;
	text-shadow: none;
}
.cpu-status-pie-num {
	font-size: 12px;
	font-weight: 600;
}
.cpu-status-pie-name {
	font-size: 11px;
	opacity: 0.7;
}
.cpu-status-pie-sub {
	min-height: 36px;
	margin-top: 8px;
	font-size: 12px;
	line-height: 1.5;
	opacity: 0.7;
}
.cpu-status-pie-lens {
	position: fixed;
	z-index: 10000;
	display: none;
	pointer-events: none;
}
.cpu-status-pie-lens-glass {
	position: absolute;
	left: 0;
	top: 0;
	width: 100%;
	height: 100%;
	overflow: hidden;
	border-radius: 50%;
	background: #fff;
	box-shadow: 0 0 0 2px rgba(128, 128, 128, 0.85), 0 4px 14px rgba(0, 0, 0, 0.35);
}
.cpu-status-pie-lens-mark {
	position: absolute;
	left: 50%;
	top: 50%;
	width: 12px;
	height: 12px;
	border-radius: 50%;
	border: 1px solid rgba(0, 0, 0, 0.6);
	box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.8);
	transform: translate(-50%, -50%);
	box-sizing: border-box;
}
.cpu-status-pie-lens-caption {
	padding: 4px 9px;
	border-radius: 8px;
	border: 1px solid rgba(128, 128, 128, 0.45);
	background: #fff;
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
	color: #333;
	font-size: 12px;
	line-height: 1.5;
	white-space: nowrap;
	position: absolute;
	left: 50%;
	top: calc(100% + 6px);
	transform: translateX(-50%);
}
.cpu-status-pie-lens-up .cpu-status-pie-lens-caption {
	top: auto;
	bottom: calc(100% + 6px);
}
.cpu-status-pie-lens-caption div {
	display: flex;
	align-items: center;
	gap: 6px;
}
.cpu-status-pie-lens-caption .dim {
	opacity: 0.55;
}
.cpu-status-pie-lens-caption i {
	display: inline-block;
	width: 9px;
	height: 9px;
	border-radius: 2px;
}
/* shown instead of the load while it is being calculated: the letters rise one after the other */
.cpu-status-pie-loading {
	position: absolute;
	left: 0;
	right: 0;
	display: flex;
	justify-content: center;
	line-height: 1;
	letter-spacing: .01em;
	transform: translateY(-.88em);
	pointer-events: none;
}
.cpu-status-pie-loading span {
	animation: cpu-status-pie-rise 1.8s cubic-bezier(.3, .7, .3, 1) calc(var(--i) * .126s - 1.8s) infinite;
}
@keyframes cpu-status-pie-rise {
	0%, 50%, 100% { transform: translateY(0); opacity: .4; }
	20% { transform: translateY(-22%); opacity: 1; }
	32% { transform: translateY(4%); opacity: .85; }
}
@media (prefers-reduced-motion: reduce) {
	.cpu-status-pie-loading span { animation: none; }
}
.cpu-status-pie-big {
	width: auto;
}
.cpu-status-pie-big .cpu-status-pie-num {
	font-size: 20px;
}
.cpu-status-pie-big svg .cpu-status-pie-name {
	font-size: 12px;
}
.cpu-status-pie-list {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 4px 10px;
	margin: 18px 0 0 calc(-1 * var(--cpu-pie-shift, 0px));
	font-size: 13px;
	white-space: nowrap;
}
.cpu-status-pie-list div {
	display: flex;
	align-items: center;
	gap: 5px;
	margin: 0 -4px;
	padding: 1px 4px;
	border-radius: 5px;
}
.cpu-status-pie-list-hl div {
	opacity: 0.45;
}
.cpu-status-pie-list-hl div.on {
	opacity: 1;
	background: rgba(128, 128, 128, 0.18);
}
@media (max-width: 900px) {
	.cpu-status-pie-list {
		gap: 4px 8px;
		font-size: 11px;
	}
}
.cpu-status-pie-val {
	display: inline-grid;
}
.cpu-status-pie-val > * {
	grid-area: 1 / 1;
	justify-self: start;
}
.cpu-status-pie-val > [aria-hidden] {
	visibility: hidden;
}
.cpu-status-pie-list i {
	display: inline-block;
	width: 11px;
	height: 11px;
	border-radius: 3px;
}
`));

// The card is rebuilt on every refresh and is only put into the page after
// render() has returned: fn is run once the node is in the page and measurable.
function whenConnected(node, fn, tries) {
	tries = tries || 0;
	if(node.isConnected) fn();
	else if(tries < 40) setTimeout(() => whenConnected(node, fn, tries + 1), 50);
}

// Shift the card content so that the switch (and the list of the parameters
// below the rings) starts exactly where the text of the card title starts, in
// any theme. The last shift is applied at once to every rebuilt card, so that
// the content does not jump, and only re-measured afterwards.
let alignMargin = null;
function shiftCard(root, px) {
	alignMargin = px;
	root.style.marginLeft = px + 'px';
	root.style.setProperty('--cpu-pie-shift', px + 'px');
}
function alignWithTitle(root, anchor) {
	let title = null;
	for(let n = root.parentElement; n && !title; n = n.parentElement) {
		title = Array.from(n.children).find(c =>
			c !== root && /^(H1|H2|H3|H4|LEGEND)$/.test(c.tagName));
	};
	if(!title) return;
	let range = document.createRange();
	range.selectNodeContents(title);
	let delta = range.getBoundingClientRect().left - anchor.getBoundingClientRect().left;
	if(Math.abs(delta) > 0.5) shiftCard(root, (alignMargin || 0) + delta);
}

// Colors of the switch: found once, then applied at once to every rebuilt card
// (otherwise the colors would change with a transition on every refresh).
let switchDark = null;
let switchAccent = null;

// The accent color of the theme. Themes name their CSS variables differently,
// so it is read from an action button styled by the theme itself: from its
// background or, if that has no hue (outlined buttons), from its border.
// Returns null if neither has one (the default colors are kept then).
function themeAccent(parent) {
	let btn = E('button', {
		'class': 'cbi-button cbi-button-action',
		'style': 'position:absolute; visibility:hidden; transition:none',
		'aria-hidden': 'true',
	});
	parent.append(btn);
	let style  = getComputedStyle(btn);
	let bg     = style.backgroundColor;
	let border = style.borderTopColor;
	let text   = style.color;
	btn.remove();
	let colored = str => {
		let c = parseColor(str);
		return !!c && c[3] > 0.5 &&
			Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > 40;
	};
	if(colored(bg))     return { color: bg, thumb: text };
	if(colored(border)) return { color: border, thumb: null };
	return null;
}
function paintSwitch(sw) {
	sw.classList.toggle('cpu-status-switch-dark', !!switchDark);
	if(switchAccent) {
		sw.style.setProperty('--sw-on', switchAccent.color);
		if(switchAccent.thumb) sw.style.setProperty('--sw-thumb-on', switchAccent.thumb);
	};
}

// Text color and a solid background color of the page behind the element, and
// whether the theme is dark (light text), so that the magnifier and the switch
// look right in any theme.
function parseColor(str) {
	if(!/^rgba?\(/.test(str || '')) return null;
	let m = str.match(/[\d.]+/g);
	if(!m || m.length < 3) return null;
	return [ Number(m[0]), Number(m[1]), Number(m[2]), (m.length > 3) ? Number(m[3]) : 1 ];
}
function themeColors(el) {
	let text = parseColor(getComputedStyle(el).color) || [ 0, 0, 0, 1 ];
	let luma = (0.299 * text[0] + 0.587 * text[1] + 0.114 * text[2]) / 255;
	let bg   = (luma > 0.5) ? [ 30, 30, 30 ] : [ 255, 255, 255 ];
	let layers = [];
	for(let n = el; n && n.nodeType === 1; n = n.parentElement) {
		let c = parseColor(getComputedStyle(n).backgroundColor);
		if(c && c[3] > 0) layers.push(c);
		if(c && c[3] >= 1) break;
	};
	for(let i = layers.length - 1; i >= 0; i--) {
		let a = layers[i][3];
		bg = bg.map((v, j) => v * (1 - a) + layers[i][j] * a);
	};
	return {
		bg  : `rgb(${bg.map(v => Math.round(v)).join(',')})`,
		text: `rgb(${text.slice(0, 3).join(',')})`,
		dark: (luma > 0.5),
	};
}

// Rings used by both views. Only the busy part of a ring is drawn (idle is
// left blank). Slices are named and ordered as in top: usr sys nic idle io irq sirq, the
// colors are assigned so that neighbouring slices have contrasting hues.
const pie = {
	slices: [
		[ 'loadUser', 'usr',  '#3b82f6' ],
		[ 'loadSys',  'sys',  '#ec4899' ],
		[ 'loadNice', 'nic',  '#14b8a6' ],
		[ 'loadIdle', 'idle', '#9ca3af' ],
		[ 'loadIo',   'io',   '#f59e0b' ],
		[ 'loadIrq',  'irq',  '#a855f7' ],
		[ 'loadSirq', 'sirq', '#22c55e' ],
	],
	// Geometry of the rings: one CPU, and the total (big). numDy/nameDy: offset of
	// the load and of the name from the center. caption: list of all values below
	// the magnifier (the total has them in the list under the ring, emphasised).
	small   : { size: 116, radius: 41, width: 18, numDy: -1, nameDy: 14, caption: true  },
	big     : { size: 160, radius: 58, width: 22, numDy: -4, nameDy: 16, caption: false },
	// Magnifier shown while hovering over a ring: diameter in px, zoom factor
	// along the ring, width of the band inside the magnifier (1 = the same as
	// the ring itself, 3 = three times wider), extra px around the ring in which
	// the magnifier is still shown.
	lensSize: 120,
	lensZoom: 8,
	lensBand: 2,
	lensPad : 8,
	lens    : null,
	pointer : null,
	lastSeen: 0,
	hlLabels: null,
	installed: false,

	svgEl(tag, attrs) {
		let el = document.createElementNS('http://www.w3.org/2000/svg', tag);
		for(let [k, v] of Object.entries(attrs || {})) {
			el.setAttribute(k, v);
		};
		return el;
	},
	makeSvg(size) {
		return this.svgEl('svg', {
			'width'  : size,
			'height' : size,
			'viewBox': `0 0 ${size} ${size}`,
		});
	},
	swatch(color) {
		return E('i', { 'style': 'background:' + color });
	},
	// All parameters of one CPU in the order of top. The busy ones get their
	// position on the ring (from/to, in % of the full circle), idle takes the rest.
	rows(cpuLoadObj) {
		let rows = this.slices.map(([key, label, color]) => ({
			label, color, value: cpuLoadObj[key] || 0, idle: (key == 'loadIdle'),
		}));
		let from = 0;
		for(let r of rows) {
			if(r.idle) continue;
			r.from = from;
			r.to   = from += r.value;
		};
		let idle = rows.find(r => r.idle);
		idle.from = from;
		idle.to   = 100;
		return rows;
	},
	// Track and busy slices of a ring centered at (M, M). gap = [ gap between
	// slices, minimal slice length to get a gap, minimal drawn length ] in px.
	drawRing(svg, M, R, W, rows, gap) {
		let C = 2 * Math.PI * R;
		svg.append(this.svgEl('circle', {
			'class'       : 'cpu-status-pie-track',
			'cx'          : M,
			'cy'          : M,
			'r'           : R,
			'fill'        : 'none',
			'stroke-width': W,
		}));
		for(let r of rows) {
			if(r.idle || !(r.value > 0)) continue;
			let len = C * r.value / 100;
			svg.append(this.svgEl('circle', {
				'cx'               : M,
				'cy'               : M,
				'r'                : R,
				'fill'             : 'none',
				'stroke'           : r.color,
				'stroke-width'     : W,
				'stroke-dasharray' : `${Math.max(len - ((len > gap[1]) ? gap[0] : 0), gap[2])} ${C}`,
				'stroke-dashoffset': -(C * r.from / 100),
				'transform'        : `rotate(-90 ${M} ${M})`,
			}));
		};
	},
	svgText(cls, x, y, text) {
		let el = this.svgEl('text', { 'class': cls, 'x': x, 'y': y, 'text-anchor': 'middle' });
		el.textContent = text;
		return el;
	},
	//	rows: null while the load is being calculated: no load in the middle then
	// (see makeLoading). The slices are separated by a small gap.
	makeDonut(geo, name, rows, loadAvg) {
		let M   = geo.size / 2;
		let svg = this.makeSvg(geo.size);
		this.drawRing(svg, M, geo.radius, geo.width, rows || [], [ 1.2, 2.2, 0.6 ]);
		svg.append(this.svgText('cpu-status-pie-name', M, M + geo.nameDy, name));
		if(rows) {
			this.attachLens(svg, rows, geo);
			svg.append(this.svgText('cpu-status-pie-num', M, M + geo.numDy,
				(isNaN(loadAvg)) ? '-' : loadAvg + '%'));
		};
		return svg;
	},
	// In place of the load while it is being calculated: "Loading" with letters
	// rising one after the other, in the font of the load, its baseline where
	// the baseline of the load is.
	makeLoading(geo) {
		return E('div', {
			'class'      : 'cpu-status-pie-loading cpu-status-pie-num',
			'style'      : 'top:' + (geo.size / 2 + geo.numDy) + 'px',
			'aria-hidden': 'true',
		}, Array.from('Loading').map((c, i) => E('span', { 'style': '--i:' + i }, c)));
	},
	// A value in %: one decimal place, 100 without
	pct(value) {
		return (value >= 100) ? '100%' : value.toFixed(1) + '%';
	},
	// All parameters with their values, in one row (only the names while the load
	// is being calculated). Every value has the room of 99.9%, the widest it can
	// be, so that the row does not move when the numbers change.
	makeList(rows) {
		let list = E('div', { 'class': 'cpu-status-pie-list' },
			(rows || this.slices.map(([, label, color]) => ({ label, color }))).map(r =>
				E('div', { 'data-label': r.label }, [
					this.swatch(r.color),
					r.label,
					E('span', { 'class': 'cpu-status-pie-val' }, [
						E('span', {}, (r.value === undefined) ? '' : this.pct(r.value)),
						E('span', { 'aria-hidden': 'true' }, '99.9%'),
					]),
				])));
		this.markList(list);
		return list;
	},
	// While the magnifier is shown, the parameters it shows are emphasised in the
	// list (the card is rebuilt on every refresh, hence also done when it is made)
	markList(list) {
		list.classList.toggle('cpu-status-pie-list-hl', !!this.hlLabels);
		for(let e of list.children) {
			e.classList.toggle('on', !!this.hlLabels && this.hlLabels.includes(e.dataset.label));
		};
	},
	// The two largest parameters, under the ring of a CPU
	makeTop(rows) {
		return E('div', { 'class': 'cpu-status-pie-sub' },
			(rows || [])
				.filter(r => !r.idle && r.value >= 0.5)
				.sort((a, b) => b.value - a.value)
				.slice(0, 2)
				.map(r => E('div', {}, `${r.label} ${this.pct(r.value)}`)));
	},
	// big: the total (a big ring), otherwise one CPU (a small ring with the two
	// largest parameters under it: together exactly as high as the big ring, so
	// that both views are equally high). rows: null while the load is being
	// calculated.
	makeItem(big, name, rows, loadAvg) {
		let geo = (big) ? this.big : this.small;
		return E('div', {
				'class': 'cpu-status-pie-item' + ((big) ? ' cpu-status-pie-big' : ''),
				'title': (rows) ? '' : _('Calculating') + '...',
			},
			[
				this.makeDonut(geo, name, rows, loadAvg),
				(rows) ? null : this.makeLoading(geo),
				(big) ? null : this.makeTop(rows),
			].filter(e => e)
		);
	},

	// Magnifier. The card is rebuilt on every refresh, so nothing is bound to the
	// rings themselves: the pointer position is tracked on the document and the
	// ring below it is looked up in the current DOM.
	attachLens(svg, rows, geo) {
		svg._pie = { rows, geo, sig: [ geo.radius, geo.width ].concat(rows.map(r => r.value)).join() };
		this.installGlobal();
	},
	installGlobal() {
		if(this.installed) return;
		this.installed = true;
		let raf  = null;
		let hide = () => {
			this.pointer = null;
			this.hideLens();
		};
		let schedule = () => {
			if(raf) return;
			raf = requestAnimationFrame(() => { raf = null; this.update(); });
		};
		document.addEventListener('mousemove', ev => {
			this.pointer = { x: ev.clientX, y: ev.clientY };
			schedule();
		}, true);
		document.documentElement.addEventListener('mouseleave', hide);
		window.addEventListener('blur', hide);
		window.addEventListener('scroll', schedule, true);
		setInterval(() => { if(this.pointer) this.update(); }, 100);
	},
	getLens() {
		if(!this.lens) {
			let D       = this.lensSize;
			let view    = E('div', { 'style': 'position:absolute;left:0;top:0;width:100%;height:100%' });
			let glass   = E('div', { 'class': 'cpu-status-pie-lens-glass' },
				[ view, E('div', { 'class': 'cpu-status-pie-lens-mark' }) ]);
			let caption = E('div', { 'class': 'cpu-status-pie-lens-caption' });
			let box     = E('div', {
				'class': 'cpu-status-pie-lens',
				'style': `width:${D}px;height:${D}px`,
			}, [ glass, caption ]);
			document.body.append(box);
			this.lens = { box, glass, view, caption, key: null, rowsKey: null, shown: false };
		};
		return this.lens;
	},
	hideLens() {
		if(this.hlLabels) {
			this.hlLabels = null;
			document.querySelectorAll('.cpu-status-pie-list').forEach(l => this.markList(l));
		};
		if(this.lens) {
			this.lens.box.style.display = 'none';
			this.lens.shown = false;
		};
	},
	// The magnified ring is stretched along the ring only: radius and arc
	// length are multiplied by the zoom, the width of the band is set separately.
	zoomGeometry(geo) {
		let Wz = geo.width * this.lensBand,
		    Rz = geo.radius * this.lensZoom;
		return { Wz, Rz, Mz: Rz + Wz / 2 + 2 };
	},
	makeZoomed(rows, geo) {
		let { Wz, Rz, Mz } = this.zoomGeometry(geo);
		let z = this.makeSvg(2 * Mz);
		this.drawRing(z, Mz, Rz, Wz, rows, [ 2, 6, 1 ]);
		z.style.cssText = 'position:absolute;display:block;max-width:none;margin:0';
		return z;
	},
	update() {
		let p = this.pointer;
		if(!p) return this.hideLens();
		let D = this.lensSize, Z = this.lensZoom;
		let svgs = Array.from(document.querySelectorAll('.cpu-status-pie-item svg'))
			.filter(s => s._pie);
		let now = Date.now();
		if(!svgs.length) {
			// The card may be in the middle of being rebuilt
			if(now - this.lastSeen > 600) this.hideLens();
			return;
		};
		this.lastSeen = now;

		let hit = null;
		for(let svg of svgs) {
			let rect = svg.getBoundingClientRect();
			if(!rect.width) continue;
			let geo = svg._pie.geo, M = geo.size / 2, k = rect.width / geo.size;
			let dx  = (p.x - rect.left) / k - M,
			    dy  = (p.y - rect.top) / k - M;
			let d   = Math.hypot(dx, dy);
			if(Math.abs(d - geo.radius) <= geo.width / 2 + this.lensPad) {
				hit = { svg, dx, dy, d };
				break;
			};
		};
		if(!hit) return this.hideLens();

		let info = hit.svg._pie;
		let R    = info.geo.radius;
		let cap  = info.geo.caption;
		let lens = this.getLens();
		let { Rz, Mz } = this.zoomGeometry(info.geo);

		if(!lens.shown) {
			let theme = themeColors(hit.svg);
			lens.glass.style.background   = theme.bg;
			lens.caption.style.background = theme.bg;
			lens.caption.style.color      = theme.text;
		};
		if(lens.key !== info.sig || !lens.zoomed || !lens.zoomed.isConnected) {
			lens.key    = info.sig;
			lens.zoomed = this.makeZoomed(info.rows, info.geo);
			lens.view.textContent = '';
			lens.view.append(lens.zoomed);
		};

		// Position on the ring, clockwise from 12 o'clock
		let angle = Math.atan2(hit.dx, -hit.dy);
		let pos   = angle / (2 * Math.PI) * 100;
		if(pos < 0) pos += 100;
		// The same point in the magnified ring (the distance from the ring is not magnified)
		let rz = Rz + (hit.d - R);
		lens.zoomed.style.left = (D / 2 - (Mz + rz * Math.sin(angle))) + 'px';
		lens.zoomed.style.top  = (D / 2 - (Mz - rz * Math.cos(angle))) + 'px';

		// Slices within the visible section of the ring
		let half = (D / 2 / Z) / R / (2 * Math.PI) * 100;
		let near = info.rows.filter(r => r.value > 0 &&
			[ -100, 0, 100 ].some(s => (r.from + s < pos + half) && (r.to + s > pos - half)))
			.map(r => r.label);
		// The list always shows every parameter, those in the magnifier are emphasised
		lens.caption.style.display = (cap) ? '' : 'none';
		if(!cap) {
			this.hlLabels = near;
			let list = document.querySelector('.cpu-status-pie-list');
			if(list) this.markList(list);
		} else if(info.sig + '#' + near.join() !== lens.rowsKey) {
			lens.rowsKey = info.sig + '#' + near.join();
			lens.caption.textContent = '';
			info.rows.forEach(r => lens.caption.append(
				E('div', { 'class': near.includes(r.label) ? '' : 'dim' }, [
					this.swatch(r.color),
					`${r.label} ${this.pct(r.value)}`,
				])
			));
		};

		// The magnifier is centered on the pointer, the list of slices is below it
		lens.box.style.display = 'block';
		lens.shown = true;
		let left = Math.min(Math.max(4, p.x - D / 2), window.innerWidth - D - 4),
		    top  = Math.min(Math.max(4, p.y - D / 2), window.innerHeight - D - 4);
		lens.box.style.left = left + 'px';
		lens.box.style.top  = top + 'px';
		let capH = (cap) ? lens.caption.offsetHeight : 0;
		lens.box.classList.toggle('cpu-status-pie-lens-up',
			(top + D + 6 + capH > window.innerHeight - 4) && (top - 6 - capH > 4));
	},
};

// A view of the rings. total: the total (a big ring), otherwise one ring for each
// CPU. Under the rings: all parameters of the total.
const pieView = total => ({
	makeTable() {
		this.grid  = E('div', { 'class': 'cpu-status-pie-grid' });
		this.table = E('div', { 'class': 'cpu-status-pie' }, this.grid);
	},
	append(cpuNum, cpuLoadObj, cpuLoadFlag) {
		let isTotal = (cpuNum == Infinity);
		let rows    = (cpuLoadFlag) ? pie.rows(cpuLoadObj) : null;
		if(isTotal) this.table.append(pie.makeList(rows));
		if(isTotal != total) return;
		this.grid.append(
			pie.makeItem(total, (total) ? _('Total load') : _('CPU') + ' ' + cpuNum,
				rows, cpuLoadObj.loadAvg));
	},
});

return baseclass.extend({
	title             : _('CPU Load'),

	viewName          : 'cpu_status',

	availableViewModes: {
		0: [ 'allCPUs', _('Detailed load') ],
		1: [ 'eachCPU', _('Detailed load of each CPU') ],
	},

	viewMode          : 0,

	lastStatArray     : null,

	restoreSettingsFromLocalStorage() {
		let viewModeLocal = localStorage.getItem(`luci-app-${this.viewName}-viewMode`);
		if(viewModeLocal) {
			this.viewMode = Number(viewModeLocal);
		};
	},

	saveSettingsToLocalStorage(viewMode) {
		if(this.viewMode != viewMode) {
			localStorage.setItem(
				`luci-app-${this.viewName}-viewMode`, String(viewMode));
		};
	},

	parseProcData(data) {
		let cpuStatArray   = [];
		let statItemsArray = data.trim().split('\n').filter(s => s.startsWith('cpu'));

		for(let str of statItemsArray) {
			let arr = str.split(/\s+/).slice(0, 8);
			arr[0]  = (arr[0] == 'cpu') ? Infinity : arr[0].replace('cpu', '');
			cpuStatArray.push(arr.map(e => Number(e)));
		};

		cpuStatArray.sort((a, b) => a[0] - b[0]);

		return cpuStatArray;
	},

	calcCPULoad(cpuStatArray) {
		let retArray = [];
		cpuStatArray.forEach((c, i) => {
			let loadUser = 0,
			    loadNice = 0,
			    loadSys  = 0,
			    loadIdle = 0,
			    loadIo   = 0,
			    loadIrq  = 0,
			    loadSirq = 0,
			    loadAvg  = 0;
			if(this.lastStatArray !== null && this.lastStatArray.cpuNum == c.cpuNum) {
				let user = c[1] - this.lastStatArray[i][1],
				    nice = c[2] - this.lastStatArray[i][2],
				    sys  = c[3] - this.lastStatArray[i][3],
				    idle = c[4] - this.lastStatArray[i][4],
				    io   = c[5] - this.lastStatArray[i][5],
				    irq  = c[6] - this.lastStatArray[i][6],
				    sirq = c[7] - this.lastStatArray[i][7];
				let sum  = user + nice + sys + idle + io + irq + sirq;
				loadUser = Number((100 * user / sum).toFixed(1));
				loadNice = Number((100 * nice / sum).toFixed(1));
				loadSys  = Number((100 * sys / sum).toFixed(1));
				loadIdle = Number((100 * idle / sum).toFixed(1));
				loadIo   = Number((100 * io / sum).toFixed(1));
				loadIrq  = Number((100 * irq / sum).toFixed(1));
				loadSirq = Number((100 * sirq / sum).toFixed(1));
				loadAvg  = Math.round(100 * (user + nice + sys + io + irq + sirq) / sum);
			};
			retArray.push(
				{cpuNum: c[0], loadUser, loadNice, loadSys, loadIdle, loadIo, loadIrq, loadSirq, loadAvg});
		});
		return retArray;
	},

	allCPUs          : pieView(true),

	eachCPU          : pieView(false),

	makeCPUTable(cpuLoadArray) {
		let currentView = (this.availableViewModes[this.viewMode] !== undefined) ?
			this[this.availableViewModes[this.viewMode][0]] :
			this[this.availableViewModes[0][0]];
		currentView.makeTable();
		cpuLoadArray.forEach((c, i) => {
			currentView.append(c.cpuNum, c, (this.lastStatArray !== null));
		});
		return currentView.table;
	},

	load() {
		this.restoreSettingsFromLocalStorage();
		return L.resolveDefault(fs.read('/proc/stat'), null);
	},

	render(cpuData) {
		if(!cpuData) return;

		let cpuStatArray = this.parseProcData(cpuData);

		// For single-core CPU
		if(cpuStatArray.length == 2) {
			cpuStatArray = cpuStatArray.slice(1, 2);
			delete this.availableViewModes[1];
		};
		// A stored mode that does not exist (any more)
		if(this.availableViewModes[this.viewMode] === undefined) this.viewMode = 0;

		let cpuLoadArray = this.calcCPULoad(cpuStatArray);
		let modes        = this.availableViewModes;
		let cpuTable     = null;
		let sw = null, input, track, label;

		let select = value => {
			value = Number(value);
			this.saveSettingsToLocalStorage(value);
			this.viewMode = value;
			if(sw) {
				input.checked     = (value == 1);
				label.textContent = modes[value][1];
			};
			let newTable = this.makeCPUTable(cpuLoadArray);
			if(cpuTable) cpuTable.replaceWith(newTable);
			cpuTable = newTable;
		};

		// The view mode switch: off is the detailed load, on is the detailed
		// load of each CPU. None for a single-core CPU.
		if(modes[1] !== undefined) {
			input = E('input', {
				'type'      : 'checkbox',
				'role'      : 'switch',
				'class'     : 'cpu-status-switch-input',
				'aria-label': modes[1][1],
				'change'    : ev => select(ev.target.checked ? 1 : 0),
			});
			track = E('span', { 'class': 'cpu-status-switch-track', 'aria-hidden': 'true' });
			label = E('span', { 'class': 'cpu-status-switch-label' });
			sw    = E('label', {
				'class': 'cpu-status-switch',
			}, [ input, track, label ]);
			paintSwitch(sw);
		};

		select(this.viewMode);

		this.lastStatArray = cpuStatArray;

		let root = E('div', { 'class': 'cbi-section' }, [ sw, cpuTable ].filter(e => e));
		if(alignMargin !== null) shiftCard(root, alignMargin);
		if(sw) {
			// The old card is still in the page: if its switch has the keyboard
			// focus, the switch of the new card gets it.
			let focused = !!document.activeElement &&
				document.activeElement.classList.contains('cpu-status-switch-input');
			whenConnected(root, () => {
				if(switchDark === null) {
					switchDark = themeColors(sw).dark;
					switchAccent = themeAccent(root);
					paintSwitch(sw);
				};
				alignWithTitle(root, track);
				if(focused) input.focus({ preventScroll: true });
			});
		};
		return root;
	},
});
