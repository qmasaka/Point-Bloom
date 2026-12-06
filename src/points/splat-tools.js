import * as THREE from 'three';

export function initSplat(pts, src) {
	pts.userData.splat = { total: src.total, src, cfg: { count: src.pos.length / 3, minOp: 0.05, depth: 1, view: 'splats' }, depthApplied: 1 };
	applySplat(pts);
}

export function translateSplat(pts, dx, dy, dz) {
	const pos = pts.userData.splat?.src.pos;
	if (!pos) return;
	for (let i = 0; i < pos.length; i += 3) {
		pos[i] += dx;
		pos[i + 1] += dy;
		pos[i + 2] += dz;
	}
}

export function cloneSplatData(S) {
	return { ...S, cfg: { ...S.cfg } };
}

export function applySplat(pts) {
	const S = pts.userData.splat;
	const { pos, col, op, nrm } = S.src;
	const n = pos.length / 3;
	const keep = [];
	for (let i = 0; i < n; i++) if (op[i] >= S.cfg.minOp) keep.push(i);
	const want = Math.max(1000, Math.min(Math.round(S.cfg.count), keep.length));
	const step = keep.length / want;
	const m = Math.min(want, keep.length);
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
	const old = pts.geometry;
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(P, 3));
	g.setAttribute('color', new THREE.BufferAttribute(C, 3));
	if (N) g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
	g.setAttribute('aSplat', new THREE.BufferAttribute(I, 1));
	pts.geometry = g;
	old.dispose();
	const prevDepth = S.depthApplied || 1;
	pts.scale.z = (pts.scale.z / prevDepth) * S.cfg.depth;
	S.depthApplied = S.cfg.depth;
	S.shown = m;
	S.available = keep.length;
}
