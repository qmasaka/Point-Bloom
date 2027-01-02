import { evalAnimPoints } from '../../animation/anim-controller.js';

const ANCHORS = 1600;
const CELLS = 22;
const WEIGHTLESS = 1e-6;
const AXES = [0, 1, 2];

function blendPose(anim, i, out) {
	const { e, bones } = anim._post[anim.part[i]];
	let sum = 0;
	out.fill(0);
	if (bones) {
		for (let j = i * 4; j < i * 4 + 4; j++) {
			const weight = anim.bw[j];
			if (!(weight > 0)) continue;
			sum += weight;
			for (let c = 0; c < 16; c++) out[c] += weight * bones[anim.bi[j] * 16 + c];
		}
	}
	if (sum < WEIGHTLESS) return out.set(e);
	for (let c = 0; c < 16; c++) out[c] /= sum;
}

function invertPose(m, out, o) {
	const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m;
	const A = e * i - f * h, B = c * h - b * i, C = b * f - c * e;
	const det = a * A + d * B + g * C;
	if (Math.abs(det) < 1e-20) return false;
	const k = 1 / det;
	const r = [A * k, B * k, C * k, (f * g - d * i) * k, (a * i - c * g) * k, (c * d - a * f) * k, (d * h - e * g) * k, (b * g - a * h) * k, (a * e - b * d) * k];
	out.set(r, o);
	for (const n of AXES) out[o + 9 + n] = -(r[n] * x + r[n + 3] * y + r[n + 6] * z);
	return true;
}

export class PoseRig {
	constructor({ anim, norm, count }) {
		this.anim = anim;
		this.norm = norm;
		this.rest = new Float32Array(count * 3);
		evalAnimPoints(anim, norm, this.rest);
		this.ids = [];
		const inverse = [];
		const pose = new Float64Array(16);
		const back = new Float64Array(12);
		for (let a = 0; a < Math.min(ANCHORS, count); a++) {
			const i = Math.floor((a * count) / Math.min(ANCHORS, count));
			blendPose(anim, i, pose);
			if (!invertPose(pose, back, 0)) continue;
			this.ids.push(i);
			inverse.push(...back);
		}
		this.inverse = Float64Array.from(inverse);
	}

	_nearest(x, y, z) {
		let best = Infinity, found = 0;
		for (let a = 0; a < this.ids.length; a++) {
			const o = this.ids[a] * 3;
			const d = (this.rest[o] - x) ** 2 + (this.rest[o + 1] - y) ** 2 + (this.rest[o + 2] - z) ** 2;
			if (d < best) {
				best = d;
				found = a;
			}
		}
		return found;
	}

	bind(places, { min, max }) {
		if (!this.ids.length) return null;
		const { anim, norm, inverse, ids } = this;
		const count = places.length / 3;
		const size = AXES.map((c) => (max[c] - min[c]) / CELLS || 1);
		const anchors = new Map();
		const bound = { parts: anim.parts, part: new Uint16Array(count), bp: new Float32Array(count * 3), bi: new Uint16Array(count * 4), bw: new Float32Array(count * 4), bn: null };
		for (let i = 0; i < count; i++) {
			const o = i * 3;
			const [cx, cy, cz] = AXES.map((c) => Math.floor((places[o + c] - min[c]) / size[c]));
			const cell = ((cz + 2) * 64 + cy + 2) * 64 + cx + 2;
			let a = anchors.get(cell);
			if (a === undefined) {
				a = this._nearest(min[0] + (cx + 0.5) * size[0], min[1] + (cy + 0.5) * size[1], min[2] + (cz + 0.5) * size[2]);
				anchors.set(cell, a);
			}
			const source = ids[a];
			const r = a * 12;
			const x = places[o] / norm.k + norm.cx, y = places[o + 1] / norm.k + norm.cy, z = places[o + 2] / norm.k + norm.cz;
			bound.part[i] = anim.part[source];
			for (const c of AXES) bound.bp[o + c] = inverse[r + c] * x + inverse[r + 3 + c] * y + inverse[r + 6 + c] * z + inverse[r + 9 + c];
			for (let j = 0; j < 4; j++) {
				bound.bi[i * 4 + j] = anim.bi[source * 4 + j];
				bound.bw[i * 4 + j] = anim.bw[source * 4 + j];
			}
		}
		return bound;
	}

	move(bound, out) {
		evalAnimPoints(bound, this.norm, out);
	}
}
