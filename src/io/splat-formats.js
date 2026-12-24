import * as THREE from 'three';
import { initSplat } from '../points/splat-tools.js';

const SH0 = 0.28209479177387814;
const MAX_SPLATS = 1500000;
const PLY_SIZE = { float: 4, float32: 4, double: 8, float64: 8, uchar: 1, uint8: 1, char: 1, int8: 1, ushort: 2, uint16: 2, short: 2, int16: 2, uint: 4, uint32: 4, int: 4, int32: 4 };

export function readPlyHeader(buf) {
	const bytes = new Uint8Array(buf);
	const text = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 65536)));
	const endIdx = text.indexOf('end_header');
	if (endIdx < 0) return null;
	const header = text.slice(0, endIdx);
	if (!/format\s+binary_little_endian/.test(header)) return null;
	const elements = [];
	let cur = null;
	for (const line of header.split(/\r?\n/)) {
		const t = line.trim().split(/\s+/);
		if (t[0] === 'element') {
			cur = { name: t[1], count: parseInt(t[2], 10) || 0, props: [], stride: 0, start: 0 };
			elements.push(cur);
		} else if (t[0] === 'property' && cur) {
			if (t[1] === 'list') return null;
			cur.props.push({ type: t[1], name: t[2], off: cur.stride });
			cur.stride += PLY_SIZE[t[1]] || 4;
		}
	}
	let at = text.indexOf('\n', endIdx) + 1;
	for (const e of elements) {
		e.start = at;
		e.map = Object.fromEntries(e.props.map((p) => [p.name, p]));
		at += e.count * e.stride;
	}
	return { header, elements, el: (name) => elements.find((e) => e.name === name) };
}

function plyReader(buf, e) {
	const dv = new DataView(buf, e.start);
	const s = e.stride;
	return (p, i) => {
		const o = i * s + p.off;
		switch (p.type) {
			case 'double':
			case 'float64':
				return dv.getFloat64(o, true);
			case 'uchar':
			case 'uint8':
				return dv.getUint8(o);
			case 'uint':
			case 'uint32':
				return dv.getUint32(o, true);
			default:
				return dv.getFloat32(o, true);
		}
	};
}

function sampler(count) {
	const n = Math.min(count, MAX_SPLATS);
	const step = count / n;
	return { n, at: (k) => Math.min(count - 1, Math.floor(k * step)) };
}

function importantSampler(count, score) {
	const B = 4096;
	const hist = new Uint32Array(B);
	const vals = new Float32Array(count);
	let lo = Infinity;
	let hi = -Infinity;
	for (let i = 0; i < count; i++) {
		vals[i] = Math.log(Math.max(score(i), 1e-9));
		const v = vals[i];
		if (v < lo) lo = v;
		if (v > hi) hi = v;
	}
	const k = (B - 1) / Math.max(1e-6, hi - lo);
	const bin = (i) => Math.min(B - 1, Math.max(0, Math.floor((vals[i] - lo) * k) || 0));
	for (let i = 0; i < count; i++) hist[bin(i)]++;
	let cut = B;
	let acc = 0;
	while (cut > 0 && acc + hist[cut - 1] <= MAX_SPLATS) acc += hist[--cut];
	const pick = [];
	for (let i = 0; i < count; i++) if (bin(i) >= cut) pick.push(i);
	const room = MAX_SPLATS - pick.length;
	if (room > 0) {
		const edge = [];
		for (let i = 0; i < count; i++) if (bin(i) === cut - 1) edge.push(i);
		const step = edge.length / Math.max(1, room);
		for (let j = 0; j < room && j * step < edge.length; j++) pick.push(edge[Math.floor(j * step)]);
		pick.sort((a, b) => a - b);
	}
	return { n: pick.length, at: (j) => pick[j] };
}

function rawArrays(n, withNormals) {
	return { n, pos: new Float32Array(n * 3), col: new Float32Array(n * 3), op: new Float32Array(n), rot: new Float32Array(n * 4), scale: new Float32Array(n * 3), nrm: withNormals ? new Float32Array(n * 3) : null, hasShape: true };
}

