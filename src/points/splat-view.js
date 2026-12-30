import * as THREE from 'three';
import { DepthSorter } from './depth-sorter.js';
import { SplatBudget } from './splat-budget.js';

const TEX_W = 2048;

const splatVert = `
precision highp float;
precision highp int;
uniform highp sampler2D uCenters;
uniform highp sampler2D uCovA;
uniform highp sampler2D uCovB;
uniform vec2 uViewport;
uniform float uOpacity;
uniform float uLod;
uniform float uK;
uniform float uEq;
uniform float uMed;
uniform float uScale;
attribute float splatIndex;
varying vec4 vColor;
varying vec2 vPos;

void hideSplat() {
	gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}

void main() {
	int i = int(splatIndex + 0.5);
	ivec2 uv = ivec2(i % ${TEX_W}, i / ${TEX_W});
	vec4 c = texelFetch(uCenters, uv, 0);
	vec4 ca = texelFetch(uCovA, uv, 0);
	vec4 cb = texelFetch(uCovB, uv, 0);
	vec4 viewCenter = modelViewMatrix * vec4(c.xyz, 1.0);
	vec4 clipCenter = projectionMatrix * viewCenter;
	float lim = 1.2 * clipCenter.w;
	if (clipCenter.w <= 0.0 || clipCenter.z < -clipCenter.w || abs(clipCenter.x) > lim || abs(clipCenter.y) > lim) {
		hideSplat();
		return;
	}
	bool ortho = projectionMatrix[3][3] > 0.5;
	vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * 0.5 * uViewport;
	mat3 J;
	if (ortho) {
		J = mat3(focal.x, 0.0, 0.0, 0.0, focal.y, 0.0, 0.0, 0.0, 0.0);
	} else {
		float s = 1.0 / (viewCenter.z * viewCenter.z);
		J = mat3(focal.x / viewCenter.z, 0.0, -(focal.x * viewCenter.x) * s, 0.0, focal.y / viewCenter.z, -(focal.y * viewCenter.y) * s, 0.0, 0.0, 0.0);
	}
	float eqf = clamp(pow(uMed / sqrt(max((ca.x + ca.w + cb.y) / 3.0, 1e-24)), uEq), 0.25, 4.0);
	mat3 Vrk = mat3(ca.x, ca.y, ca.z, ca.y, ca.w, cb.x, ca.z, cb.x, cb.y) * (uLod * eqf * eqf * uScale);
	mat3 W = transpose(mat3(modelViewMatrix));
	mat3 T = W * J;
	mat3 cov2 = transpose(T) * Vrk * T;
	float a = cov2[0][0] + 0.3;
	float d = cov2[1][1] + 0.3;
	float b = cov2[0][1];
	float det = a * d - b * b;
	float half_ = 0.5 * (a + d);
	float term = sqrt(max(0.0, half_ * half_ - det));
	float l1 = half_ + term;
	float l2 = half_ - term;
	if (l2 <= 0.0) {
		hideSplat();
		return;
	}
	vec2 dir = vec2(b, l1 - a);
	vec2 e1 = dot(dir, dir) > 1e-12 ? normalize(dir) : (a >= d ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
	vec2 e2 = vec2(e1.y, -e1.x);
	float mext = sqrt(max(0.0, 2.0 * log(min(c.w * uOpacity, 1.0) * 40.0) / uK));
	if (mext < 0.6) {
		hideSplat();
		return;
	}
	vec2 v1 = e1 * min(mext * sqrt(l1), 1024.0);
	vec2 v2 = e2 * min(mext * sqrt(l2), 1024.0);
	vec3 ndc = clipCenter.xyz / clipCenter.w;
	vec2 off = (position.x * v1 + position.y * v2) / uViewport * 2.0;
	gl_Position = vec4(ndc.xy + off, ndc.z, 1.0);
	float p = cb.z;
	float r = floor(p / 65536.0);
	float g = floor((p - r * 65536.0) / 256.0);
	float bl = p - r * 65536.0 - g * 256.0;
	vColor = vec4(vec3(r, g, bl) / 255.0, min(c.w * uOpacity, 1.0));
	vPos = position.xy * mext;
}
`;

