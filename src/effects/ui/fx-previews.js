const TAU = Math.PI * 2;
const W = 30;
const H = 24;
const K = 1.2;

const dot = (c, x, y, r, a = 1) => {
	c.globalAlpha = Math.max(0, Math.min(1, a));
	c.fillRect(x - r / 2, y - r / 2, r, r);
};
const ring = (n, r, off = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU + off) * r, Math.sin((i / n) * TAU + off) * r, i / n]);
const grid = (cols, rows, sx, sy) => {
	const out = [];
	for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push([(i - (cols - 1) / 2) * sx, (j - (rows - 1) / 2) * sy, i, j]);
	return out;
};

const cellSeeds = Array.from({ length: 9 }, (_, i) => [((i * 7.3) % 26) - 13, ((i * 11.9) % 20) - 10, i * 1.7]);

const DRAW = {
	attractor: (c, t) => {
		let x = 0.9, y = 0, z = 0.6;
		for (let i = 0; i < 230; i++) {
			const h = 0.05;
			const dx = (z - 0.7) * x - 3.5 * y, dy = 3.5 * x + (z - 0.7) * y;
			z += (0.6 + 0.95 * z - (z * z * z) / 3 - (x * x + y * y) * (1 + 0.25 * z)) * h;
			x += dx * h;
			y += dy * h;
			const run = (i / 230 - t * 0.35) % 1;
			dot(c, x * 8, (0.55 - z) * 7 + y * 2.2, 0.9, 0.18 + 0.82 * (((run + 1) % 1) ** 4));
		}
	},
	ferro: (c, t) => {
		const pull = Math.sin(t * 1.4) * 8;
		for (let i = -7; i <= 7; i++) {
			const x = i * 1.8;
			const tall = 1.5 + 12 * Math.exp(-((x - pull) ** 2) / 32);
			for (let k = 0; k <= 7; k++) {
				const q = k / 7;
				const wide = 1.7 * (1 - q) ** 1.6;
				dot(c, x - wide / 2, 8 - q * tall, 0.9, 0.4 + 0.5 * q);
				dot(c, x + wide / 2, 8 - q * tall, 0.9, 0.25 + 0.7 * q);
			}
		}
	},
	slime: (c, t) => {
		const nodes = cellSeeds.map(([x, y, s]) => [x + Math.sin(t * 0.7 + s) * 1.6, y + Math.cos(t * 0.6 + s * 1.3) * 1.4]);
		nodes.forEach(([x, y], i) => {
			for (const j of [(i + 1) % 9, (i + 4) % 9]) {
				const [u, v] = nodes[j];
				for (let k = 0; k < 14; k++) {
					const q = k / 14;
					const bend = Math.sin(q * Math.PI) * Math.sin(i * 2.3 + j) * 2.4;
					const beat = Math.max(0, Math.sin((q - t * 0.8) * TAU + i)) ** 6;
					dot(c, x + (u - x) * q + bend, y + (v - y) * q - bend * 0.6, 0.8 + beat, 0.35 + 0.65 * beat);
				}
			}
		});
	},
	octree: (c, t) => {
		const box = (x, y, s, level) => {
			const cut = Math.sin(t * 1.3 + x * 0.45 + y * 0.7 + level) > (level ? 0.05 : -2);
			if (level < 3 && cut) {
				for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + (a * s) / 4, y + (b * s) / 4, s / 2, level + 1);
				return;
			}
			c.globalAlpha = 0.45 + level * 0.18;
			c.lineWidth = 0.7;
			c.strokeStyle = c.fillStyle;
			c.strokeRect(x - s / 2 + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
		};
		box(0, 0, 21, 0);
	},
	peel: (c, t) => {
		const open = 0.5 - 0.5 * Math.cos(t * 1.1);
		for (let i = 0; i < 190; i++) {
			const q = i / 190;
			const a = q * TAU * 5.5 + t * 0.7;
			const wide = Math.sin(q * Math.PI) ** 0.6 * (5.5 + open * 4.5);
			const front = Math.sin(a);
			dot(c, Math.cos(a) * wide, (q - 0.5) * (14 + open * 7) + front * 1.5, 1.1 + front * 0.4, 0.45 + front * 0.4);
		}
	},
	rutt: (c, t) => {
		for (let j = 0; j < 9; j++) for (let i = 0; i < 27; i++) {
			const x = i - 13;
			const bump = Math.exp(-(x * x) / 26) * (3 + 2.4 * Math.sin(x * 0.7 + j * 0.8 + t * 1.8));
			const beam = Math.exp(-(((j / 9 - ((t * 0.4) % 1)) * 7) ** 2));
			dot(c, x, j * 2.2 - 6 - Math.max(0, bump), 0.9, 0.3 + bump * 0.08 + beam * 0.5);
		}
	},
	arcs: (c, t) => {
		const tick = Math.floor(t * 9);
		const noise = (i) => ((Math.sin((i + tick * 13.7) * 91.7) * 43758.5) % 1);
		for (const [x, y] of ring(16, 4.2)) dot(c, x, y, 1.1, 0.5);
		for (let k = 0; k < 3; k++) {
			const a = k * 2.1 + Math.floor(t * 2) * 1.3;
			let off = 0;
			for (let i = 0; i < 22; i++) {
				const r = 4.2 + i * 0.42;
				off += noise(i + k * 40) * 0.9;
				dot(c, Math.cos(a) * r - Math.sin(a) * off * 0.8, Math.sin(a) * r * 0.9 + Math.cos(a) * off * 0.8, 1.1 - i * 0.025, 1 - i * 0.028);
			}
		}
	},
	raster: (c, t) => {
		for (const [x, y] of grid(10, 8, 2.8, 2.8)) {
			const shade = Math.max(0, 1 - Math.hypot(x - Math.sin(t) * 4, y - Math.cos(t * 0.8) * 3) / 11);
			c.globalAlpha = 0.25 + shade * 0.75;
			if (shade > 0.66) {
				c.fillRect(x - 1, y - 0.35, 2, 0.7);
				c.fillRect(x - 0.35, y - 1, 0.7, 2);
			} else if (shade > 0.36) c.fillRect(x - 1, y - 0.35, 2, 0.7);
			else if (shade > 0.05) c.fillRect(x - 0.35, y - 0.35, 0.7, 0.7);
		}
	},
	liquid: (c, t) => {
		for (let k = 0; k < 9; k++) for (const [x, y, q] of ring(20, 3.4 + k * 0.95)) {
			const s = k * 0.22;
			const wx = Math.sin(y * 0.42 + t * 1.2 - s) * s * 3.2, wy = Math.cos(x * 0.38 - t - s) * s * 2.4;
			dot(c, x + wx, y * 0.85 + wy, 1.35 - k * 0.07, (1 - k / 9) * (0.55 + 0.45 * Math.sin(q * TAU * 2 + k)));
		}
	},
	inners: (c, t) => {
		const p = t * TAU / 4;
		for (let j = 0; j < 8; j++) for (let i = 0; i < 24; i++) {
			const a = (i / 24) * TAU;
			const wave = Math.sin(a * 2 - p + j * 0.55);
			const x = Math.cos(a) * (4.3 + j * 0.84);
			const y = Math.sin(a) * (2.8 + j * 0.45) + wave * 2.4;
			dot(c, x, y, 1.05 + Math.max(0, wave) * 0.5, 0.32 + 0.64 * (i % 6) / 5);
		}
	},
	tsplit: (c, t) => {
		const p = t * TAU / 3;
		for (let i = 0; i < 20; i++) {
			const u = i / 19;
			const x = (u - 0.5) * 18;
			const y = Math.sin(u * 5 + p) * 4;
			dot(c, x - 1.6, y, 1.2, 0.3 + 0.45 * u);
			dot(c, x, y, 1.2, 0.55);
			dot(c, x + 1.6, y, 1.2, 0.85 - 0.45 * u);
		}
	},
	mrelief: (c, t) => {
		const p = t * TAU / 3;
		for (const [x, y] of grid(13, 9, 1.9, 1.9)) {
			const d = Math.hypot(x - Math.sin(p) * 6, y);
			const lift = Math.max(0, 1 - d / 5.5);
			dot(c, x, y - lift * 3.2, 0.8 + lift * 1.2, 0.2 + lift * 0.75);
		}
	},
	stream: (c, t) => {
		const at = Math.sin((t * TAU) / 3) * 8;
		for (const [x, y, i, j] of grid(14, 9, 1.9, 2.1)) {
			const near = Math.exp(-((x - at) ** 2 + y * y * 0.6) / 22);
			const loose = ((i * 7 + j * 5) % 6) / 5;
			const pull = near * loose * 6 * Math.cos((t * TAU) / 3);
			dot(c, x - pull, y + near * loose * Math.sin(i + j) * 2, 1 + near * 0.6, 0.25 + near * 0.75);
		}
	},
	sculpt: (c, t) => {
		for (let k = 9; k >= 0; k--) {
			const phase = (t - k * 0.13) * TAU / 3;
			const x = Math.sin(phase) * 5 + k * 0.9 - 3;
			const y = -k * 0.7 + 2;
			const light = (1 - k / 10) ** 1.4;
			for (const [dx, dy] of ring(7, 1.6)) dot(c, x + dx, y - 3.6 + dy, 1, 0.12 + light * 0.85);
			for (let i = 0; i < 6; i++) dot(c, x, y - 1 + i * 1.3, 1.5, 0.12 + light * 0.85);
		}
	},
	wall: (c, t) => {
		for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
			const swing = Math.sin((t * TAU) / 3 * 1.5 - (i + j) * 0.8);
			const wide = Math.cos(swing * 0.9);
			for (const [x, y, a, b] of grid(4, 4, 1.35, 1.35)) {
				const lit = (a + b + i + j) % 4 === Math.floor((t * 4 - i - j + 40) % 4);
				dot(c, (i - 1.5) * 6.6 + x * wide, (j - 1) * 6.9 + y + x * swing * 0.18, 1.15, lit ? 0.95 : 0.3 + 0.15 * swing);
			}
		}
	},
	temporalFabric: (c, t) => {
		for (let j = 0; j < 6; j++) for (let i = 0; i < 17; i++) {
			const u = i / 16;
			const wave = Math.sin(u * 5 - t * 2 + j * 0.25);
			dot(c, (u - 0.5) * 24, (j - 2.5) * (1.6 + wave * 0.62) + wave * 4, 1.2, 0.22 + u * 0.74);
		}
	},
	autophagy: (c, t) => {
		const p = t * TAU / 3;
		for (let j = 0; j < 4; j++) for (let i = 0; i < 23; i++) {
			const a = i / 23 * TAU + j * 0.5;
			const fold = Math.sin(a * 3 + p + j * 0.8);
			const r = (10 - j * 2.05) * (1 + fold * 0.18);
			const twist = a + j * 0.24 * Math.sin(p - a);
			const hole = Math.max(0, Math.cos(a - p)) ** 4;
			dot(c, Math.cos(twist) * r * 1.15 + j * hole, Math.sin(twist) * r * 0.84, 1.15 + hole * 0.75, 0.27 + 0.68 * (1 - hole * j * 0.22));
		}
	},
	reactionSkin: (c, t) => {
		const p = t * TAU / 4;
		for (const [x, y] of grid(13, 11, 2, 1.85)) {
			if ((x / 12) ** 2 + (y / 9.5) ** 2 > 1) continue;
			const u = 0.55 * Math.sin(x * 0.62 + Math.sin(y * 0.54 + p) * 1.6);
			const v = 0.45 * Math.cos(y * 0.7 + Math.cos(x * 0.42 - p) * 2);
			const rim = Math.max(0, 1 - Math.abs(u + v - 0.18) * 2.6);
			dot(c, x, y - rim * 0.8, 0.85 + rim * 1.1, 0.22 + rim * 0.75);
		}
	},
	causalWounds: (c, t) => {
		const p = t * TAU / 3;
		const open = (1 - Math.cos(p)) * 0.5;
		for (const [x, y] of grid(11, 9, 2.25, 2.2)) {
			if ((x / 12.5) ** 2 + (y / 9.5) ** 2 > 1) continue;
			const gap = x - Math.sin(y * 0.67) * 2.4 - y * 0.26;
			const pull = Math.max(0, 1 - Math.abs(gap) / 8);
			dot(c, x + Math.sign(gap) * open * pull * 3.9, y, 1.2, 0.35 + pull * 0.45);
		}
		for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) {
			const y = (j - 4) * 1.6;
			const x = Math.sin(y * 0.67) * 2.4 + y * 0.26 + (k - 1) * open * 2.5;
			dot(c, x, y - (k - 1) * 0.9 * open, 1 + k * 0.18, open * (0.4 + 0.25 * k));
		}
	},
	phaseInterference: (c, t) => {
		const p = t * TAU / 3.5;
		for (const [x, y] of grid(12, 10, 1.9, 1.85)) {
			if ((x / 10.6) ** 2 + (y / 9) ** 2 > 1) continue;
			const band = Math.sin(x * 0.72 + p) * 0.68 + Math.cos(y * 0.84 - p) * 0.32;
			const b = band < 0 ? 1 : 0;
			const rim = Math.max(0, 1 - Math.abs(band) * 4);
			dot(c, x * (b ? 0.92 : 1) + (b ? 4 : -3), y + (b ? x * 0.22 : 0) + (b ? 0.9 : -0.5), 1.05 + rim * 0.8, 0.48 + rim * 0.45);
		}
	},
	recursiveAnatomy: (c, t) => {
		const p = t * TAU / 4;
		const cloud = (x, y, r, k, alpha) => {
			for (let j = 0; j < k; j++) {
				const a = j / k * TAU;
				const s = r * (0.84 + 0.16 * Math.cos(a * 3));
				dot(c, x + Math.cos(a) * s, y + Math.sin(a) * s, 1.2, alpha);
			}
		};
		const breath = 0.5 + 0.5 * Math.sin(p);
		cloud(0, 0, 10.5, 25, 0.25);
		for (let i = 0; i < 3; i++) {
			const a = i * TAU / 3 + p;
			const x = Math.cos(a) * 8.4, y = Math.sin(a) * 6.5;
			cloud(x, y, 4.2 + 0.8 * breath, 12, 0.84);
			for (let j = 0; j < 3; j++) {
				const b = j * TAU / 3 - p;
				cloud(x + Math.cos(b) * 2.3, y + Math.sin(b) * 1.8, 1.3, 4, 0.1 + breath * 0.75);
			}
		}
	},
	curl: (c, t) => {
		for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) {
			const a = k * 2.09 + i * 0.5 - t * 1.4;
			const r = 1.5 + i * 1.25;
			dot(c, Math.cos(a) * r, Math.sin(a) * r * 0.78, 1.5 + (i < 3 ? 0.4 : 0), 0.35 + (i / 9) * 0.65);
		}
	},
	flow: (c, t) => {
		for (let j = 0; j < 4; j++) {
			const y0 = (j - 1.5) * 5.2;
			for (let i = 0; i < 14; i++) {
				const x = (i - 6.5) * 2.2;
				dot(c, x, y0 + Math.sin(x * 0.4 + j) * 1.8, 1.1, 0.25);
			}
			const u = ((t * 0.5 + j * 0.27) % 1) * 28 - 14;
			for (let k = 0; k < 6; k++) {
				const x = u - k * 1.3;
				if (x > -14 && x < 14) dot(c, x, y0 + Math.sin(x * 0.4 + j) * 1.8, 2.2 - k * 0.25, 1 - k * 0.15);
			}
		}
	},
	gravity: (c, t) => {
		dot(c, 0, 0, 3.6);
		for (const [rx, ry, n, sp] of [[5, 2, 4, 1.8], [8.5, 3.6, 6, 1.2], [12, 5.2, 8, 0.8]]) {
			for (let i = 0; i < 28; i++) {
				const a = (i / 28) * TAU;
				dot(c, Math.cos(a) * rx, Math.sin(a) * ry, 0.8, 0.22);
			}
			for (let i = 0; i < n; i++) {
				const a = (i / n) * TAU + t * sp;
				dot(c, Math.cos(a) * rx, Math.sin(a) * ry, 2, 1);
			}
		}
	},
	spectrum: (c, t) => {
		for (let i = 0; i < 8; i++) {
			const h = 2 + (0.5 + 0.5 * Math.sin(t * 4 + i * 1.3)) * 10;
			for (let k = 0; k < h / 2.2; k++) dot(c, (i - 3.5) * 3.2, 9 - k * 2.2, 2, 0.5 + 0.5 * (k / (h / 2.2)));
		}
	},
	wave: (c, t) => {
		for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
			const x = (i - 5.5) * 2.4;
			dot(c, x, (j - 1) * 6 + Math.sin(i * 0.8 - t * 4 + j) * 2.6, 1.6, 0.5 + j * 0.25);
		}
	},
	pulse: (c, t) => {
		c.strokeStyle = c.fillStyle;
		c.lineWidth = 1.5;
		c.lineJoin = 'round';
		c.globalAlpha = 1;
		c.beginPath();
		for (let i = 0; i <= 40; i++) {
			const x = -13 + i * 0.65;
			const u = (((i / 40) * 1.3 - t * 0.8) % 1 + 1) % 1;
			let y = 0;
			if (u < 0.1) y = -2 * Math.sin((u / 0.1) * Math.PI);
			else if (u < 0.2) y = 11 * Math.sin(((u - 0.1) / 0.1) * Math.PI) * (u < 0.15 ? -1 : 0.55);
			if (i === 0) c.moveTo(x, y);
			else c.lineTo(x, y);
		}
		c.stroke();
	},
	blast: (c, t) => {
		const a = (t * 1.2) % 2;
		const e = Math.exp(-a * 2.4) * Math.cos(a * 6);
		for (let i = 0; i < 26; i++) {
			const ang = i * 2.4;
			const r = (3 + (i % 4) * 1.5) * (1 + 1.8 * e);
			dot(c, Math.cos(ang) * r * 1.2, Math.sin(ang) * r * 0.9, 1.5, 0.9);
		}
	},
	twist: (c, t) => {
		for (let j = 0; j < 9; j++) {
			const w = Math.cos(j * 0.55 + t * 1.6) * 8;
			const y = (j - 4) * 2.5;
			for (let i = -2; i <= 2; i++) dot(c, (i / 2) * w, y, 1.6, 0.5 + 0.5 * Math.abs(Math.cos(j * 0.55 + t * 1.6)));
		}
	},
	voxel: (c, t) => {
		for (const [x, y, i, j] of grid(4, 4, 5.2, 4.8)) dot(c, x, y, 3.4 + Math.sin(t * 3 + i + j) * 0.9, 0.55 + 0.45 * Math.sin(t * 2 + i * j));
	},
	depth: (c, t) => {
		const k = 0.55 + 0.45 * Math.sin(t * 2);
		for (let j = 0; j < 5; j++) {
			for (let i = 0; i < 9; i++) {
				const d = Math.exp(-(((i - 4) / 2.6) ** 2) - ((j - 2) / 1.7) ** 2);
				dot(c, (i - 4) * 3.1 + (j - 2) * 0.5 * d * k, (j - 2) * 3.6 - d * 4.2 * k - 1, 1.3 + d * 1.1 * k, 0.3 + d * 0.55);
			}
		}
	},
	trail: (c, t) => {
		const x0 = ((t * 0.5) % 1) * 22 - 11;
		for (let k = 0; k < 5; k++) {
			const x = x0 - k * 4.2;
			if (x < -12) continue;
			const a = Math.pow(0.7, k);
			dot(c, x, -7, 2, a);
			dot(c, x, -3, 2.4, a);
			dot(c, x, 1, 2.4, a);
			dot(c, x - 1.4 * Math.sin(t * 6 + k), 6, 1.8, a);
			dot(c, x + 1.4 * Math.sin(t * 6 + k), 6, 1.8, a);
		}
	},
	scope: (c, t) => {
		const P = [[-11, 7], [-6, -2], [-9, -8], [-1, -4], [3, -9], [10, -4], [6, 3], [11, 8], [2, 5], [-3, 9]];
		const k = (t * 0.5) % 1;
		const seg = k * (P.length - 1);
		c.globalAlpha = 0.5;
		c.lineWidth = 1;
		c.strokeStyle = c.fillStyle;
		c.beginPath();
		for (let i = 0; i <= Math.floor(seg); i++) {
			if (i === 0) c.moveTo(P[0][0], P[0][1]);
			else c.lineTo(P[i][0], P[i][1]);
		}
		const i0 = Math.floor(seg), f = seg - i0;
		const hx = P[i0][0] + ((P[Math.min(i0 + 1, P.length - 1)][0] - P[i0][0]) * f);
		const hy = P[i0][1] + ((P[Math.min(i0 + 1, P.length - 1)][1] - P[i0][1]) * f);
		c.lineTo(hx, hy);
		c.stroke();
		P.forEach(([x, y], i) => dot(c, x, y, i <= seg ? 2 : 1.4, i <= seg ? 0.95 : 0.3));
		dot(c, hx, hy, 3.6, 1);
	},
	glitch: (c, t) => {
		for (let j = 0; j < 7; j++) {
			const r = Math.abs(Math.sin(j * 12.9 + Math.floor(t * 5) * 4.1));
			const sh = r > 0.7 ? (r - 0.7) * 24 : 0;
			for (let i = 0; i < 9; i++) dot(c, (i - 4) * 2.7 + sh, (j - 3) * 3, 1.7, 1);
		}
	},
	physics: (c, t) => {
		const k = (t * 0.6) % 1.5;
		for (let i = 0; i < 22; i++) {
			const x = ((i * 0.37) % 1) * 16 - 8;
			const y0 = -8 + (i % 5) * 1.5;
			const fall = Math.min(1, k * k * 1.2 * (0.6 + (i % 3) * 0.25));
			dot(c, x * (1 + fall * 0.4), y0 + fall * (16 - (i % 4) * 0.8 - (i % 5) * 1.5), 1.5, 1);
		}
		c.globalAlpha = 0.4;
		c.fillRect(-12, 9, 24, 1);
	},
	dissolve: (c, t) => {
		const p = (t * 0.45) % 1.3;
		for (let i = 0; i < 30; i++) {
			const x = ((i * 0.43) % 1) * 18 - 9;
			const y = Math.floor(i / 6) * 3.4 - 8;
			const k = Math.max(0, Math.min(1, p * 1.5 - (y + 8) / 14));
			dot(c, x + k * 5 + Math.sin(t * 3 + i) * k * 2, y - k * 4, 1.7 * (1 - k * 0.6), 1 - k);
		}
	},
	explode: (c, t) => {
		const k = 0.5 - 0.5 * Math.cos(t * 2.2);
		const parts = [[-1, -1, 0.5], [1, -1, -0.4], [-1, 1, -0.6], [1, 1, 0.3]];
		for (const [sx, sy, rot] of parts) {
			const cx = sx * (3.2 + k * 5.2);
			const cy = sy * (3.2 + k * 4.4);
			const a = rot * k * 1.2;
			for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
				const x = (i - 1) * 2.1, y = (j - 1) * 2.1;
				dot(c, cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a), 1.5, 0.55 + 0.45 * k);
			}
		}
	},
	links: (c, t) => {
		const home = [[-10, -2], [-4, -7], [4, -6], [10, 0], [3, 7], [-5, 6]];
		const pts = home.map(([x, y], i) => [x + Math.sin(t * 1.9 + i * 1.7) * 2.6, y + Math.cos(t * 1.6 + i * 2.3) * 2.6]);
		const e = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 5], [2, 4]];
		c.strokeStyle = c.fillStyle;
		c.lineWidth = 1;
		c.lineCap = 'round';
		for (const [i, j] of e) {
			const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
			c.globalAlpha = Math.max(0.12, Math.min(0.9, 1.5 - d / 11));
			c.beginPath();
			c.moveTo(pts[i][0], pts[i][1]);
			c.lineTo(pts[j][0], pts[j][1]);
			c.stroke();
		}
		pts.forEach((p) => dot(c, p[0], p[1], 3, 1));
	},
	frames: (c, t) => {
		const n = 5;
		const cur = (t * 1.1) % n;
		const fw = 5.2;
		for (let k = 0; k < n; k++) {
			const d = k - cur;
			const wrap = d > n / 2 ? d - n : d < -n / 2 ? d + n : d;
			const lit = Math.max(0, 1 - Math.abs(wrap) * 0.9);
			const tail = wrap < 0 ? Math.max(0, 1 + wrap * 0.28) * 0.5 : 0.22;
			const a = Math.max(0.18, lit, tail);
			const x0 = (k - 2) * 6.1 - fw / 2 + 1;
			for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) dot(c, x0 + i * 1.9, (j - 1) * 2.4, 1.5, a);
		}
		const off = (t * 5) % 3;
		for (let i = -6; i <= 6; i++) {
			dot(c, i * 2.6 - off + 0.6, -7.4, 1, 0.38);
			dot(c, i * 2.6 - off + 0.6, 7.4, 1, 0.38);
		}
	},
	slice: (c, t) => {
		const y = Math.sin(t * 2.2) * 8;
		for (const [x, yy] of ring(30, 9)) dot(c, x * 1.2, yy, Math.abs(yy - y) < 2 ? 2.6 : 1.4, Math.abs(yy - y) < 2 ? 1 : 0.35);
		for (let i = -6; i <= 6; i++) dot(c, i * 1.8, y, 1.6, 0.9);
	},
	chrono: (c, t) => {
		const fig = (x, ph, a) => {
			dot(c, x, -7, 2.2, a);
			for (let i = 0; i < 4; i++) dot(c, x + 0.2 * i, -4.6 + i * 1.5, 1.6, a);
			const s = Math.sin(ph) * 2.2;
			for (let i = 1; i <= 3; i++) {
				dot(c, x + (s * i) / 3, 1.4 + i * 1.5, 1.4, a);
				dot(c, x - (s * i) / 3, 1.4 + i * 1.5, 1.4, a);
				dot(c, x - (s * i) / 4 + 0.4, -4 + i, 1.2, a * 0.8);
			}
		};
		for (let k = 6; k >= 0; k--) fig(-5 + k * 2.4 - ((t * 3) % 2.4) * (k ? 1 : 0), t * 9 - k * 0.9, k ? 0.55 * Math.pow(0.72, k) : 1);
	},
	shoots: (c, t) => {
		for (let k = 0; k < 120; k++) {
			const a = (k / 120) * Math.PI * 2;
			dot(c, Math.cos(a) * 7.5, Math.sin(a) * 6, 1.4, 0.35);
		}
		for (let s = 0; s < 7; s++) {
			const a = (s / 7) * Math.PI * 2 + 0.4;
			const g = Math.max(0, Math.sin(t * 3.4 + s * 1.9));
			const len = 2 + g * 7;
			for (let j = 0; j <= 5; j++) {
				const r = 7 + (len * j) / 5;
				dot(c, Math.cos(a) * r, Math.sin(a) * r * 0.82, 1.2 + (1 - j / 5) * 1.0, 0.4 + 0.6 * (j / 5) * g + 0.2);
			}
		}
	},
	vscreen: (c, t) => {
		for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) {
			const x = i * 2.1, y = j * 2.1;
			const r = Math.hypot(x / 12, y / 10);
			if (r > 1) continue;
			const band = 0.5 + 0.5 * Math.sin((x * 0.22 + y * 0.12) - t * 3.2);
			const lit = band * band;
			dot(c, x, y, 1.5 + lit * 1.4, 0.25 + 0.75 * lit * (1 - r * 0.35));
		}
	},
	datamosh: (c, t) => {
		const hash = (i, j, k) => {
			const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
			return v - Math.floor(v);
		};
		const slot = Math.floor(t * 1.6);
		const ph = (t * 1.6) % 1;
		for (const [, , gi, gj] of grid(7, 5, 3.6, 3.6)) {
			const r = Math.hypot(gi - 3, (gj - 2) * 1.2);
			const alive = r < 3.7 ? 1 : 0;
			if (!alive) continue;
			const x = (gi - 3) * 3.6;
			const y = (gj - 2) * 3.6;
			const stuck = hash(gi, gj, slot) > 0.55;
			const off = stuck ? (hash(gi, gj, slot + 9) - 0.2) * 9 * Math.min(1, ph * 2.2) : 0;
			if (stuck) for (let k = 4; k >= 1; k--) dot(c, x + off * (1 - k * 0.2), y, 2.6, 0.12 + (4 - k) * 0.06);
			dot(c, x + off, y, 2.8, stuck ? 0.9 : 0.55 + 0.3 * hash(gi, gj, 3));
		}
	},
	feedback: (c, t) => {
		for (let k = 16; k >= 0; k--) {
			const tt = t * 1.8 - k * 0.09;
			dot(c, Math.cos(tt) * 10, Math.sin(tt * 1.3) * 6, k === 0 ? 3.4 : 2.6 - k * 0.12, k === 0 ? 1 : 0.7 - k * 0.04);
		}
	},
	chladni: (c, t) => {
		const k = (Math.sin(t * 0.8) + 1) * 0.5;
		const f = (x, y) => (1 - k) * (Math.cos(1 * x) * Math.cos(3 * y) - Math.cos(3 * x) * Math.cos(1 * y)) + k * (Math.cos(2 * x) * Math.cos(3 * y) - Math.cos(3 * x) * Math.cos(2 * y));
		for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) {
			const x = ((i + 0.5) / 15 - 0.5) * Math.PI, y = ((j + 0.5) / 15 - 0.5) * Math.PI;
			const v = Math.abs(f(x, y));
			if (v > 0.5) continue;
			dot(c, (x / Math.PI) * 22, (y / Math.PI) * 22, 1.2 + (0.5 - v) * 1.6, 1 - v * 1.6);
		}
	},
	shadow: (c, t) => {
		const lx = Math.cos(t * 0.8) * 6;
		for (let i = 0; i < 26; i++) {
			const a = (i / 26) * Math.PI * 2;
			dot(c, Math.cos(a) * 5.2, -3 + Math.sin(a) * 5.2, 1.4, 0.9);
			dot(c, Math.cos(a) * 7 - lx, 8.5 + Math.sin(a) * 1.4, 1.6, 0.28);
		}
		for (let i = -12; i <= 12; i += 2) dot(c, i, 10.6, 0.8, 0.18);
	},
	pixelsort: (c, t) => {
		const k = 0.5 + 0.5 * Math.sin(t * 1.6);
		for (let j = 0; j < 8; j++) {
			const y = (j - 3.5) * 2.7;
			const s0 = -9 + ((j * 37) % 7), s1 = s0 + 9 + ((j * 13) % 6);
			for (let i = 0; i < 13; i++) {
				const x = (i - 6) * 2.2;
				const inside = x >= s0 && x <= s1;
				const h = ((i * 7 + j * 11) % 13) / 13;
				const tx = inside ? s0 + h * (s1 - s0) : x;
				const b = inside ? 0.35 + 0.65 * ((x - s0) / (s1 - s0) * (1 - k) + h * k) : 0.3;
				dot(c, x + (tx - x) * k, y, 1.4, b);
			}
		}
	},
	slitscan: (c, t) => {
		for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
			const x = (i - 5.5) * 2.4;
			const y = (j - 3.5) * 2.6;
			const tt = t * 1.6 - j * 0.22;
			const ph = Math.sin(x * 0.28 - tt * 2.2);
			const lit = Math.max(0, ph) ** 3;
			dot(c, x, y, 1.2 + lit * 1.4, 0.25 + 0.75 * lit);
		}
	},
	hyper: (c, t) => {
		const a = t * 0.9;
		const b = t * 0.55;
		const P = [];
		for (let i = 0; i < 16; i++) {
			let x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w = i & 8 ? 1 : -1;
			[x, w] = [x * Math.cos(a) - w * Math.sin(a), x * Math.sin(a) + w * Math.cos(a)];
			[y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)];
			const k = 1 / (2.6 - w);
			const k3 = 1 / (3.2 - z * k * 1.6);
			P.push([x * k * k3 * 30, y * k * k3 * 30, w]);
		}
		for (let i = 0; i < 16; i++) for (let bit = 1; bit < 16; bit <<= 1) {
			const j = i ^ bit;
			if (j < i) continue;
			for (let s = 1; s < 5; s++) {
				const u = s / 5;
				dot(c, P[i][0] + (P[j][0] - P[i][0]) * u, P[i][1] + (P[j][1] - P[i][1]) * u, 0.9, 0.3);
			}
		}
		for (const [x, y, w] of P) dot(c, x, y, 1.6 + (w + 1.5) * 0.4, 0.55 + (w + 1.4) * 0.17);
	},
	echo: (c, t) => {
		for (let k = 3; k >= 0; k--) for (const [x, y] of ring(14, 5.5)) dot(c, x * 1.15 + (k - 1.5) * 4 * Math.cos(t * 1.4), y * 0.9 + Math.sin(t * 1.4 + k) * 0.8, 1.5, 0.95 - k * 0.22);
	},
	cursor: (c, t) => {
		const mx = Math.cos(t * 1.1) * 4;
		const my = Math.sin(t * 1.4) * 2.5;
		for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) {
			const x = (i - 5) * 2.6;
			const y = (j - 3) * 2.8;
			const dx = x - mx;
			const dy = y - my;
			const d = Math.hypot(dx, dy) + 0.01;
			const f = Math.max(0, 1 - d / 9) * 5.5;
			dot(c, x + (dx / d) * f, y + (dy / d) * f, 1.4, 0.8);
		}
		c.globalAlpha = 1;
		c.beginPath();
		c.moveTo(mx - 1, my - 3);
		c.lineTo(mx - 1, my + 4.5);
		c.lineTo(mx + 1, my + 2.8);
		c.lineTo(mx + 3, my + 6);
		c.lineTo(mx + 4.2, my + 5.3);
		c.lineTo(mx + 2.4, my + 2.2);
		c.lineTo(mx + 5, my + 1.8);
		c.closePath();
		c.fill();
	},
	brush: (c, t) => {
		const n = 14;
		const head = (t * 1.2) % 1;
		for (let i = 0; i < n; i++) {
			const u = i / n;
			const x = (u - 0.5) * 22;
			const y = Math.sin(u * 5) * 4;
			dot(c, x, y, 1.8 + (u < head ? 1.8 : 0), u < head ? 1 : 0.25);
		}
	},
	tracking: (c, t) => {
		for (const [x, y] of ring(14, 8)) dot(c, x * 1.25, y, 1.4, 0.5);
		const bx = Math.cos(t * 1.3) * 5;
		const by = Math.sin(t * 1.7) * 3;
		c.globalAlpha = 1;
		c.lineWidth = 1.1;
		c.strokeStyle = c.fillStyle;
		c.beginPath();
		for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
			const x = bx + sx * 5.5;
			const y = by + sy * 4.5;
			c.moveTo(x - sx * 3, y);
			c.lineTo(x, y);
			c.lineTo(x, y - sy * 3);
		}
		c.stroke();
	},
	holo: (c, t) => {
		for (let j = 0; j < 8; j++) {
			const y = j * 2.6 - 9;
			const k = 0.35 + 0.65 * Math.max(0, Math.sin(y * 0.9 - t * 4));
			for (let i = -6; i <= 6; i += 2) dot(c, i * 1.25 + (j === 3 && Math.sin(t * 6) > 0.7 ? 2 : 0), y, 1.3, k);
		}
	},
	shock: (c, t) => {
		const r = ((t * 5) % 15) + 1;
		for (const [x, y] of ring(30, 10)) dot(c, x * 1.25, y * 0.9, 1.2, 0.3);
		for (const [x, y] of ring(26, r)) dot(c, x * 1.25, y * 0.9, 1.7, 1 - r / 17);
		dot(c, 0, 0, 2.4, 1);
	},
	camTrack: (c, t) => {
		c.strokeStyle = c.fillStyle;
		c.lineCap = 'round';
		c.lineJoin = 'round';
		c.globalAlpha = 0.28;
		c.beginPath();
		c.ellipse(0, 5.5, 6.6, 5.4, 0, 0, TAU);
		c.fill();
		const fingers = [[-5.5, 7, -1.0, 3.8, 3], [-4, 2.2, -0.22, 4.6, 3.6], [-1.4, 1, -0.07, 5, 4], [1.4, 1, 0.07, 4.6, 3.8], [4, 2.4, 0.24, 3.8, 3]];
		fingers.forEach(([bx, by, a, l1, l2], i) => {
			const k = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.6);
			const a1 = a + k * 0.12;
			const a2 = a1 + k * 0.8;
			const x1 = bx + Math.sin(a1) * l1;
			const y1 = by - Math.cos(a1) * l1;
			const x2 = x1 + Math.sin(a2) * l2;
			const y2 = y1 - Math.cos(a2) * l2;
			c.globalAlpha = 0.9;
			c.lineWidth = 1.7;
			c.beginPath();
			c.moveTo(bx, by);
			c.lineTo(x1, y1);
			c.lineTo(x2, y2);
			c.stroke();
			dot(c, x2, y2, 2.6, 1);
		});

	},
};

