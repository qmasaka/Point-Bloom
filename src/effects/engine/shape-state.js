const SAMPLES = 97;
const _value = new Float32Array(1);
const _bits = new Uint32Array(_value.buffer);
const _poses = new WeakMap();
let _poseCount = 0;

export function shapeMark(positions) {
	let hash = 2166136261 ^ positions.length;
	const last = Math.max(0, positions.length - 1);
	for (let i = 0; i < SAMPLES; i++) {
		_value[0] = positions[Math.floor((last * i) / (SAMPLES - 1))];
		hash = Math.imul(hash ^ _bits[0], 16777619);
	}
	return (hash >>> 0).toString(36);
}

export function poseMark(cloud) {
	if (!_poses.has(cloud)) _poses.set(cloud, 'pose' + ++_poseCount);
	return _poses.get(cloud);
}

export function sameCloud(a, b) {
	if (a.length !== b.length) return false;
	const last = Math.max(0, a.length - 1);
	for (let i = 0; i < SAMPLES; i++) {
		const at = Math.floor((last * i) / (SAMPLES - 1));
		if (a[at] !== b[at]) return false;
	}
	return true;
}

export function shapeBounds(p) {
	let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
	for (let i = 0; i + 2 < p.length; i += 3) {
		const x = p[i], y = p[i + 1], z = p[i + 2];
		if (x < x0) x0 = x;
		if (x > x1) x1 = x;
		if (y < y0) y0 = y;
		if (y > y1) y1 = y;
		if (z < z0) z0 = z;
		if (z > z1) z1 = z;
	}
	return x0 <= x1 ? [x0, x1, y0, y1, z0, z1] : [-1, 1, -1, 1, -1, 1];
}

export function mixBounds(from, to, k) {
	return from.map((v, i) => v + (to[i] - v) * k);
}