export function parseSplatPLY(buf, name, isOwn) {
	const H = readPlyHeader(buf);
	const V = H && H.el('vertex');
	if (!V || !V.count) return null;
	const P = V.map;
	if (!P.f_dc_0 || !P.x) return null;
	const rd = plyReader(buf, V);
	const hasShape = !!(P.rot_0 && P.rot_1 && P.rot_2 && P.rot_3 && P.scale_0 && P.scale_1 && P.scale_2);
	const hasNormal = !!(P.nx && P.ny && P.nz);
	const opP = P.opacity || P.opacity_linear;
	const opLinear = !P.opacity && !!P.opacity_linear;
	const opAt = (i) => {
		const v = rd(opP, i);
		return opLinear ? Math.max(0, Math.min(1, v)) : 1 / (1 + Math.exp(-v));
	};
	const S = V.count > MAX_SPLATS && opP ? importantSampler(V.count, (i) => opAt(i) * (hasShape ? Math.exp((rd(P.scale_0, i) + rd(P.scale_1, i) + rd(P.scale_2, i)) / 3) : 1)) : sampler(V.count);
	const R = rawArrays(S.n, hasNormal);
	R.hasShape = hasShape;
	for (let k = 0; k < S.n; k++) {
		const i = S.at(k);
		R.pos[k * 3] = rd(P.x, i);
		R.pos[k * 3 + 1] = rd(P.y, i);
		R.pos[k * 3 + 2] = rd(P.z, i);
		R.col[k * 3] = 0.5 + SH0 * rd(P.f_dc_0, i);
		R.col[k * 3 + 1] = 0.5 + SH0 * rd(P.f_dc_1, i);
		R.col[k * 3 + 2] = 0.5 + SH0 * rd(P.f_dc_2, i);
		R.op[k] = opP ? opAt(i) : 1;
		if (hasShape) {
			R.rot[k * 4] = rd(P.rot_0, i);
			R.rot[k * 4 + 1] = rd(P.rot_1, i);
			R.rot[k * 4 + 2] = rd(P.rot_2, i);
			R.rot[k * 4 + 3] = rd(P.rot_3, i);
			R.scale[k * 3] = Math.exp(rd(P.scale_0, i));
			R.scale[k * 3 + 1] = Math.exp(rd(P.scale_1, i));
			R.scale[k * 3 + 2] = Math.exp(rd(P.scale_2, i));
		}
		if (hasNormal) {
			R.nrm[k * 3] = rd(P.nx, i);
			R.nrm[k * 3 + 1] = rd(P.ny, i);
			R.nrm[k * 3 + 2] = rd(P.nz, i);
		}
	}
	return makeSplatPoints(name, V.count, R, !isOwn);
}

const unorm = (v, bits) => (v & ((1 << bits) - 1)) / ((1 << bits) - 1);