export function drawPreview(ctx, id, t, color, w = W, h = H) {
	ctx.clearRect(0, 0, w, h);
	ctx.save();
	ctx.translate(w / 2, h / 2);
	ctx.fillStyle = color;
	(DRAW[id] || DRAW.curl)(ctx, t);
	ctx.restore();
	ctx.globalAlpha = 1;
}

export function attachPreview(canvas, id, card, getColor) {
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	canvas.width = W * K * dpr;
	canvas.height = H * K * dpr;
	canvas.style.width = W * K + 'px';
	canvas.style.height = H * K + 'px';
	const ctx = canvas.getContext('2d');
	let raf = 0;
	let t0 = 0;
	let color = getColor();
	const paint = (t) => {
		ctx.setTransform(dpr * K, 0, 0, dpr * K, 0, 0);
		drawPreview(ctx, id, t, color, W, H);
	};
	const stop = () => {
		if (!raf) return;
		cancelAnimationFrame(raf);
		raf = 0;
		window.removeEventListener('blur', stop);
		if (canvas.isConnected) paint(0.9);
	};
	const frame = (now) => {
		if (!canvas.isConnected || !card.isConnected || document.hidden || card.offsetParent === null) {
			stop();
			return;
		}
		paint((now - t0) / 1000 + 0.7);
		raf = requestAnimationFrame(frame);
	};
	const start = () => {
		if (raf || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		color = getColor();
		t0 = performance.now();
		window.addEventListener('blur', stop, { once: true });
		raf = requestAnimationFrame(frame);
	};
	card.addEventListener('pointerenter', start);
	card.addEventListener('pointerleave', stop);
	card.addEventListener('pointercancel', stop);
	paint(0.9);
	return {
		refresh: () => {
			color = getColor();
			if (!raf) paint(0.9);
		},
		stop,
	};
}
