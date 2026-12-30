import * as THREE from 'three';
import { killSplats, reviveSplats, splatSrcOf, writeSplatColors } from './splat-tools.js';
import { h, screenRect } from '../core/util.js';

const BRUSH_CELL = 32;
const PROJECT_MARGIN = 50;

export class PointEditor {
	constructor(app) {
		this.app = app;
		this.active = false;
		this.tool = 'brush';
		this.mode = 'add';
		this.radius = 36;
		this.through = false;
		this.obj = null;
		this.sel = null;
		this.count = 0;
		this._proj = null;
		this._drag = null;
		this._raf = 0;
		this._selectionChanges = [];
		this._cursor = h('div', { class: 'pe-cursor', hidden: true });
		this._rect = h('div', { class: 'pe-rect', hidden: true });
		this._lasso = h('canvas', { class: 'pe-lasso', hidden: true });
		document.getElementById('viewport').append(this._cursor, this._rect, this._lasso);
		const el = app.viewport.canvas;
		el.addEventListener('pointerdown', (e) => this._down(e));
		el.addEventListener('pointermove', (e) => this._move(e));
		el.addEventListener('pointerup', (e) => this._up(e));
		el.addEventListener('pointercancel', (e) => this._up(e));
		el.addEventListener('pointerleave', () => (this._cursor.hidden = true));
		window.addEventListener('keydown', (e) => this._key(e), true);
		app.bus.on('tool', () => this._syncTool());
		app.bus.on('selection', () => this.retarget());
		app.bus.on('scene', () => this.retarget());
	}

	candidates() {
		return this.app.viewport.root.children.filter((c) => c.isPoints && !c.userData.helper && !c.userData.media && c.visible && c.geometry.attributes.position);
	}

	target() {
		const o = this.app.model.selected;
		if (o && o.isPoints && !o.userData.helper && !o.userData.media && o.geometry.attributes.position) return o;
		if (o) return null;
		const cand = this.candidates();
		return cand.length === 1 ? cand[0] : null;
	}

	retarget() {
		if (this.active && this.app.model.selected?.userData.media) {
			this._mediaNotice();
			this.setActive(false);
		}
		const t = this.target();
		const g = t?.geometry;
		if (t === this.obj && g === this._geometry) return;
		this._clearOverlay();
		this.obj = t;
		this._geometry = g;
		this.sel = g ? new Uint8Array(g.attributes.position.count) : null;
		this.count = 0;
		this._proj = null;
		this._drag = null;
		this._selectionChanges = [];
		this._fullSelectionUpdate = false;
		this._rect.hidden = true;
		this._lassoOff();
		this._emit();
	}

	get isPointTool() {
		return this.app.model.tool === 'psel';
	}

	setActive(on) {
		const model = this.app.model;
		if (on) model.setTool('psel');
		else if (this.isPointTool) model.setTool(this._back || 'select');
	}

	setTool(t) {
		this.tool = t;
		if (!this.active) this.setActive(true);
		else this._emit();
	}

	_syncTool() {
		const model = this.app.model;
		const on = this.isPointTool;
		if (!on) this._back = model.tool;
		if (on === this.active) {
			if (on) this._emit();
			return;
		}
		if (on) {
			const found = this.target();
			if (found && model.selected !== found) model.select(found);
			if (!this.target()) {
				if (model.selected?.userData.media) this._mediaNotice();
				else this.app.toast('Выберите облако точек в сцене, чтобы править его точки', 'info', 2600);
				model.setTool(this._back || 'select');
				return;
			}
			this.active = true;
			this.retarget();
			if (this.app.settings.display !== 'points') this.app.setDisplay('points');
		} else {
			this.active = false;
			this._projPool = null;
			this._cursor.hidden = true;
			this._rect.hidden = true;
			this._lassoOff();
			this._drag = null;
		}
		this.app.nav.paintLock = this.active;
		this.app.viewport.container.classList.toggle('pe-active', this.active);
		this._emit();
	}

