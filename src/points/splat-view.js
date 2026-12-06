import * as THREE from 'three';
import { DepthSorter } from './depth-sorter.js';

const TEX_W = 2048;

const splatVert = `
precision highp float;
precision highp int;
uniform highp sampler2D uCenters;
uniform highp sampler2D uCovA;
uniform highp sampler2D uCovB;
uniform vec2 uViewport;
uniform float uOpacity;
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
	mat3 Vrk = mat3(ca.x, ca.y, ca.z, ca.y, ca.w, cb.x, ca.z, cb.x, cb.y);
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
	const float sqrt8 = 2.8284271;
	vec2 v1 = e1 * min(sqrt8 * sqrt(l1), 1024.0);
	vec2 v2 = e2 * min(sqrt8 * sqrt(l2), 1024.0);
	vec3 ndc = clipCenter.xyz / clipCenter.w;
	vec2 off = (position.x * v1 + position.y * v2) / uViewport * 2.0;
	gl_Position = vec4(ndc.xy + off, ndc.z, 1.0);
	float p = cb.z;
	float r = floor(p / 65536.0);
	float g = floor((p - r * 65536.0) / 256.0);
	float bl = p - r * 65536.0 - g * 256.0;
	vColor = vec4(vec3(r, g, bl) / 255.0, c.w * uOpacity);
	vPos = position.xy * sqrt8;
}
`;

const splatFrag = `
precision highp float;
varying vec4 vColor;
varying vec2 vPos;

void main() {
	float A = dot(vPos, vPos);
	if (A > 8.0) discard;
	float alpha = exp(-0.5 * A) * vColor.a;
	if (alpha < 1.0 / 255.0) discard;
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

const toSrgb = (c) => Math.round(Math.pow(Math.max(0, Math.min(1, c)), 1 / 2.2) * 255);

class SplatMesh {
	constructor(owner, pts) {
		this.owner = owner;
		this.pts = pts;
		this.sig = '';
		this.mesh = null;
		this.sorter = new DepthSorter((out) => this._onSorted(out));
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
		for (let k = 0; k < n; k++) {
			const si = idx ? idx[k] : k;
			const o = k * 4;
			centers[o] = centers3[k * 3] = P[k * 3];
			centers[o + 1] = centers3[k * 3 + 1] = P[k * 3 + 1];
			centers[o + 2] = centers3[k * 3 + 2] = P[k * 3 + 2];
			centers[o + 3] = src.op[si] ?? 1;
			const v = si * 6;
			covA[o] = src.cov[v];
			covA[o + 1] = src.cov[v + 1];
			covA[o + 2] = src.cov[v + 2];
			covA[o + 3] = src.cov[v + 3];
			covB[o] = src.cov[v + 4];
			covB[o + 1] = src.cov[v + 5];
			covB[o + 2] = C ? toSrgb(C[k * 3]) * 65536 + toSrgb(C[k * 3 + 1]) * 256 + toSrgb(C[k * 3 + 2]) : 0xffffff;
		}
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
			},
			transparent: true,
			depthWrite: false,
			depthTest: true,
			blending: THREE.NormalBlending,
			side: THREE.DoubleSide,
			toneMapped: false,
		});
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
		const mv = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, this.pts.matrixWorld).elements;
		this.sorter.want([mv[2], mv[6], mv[10], mv[14]]);
	}

	_onSorted(out) {
		const attr = this.mesh?.geometry.attributes.splatIndex;
		if (!attr || out.length !== attr.array.length) return;
		this.sorter.recycle(attr.array);
		attr.array = out;
		attr.needsUpdate = true;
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
		if (app.pointEdit?.isPointTool && app.model.selected === o) return false;
		return true;
	}

	update(camera) {
		const vp = this.viewport;
		const found = new Set();
		vp.root.traverse((o) => {
			if (o.isPoints && o.userData.splat) found.add(o);
		});
		for (const [o, item] of this.items) {
			if (!found.has(o) || !o.parent) {
				item.dispose();
				this.items.delete(o);
			}
		}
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