const splatFrag = `
precision highp float;
uniform float uK;
varying vec4 vColor;
varying vec2 vPos;

void main() {
	float A = dot(vPos, vPos);
	float alpha = exp(-0.5 * A * uK) * vColor.a;
	if (alpha < 0.025) discard;
	gl_FragColor = vec4(vColor.rgb, alpha);
}
`;

function floatTexture(data, rows) {
	const t = new THREE.DataTexture(data, TEX_W, rows, THREE.RGBAFormat, THREE.FloatType);
	t.minFilter = THREE.NearestFilter;
	t.magFilter = THREE.NearestFilter;
	t.generateMipmaps = false;
	t.needsUpdate = true;
	return t;
}

function importanceOrder(src, idx, n) {
	const imp = new Float32Array(n);
	let top = 1e-12;
	for (let k = 0; k < n; k++) {
		const si = idx ? idx[k] : k;
		const v = si * 6;
		const size = Math.sqrt(Math.max(0, src.cov[v] + src.cov[v + 3] + src.cov[v + 5]));
		imp[k] = (src.op[si] ?? 1) * size;
		if (imp[k] > top) top = imp[k];
	}
	const B = 4096;
	const bucket = new Uint16Array(n);
	const counts = new Uint32Array(B);
	const norm = (B - 1) / Math.log1p(1000);
	for (let k = 0; k < n; k++) {
		const b = Math.min(B - 1, Math.floor(Math.log1p((imp[k] / top) * 1000) * norm));
		bucket[k] = B - 1 - b;
		counts[bucket[k]]++;
	}
	const start = new Uint32Array(B);
	for (let b = 1; b < B; b++) start[b] = start[b - 1] + counts[b - 1];
	const perm = new Uint32Array(n);
	for (let k = 0; k < n; k++) perm[start[bucket[k]]++] = k;
	return perm;
}

const SRGB_LUT = Uint8Array.from({ length: 1025 }, (_, i) => Math.round(Math.pow(i / 1024, 1 / 2.2) * 255));
const toSrgb = (c) => SRGB_LUT[c <= 0 ? 0 : c >= 1 ? 1024 : (c * 1024 + 0.5) | 0];
const _mvMat = new THREE.Matrix4();

class SplatMesh {
	constructor(owner, pts) {
		this.owner = owner;
		this.pts = pts;
		this.sig = '';
		this.mesh = null;
		this.budget = new SplatBudget();
		this.sorter = new DepthSorter((out, limit) => this._onSorted(out, limit));
	}

	signature() {
		const g = this.pts.geometry;
		const a = g.attributes;
		return g.uuid + ':' + a.position.version + ':' + (a.color ? a.color.version : 0) + ':' + a.position.count;
	}

