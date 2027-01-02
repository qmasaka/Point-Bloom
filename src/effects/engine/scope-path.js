const FAR_RING = 5;
const NEAR_RING = 3;

const rings = Array.from({ length: FAR_RING + 1 }, (_, r) => {
	const steps = [];
	for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) === r) steps.push(dx, dy, dz);
	return Int8Array.from(steps);
});

function seeded(seed) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

class SampleGrid {
	constructor(points, size) {
		const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
		for (let i = 0; i < size * 3; i++) {
			const v = points[i], c = i % 3;
			if (v < low[c]) low[c] = v;
			if (v > high[c]) high[c] = v;
		}
		const room = low.map((v, c) => Math.max(high[c] - v, 0.03));
		this.low = low;
		this.cell = Math.cbrt((room[0] * room[1] * room[2]) / size) * 1.7;
		this.dims = low.map((v, c) => (high[c] >= v ? Math.floor((high[c] - v) / this.cell) + 1 : 1));
		const [w, h, d] = this.dims;
		const home = new Int32Array(size);
		this.start = new Int32Array(w * h * d + 1);
		for (let i = 0; i < size; i++) {
			home[i] = this.index(this.along(points[i * 3], 0), this.along(points[i * 3 + 1], 1), this.along(points[i * 3 + 2], 2));
			this.start[home[i] + 1]++;
		}
		for (let c = 1; c < this.start.length; c++) this.start[c] += this.start[c - 1];
		const fill = this.start.slice();
		this.items = new Int32Array(size);
		for (let i = 0; i < size; i++) this.items[fill[home[i]]++] = i;
	}

	along(v, c) {
		return Math.floor((v - this.low[c]) / this.cell) || 0;
	}

	index(x, y, z) {
		const [w, h, d] = this.dims;
		return x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d ? -1 : x + w * (y + h * z);
	}
}

function walkOrder(points, size, grid, chaos) {
	const random = seeded(1234567);
	const strokes = 1 + Math.round(chaos * chaos * 120);
	const strokeLength = Math.max(6, Math.ceil(size / strokes));
	const items = grid.items.slice();
	const left = new Int32Array(grid.start.length - 1);
	for (let c = 0; c < left.length; c++) left[c] = grid.start[c + 1] - grid.start[c];
	const used = new Uint8Array(size);
	const order = new Int32Array(size);
	const breaks = new Uint8Array(size + 1);
	const free = Int32Array.from({ length: size }, (_, i) => i);
	const placeOf = free.slice();
	let freeCount = size;
	const take = (j) => {
		const last = free[--freeCount];
		free[placeOf[j]] = last;
		placeOf[last] = placeOf[j];
		used[j] = 1;
	};
	const nearD = new Float64Array(3);
	const nearJ = new Int32Array(3);
	let n = 0;
	while (n < size) {
		if (n > 0) breaks[n] = 1;
		let cur = 0;
		if (n === 0 && strokes === 1) {
			for (let i = 1; i < size; i++) if (points[i * 3 + 1] < points[cur * 3 + 1]) cur = i;
		} else cur = free[Math.floor(random() * freeCount)];
		take(cur);
		order[n++] = cur;
		let vx = 0, vy = 0, vz = 0, speed = -1;
		for (let rest = strokeLength - 1; rest > 0 && n < size; rest--) {
			const x = points[cur * 3], y = points[cur * 3 + 1], z = points[cur * 3 + 2];
			const bx = grid.along(x, 0), by = grid.along(y, 1), bz = grid.along(z, 2);
			let found = 0;
			nearD.fill(Infinity);
			for (let r = 0; r <= FAR_RING && found < 3; r++) {
				const ring = rings[r];
				for (let s = 0; s < ring.length; s += 3) {
					const c = grid.index(bx + ring[s], by + ring[s + 1], bz + ring[s + 2]);
					if (c < 0) continue;
					const first = grid.start[c];
					for (let q = first + left[c] - 1; q >= first; q--) {
						const j = items[q];
						if (used[j]) {
							items[q] = items[first + --left[c]];
							continue;
						}
						const ex = points[j * 3] - x, ey = points[j * 3 + 1] - y, ez = points[j * 3 + 2] - z;
						const d0 = ex * ex + ey * ey + ez * ez;
						let d = d0;
						if (speed >= 0) d *= 1.25 - 0.25 * Math.max(-1, Math.min(1, (ex * vx + ey * vy + ez * vz) / (Math.sqrt(d0) * speed + 1e-9)));
						found++;
						if (!(d < nearD[2])) continue;
						let k = 2;
						while (k > 0 && d < nearD[k - 1]) {
							nearD[k] = nearD[k - 1];
							nearJ[k] = nearJ[k - 1];
							k--;
						}
						nearD[k] = d;
						nearJ[k] = j;
					}
				}
			}
			if (!found) break;
			let pick = 0;
			if (found > 1 && random() < chaos * 0.75) pick = 1 + (found > 2 && random() < 0.4 ? 1 : 0);
			cur = nearJ[pick];
			vx = points[cur * 3] - x;
			vy = points[cur * 3 + 1] - y;
			vz = points[cur * 3 + 2] - z;
			speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
			take(cur);
			order[n++] = cur;
		}
	}
	return { order, breaks };
}

