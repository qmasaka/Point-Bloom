import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const W = 2048;
const SORT_ANIM = { hold: 0, wave: 1, beat: 2, breath: 3 };
const GAMMA_LUT = Float32Array.from({ length: 1025 }, (_, i) => Math.pow(i / 1024, 1 / 2.2));

export class PixelSortPart {
	_sortTick(rgbNew, u) {
		const P = this.state.layers.pixelsort;
		const pm = this.pm;
		const ok = this.state.source === 'media' && pm.ready && this.geometry?.attributes.position.count === pm.count;
		const pe = ok && P.on ? clamp(this._eff(P), 0, 1.5) : 0;
		if (pe <= 0.001) {
			u.uSort.value.x = 0;
			return;
		}
		const cols = pm.cols, rows = pm.rows, n = cols * rows;
		let S = this._sort;
		if (!S || S.n !== n) {
			S?.tex.dispose();
			const H = Math.ceil(n / W);
			const tex = new THREE.DataTexture(new Float32Array(W * H * 2), W, H, THREE.RGFormat, THREE.FloatType);
			tex.minFilter = tex.magFilter = THREE.NearestFilter;
			tex.generateMipmaps = false;
			S = this._sort = { n, tex, rgb: new Uint8Array(n * 3), hasRgb: false, sig: '', lum: new Float32Array(n), keys: new Uint32Array(Math.max(cols, rows)) };
		}
		if (rgbNew) {
			S.rgb.set(rgbNew);
			S.hasRgb = true;
		} else if (!S.hasRgb) {
			const sample = pm.sample();
			if (sample) {
				S.rgb.set(sample);
				S.hasRgb = true;
			}
		}
		const sig = [P.dir, P.rule, P.cut, P.cut2, P.order, P.minLen].join('|');
		if (S.hasRgb && (rgbNew || sig !== S.sig)) {
			S.sig = sig;
			this._sortCompute(S, P, cols, rows);
		}
		if (u.uSortTex.value !== S.tex) u.uSortTex.value = S.tex;
		u.uSort.value.set(pe, SORT_ANIM[P.anim] ?? 0, P.speed ?? 1, P.dir === 'v' ? 1 : 0);
		u.uSortP.value.set(n, cols, P.stretch ?? 1, P.glow ?? 0.3);
	}

	_sortCompute(S, P, cols, rows) {
		const { rgb, lum, keys } = S;
		const n = cols * rows;
		const kScale = 1024 / 255;
		for (let i = 0, k = 0; i < n; i++, k += 3) {
			const li = ((0.299 * rgb[k] + 0.587 * rgb[k + 1] + 0.114 * rgb[k + 2]) * kScale + 0.5) | 0;
			lum[i] = GAMMA_LUT[li > 1024 ? 1024 : li];
		}
		const cut = P.cut ?? 0.35, cut2 = P.cut2 ?? 0.85;
		const a = Math.min(cut, cut2), b = Math.max(cut, cut2);
		const rule = P.rule || 'bright';
		const mode = rule === 'bright' ? 0 : rule === 'dark' ? 1 : 2;
		const vert = P.dir === 'v';
		const lines = vert ? cols : rows;
		const len = vert ? rows : cols;
		const step = vert ? cols : 1;
		const lineStride = vert ? 1 : cols;
		const asp = this.pm.aspect || cols / rows;
		const Wd = asp >= 1 ? 2.2 : 2.2 * asp;
		const unit = vert ? -(Wd / asp) / rows : Wd / cols;
		const desc = P.order === 'down';
		const minLen = Math.max(2, Math.round(P.minLen ?? 4));
		const d = S.tex.image.data;
		const ch = vert ? 1 : 0;
		d.fill(0);
		for (let line = 0; line < lines; line++) {
			const base = line * lineStride;
			let j = 0;
			while (j < len) {
				const l0 = lum[base + j * step];
				if (!(mode === 0 ? l0 >= cut : mode === 1 ? l0 <= cut : l0 >= a && l0 <= b)) {
					j++;
					continue;
				}
				let e = j + 1;
				while (e < len) {
					const le = lum[base + e * step];
					if (!(mode === 0 ? le >= cut : mode === 1 ? le <= cut : le >= a && le <= b)) break;
					e++;
				}
				const m = e - j;
				if (m >= minLen) {
					for (let q = 0; q < m; q++) {
						const l16 = (lum[base + (j + q) * step] * 65535 + 0.5) | 0;
						keys[q] = (((desc ? 65535 - l16 : l16) << 16) | q) >>> 0;
					}
					const sub = keys.subarray(0, m);
					sub.sort();
					for (let q = 0; q < m; q++) {
						const from = j + (sub[q] & 0xffff);
						const p = base + from * step;
						d[p * 2 + ch] = (j + q - from) * unit;
					}
				}
				j = e;
			}
		}
		S.tex.needsUpdate = true;
	}
}