	rebuild() {
		const g = this.pts.geometry.attributes;
		const S = this.pts.userData.splat;
		const src = S.src;
		const n = g.position.count;
		const rows = Math.max(1, Math.ceil(n / TEX_W));
		const size = TEX_W * rows * 4;
		const centers = new Float32Array(size);
		const covA = new Float32Array(size);
		const covB = new Float32Array(size);
		const centers3 = new Float32Array(n * 3);
		const idx = g.aSplat ? g.aSplat.array : null;
		const P = g.position.array;
		const C = g.color ? g.color.array : null;
		const perm = importanceOrder(src, idx, n);
		for (let k = 0; k < n; k++) {
			const g0 = perm[k];
			const si = idx ? idx[g0] : g0;
			const o = k * 4;
			centers[o] = centers3[k * 3] = P[g0 * 3];
			centers[o + 1] = centers3[k * 3 + 1] = P[g0 * 3 + 1];
			centers[o + 2] = centers3[k * 3 + 2] = P[g0 * 3 + 2];
			centers[o + 3] = src.op[si] ?? 1;
			const v = si * 6;
			covA[o] = src.cov[v];
			covA[o + 1] = src.cov[v + 1];
			covA[o + 2] = src.cov[v + 2];
			covA[o + 3] = src.cov[v + 3];
			covB[o] = src.cov[v + 4];
			covB[o + 1] = src.cov[v + 5];
			covB[o + 2] = C ? toSrgb(C[g0 * 3]) * 65536 + toSrgb(C[g0 * 3 + 1]) * 256 + toSrgb(C[g0 * 3 + 2]) : 0xffffff;
		}
		const sample = [];
		const stepS = Math.max(1, Math.floor(n / 20000));
		for (let k = 0; k < n; k += stepS) {
			const si = idx ? idx[k] : k;
			sample.push(Math.sqrt(Math.max(0, (src.cov[si * 6] + src.cov[si * 6 + 3] + src.cov[si * 6 + 5]) / 3)));
		}
		sample.sort((a, b) => a - b);
		this.median = sample[Math.floor(sample.length / 2)] || 1e-3;
		this.disposeMesh();
		const geo = new THREE.InstancedBufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
		geo.setIndex([0, 1, 2, 0, 2, 3]);
		const order = new Float32Array(n);
		for (let i = 0; i < n; i++) order[i] = i;
		const attr = new THREE.InstancedBufferAttribute(order, 1);
		attr.setUsage(THREE.DynamicDrawUsage);
		geo.setAttribute('splatIndex', attr);
		geo.instanceCount = n;
		const mat = new THREE.ShaderMaterial({
			vertexShader: splatVert,
			fragmentShader: splatFrag,
			uniforms: {
				uCenters: { value: floatTexture(centers, rows) },
				uCovA: { value: floatTexture(covA, rows) },
				uCovB: { value: floatTexture(covB, rows) },
				uViewport: { value: new THREE.Vector2(1, 1) },
				uOpacity: { value: 1 },
				uLod: { value: 1 },
				uK: { value: 1 },
				uEq: { value: 0 },
				uMed: { value: 1 },
				uScale: { value: 1 },
			},
			transparent: true,
			depthWrite: false,
			depthTest: true,
			blending: THREE.NormalBlending,
			side: THREE.DoubleSide,
			toneMapped: false,
		});
		mat.uniforms.uMed.value = this.median;
		mat.name = '__splats';
		this.mesh = new THREE.Mesh(geo, mat);
		this.mesh.name = '__splats';
		this.mesh.frustumCulled = false;
		this.mesh.matrixAutoUpdate = false;
		this.mesh.userData.helper = true;
		this.owner.group.add(this.mesh);
		this.count = n;
		this.sorter.load(centers3);
		this.sig = this.signature();
	}

	update(camera, viewport, show) {
		if (show && this.signature() !== this.sig) this.rebuild();
		if (!this.mesh) return;
		this.mesh.visible = show;
		if (!show) return;
		this.mesh.matrix.copy(this.pts.matrixWorld);
		this.mesh.matrixWorld.copy(this.pts.matrixWorld);
		this.mesh.material.uniforms.uViewport.value.copy(viewport);
		const mv = _mvMat.multiplyMatrices(camera.matrixWorldInverse, this.pts.matrixWorld).elements;
		const row = this._row || (this._row = new Float32Array(4));
		row[0] = mv[2];
		row[1] = mv[6];
		row[2] = mv[10];
		row[3] = mv[14];
		const now = performance.now();
		const lr = this.lastRow;
		const moved = !lr || Math.abs(row[0] - lr[0]) > 1e-5 * (1 + Math.abs(row[0])) || Math.abs(row[1] - lr[1]) > 1e-5 * (1 + Math.abs(row[1])) || Math.abs(row[2] - lr[2]) > 1e-5 * (1 + Math.abs(row[2])) || Math.abs(row[3] - lr[3]) > 1e-5 * (1 + Math.abs(row[3]));
		if (!lr) this.lastRow = new Float32Array(row);
		else this.lastRow.set(row);
		if (moved) this.lastMove = now;
		const cfg = this.pts.userData.splat.cfg;
		this.mesh.material.uniforms.uEq.value = cfg.eq ?? 0;
		this.mesh.material.uniforms.uScale.value = (cfg.scale ?? 1) ** 2;
		this.mesh.material.uniforms.uK.value = Math.pow(2, 1 - 2 * (cfg.soft ?? 0.5));
		const auto = cfg.lod !== false;
		const moving = auto && now - (this.lastMove || 0) < 220;
		const fraction = this.budget.tick(now, moving);
		const limit = moving ? Math.max(1, Math.round(this.count * fraction)) : this.count;
		this.limit = limit;
		this.sorter.want([row[0], row[1], row[2], row[3]], limit);
		if (moving) {
			clearTimeout(this.restTimer);
			this.restTimer = setTimeout(() => this.owner.viewport.invalidate(), 260);
		}
	}

