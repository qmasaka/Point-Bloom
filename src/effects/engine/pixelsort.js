import { clamp } from '../../core/util.js';

const SORT_ANIM = { hold: 0, wave: 1, beat: 2, breath: 3 };
const LEVELS = 1025;
const SHORT_RUN = 40;
const GAMMA_LUT = Float32Array.from({ length: LEVELS }, (_, i) => Math.pow(i / 1024, 1 / 2.2));
const RED = Float64Array.from({ length: 256 }, (_, i) => 0.299 * i);
const GREEN = Float64Array.from({ length: 256 }, (_, i) => 0.587 * i);
const BLUE = Float64Array.from({ length: 256 }, (_, i) => 0.114 * i);
const rankOf = new Uint16Array(LEVELS);
const buckets = new Uint32Array(LEVELS + 1);

function sortRun(ranks, order, size) {
	if (size <= SHORT_RUN) {
		for (let i = 0; i < size; i++) {
			const rank = ranks[i];
			let j = i - 1;
			while (j >= 0 && ranks[order[j]] > rank) {
				order[j + 1] = order[j];
				j--;
			}
			order[j + 1] = i;
		}
		return;
	}
	let low = LEVELS, high = 0;
	for (let i = 0; i < size; i++) {
		const rank = ranks[i];
		if (rank < low) low = rank;
		if (rank > high) high = rank;
		buckets[rank]++;
	}
	let total = 0;
	for (let rank = low; rank <= high; rank++) {
		const amount = buckets[rank];
		buckets[rank] = total;
		total += amount;
	}
	for (let i = 0; i < size; i++) order[buckets[ranks[i]]++] = i;
	buckets.fill(0, low, high + 1);
}

export class PixelSortPart {
	_sortTick(rgbNew, u, phase) {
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
			S = this._sort = { n, rgb: new Uint8Array(n * 3), hasRgb: false, sig: '', ranks: new Uint16Array(n), run: new Uint16Array(Math.max(cols, rows)), order: new Uint32Array(Math.max(cols, rows)) };
		}
		const texture = this._pointTex(n, this._sculpting());
		if (rgbNew) {
			S.rgb.set(pm.shown(rgbNew));
			S.hasRgb = true;
		} else if (!S.hasRgb) {
			const sample = pm.shown();
			if (sample) {
				S.rgb.set(sample);
				S.hasRgb = true;
			}
		}
		const sig = [P.dir, P.rule, P.cut, P.cut2, P.order, P.minLen].join('|');
		if (S.hasRgb && (rgbNew || sig !== S.sig)) {
			S.sig = sig;
			this._sortCompute(S, P, cols, rows, texture);
		}
		u.uSort.value.set(pe, SORT_ANIM[P.anim] ?? 0, phase, P.dir === 'v' ? 1 : 0);
		u.uSortP.value.set(n, cols, P.stretch ?? 1, P.glow ?? 0.3);
	}

	_sortCompute(S, P, cols, rows, { tex, data: d }) {
		const { rgb, ranks, run, order } = S;
		const n = cols * rows;
		const cut = P.cut ?? 0.35, cut2 = P.cut2 ?? 0.85;
		const a = Math.min(cut, cut2), b = Math.max(cut, cut2);
		const rule = P.rule || 'bright';
		const down = P.order === 'down';
		for (let i = 0; i < LEVELS; i++) {
			const light = GAMMA_LUT[i];
			const inside = rule === 'bright' ? light >= cut : rule === 'dark' ? light <= cut : light >= a && light <= b;
			rankOf[i] = inside ? (down ? LEVELS - i : i + 1) : 0;
		}
		const kScale = 1024 / 255;
		for (let i = 0, k = 0; i < n; i++, k += 3) {
			const level = ((RED[rgb[k]] + GREEN[rgb[k + 1]] + BLUE[rgb[k + 2]]) * kScale + 0.5) | 0;
			ranks[i] = rankOf[level > 1024 ? 1024 : level];
		}
		const vert = P.dir === 'v';
		const lines = vert ? cols : rows;
		const len = vert ? rows : cols;
		const step = vert ? cols : 1;
		const lineStride = vert ? 1 : cols;
		const asp = this.pm.aspect || cols / rows;
		const Wd = asp >= 1 ? 2.2 : 2.2 * asp;
		const unit = vert ? -(Wd / asp) / rows : Wd / cols;
		const minLen = Math.max(2, Math.round(P.minLen ?? 4));
		const ch = vert ? 1 : 0;
		for (let i = 0; i < n; i++) d[i * 4] = d[i * 4 + 1] = 0;
		for (let line = 0; line < lines; line++) {
			const base = line * lineStride;
			let j = 0;
			while (j < len) {
				let rank = ranks[base + j * step];
				if (!rank) {
					j++;
					continue;
				}
				let size = 0;
				while (rank) {
					run[size++] = rank;
					rank = j + size < len ? ranks[base + (j + size) * step] : 0;
				}
				if (size >= minLen) {
					sortRun(run, order, size);
					for (let q = 0; q < size; q++) d[(base + (j + order[q]) * step) * 4 + ch] = (q - order[q]) * unit;
				}
				j += size;
			}
		}
		tex.needsUpdate = true;
	}
}
