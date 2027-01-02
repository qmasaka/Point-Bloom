import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const STEP = 1 / 30;
const WIDTH = 256;
const EMPTY = -1;
const REST_LEVEL = 0.5;
const RENEWAL = 0.0025;

export const SLIME_STYLES = {
	net: { angle: 0.62, reach: 3.4, turn: 0.62, fade: 0.9, spread: 0.24, crowd: 3 },
	veins: { angle: 0.36, reach: 5.2, turn: 0.4, fade: 0.92, spread: 0.4, crowd: 4.5 },
	lace: { angle: 0.95, reach: 2.3, turn: 0.9, fade: 0.86, spread: 0.14, crowd: 2.4 },
};

const shellOffsets = [];
for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy || dz) shellOffsets.push([dx, dy, dz]);

function cellAt(x, y, z, w, h, d) {
	if (x < -0.5 || y < -0.5 || z < -0.5) return -1;
	const cx = (x + 0.5) | 0, cy = (y + 0.5) | 0, cz = (z + 0.5) | 0;
	return cx >= w || cy >= h || cz >= d ? -1 : cx + w * (cy + h * cz);
}

export class SlimeMold {
	constructor(geometry, { position, normal }, flat) {
		this.geometry = geometry;
		this.flat = flat;
		this.clock = 0;
		this.seed = (Math.random() * 0x7fffffff) | 1;
		const pos = position.array;
		const nrm = normal.array;
		const vis = geometry.attributes.aVis;
		const hide = geometry.attributes.aHide.array;
		const count = pos.length / 3;
		const lo = [Infinity, Infinity, Infinity];
		const hi = [-Infinity, -Infinity, -Infinity];
		const usable = (i) => vis.getY(i) > 0.01 && hide[i] <= 0.5;
		let seen = 0;
		for (let i = 0; i < count; i++) {
			if (!usable(i)) continue;
			seen++;
			for (let k = 0; k < 3; k++) {
				const v = pos[i * 3 + k];
				if (v < lo[k]) lo[k] = v;
				if (v > hi[k]) hi[k] = v;
			}
		}
		if (!seen) lo.fill(0), hi.fill(0.1);
		const longest = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 0.1);
		const side = flat ? 110 : clamp(Math.sqrt(seen) / 4.6, 34, 84);
		this.scale = side / longest;
		this.origin = lo.map((v) => v - 1.5 / this.scale);
		this.dims = lo.map((v, k) => Math.max(3, Math.ceil((hi[k] - v) * this.scale) + 4));
		const [nx, ny, nz] = this.dims;
		const total = nx * ny * nz;
		this.trail = new Float32Array(total).fill(EMPTY);
		this.normals = new Float32Array(total * 3);
		this.output = new Float32Array(WIDTH * Math.ceil(total / 4 / WIDTH) * 4).fill(EMPTY);
		this.cells = [];
		for (let i = 0; i < count; i++) {
			if (!usable(i)) continue;
			const id = cellAt((pos[i * 3] - this.origin[0]) * this.scale, (pos[i * 3 + 1] - this.origin[1]) * this.scale, (pos[i * 3 + 2] - this.origin[2]) * this.scale, nx, ny, nz);
			if (this.trail[id] < 0) {
				this.trail[id] = 0;
				this.cells.push(id);
			}
			for (let k = 0; k < 3; k++) this.normals[id * 3 + k] += nrm[i * 3 + k];
		}
		this._settleNormals(lo, hi);
		this._connect();
		this.texture = new THREE.DataTexture(this.output, WIDTH, this.output.length / 4 / WIDTH, THREE.RGBAFormat, THREE.FloatType);
		this.reset();
	}

	_settleNormals(lo, hi) {
		const [nx, ny] = this.dims;
		const mid = lo.map((v, k) => ((v + hi[k]) / 2 - this.origin[k]) * this.scale);
		for (const id of this.cells) {
			const j = id * 3;
			const n = this.normals;
			let len = Math.hypot(n[j], n[j + 1], n[j + 2]);
			if (this.flat) {
				n[j] = n[j + 1] = 0;
				n[j + 2] = len = 1;
			} else if (len < 1e-3) {
				n[j] = (id % nx) - mid[0];
				n[j + 1] = (Math.floor(id / nx) % ny) - mid[1];
				n[j + 2] = Math.floor(id / (nx * ny)) - mid[2];
				len = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1;
			}
			for (let k = 0; k < 3; k++) n[j + k] /= len;
		}
	}

	_connect() {
		const [nx, ny, nz] = this.dims;
		this.links = new Int32Array(this.cells.length * 12).fill(-1);
		this.cells.forEach((id, i) => {
			const x = id % nx, y = Math.floor(id / nx) % ny, z = Math.floor(id / (nx * ny));
			let n = 0;
			for (const [dx, dy, dz] of shellOffsets) {
				if (n >= 12) break;
				if (x + dx < 0 || y + dy < 0 || z + dz < 0 || x + dx >= nx || y + dy >= ny || z + dz >= nz) continue;
				const other = id + dx + nx * (dy + ny * dz);
				if (this.trail[other] >= 0) this.links[i * 12 + n++] = other;
			}
		});
		this.next = new Float32Array(this.cells.length);
	}

	reset() {
		const amount = clamp(Math.round(this.cells.length * 0.6), 300, 16000);
		this.at = new Float32Array(amount * 3);
		this.way = new Float32Array(amount * 3);
		for (const id of this.cells) this.trail[id] = this._random() * 0.2;
		for (let a = 0; a < amount; a++) this._replace(a);
		this.mean = 0.3;
		this.clock = 0;
		for (let i = 0; i < 24; i++) this._advance(SLIME_STYLES.net, 1, 0.5);
		this._write();
	}

	_random() {
		let s = this.seed;
		s ^= s << 13;
		s ^= s >>> 17;
		s ^= s << 5;
		this.seed = s;
		return (s >>> 0) / 4294967296;
	}

	_place(a, id) {
		const [nx, ny] = this.dims;
		const j = a * 3;
		this.at[j] = (id % nx) + this._random() * 0.8 - 0.4;
		this.at[j + 1] = (Math.floor(id / nx) % ny) + this._random() * 0.8 - 0.4;
		this.at[j + 2] = Math.floor(id / (nx * ny)) + (this.flat ? 0 : this._random() * 0.8 - 0.4);
		this._randomWay(a, id);
	}

	_randomWay(a, id) {
		const j = a * 3, m = id * 3;
		const n = this.normals, w = this.way;
		let x = this._random() - 0.5, y = this._random() - 0.5, z = this._random() - 0.5;
		const d = x * n[m] + y * n[m + 1] + z * n[m + 2];
		x -= d * n[m];
		y -= d * n[m + 1];
		z -= d * n[m + 2];
		const len = Math.sqrt(x * x + y * y + z * z) || 1;
		w[j] = x / len;
		w[j + 1] = y / len;
		w[j + 2] = z / len;
	}

	_replace(a) {
		this._place(a, this.cells[Math.floor(this._random() * this.cells.length)] ?? 0);
	}

	feed(point, radius, dose) {
		const r = radius * this.scale;
		const cx = (point.x - this.origin[0]) * this.scale, cy = (point.y - this.origin[1]) * this.scale, cz = (point.z - this.origin[2]) * this.scale;
		const [nx, ny, nz] = this.dims;
		for (let z = Math.max(0, Math.floor(cz - r)); z <= Math.min(nz - 1, Math.ceil(cz + r)); z++) {
			for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(ny - 1, Math.ceil(cy + r)); y++) {
				for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(nx - 1, Math.ceil(cx + r)); x++) {
					const id = x + nx * (y + ny * z);
					const d = Math.hypot(x - cx, y - cy, z - cz);
					if (this.trail[id] >= 0 && d < r) this.trail[id] += dose * (1 - d / r) * this.mean;
				}
			}
		}
	}

	burst() {
		const spot = this.cells[Math.floor(Math.random() * this.cells.length)];
		if (spot === undefined) return;
		const amount = this.at.length / 3;
		for (let i = 0; i < amount * 0.08; i++) this._place(Math.floor(Math.random() * amount), spot);
	}

	_sense(x, y, z, nx, ny, nz, crowd) {
		const { trail } = this;
		const [w, h, d] = this.dims;
		let best = 0;
		const here = cellAt(x, y, z, w, h, d);
		if (here >= 0 && trail[here] > best) best = trail[here];
		if (!this.flat) {
			const below = cellAt(x - nx * 1.1, y - ny * 1.1, z - nz * 1.1, w, h, d);
			if (below >= 0 && trail[below] > best) best = trail[below];
			const above = cellAt(x + nx * 1.1, y + ny * 1.1, z + nz * 1.1, w, h, d);
			if (above >= 0 && trail[above] > best) best = trail[above];
		}
		return best > crowd ? crowd * 2 - best : best;
	}

	_advance(style, pace, wander) {
		const { at, way, normals, trail } = this;
		const [w, h, d] = this.dims;
		const cos = Math.cos(style.angle) * style.reach, sin = Math.sin(style.angle) * style.reach;
		const turnC = Math.cos(style.turn), turnS = Math.sin(style.turn);
		const amount = at.length / 3;
		const crowd = style.crowd * Math.max(this.mean, 0.15);
		for (let a = 0; a < amount; a++) {
			const j = a * 3;
			const x = at[j], y = at[j + 1], z = at[j + 2];
			const here = cellAt(x, y, z, w, h, d);
			if (here < 0 || trail[here] < 0 || this._random() < RENEWAL) {
				this._replace(a);
				continue;
			}
			const m = here * 3;
			const nx = normals[m], ny = normals[m + 1], nz = normals[m + 2];
			let wx = way[j], wy = way[j + 1], wz = way[j + 2];
			const off = wx * nx + wy * ny + wz * nz;
			wx -= off * nx;
			wy -= off * ny;
			wz -= off * nz;
			const len = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1;
			wx /= len;
			wy /= len;
			wz /= len;
			const sx = ny * wz - nz * wy, sy = nz * wx - nx * wz, sz = nx * wy - ny * wx;
			const front = this._sense(x + wx * style.reach, y + wy * style.reach, z + wz * style.reach, nx, ny, nz, crowd);
			const left = this._sense(x + wx * cos + sx * sin, y + wy * cos + sy * sin, z + wz * cos + sz * sin, nx, ny, nz, crowd);
			const right = this._sense(x + wx * cos - sx * sin, y + wy * cos - sy * sin, z + wz * cos - sz * sin, nx, ny, nz, crowd);
			let side = 0;
			if (front < left && front < right) side = this._random() < 0.5 ? 1 : -1;
			else if (left > front && left > right) side = 1;
			else if (right > front && right > left) side = -1;
			const s = side * turnS + (this._random() - 0.5) * wander * 0.35;
			const c = side ? turnC : 1;
			wx = wx * c + sx * s;
			wy = wy * c + sy * s;
			wz = wz * c + sz * s;
			let px = x + wx * pace, py = y + wy * pace, pz = z + wz * pace;
			let moved = cellAt(px, py, pz, w, h, d);
			for (let lift = -0.9; (moved < 0 || trail[moved] < 0) && lift < 1; lift += 1.8) {
				px = x + wx * pace + nx * lift;
				py = y + wy * pace + ny * lift;
				pz = z + wz * pace + nz * lift;
				moved = cellAt(px, py, pz, w, h, d);
			}
			if (moved < 0 || trail[moved] < 0) {
				this._randomWay(a, here);
				continue;
			}
			at[j] = px;
			at[j + 1] = py;
			at[j + 2] = pz;
			way[j] = wx;
			way[j + 1] = wy;
			way[j + 2] = wz;
			trail[moved] += 0.32;
		}
		this._spread(style.spread, style.fade);
	}

	_spread(spread, fade) {
		const { trail, cells, links, next } = this;
		let sum = 0;
		for (let i = 0; i < cells.length; i++) {
			let around = 0, n = 0;
			for (let k = i * 12; k < i * 12 + 12 && links[k] >= 0; k++) {
				around += trail[links[k]];
				n++;
			}
			const own = trail[cells[i]];
			next[i] = Math.min(12, (own + ((n ? around / n : own) - own) * spread) * fade);
			sum += next[i];
		}
		for (let i = 0; i < cells.length; i++) trail[cells[i]] = next[i];
		this.mean += (sum / Math.max(1, cells.length) - this.mean) * 0.1;
	}

	_write() {
		const gain = REST_LEVEL / Math.max(this.mean, 0.02);
		for (const id of this.cells) this.output[id] = this.trail[id] * gain;
		this.texture.needsUpdate = true;
	}

	step(dt, style, pace, wander) {
		this.clock = Math.min(this.clock + dt, STEP * 2);
		let ran = false;
		while (this.clock >= STEP) {
			this.clock -= STEP;
			this._advance(style, pace, wander);
			ran = true;
		}
		if (ran) this._write();
	}

	dispose() {
		this.texture.dispose();
	}
}