	_onSorted(out, limit) {
		const attr = this.mesh?.geometry.attributes.splatIndex;
		if (!attr || out.length !== attr.array.length) return;
		this.sorter.recycle(attr.array);
		attr.array = out;
		const used = limit || out.length;
		attr.clearUpdateRanges();
		attr.addUpdateRange(0, used);
		attr.needsUpdate = true;
		this.mesh.geometry.instanceCount = used;
		this.mesh.material.uniforms.uLod.value = used < out.length ? 1 / Math.max(0.2, Math.sqrt(used / out.length)) : 1;
		this.owner.viewport.invalidate();
	}

	disposeMesh() {
		if (!this.mesh) return;
		this.mesh.removeFromParent();
		this.mesh.geometry.dispose();
		const u = this.mesh.material.uniforms;
		u.uCenters.value.dispose();
		u.uCovA.value.dispose();
		u.uCovB.value.dispose();
		this.mesh.material.dispose();
		this.mesh = null;
	}

	dispose() {
		clearTimeout(this.restTimer);
		this.disposeMesh();
		this.sorter.dispose();
	}
}

export class SplatView {
	constructor(viewport) {
		this.viewport = viewport;
		this.group = new THREE.Group();
		this.group.name = '__splatView';
		this.group.userData.helper = true;
		viewport.scene.add(this.group);
		this.items = new Map();
		this.hiddenMat = new THREE.PointsMaterial({ visible: false });
		this.hiddenMat.name = '__splatHidden';
		this._vp = new THREE.Vector2();
	}

	wantsSplats(o) {
		const S = o.userData.splat;
		if (!S || S.cfg.view !== 'splats' || !S.src.cov) return false;
		const app = this.viewport.app;
		if (app.pointEdit?.isPointTool && (app.model.selected === o || app.pointEdit.obj === o)) return false;
		return true;
	}

	update(camera) {
		const vp = this.viewport;
		if (!vp.root.children.length && !this.items.size) {
			this.group.visible = false;
			return;
		}
		const found = this._found || (this._found = new Set());
		found.clear();
		vp.root.traverse((o) => {
			if (o.isPoints && o.userData.splat) found.add(o);
		});
		for (const [o, item] of this.items) {
			if (!found.has(o) || !o.parent) {
				item.dispose();
				this.items.delete(o);
			}
		}
		if (!found.size) {
			this.group.visible = false;
			return;
		}
		this.group.visible = !vp.fxHide;
		vp.renderer.getDrawingBufferSize(this._vp);
		for (const o of found) {
			const on = this.wantsSplats(o);
			const pointMat = vp.app.display?.pointMat;
			if (on && o.material !== this.hiddenMat && (o.material === pointMat || o.material?.isPointsMaterial)) o.material = this.hiddenMat;
			if (!on && o.material === this.hiddenMat) o.material = pointMat || o.material;
			let item = this.items.get(o);
			if (!on) {
				if (item) item.update(camera, this._vp, false);
				continue;
			}
			if (!item) {
				item = new SplatMesh(this, o);
				this.items.set(o, item);
			}
			item.update(camera, this._vp, !vp.fxHide && vp.isVisibleInTree(o));
		}
	}
}
