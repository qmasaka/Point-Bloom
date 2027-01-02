import { openKernels } from '../../core/kernels.js';
import { clamp } from '../../core/util.js';

const FLOW_COLS = 96;
const STILL_FRAMES = 20;

function boxBlur(src, tmp, cols, rows, radius) {
	const k = 1 / (radius * 2 + 1);
	for (let y = 0; y < rows; y++) {
		const row = y * cols;
		let sum = src[row] * (radius + 1);
		for (let x = 1; x <= radius; x++) sum += src[row + Math.min(cols - 1, x)];
		for (let x = 0; x < cols; x++) {
			tmp[row + x] = sum * k;
			sum += src[row + Math.min(cols - 1, x + radius + 1)] - src[row + Math.max(0, x - radius)];
		}
	}
	for (let x = 0; x < cols; x++) {
		let sum = tmp[x] * (radius + 1);
		for (let y = 1; y <= radius; y++) sum += tmp[Math.min(rows - 1, y) * cols + x];
		for (let y = 0; y < rows; y++) {
			src[y * cols + x] = sum * k;
			sum += tmp[Math.min(rows - 1, y + radius + 1) * cols + x] - tmp[Math.max(0, y - radius) * cols + x];
		}
	}
}

function openMotionKernels(cols, rows) {
	const full = (cols * rows + 15) & ~15;
	const kernels = openKernels({
		motion: [Uint32Array, 11],
		rgb: [Uint8Array, full * 3],
		back: [Float32Array, full * 3],
		prev: [Uint8Array, full * 3],
		still: [Uint8Array, full],
		now: [Float32Array, full],
		tmp: [Float32Array, full],
		energy: [Float32Array, full],
		body: [Uint32Array, full],
		alpha: [Uint8Array, full],
	});
	if (!kernels) return null;
	const { motion, ...places } = kernels.at;
	kernels.view.motion.set([cols, rows, ...Object.values(places)]);
	return kernels;
}

export class MotionMap {
	constructor(cols, rows) {
		const n = cols * rows;
		Object.assign(this, { cols, rows, n, bodyCount: 0, fresh: true });
		this.kernels = openMotionKernels(cols, rows);
		if (this.kernels) {
			this.body = this.kernels.view.body;
			this.alpha = this.kernels.view.alpha.subarray(0, n);
			return;
		}
		this.back = new Float32Array(n * 3);
		this.prev = new Uint8Array(n * 3);
		this.still = new Uint8Array(n);
		this.now = new Float32Array(n);
		this.tmp = new Float32Array(n);
		this.energy = new Float32Array(n);
		this.body = new Int32Array(n);
		this.alpha = new Uint8Array(n);
	}

	feed(rgb, { gain = 2.5, threshold = 0.05, memory = 12 } = {}) {
		const scale = gain / (255 * 0.32);
		const floor = threshold * 255;
		const decay = Math.exp(-2 / Math.max(1, memory));
		const radius = Math.max(1, Math.round(this.cols / 190));
		const starting = this.fresh;
		this.fresh = false;
		if (this.kernels) {
			const { run, at, view } = this.kernels;
			view.rgb.set(rgb);
			if (starting) run.motion_start(at.motion);
			this.bodyCount = run.motion_feed(at.motion, scale, floor, decay, radius);
			return;
		}
		const { n, back, prev, still, now, energy, alpha, body } = this;
		if (starting) {
			back.set(rgb);
			prev.set(rgb);
			still.fill(0);
			energy.fill(0);
		}
		let moving = 0;
		for (let i = 0, k = 0; i < n; i++, k += 3) {
			const r = rgb[k], g = rgb[k + 1], b = rgb[k + 2];
			const jump = Math.max(Math.abs(r - prev[k]), Math.abs(g - prev[k + 1]), Math.abs(b - prev[k + 2]));
			still[i] = jump < 9 ? Math.min(255, still[i] + 1) : 0;
			const gap = Math.max(Math.abs(r - back[k]), Math.abs(g - back[k + 1]), Math.abs(b - back[k + 2]));
			const level = clamp((gap - floor) * scale, 0, 1);
			now[i] = level;
			moving += level;
			const rate = still[i] > STILL_FRAMES ? 0.25 : 0.004;
			back[k] += (r - back[k]) * rate;
			back[k + 1] += (g - back[k + 1]) * rate;
			back[k + 2] += (b - back[k + 2]) * rate;
		}
		prev.set(rgb);
		if (moving > n * 0.55) for (let k = 0; k < n * 3; k++) back[k] += (rgb[k] - back[k]) * 0.6;
		boxBlur(now, this.tmp, this.cols, this.rows, radius);
		let count = 0;
		for (let i = 0; i < n; i++) {
			const level = now[i];
			const value = energy[i] = Math.max(level, energy[i] * decay);
			const inside = level > 0.45;
			if (inside) body[count++] = i;
			alpha[i] = (inside ? 128 : 0) + Math.min(127, (value * 127 + 0.5) | 0);
		}
		this.bodyCount = count;
	}
}