export function parseCompressedPLY(buf, name) {
	const H = readPlyHeader(buf);
	const C = H && H.el('chunk');
	const V = H && H.el('vertex');
	if (!C || !V || !V.map.packed_position || !V.map.packed_rotation || !V.map.packed_scale || !V.map.packed_color) return null;
	const rc = plyReader(buf, C);
	const rv = plyReader(buf, V);
	const cm = C.map;
	const ckeys = ['min_x', 'min_y', 'min_z', 'max_x', 'max_y', 'max_z', 'min_scale_x', 'min_scale_y', 'min_scale_z', 'max_scale_x', 'max_scale_y', 'max_scale_z'];
	if (ckeys.some((k) => !cm[k])) return null;
	const colorRange = !!(cm.min_r && cm.max_r && cm.min_g && cm.max_g && cm.min_b && cm.max_b);
	const chunks = new Float32Array(C.count * 18);
	for (let c = 0; c < C.count; c++) {
		for (let j = 0; j < 12; j++) chunks[c * 18 + j] = rc(cm[ckeys[j]], c);
		if (colorRange) ['min_r', 'min_g', 'min_b', 'max_r', 'max_g', 'max_b'].forEach((key, j) => (chunks[c * 18 + 12 + j] = rc(cm[key], c)));
	}
	const S = sampler(V.count);
	const R = rawArrays(S.n, false);
	const lerp = (a, b, t) => a + (b - a) * t;
	const qn = 1 / (Math.sqrt(2) * 0.5);
	for (let k = 0; k < S.n; k++) {
		const i = S.at(k);
		const b = Math.floor(i / 256) * 18;
		const pp = rv(V.map.packed_position, i);
		R.pos[k * 3] = lerp(chunks[b], chunks[b + 3], unorm(pp >>> 21, 11));
		R.pos[k * 3 + 1] = lerp(chunks[b + 1], chunks[b + 4], unorm(pp >>> 11, 10));
		R.pos[k * 3 + 2] = lerp(chunks[b + 2], chunks[b + 5], unorm(pp, 11));
		const ps = rv(V.map.packed_scale, i);
		R.scale[k * 3] = Math.exp(lerp(chunks[b + 6], chunks[b + 9], unorm(ps >>> 21, 11)));
		R.scale[k * 3 + 1] = Math.exp(lerp(chunks[b + 7], chunks[b + 10], unorm(ps >>> 11, 10)));
		R.scale[k * 3 + 2] = Math.exp(lerp(chunks[b + 8], chunks[b + 11], unorm(ps, 11)));
		const pc = rv(V.map.packed_color, i);
		const cr = unorm(pc >>> 24, 8);
		const cg = unorm(pc >>> 16, 8);
		const cb = unorm(pc >>> 8, 8);
		R.col[k * 3] = colorRange ? lerp(chunks[b + 12], chunks[b + 15], cr) : cr;
		R.col[k * 3 + 1] = colorRange ? lerp(chunks[b + 13], chunks[b + 16], cg) : cg;
		R.col[k * 3 + 2] = colorRange ? lerp(chunks[b + 14], chunks[b + 17], cb) : cb;
		R.op[k] = unorm(pc, 8);
		const pr = rv(V.map.packed_rotation, i);
		const a = (unorm(pr >>> 20, 10) - 0.5) * qn;
		const bb = (unorm(pr >>> 10, 10) - 0.5) * qn;
		const c = (unorm(pr, 10) - 0.5) * qn;
		const m = Math.sqrt(Math.max(0, 1 - (a * a + bb * bb + c * c)));
		const q = [[m, a, bb, c], [a, m, bb, c], [a, bb, m, c], [a, bb, c, m]][pr >>> 30];
		R.rot[k * 4] = q[3];
		R.rot[k * 4 + 1] = q[0];
		R.rot[k * 4 + 2] = q[1];
		R.rot[k * 4 + 3] = q[2];
	}
	return makeSplatPoints(name, V.count, R, true);
}

export function parseSplatFile(buf, name) {
	const count = Math.floor(buf.byteLength / 32);
	if (!count) return null;
	const f = new Float32Array(buf, 0, count * 8);
	const u = new Uint8Array(buf, 0, count * 32);
	const S = sampler(count);
	const R = rawArrays(S.n, false);
	for (let k = 0; k < S.n; k++) {
		const i = S.at(k);
		for (let c = 0; c < 3; c++) {
			R.pos[k * 3 + c] = f[i * 8 + c];
			R.scale[k * 3 + c] = f[i * 8 + 3 + c];
			R.col[k * 3 + c] = u[i * 32 + 24 + c] / 255;
		}
		R.op[k] = u[i * 32 + 27] / 255;
		for (let c = 0; c < 4; c++) R.rot[k * 4 + c] = (u[i * 32 + 28 + c] - 128) / 128;
	}
	return makeSplatPoints(name, count, R, true);
}

function splatCov(qw, qx, qy, qz, sx, sy, sz, out, o) {
	const ql = Math.hypot(qw, qx, qy, qz) || 1;
	qw /= ql;
	qx /= ql;
	qy /= ql;
	qz /= ql;
	const r00 = 1 - 2 * (qy * qy + qz * qz), r01 = 2 * (qx * qy - qw * qz), r02 = 2 * (qx * qz + qw * qy);
	const r10 = 2 * (qx * qy + qw * qz), r11 = 1 - 2 * (qx * qx + qz * qz), r12 = 2 * (qy * qz - qw * qx);
	const r20 = 2 * (qx * qz - qw * qy), r21 = 2 * (qy * qz + qw * qx), r22 = 1 - 2 * (qx * qx + qy * qy);
	const a0 = r00 * sx, a1 = r01 * sy, a2 = r02 * sz;
	const b0 = r10 * sx, b1 = r11 * sy, b2 = r12 * sz;
	const c0 = r20 * sx, c1 = r21 * sy, c2 = r22 * sz;
	out[o] = a0 * a0 + a1 * a1 + a2 * a2;
	out[o + 1] = a0 * b0 + a1 * b1 + a2 * b2;
	out[o + 2] = a0 * c0 + a1 * c1 + a2 * c2;
	out[o + 3] = b0 * b0 + b1 * b1 + b2 * b2;
	out[o + 4] = b0 * c0 + b1 * c1 + b2 * c2;
	out[o + 5] = c0 * c0 + c1 * c1 + c2 * c2;
}

