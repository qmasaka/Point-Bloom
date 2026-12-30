import * as THREE from 'three';

export function initSplat(pts, src) {
	pts.userData.splat = { total: src.total, src, cfg: { count: src.pos.length / 3, minOp: 0.05, depth: 1, view: 'splats', eq: 0, scale: 1, soft: 0.5 }, depthApplied: 1 };
	applySplat(pts);
}

export function translateSplat(pts, dx, dy, dz) {
	const S = pts.userData.splat;
	if (S) S.src = shiftedSplatSource(S.src, dx, dy, dz);
}

export function shiftedSplatSource(src, dx, dy, dz) {
	const pos = new Float32Array(src.pos);
	for (let i = 0; i < pos.length; i += 3) {
		pos[i] += dx;
		pos[i + 1] += dy;
		pos[i + 2] += dz;
	}
	src.dead ||= new Uint8Array(pos.length / 3);
	return { ...src, pos };
}

export function cloneSplatData(S) {
	const src = { ...S.src, col: S.src.col.slice(), dead: S.src.dead ? S.src.dead.slice() : undefined };
	return { ...S, src, cfg: { ...S.cfg } };
}

export function buildSplatGeometry(S, count) {
	const { pos, col, op, nrm } = S.src;
	const n = pos.length / 3;
	const dead = S.src.dead;
	const keep = [];
	for (let i = 0; i < n; i++) if (op[i] >= S.cfg.minOp && !(dead && dead[i])) keep.push(i);
	const want = Math.min(Math.max(1000, Math.round(count)), keep.length);
	const step = want > 0 ? keep.length / want : 1;
	const m = want;
	const P = new Float32Array(m * 3);
	const C = new Float32Array(m * 3);
	const N = nrm ? new Float32Array(m * 3) : null;
	const I = new Float32Array(m);
	for (let k = 0; k < m; k++) {
		const i = keep[Math.floor(k * step)];
		I[k] = i;
		for (let c = 0; c < 3; c++) {
			P[k * 3 + c] = pos[i * 3 + c];
			C[k * 3 + c] = col[i * 3 + c];
			if (N) N[k * 3 + c] = nrm[i * 3 + c];
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(P, 3));
	g.setAttribute('color', new THREE.BufferAttribute(C, 3));
	if (N) g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
	g.setAttribute('aSplat', new THREE.BufferAttribute(I, 1));
	return { g, shown: m, available: keep.length };
}

export function stretchSplat(pts) {
	const S = pts.userData.splat;
	const prev = S.depthApplied || 1;
	const { depth } = S.cfg;
	if (depth === prev) return;
	pts.scale.z = (pts.scale.z / prev) * depth;
	S.depthApplied = depth;
}

export function applySplat(pts) {
	const S = pts.userData.splat;
	const { count, minOp } = S.cfg;
	stretchSplat(pts);
	if (S.countApplied === count && S.minOpApplied === minOp) return;
	const r = buildSplatGeometry(S, count);
	const old = pts.geometry;
	pts.geometry = r.g;
	old.dispose();
	S.countApplied = count;
	S.minOpApplied = minOp;
	S.shown = r.shown;
	S.available = r.available;
}

export function splatSrcOf(pts, local) {
	const a = pts.geometry.attributes.aSplat;
	const out = new Uint32Array(local.length);
	for (let i = 0; i < local.length; i++) out[i] = a ? a.array[local[i]] : local[i];
	return out;
}

function cellKey(ix, iy, iz) {
	return ((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096);
}

export function killSplats(pts, local) {
	const S = pts.userData.splat;
	const src = S.src;
	const n = src.pos.length / 3;
	const dead = (src.dead ||= new Uint8Array(n));
	const direct = splatSrcOf(pts, local);
	const killed = Array.from(direct);
	for (const i of direct) dead[i] = 1;
	const hidden = S.available > S.shown ? S.available - S.shown : 0;
	if (hidden > 0 && direct.length) {
		const geo = pts.geometry.attributes;
		const shownIdx = geo.aSplat ? geo.aSplat.array : null;
		const m = geo.position.count;
		const P = geo.position.array;
		let lo = [Infinity, Infinity, Infinity];
		let hi = [-Infinity, -Infinity, -Infinity];
		for (let i = 0; i < m; i += 7) for (let c = 0; c < 3; c++) {
			lo[c] = Math.min(lo[c], P[i * 3 + c]);
			hi[c] = Math.max(hi[c], P[i * 3 + c]);
		}
		const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].sort((a, b) => a - b);
		const vol = Math.max(ext[0], ext[2] * 0.02) * Math.max(ext[1], ext[2] * 0.02) * Math.max(ext[2], 1e-6);
		const h = Math.max(1e-5, Math.cbrt(vol / Math.max(1, m)) * 1.6);
		const invH = 1 / h;
		const lox = lo[0], loy = lo[1], loz = lo[2];
		const removed = new Set(direct);
		const baseCells = new Set();
		const zone = new Set();
		for (const i of direct) {
			const ix = Math.floor((src.pos[i * 3] - lox) * invH);
			const iy = Math.floor((src.pos[i * 3 + 1] - loy) * invH);
			const iz = Math.floor((src.pos[i * 3 + 2] - loz) * invH);
			const ck = cellKey(ix, iy, iz);
			if (baseCells.has(ck)) continue;
			baseCells.add(ck);
			for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) zone.add(cellKey(ix + a, iy + b, iz + c));
		}
		const cells = new Map();
		const shownMask = new Uint8Array(n);
		for (let k = 0; k < m; k++) {
			const si = shownIdx ? shownIdx[k] : k;
			shownMask[si] = 1;
			const key = cellKey(Math.floor((P[k * 3] - lox) * invH), Math.floor((P[k * 3 + 1] - loy) * invH), Math.floor((P[k * 3 + 2] - loz) * invH));
			if (!zone.has(key)) continue;
			let list = cells.get(key);
			if (!list) cells.set(key, (list = []));
			list.push(si);
		}
		const minOp = S.cfg.minOp;
		for (let i = 0; i < n; i++) {
			if (dead[i] || shownMask[i] || src.op[i] < minOp) continue;
			const x = src.pos[i * 3], y = src.pos[i * 3 + 1], z = src.pos[i * 3 + 2];
			const ix = Math.floor((x - lox) * invH), iy = Math.floor((y - loy) * invH), iz = Math.floor((z - loz) * invH);
			if (!zone.has(cellKey(ix, iy, iz))) continue;
			let best = -1;
			let bd = Infinity;
			for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
				const list = cells.get(cellKey(ix + a, iy + b, iz + c));
				if (!list) continue;
				for (const j of list) {
					const d = (src.pos[j * 3] - x) ** 2 + (src.pos[j * 3 + 1] - y) ** 2 + (src.pos[j * 3 + 2] - z) ** 2;
					if (d < bd) {
						bd = d;
						best = j;
					}
				}
			}
			if (best >= 0 && removed.has(best)) {
				dead[i] = 1;
				killed.push(i);
			}
		}
	}
	return Uint32Array.from(killed);
}

export function reviveSplats(pts, srcIdx) {
	const dead = pts.userData.splat?.src.dead;
	if (!dead) return;
	for (const i of srcIdx) dead[i] = 0;
}

export function splatColors(pts, srcIdx) {
	const col = pts.userData.splat.src.col;
	const out = new Float32Array(srcIdx.length * 3);
	for (let k = 0; k < srcIdx.length; k++) for (let c = 0; c < 3; c++) out[k * 3 + c] = col[srcIdx[k] * 3 + c];
	return out;
}

export function writeSplatColors(pts, srcIdx, rgb) {
	const col = pts.userData.splat.src.col;
	for (let k = 0; k < srcIdx.length; k++) for (let c = 0; c < 3; c++) col[srcIdx[k] * 3 + c] = rgb[k * 3 + c];
}