export class FrameFlow {
	constructor(cols, rows) {
		const gw = Math.min(FLOW_COLS, cols);
		const gh = Math.max(4, Math.round((gw * rows) / cols));
		const n = gw * gh;
		Object.assign(this, { cols, rows, gw, gh, n, fresh: true, age: 1 });
		this.toX = Int32Array.from({ length: cols }, (_, x) => Math.min(gw - 1, Math.floor((x * gw) / cols)));
		this.toY = Int32Array.from({ length: rows }, (_, y) => Math.min(gh - 1, Math.floor((y * gh) / rows)));
		for (const key of ['cur', 'prev', 'share', 'xx', 'xy', 'yy', 'xt', 'yt', 'tmp', 'vx', 'vy']) this[key] = new Float32Array(n);
		for (const row of this.toY) for (const col of this.toX) this.share[row * gw + col]++;
		for (let i = 0; i < n; i++) this.share[i] = 1 / (this.share[i] || 1);
		this.offset = new Float32Array(cols * rows * 2);
		this.stray = new Float32Array(cols * rows);
		for (let i = 0; i < this.stray.length; i++) {
			const seed = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296;
			const side = (seed * 7919) % 1 < 0.5 ? -1 : 1;
			this.stray[i] = side * (0.05 + 1.7 * seed ** 5);
		}
	}

	feed(rgb) {
		const { cols, rows, gw, gh, n, toX, toY, share, xx, xy, yy, xt, yt, tmp, vx, vy } = this;
		[this.cur, this.prev] = [this.prev, this.cur];
		const { cur, prev } = this;
		cur.fill(0);
		for (let y = 0, k = 0; y < rows; y++) {
			const row = toY[y] * gw;
			for (let x = 0; x < cols; x++, k += 3) {
				cur[row + toX[x]] += 0.299 * rgb[k] + 0.587 * rgb[k + 1] + 0.114 * rgb[k + 2];
			}
		}
		for (let i = 0; i < n; i++) cur[i] *= share[i];
		this.age = 0;
		if (this.fresh) {
			this.fresh = false;
			return;
		}
		for (let y = 0; y < gh; y++) {
			for (let x = 0; x < gw; x++) {
				const i = y * gw + x;
				const l = x ? i - 1 : i, r = x < gw - 1 ? i + 1 : i, up = y ? i - gw : i, down = y < gh - 1 ? i + gw : i;
				const ix = (cur[r] - cur[l] + prev[r] - prev[l]) * 0.25;
				const iy = (cur[down] - cur[up] + prev[down] - prev[up]) * 0.25;
				const it = cur[i] - prev[i];
				xx[i] = ix * ix;
				xy[i] = ix * iy;
				yy[i] = iy * iy;
				xt[i] = ix * it;
				yt[i] = iy * it;
			}
		}
		for (const field of [xx, xy, yy, xt, yt]) {
			boxBlur(field, tmp, gw, gh, 2);
			boxBlur(field, tmp, gw, gh, 1);
		}
		for (let i = 0; i < n; i++) {
			const a = xx[i] + 5, c = yy[i] + 5, b = xy[i];
			const det = a * c - b * b;
			const x = clamp((b * yt[i] - c * xt[i]) / det, -3, 3);
			const y = clamp((b * xt[i] - a * yt[i]) / det, -3, 3);
			vx[i] += (x - vx[i]) * 0.5;
			vy[i] += (y - vy[i]) * 0.5;
		}
	}

	step(dt, { mode, force, hold, width, height }) {
		const { cols, rows, gw, gh, vx, vy, offset, stray } = this;
		this.age += dt;
		if (this.age > 0.12) {
			const fade = Math.exp(-dt * 5);
			for (let i = 0; i < this.n; i++) {
				vx[i] *= fade;
				vy[i] *= fade;
			}
		}
		const keep = Math.exp(-dt / Math.max(0.05, hold));
		const push = dt * 30 * force * (width / gw);
		const toCellX = gw / width, toCellY = gh / height;
		const limit = width * 0.5;
		for (let y = 0, i = 0; y < rows; y++) {
			const homeY = ((y + 0.5) * gh) / rows - 0.5;
			for (let x = 0; x < cols; x++, i++) {
				const k = i * 2;
				let ox = offset[k], oy = offset[k + 1];
				const gx = clamp(((x + 0.5) * gw) / cols - 0.5 + ox * toCellX, 0, gw - 1.001);
				const gy = clamp(homeY - oy * toCellY, 0, gh - 1.001);
				const x0 = gx | 0, y0 = gy | 0;
				const fx = gx - x0, fy = gy - y0;
				const c = y0 * gw + x0;
				const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
				let px = vx[c] * wa + vx[c + 1] * wb + vx[c + gw] * wc + vx[c + gw + 1] * wd;
				let py = -(vy[c] * wa + vy[c + 1] * wb + vy[c + gw] * wc + vy[c + gw + 1] * wd);
				const speed = Math.abs(px) + Math.abs(py);
				if (speed < 0.03) px = py = 0;
				const lean = stray[i];
				const weight = push * Math.abs(lean);
				if (mode === 'against') {
					px = -px;
					py = -py;
				} else if (mode === 'swirl') {
					const side = lean < 0 ? -1 : 1;
					const turnX = -py * side;
					py = py * 0.35 + px * side;
					px = px * 0.35 + turnX;
				}
				ox = clamp(ox * keep + px * weight, -limit, limit);
				oy = clamp(oy * keep + py * weight, -limit, limit);
				offset[k] = ox;
				offset[k + 1] = oy;
			}
		}
	}
}