function makeSplatPoints(name, total, R, flipYZ) {
	const n = R.n;
	const f = flipYZ ? -1 : 1;
	const lin = (c) => Math.pow(Math.max(0, Math.min(1, c)), 2.2);
	const pos = new Float32Array(n * 3);
	const col = new Float32Array(n * 3);
	const cov = new Float32Array(n * 6);
	const axis = new Float32Array(n * 3);
	const flat = new Uint8Array(n);
	let lo = Infinity;
	let hi = -Infinity;
	for (let k = 0; k < n; k++) {
		pos[k * 3] = R.pos[k * 3];
		pos[k * 3 + 1] = R.pos[k * 3 + 1] * f;
		pos[k * 3 + 2] = R.pos[k * 3 + 2] * f;
		for (let c = 0; c < 3; c++) col[k * 3 + c] = lin(R.col[k * 3 + c]);
		if ((k & 63) === 0) {
			lo = Math.min(lo, pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
			hi = Math.max(hi, pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
		}
		if (R.nrm) {
			const nx = R.nrm[k * 3], ny = R.nrm[k * 3 + 1], nz = R.nrm[k * 3 + 2];
			const nLen = Math.hypot(nx, ny, nz);
			if (nLen > 1e-6) {
				axis[k * 3] = nx / nLen;
				axis[k * 3 + 1] = (ny / nLen) * f;
				axis[k * 3 + 2] = (nz / nLen) * f;
				flat[k] = 2;
			}
		}
		if (!R.hasShape) continue;
		const qw = R.rot[k * 4], qx = R.rot[k * 4 + 1], qy = R.rot[k * 4 + 2], qz = R.rot[k * 4 + 3];
		const sx = R.scale[k * 3], sy = R.scale[k * 3 + 1], sz = R.scale[k * 3 + 2];
		splatCov(qw, qx, qy, qz, sx, sy, sz, cov, k * 6);
		cov[k * 6 + 1] *= f;
		cov[k * 6 + 2] *= f;
		if (flat[k]) continue;
		const a = splatThinAxis(qw, qx, qy, qz, Math.log(Math.max(sx, 1e-12)), Math.log(Math.max(sy, 1e-12)), Math.log(Math.max(sz, 1e-12)));
		if (a) {
			axis[k * 3] = a[0];
			axis[k * 3 + 1] = a[1] * f;
			axis[k * 3 + 2] = a[2] * f;
			flat[k] = 1;
		}
	}
	if (!R.hasShape) {
		const s = Math.max(1e-6, (hi - lo) * 0.0015);
		for (let k = 0; k < n; k++) {
			cov[k * 6] = s * s;
			cov[k * 6 + 3] = s * s;
			cov[k * 6 + 5] = s * s;
		}
	}
	const nrm = splatNormals(pos, R.op, axis, flat, n);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
	const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.01, vertexColors: true, sizeAttenuation: true }));
	pts.name = 'Сплаты ' + name;
	initSplat(pts, { total, pos, col, op: R.op, nrm, cov });
	return pts;
}

function splatThinAxis(qw, qx, qy, qz, s0, s1, s2) {
	const ql = Math.hypot(qw, qx, qy, qz);
	if (!(ql > 1e-8)) return null;
	qw /= ql;
	qx /= ql;
	qy /= ql;
	qz /= ql;
	const s = [s0, s1, s2];
	const order = [0, 1, 2].sort((a, b) => s[a] - s[b]);
	if (s[order[1]] - s[order[0]] < Math.log(1.6)) return null;
	const c = order[0];
	if (c === 0) return [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy)];
	if (c === 1) return [2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qw * qx)];
	return [2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
}