export function walkPath(cloud, count, wanted, chaos, path) {
	const size = Math.max(8, Math.min(wanted, count));
	const ids = new Int32Array(size);
	const points = new Float32Array(size * 3);
	for (let i = 0; i < size; i++) {
		ids[i] = Math.floor((i * count) / size);
		for (let c = 0; c < 3; c++) points[i * 3 + c] = cloud[ids[i] * 3 + c];
	}
	const grid = new SampleGrid(points, size);
	const { order, breaks } = walkOrder(points, size, grid, Math.max(0, Math.min(1, chaos)));
	const rank = new Int32Array(size);
	for (let n = 0; n < size; n++) rank[order[n]] = n;
	const { start, items, cell } = grid;
	const packed = new Float32Array(size * 3);
	for (let q = 0; q < size; q++) for (let c = 0; c < 3; c++) packed[q * 3 + c] = points[items[q] * 3 + c];
	const reach = (cell * 1.4) ** 2;
	for (let i = 0; i < count; i++) {
		const x = cloud[i * 3], y = cloud[i * 3 + 1], z = cloud[i * 3 + 2];
		const bx = grid.along(x, 0), by = grid.along(y, 1), bz = grid.along(z, 2);
		let best = -1, nearest = Infinity;
		for (let r = 0; r <= NEAR_RING && best < 0; r++) {
			const ring = rings[r];
			for (let s = 0; s < ring.length; s += 3) {
				const c = grid.index(bx + ring[s], by + ring[s + 1], bz + ring[s + 2]);
				if (c < 0) continue;
				for (let q = start[c]; q < start[c + 1]; q++) {
					const ex = packed[q * 3] - x, ey = packed[q * 3 + 1] - y, ez = packed[q * 3 + 2] - z;
					const d = ex * ex + ey * ey + ez * ez;
					if (d < nearest) {
						nearest = d;
						best = q;
					}
				}
			}
		}
		if (best < 0) {
			path[i] = 0;
			continue;
		}
		const at = items[best];
		const place = rank[at];
		const px = points[at * 3], py = points[at * 3 + 1], pz = points[at * 3 + 2];
		let along = 0, next = -1;
		for (let way = -1; way <= 1; way += 2) {
			const other = place + way;
			if (other < 0 || other >= size || breaks[other > place ? other : place]) continue;
			const o = order[other] * 3;
			const ex = points[o] - px, ey = points[o + 1] - py, ez = points[o + 2] - pz;
			const length = ex * ex + ey * ey + ez * ez;
			if (length < 1e-12 || length > reach) continue;
			const t = ((x - px) * ex + (y - py) * ey + (z - pz) * ez) / length;
			if (t > along) {
				along = t > 1 ? 1 : t;
				next = other;
			}
		}
		path[i] = (place + (next < 0 ? 0 : (next - place) * along)) / (size - 1);
	}
	return { ids, order, breaks, cell };
}