	_mediaNotice() {
		this.app.toast('Точки живого фото или видео править нельзя: сохраните кадр в сцену', 'info', 2600);
	}

	_emit() {
		this.app.bus.emit('pointedit');
		this.app.viewport.invalidate();
	}

	_project() {
		const vp = this.app.viewport;
		const o = this.obj;
		const cam = vp.camera;
		cam.updateMatrixWorld();
		o.updateWorldMatrix(true, false);
		const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(o.matrixWorld);
		const e = m.elements;
		const r = screenRect(vp.canvas);
		const W = r.width;
		const H = r.height;
		const pos = o.geometry.attributes.position;
		const hideAttr = o.geometry.attributes.aHide;
		const hide = hideAttr ? hideAttr.array : null;
		const n = pos.count;
		const a = pos.array;
		const pool = this._projPool || (this._projPool = { cap: 0 });
		if (pool.cap < n) {
			pool.cap = n;
			pool.sx = new Float32Array(n);
			pool.sy = new Float32Array(n);
			pool.sd = new Float32Array(n);
			pool.ok = new Uint8Array(n);
			pool.vis = new Uint8Array(n);
			pool.next = new Int32Array(n);
		}
		const { sx, sy, sd, ok, vis } = pool;
		ok.fill(0, 0, n);
		vis.fill(0, 0, n);
		const ortho = cam.isOrthographicCamera;
		const cell = 3;
		const gw = Math.ceil(W / cell) + 1;
		const gh = Math.ceil(H / cell) + 1;
		if (!pool.grid || pool.grid.length < gw * gh) pool.grid = new Float32Array(gw * gh);
		const grid = pool.grid;
		grid.fill(Infinity, 0, gw * gh);
		let dmin = Infinity;
		let dmax = -Infinity;
		for (let i = 0; i < n; i++) {
			if (hide && hide[i] > 0.5) continue;
			const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
			const w = e[3] * x + e[7] * y + e[11] * z + e[15];
			if (w <= 1e-6) continue;
			const px = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * 0.5 + 0.5) * W;
			const py = (1 - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w * 0.5 + 0.5)) * H;
			const d = ortho ? e[2] * x + e[6] * y + e[10] * z + e[14] : w;
			sx[i] = px;
			sy[i] = py;
			sd[i] = d;
			if (px < -PROJECT_MARGIN || py < -PROJECT_MARGIN || px > W + PROJECT_MARGIN || py > H + PROJECT_MARGIN) continue;
			ok[i] = 1;
			if (d < dmin) dmin = d;
			if (d > dmax) dmax = d;
			const gi = Math.max(0, Math.min(gh - 1, (py / cell) | 0)) * gw + Math.max(0, Math.min(gw - 1, (px / cell) | 0));
			if (d < grid[gi]) grid[gi] = d;
		}
		const tol = (dmax - dmin) * 0.025 + 1e-6;
		const cols = Math.ceil((W + PROJECT_MARGIN * 2) / BRUSH_CELL) + 1;
		const rows = Math.ceil((H + PROJECT_MARGIN * 2) / BRUSH_CELL) + 1;
		if (!pool.head || pool.head.length < cols * rows) pool.head = new Int32Array(cols * rows);
		const { head, next } = pool;
		head.fill(-1, 0, cols * rows);
		for (let i = 0; i < n; i++) {
			if (!ok[i]) continue;
			const gi = Math.max(0, Math.min(gh - 1, (sy[i] / cell) | 0)) * gw + Math.max(0, Math.min(gw - 1, (sx[i] / cell) | 0));
			if (sd[i] <= grid[gi] + tol) vis[i] = 1;
			const bin = Math.floor((sy[i] + PROJECT_MARGIN) / BRUSH_CELL) * cols + Math.floor((sx[i] + PROJECT_MARGIN) / BRUSH_CELL);
			next[i] = head[bin];
			head[bin] = i;
		}
		this._proj = { sx, sy, ok, vis, head, next, cols, rows, left: r.left, top: r.top, n };
	}

	_down(e) {
		if (!this.active || e.button !== 0 || e.altKey || !this.obj || this.app.ui.workspace !== 'edit') return;
		e.preventDefault();
		e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
		this._project();
		const remove = this.mode === 'sub' || e.ctrlKey || e.metaKey;
		this._drag = { x0: e.clientX, y0: e.clientY, remove, id: e.pointerId, path: [[e.clientX, e.clientY]] };
		if (this.tool === 'brush') this._brush(e.clientX, e.clientY, remove);
	}

	_scale() {
		return this._cursor?.currentCSSZoom || parseFloat(document.documentElement.style.zoom) || parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-scale')) || 1;
	}

	_move(e) {
		if (!this.active) return;
		const r = screenRect(this.app.viewport.canvas);
		const vpEl = document.getElementById('viewport');
		const vpR = vpEl ? screenRect(vpEl) : r;
		const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
		const scale = this._scale();
		if (this.tool === 'brush' && this.obj && !e.altKey) {
			const d = this.radius * 2;
			const s = this._cursor.style;
			s.width = s.height = d + 'px';
			s.left = (e.clientX - vpR.left) / scale - d / 2 + 'px';
			s.top = (e.clientY - vpR.top) / scale - d / 2 + 'px';
			this._cursor.hidden = !inside;
		} else this._cursor.hidden = true;
		const d = this._drag;
		if (!d) return;
		if (this.tool === 'brush') this._brush(e.clientX, e.clientY, d.remove);
		else if (this.tool === 'lasso') {
			const last = d.path[d.path.length - 1];
			if (Math.hypot(e.clientX - last[0], e.clientY - last[1]) >= 3) d.path.push([e.clientX, e.clientY]);
			this._lassoDraw(d.path, d.remove);
		} else {
			const s = this._rect.style;
			const l = Math.min(d.x0, e.clientX), t = Math.min(d.y0, e.clientY);
			s.left = (l - vpR.left) / scale + 'px';
			s.top = (t - vpR.top) / scale + 'px';
			s.width = Math.abs(e.clientX - d.x0) / scale + 'px';
			s.height = Math.abs(e.clientY - d.y0) / scale + 'px';
			this._rect.hidden = false;
			this._rect.classList.toggle('is-sub', d.remove);
		}
	}

	_up(e) {
		const d = this._drag;
		if (!d) return;
		this._drag = null;
		if (this.tool === 'lasso') {
			this._lassoOff();
			const path = d.path;
			if (path.length >= 3) {
				let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
				for (const [x, y] of path) {
					if (x < x0) x0 = x;
					if (y < y0) y0 = y;
					if (x > x1) x1 = x;
					if (y > y1) y1 = y;
				}
				const m = path.length;
				this._apply((x, y) => {
					if (x < x0 || x > x1 || y < y0 || y > y1) return false;
					let inside = false;
					for (let i = 0, j = m - 1; i < m; j = i++) {
						const xi = path[i][0], yi = path[i][1], xj = path[j][0], yj = path[j][1];
						if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
					}
					return inside;
				}, d.remove, [x0, y0, x1, y1]);
			}
		} else if (this.tool === 'rect') {
			this._rect.hidden = true;
			const rx0 = Math.min(d.x0, e.clientX), rx1 = Math.max(d.x0, e.clientX);
			const ry0 = Math.min(d.y0, e.clientY), ry1 = Math.max(d.y0, e.clientY);
			this._apply((x, y) => x >= rx0 && x <= rx1 && y >= ry0 && y <= ry1, d.remove, [rx0, ry0, rx1, ry1]);
		}
	}

	_lassoDraw(path, remove) {
		const cv = this._lasso;
		const vp = screenRect(document.getElementById('viewport'));
		if (cv.width !== Math.round(vp.width) || cv.height !== Math.round(vp.height)) {
			cv.width = Math.round(vp.width);
			cv.height = Math.round(vp.height);
		}
		cv.hidden = false;
		const g = cv.getContext('2d');
		g.clearRect(0, 0, cv.width, cv.height);
		g.beginPath();
		path.forEach(([x, y], i) => (i ? g.lineTo(x - vp.left, y - vp.top) : g.moveTo(x - vp.left, y - vp.top)));
		g.closePath();
		const c = remove ? '255,107,107' : '229,138,69';
		g.fillStyle = `rgba(${c},0.14)`;
		g.fill();
		g.lineWidth = 1.5;
		g.setLineDash([6, 4]);
		g.strokeStyle = `rgb(${c})`;
		g.stroke();
	}
	_lassoOff() {
		this._lasso.hidden = true;
	}

	_vpLeft() {
		return screenRect(document.getElementById('viewport')).left;
	}
	_vpTop() {
		return screenRect(document.getElementById('viewport')).top;
	}

	_brush(cx, cy, remove) {
		const scale = this._scale();
		const r = this.radius * scale;
		const r2 = r * r;
		this._apply((x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2, remove, [cx - r, cy - r, cx + r, cy + r]);
	}

	_apply(inside, remove, bounds) {
		const P = this._proj;
		if (!P || !this.sel) return;
		const sel = this.sel;
		const flag = this.through ? P.ok : P.vis;
		let changed = 0;
		const v = remove ? 0 : 1;
		const test = (i) => {
			if (!flag[i] || sel[i] === v) return;
			if (inside(P.sx[i] + P.left, P.sy[i] + P.top)) {
				sel[i] = v;
				if (!this._fullSelectionUpdate) this._selectionChanges.push(i);
				changed++;
			}
		};
		if (bounds) {
			const cellOf = (x, start) => Math.floor((x - start + PROJECT_MARGIN) / BRUSH_CELL);
			const x0 = Math.max(0, cellOf(bounds[0], P.left));
			const y0 = Math.max(0, cellOf(bounds[1], P.top));
			const x1 = Math.min(P.cols - 1, cellOf(bounds[2], P.left));
			const y1 = Math.min(P.rows - 1, cellOf(bounds[3], P.top));
			for (let y = y0; y <= y1; y++) {
				for (let x = x0; x <= x1; x++) {
					for (let i = P.head[y * P.cols + x]; i >= 0; i = P.next[i]) test(i);
				}
			}
		} else {
			for (let i = 0; i < P.n; i++) test(i);
		}
		if (!changed) return;
		this.count += remove ? -changed : changed;
		this._dirty();
	}

	_key(e) {
		if (!this.active || this.app.ui.workspace !== 'edit') return;
		const t = e.target;
		if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
		const mod = e.ctrlKey || e.metaKey;
		const stop = () => {
			e.preventDefault();
			e.stopImmediatePropagation();
		};
		if (e.code === 'Escape') {
			stop();
			this.setActive(false);
		} else if (e.code === 'Delete' || e.code === 'Backspace' || (e.code === 'KeyX' && !mod)) {
			if (!this.obj) return;
			stop();
			if (this.count) this.deleteSelected();
			else this.app.toast('Сначала выберите точки', 'info', 1600);
		} else if (mod && e.code === 'KeyA') {
			stop();
			this.selectAll();
		} else if (mod && e.code === 'KeyI') {
			stop();
			this.invert();
		} else if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
			stop();
			this.radius = Math.max(4, Math.min(200, Math.round(this.radius * (e.code === 'BracketRight' ? 1.15 : 0.87))));
			this._emit();
		}
	}

	selectAll() {
		if (!this.sel || this.count === this.sel.length) return;
		this.sel.fill(1);
		this.count = this.sel.length;
		this._dirty(true);
	}
	clear() {
		if (!this.sel || !this.count) return;
		this.sel.fill(0);
		this.count = 0;
		this._dirty(true);
	}
	invert() {
		if (!this.sel) return;
		for (let i = 0; i < this.sel.length; i++) this.sel[i] = this.sel[i] ? 0 : 1;
		this.count = this.sel.length - this.count;
		this._dirty(true);
	}

	_dirty(all = false) {
		if (all) {
			this._selectionChanges.length = 0;
			this._fullSelectionUpdate = true;
		}
		if (this._raf) return;
		this._raf = requestAnimationFrame(() => {
			this._raf = 0;
			this._writeOverlay();
			this._emit();
		});
	}

	_writeOverlay() {
		const g = this._geometry;
		const changes = this._selectionChanges;
		if (!g || !this.sel || (!this._fullSelectionUpdate && !changes.length)) return;
		let a = g.attributes.aSel;
		if (!a || a.count !== this.sel.length) {
			a = new THREE.BufferAttribute(new Float32Array(this.sel.length), 1);
			a.setUsage(THREE.DynamicDrawUsage);
			g.setAttribute('aSel', a);
		}
		if (this._fullSelectionUpdate) {
			a.array.set(this.sel);
			a.clearUpdateRanges();
			a.addUpdateRange(0, a.count);
		} else {
			changes.sort((a, b) => a - b);
			let start = changes[0];
			let end = start;
			for (const i of changes) {
				a.array[i] = this.sel[i];
				if (i - end > 1 && a.updateRanges.length < 128) {
					a.addUpdateRange(start, end - start + 1);
					start = i;
				}
				end = i;
			}
			a.addUpdateRange(start, end - start + 1);
			if (a.updateRanges.length > 128) {
				const lo = Math.min(...a.updateRanges.map((r) => r.start));
				const hi = Math.max(...a.updateRanges.map((r) => r.start + r.count));
				a.clearUpdateRanges();
				a.addUpdateRange(lo, hi - lo);
			}
		}
		changes.length = 0;
		this._fullSelectionUpdate = false;
		a.needsUpdate = true;
	}

	_clearOverlay() {
		const a = this._geometry?.attributes.aSel;
		if (a) {
			a.array.fill(0);
			a.clearUpdateRanges();
			a.addUpdateRange(0, a.count);
			a.needsUpdate = true;
		}
	}

	deleteSelected() {
		const o = this.obj;
		if (!o || !this.count) return;
		const app = this.app;
		const n = this.sel.length;
		const keep = new Uint32Array(n - this.count);
		for (let i = 0, k = 0; i < n; i++) if (!this.sel[i]) keep[k++] = i;
		const oldG = o.geometry;
		const oldAnim = o.userData.animPts || null;
		const newG = new THREE.BufferGeometry();
		for (const [name, a] of Object.entries(oldG.attributes)) {
			if (name === 'aSel') continue;
			const sz = a.itemSize;
			const out = new a.array.constructor(keep.length * sz);
			for (let k = 0; k < keep.length; k++) for (let j = 0; j < sz; j++) out[k * sz + j] = a.array[keep[k] * sz + j];
			newG.setAttribute(name, new THREE.BufferAttribute(out, sz, a.normalized));
		}
		let newAnim = oldAnim;
		if (oldAnim) {
			newAnim = { ...oldAnim };
			for (const [k, v] of Object.entries(oldAnim)) {
				if (k === 'parts' || !ArrayBuffer.isView(v) || v.length % n !== 0) continue;
				const sz = v.length / n;
				const out = new v.constructor(keep.length * sz);
				for (let q = 0; q < keep.length; q++) for (let j = 0; j < sz; j++) out[q * sz + j] = v[keep[q] * sz + j];
				newAnim[k] = out;
			}
		}
		const removed = this.count;
		const splat = o.userData.splat ? o : null;
		let killed = null;
		if (splat) {
			const sel = [];
			for (let i = 0; i < n; i++) if (this.sel[i]) sel.push(i);
			killed = killSplats(splat, Uint32Array.from(sel));
		}
		const apply = (g, anim) => {
			o.geometry = g;
			o.userData.animPts = anim;
			g.computeBoundingSphere();
			if (g.attributes.aSel) {
				g.attributes.aSel.array.fill(0);
				g.attributes.aSel.clearUpdateRanges();
				g.attributes.aSel.addUpdateRange(0, g.attributes.aSel.count);
				g.attributes.aSel.needsUpdate = true;
			}
			app.model.changed({ display: false });
			app.bus.emit('geometry');
			this._emit();
		};
		app.history.push(
			{
				label: 'Удаление точек',
				redo: () => {
					if (killed) {
						const S = splat.userData.splat;
						for (const i of killed) S.src.dead[i] = 1;
						S.available -= killed.length;
						S.shown = newG.attributes.position.count;
					}
					apply(newG, newAnim);
				},
				undo: () => {
					if (killed) {
						reviveSplats(splat, killed);
						const S = splat.userData.splat;
						S.available += killed.length;
						S.shown = oldG.attributes.position.count;
					}
					apply(oldG, oldAnim);
				},
			},
			true
		);
		app.toast(`Удалено точек: ${removed.toLocaleString('ru')}`, 'ok', 1800);
	}

	paintSelected(hex, strength = 1) {
		const o = this.obj;
		if (!o || !this.count) return;
		const app = this.app;
		const g = o.geometry;
		let col = g.attributes.color;
		const n = this.sel.length;
		if (!col) {
			col = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3);
			g.setAttribute('color', col);
		}
		const idx = [];
		for (let i = 0; i < n; i++) if (this.sel[i]) idx.push(i);
		const ids = Uint32Array.from(idx);
		const before = new Float32Array(ids.length * 3);
		const after = new Float32Array(ids.length * 3);
		const c = new THREE.Color(hex);
		const s = Math.max(0, Math.min(1, strength));
		const arr = col.array;
		for (let k = 0; k < ids.length; k++) {
			const i = ids[k] * 3;
			for (let j = 0; j < 3; j++) {
				before[k * 3 + j] = arr[i + j];
				const target = j === 0 ? c.r : j === 1 ? c.g : c.b;
				after[k * 3 + j] = arr[i + j] * (1 - s) + target * s;
			}
		}
		const srcIds = o.userData.splat ? splatSrcOf(o, ids) : null;
		const write = (vals) => {
			const current = o.geometry;
			const color = current.attributes.color;
			if (srcIds) writeSplatColors(o, srcIds, vals);
			if (!color || (current !== g && !srcIds)) return;
			const a = color.array;
			if (current === g) {
				for (let k = 0; k < ids.length; k++) for (let j = 0; j < 3; j++) a[ids[k] * 3 + j] = vals[k * 3 + j];
			} else if (current.attributes.aSplat) {
				const bySource = new Map();
				for (let k = 0; k < srcIds.length; k++) bySource.set(srcIds[k], k * 3);
				const shown = current.attributes.aSplat.array;
				for (let i = 0; i < shown.length; i++) {
					const k = bySource.get(shown[i]);
					if (k !== undefined) for (let j = 0; j < 3; j++) a[i * 3 + j] = vals[k + j];
				}
			} else return;
			color.needsUpdate = true;
			this._emit();
		};
		app.history.push({ label: 'Перекраска точек', redo: () => write(after), undo: () => write(before) }, true);
		this.clear();
		app.toast(`Закрашено точек: ${ids.length.toLocaleString('ru')}`, 'ok', 1800);
		const pt = app.settings.point;
		if (pt.color !== 'texture') {
			pt.color = 'texture';
			app.saveSettings();
			app.bus.emit('pointsettings');
			app.toast('Цвет точек переключён на «Текстура»: иначе перекраска не видна', 'info', 2600);
		}
	}
}