function splatViewVotes(pos, opa, axis, flat, n, cx, cy, cz) {
	const votes = new Float32Array(n);
	const dists = [];
	for (let i = 0; i < n; i += 7) {
		if (opa[i] < 0.3) continue;
		dists.push(Math.hypot(pos[i * 3] - cx, pos[i * 3 + 1] - cy, pos[i * 3 + 2] - cz));
	}
	if (dists.length < 16) return votes;
	dists.sort((a, b) => a - b);
	const R = dists[Math.floor(dists.length * 0.97)] || 1;
	const G = 160;
	const cell = (2 * R) / G;
	const eps = cell * 1.5;
	const near = new Float32Array(G * G);
	const rings = [[-25, 6], [10, 8], [35, 8], [60, 6], [85, 1]];
	for (const [el, count] of rings) {
		const ce = Math.cos((el * Math.PI) / 180);
		const se = Math.sin((el * Math.PI) / 180);
		for (let a = 0; a < count; a++) {
			const az = (a / count) * Math.PI * 2 + el * 0.05;
			const dx = ce * Math.cos(az);
			const dy = se;
			const dz = ce * Math.sin(az);
			const ux = -Math.sin(az);
			const uy = 0;
			const uz = Math.cos(az);
			const vx = dy * uz - dz * uy;
			const vy = dz * ux - dx * uz;
			const vz = dx * uy - dy * ux;
			near.fill(-Infinity);
			const cellOf = (i) => {
				const px = pos[i * 3] - cx;
				const py = pos[i * 3 + 1] - cy;
				const pz = pos[i * 3 + 2] - cz;
				const gu = Math.floor((px * ux + py * uy + pz * uz + R) / cell);
				const gv = Math.floor((px * vx + py * vy + pz * vz + R) / cell);
				return gu < 0 || gv < 0 || gu >= G || gv >= G ? -1 : gv * G + gu;
			};
			for (let i = 0; i < n; i++) {
				if (opa[i] < 0.3) continue;
				const c = cellOf(i);
				if (c < 0) continue;
				const d = (pos[i * 3] - cx) * dx + (pos[i * 3 + 1] - cy) * dy + (pos[i * 3 + 2] - cz) * dz;
				if (d > near[c]) near[c] = d;
			}
			for (let i = 0; i < n; i++) {
				if (flat[i] !== 1) continue;
				const c = cellOf(i);
				if (c < 0) continue;
				const d = (pos[i * 3] - cx) * dx + (pos[i * 3 + 1] - cy) * dy + (pos[i * 3 + 2] - cz) * dz;
				if (d < near[c] - eps) continue;
				votes[i] += axis[i * 3] * dx + axis[i * 3 + 1] * dy + axis[i * 3 + 2] * dz;
			}
		}
	}
	return votes;
}

function splatNormals(pos, opa, axis, flat, n) {
	let cx = 0;
	let cz = 0;
	let m = 0;
	const ys = [];
	for (let i = 0; i < n; i++) {
		if (opa[i] < 0.3) continue;
		cx += pos[i * 3];
		cz += pos[i * 3 + 2];
		if ((m & 7) === 0) ys.push(pos[i * 3 + 1]);
		m++;
	}
	if (!m) {
		for (let i = 0; i < n; i++) {
			cx += pos[i * 3];
			cz += pos[i * 3 + 2];
			if ((i & 7) === 0) ys.push(pos[i * 3 + 1]);
		}
		m = n;
	}
	cx /= m;
	cz /= m;
	ys.sort((a, b) => a - b);
	const yLow = ys[Math.floor(ys.length * 0.02)] ?? 0;
	const yHigh = ys[Math.floor(ys.length * 0.98)] ?? 1;
	const ay = yLow - Math.max(1e-3, (yHigh - yLow) * 0.02);
	const votes = flat.includes(1) ? splatViewVotes(pos, opa, axis, flat, n, cx, (yLow + yHigh) / 2, cz) : null;
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const dx = pos[i * 3] - cx;
		const dy = pos[i * 3 + 1] - ay;
		const dz = pos[i * 3 + 2] - cz;
		let nx = dx;
		let ny = dy;
		let nz = dz;
		if (flat[i]) {
			nx = axis[i * 3];
			ny = axis[i * 3 + 1];
			nz = axis[i * 3 + 2];
			if (flat[i] === 1) {
				const v = votes[i];
				if (v < 0 || (v === 0 && nx * dx + ny * dy + nz * dz < 0)) {
					nx = -nx;
					ny = -ny;
					nz = -nz;
				}
			}
		}
		const l = Math.hypot(nx, ny, nz);
		if (l < 1e-9) {
			out[i * 3 + 1] = 1;
			continue;
		}
		out[i * 3] = nx / l;
		out[i * 3 + 1] = ny / l;
		out[i * 3 + 2] = nz / l;
	}
	return out;
}

