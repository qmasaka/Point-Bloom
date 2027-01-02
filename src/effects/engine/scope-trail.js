import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { scopeFrag } from '../shaders/glsl/scope-frag.js';
import { walkPath } from './scope-path.js';

export class ScopeTrailPart {
	_scopeBuild(S, order, chaosV = 0.5) {
		const g = this.geometry;
		const T = this._shownSide().position.array;
		const N = g.attributes.position.count;
		const path = g.attributes.aPath;
		this._scopeDropLine();
		if (order !== 'walk') {
			let mn = Infinity, mx = -Infinity;
			for (let i = 0; i < N; i++) {
				const v = order === 'up' ? T[i * 3 + 1] : Math.atan2(T[i * 3 + 2], T[i * 3]);
				if (v < mn) mn = v;
				if (v > mx) mx = v;
			}
			const span = Math.max(mx - mn, 1e-6);
			for (let i = 0; i < N; i++) path.array[i] = ((order === 'up' ? T[i * 3 + 1] : Math.atan2(T[i * 3 + 2], T[i * 3])) - mn) / span;
			path.needsUpdate = true;
			return;
		}
		const { ids, order: ord, breaks: brk, cell } = walkPath(T, N, S, chaosV, path.array);
		path.needsUpdate = true;
		const L = ids.length - 1;
		const V = L * 4;
		const O = g.attributes.aOrigin.array;
		const E = g.attributes.aTarget.array;
		const D = g.attributes.aDepth.array;
		const A = new Float32Array(V * 3), TA = new Float32Array(V * 3), B = new Float32Array(V * 3), TB = new Float32Array(V * 3);
		const ia = new Float32Array(V), ib = new Float32Array(V), da = new Float32Array(V), db = new Float32Array(V), end = new Float32Array(V), side = new Float32Array(V), seg = new Float32Array(V);
		const index = new Uint32Array(L * 6);
		const cut = cell * 1.4;
		for (let l = 0; l < L; l++) {
			const a = ids[ord[l]], b = ids[ord[l + 1]];
			const far = brk[l + 1] === 1 || Math.hypot(T[a * 3] - T[b * 3], T[a * 3 + 1] - T[b * 3 + 1], T[a * 3 + 2] - T[b * 3 + 2]) > cut;
			index.set([l * 4, l * 4 + 1, l * 4 + 2, l * 4 + 2, l * 4 + 1, l * 4 + 3], l * 6);
			for (let v = 0; v < 4; v++) {
				const q = l * 4 + v;
				for (let c = 0; c < 3; c++) {
					A[q * 3 + c] = O[a * 3 + c];
					TA[q * 3 + c] = E[a * 3 + c];
					B[q * 3 + c] = O[b * 3 + c];
					TB[q * 3 + c] = E[b * 3 + c];
				}
				ia[q] = a / N;
				ib[q] = b / N;
				da[q] = D[a];
				db[q] = D[b];
				end[q] = v >> 1;
				side[q] = v & 1 ? 1 : -1;
				seg[q] = far ? -1 : l / L;
			}
		}
		const lg = new THREE.BufferGeometry();
		const posAttr = new THREE.BufferAttribute(A, 3);
		lg.setAttribute('position', posAttr);
		lg.setAttribute('aOrigin', posAttr);
		lg.setAttribute('aTarget', new THREE.BufferAttribute(TA, 3));
		lg.setAttribute('aOriginB', new THREE.BufferAttribute(B, 3));
		lg.setAttribute('aTargetB', new THREE.BufferAttribute(TB, 3));
		lg.setAttribute('aIdx', new THREE.BufferAttribute(ia, 1));
		lg.setAttribute('aIdxB', new THREE.BufferAttribute(ib, 1));
		lg.setAttribute('aDepth', new THREE.BufferAttribute(da, 1));
		lg.setAttribute('aDepthB', new THREE.BufferAttribute(db, 1));
		lg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
		lg.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
		lg.setAttribute('aSeg', new THREE.BufferAttribute(seg, 1));
		lg.setIndex(new THREE.BufferAttribute(index, 1));
		const mat = new THREE.ShaderMaterial({ vertexShader: this._fxSource('scope', this._fxCur || (this._fxCur = new Set())), userData: { fxKind: 'scope' }, fragmentShader: scopeFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...this.shared, uTOff: { value: 0 } } });
		const line = new THREE.Mesh(lg, mat);
		line.frustumCulled = false;
		line.userData.helper = true;
		this.points.add(line);
		this._scopeLine = line;
		this._scopePath = { ids, ord, L };
	}

	_scopeSyncLine() {
		const sp = this._scopePath;
		const lg = this._scopeLine?.geometry;
		if (!sp || !lg || !this.geometry || !lg.attributes.aOrigin) return;
		const { aOrigin, aTarget, aOriginB, aTargetB } = lg.attributes;
		const { ids, ord, L } = sp;
		for (const [cloud, head, tail] of [[this.geometry.attributes.aOrigin.array, aOrigin.array, aOriginB.array], [this.geometry.attributes.aTarget.array, aTarget.array, aTargetB.array]]) {
			for (let l = 0; l < L; l++) {
				const a = ids[ord[l]] * 3, b = ids[ord[l + 1]] * 3;
				const ax = cloud[a], ay = cloud[a + 1], az = cloud[a + 2];
				const bx = cloud[b], by = cloud[b + 1], bz = cloud[b + 2];
				for (let q = l * 12; q < l * 12 + 12; q += 3) {
					head[q] = ax;
					head[q + 1] = ay;
					head[q + 2] = az;
					tail[q] = bx;
					tail[q + 1] = by;
					tail[q + 2] = bz;
				}
			}
		}
		lg.attributes.aOrigin.needsUpdate = true;
		lg.attributes.aTarget.needsUpdate = true;
		lg.attributes.aOriginB.needsUpdate = true;
		lg.attributes.aTargetB.needsUpdate = true;
	}

	_scopeDropLine() {
		const l = this._scopeLine;
		this._scopePath = null;
		if (!l) return;
		l.parent?.remove(l);
		l.geometry.dispose();
		l.material.dispose();
		this._scopeLine = null;
	}

	_scopeTick(dt, S, u) {
		const amount = clamp(this._eff(S), 0, 1);
		if (amount <= 0.001 || !this.geometry || !this.points || !this.geometry.attributes.aPath) {
			u.uScope.value.set(0, 0, 0, 1);
			if (this._scopeLine) this._scopeLine.visible = false;
			this._scopeT = 0;
			return;
		}
		const order = S.order || 'walk';
		const gk = this.geometry.uuid + ':' + this._shape.id + ':' + order + ':' + (order === 'walk' ? Math.round(S.detail) + '/' + Math.round(S.chaos * 20) : 0);
		const lost = this._scopeLine && this._scopeLine.parent !== this.points;
		if (this._scopeKey !== gk || lost) {
			const sameGeo = this._scopeKey && this._scopeKey.split(':')[0] === this.geometry.uuid;
			if (!sameGeo || lost || !this._scopeWait || performance.now() - this._scopeWait > 250) {
				this._scopeKey = gk;
				this._scopeWait = performance.now();
				if (lost) this._scopeLine = null;
				this._scopeBuild(Math.round(S.detail), order, S.chaos);
			}
		}
		if (this._animCloud && this._scopeLine && this._scopeAnimVer !== this._animVer) {
			this._scopeAnimVer = this._animVer;
			this._scopeSyncLine();
		}
		this._scopeT = (this._scopeT || 0) + dt * S.speed * 0.07;
		const once = S.loop === 'once';
		const c = once ? Math.min(this._scopeT, 0.55) : this._scopeT % 1;
		const head = Math.min(c / 0.5, 1.05);
		const env = Math.min(1, c / 0.03);
		const out = once ? 0 : Math.max(0, (c - 0.6) / 0.4) * 1.02;
		const comet = S.mode === 'comet';
		u.uScope.value.set(amount, (comet ? 1 : 0) + (S.dir === 'back' ? 2 : 0), head, S.trail);
		u.uScopeP.value.set(S.dim, env, out, S.pens);
		u.uScopeQ.value.set(S.tint, S.thick, S.glow, S.spark);
		if (S.color === 'auto' || !S.color) {
			u.uScopeC.value.copy(u.uP2.value);
			this._scopeColKey = null;
		} else if (this._scopeColKey !== S.color) {
			this._scopeColKey = S.color;
			u.uScopeC.value.set(S.color);
		}
		u.uScopeW.value = S.width;
		u.uScopeLB.value = S.line;
		const L = this._scopeLine;
		if (L) L.visible = this._gate('scope', order === 'walk' && S.line > 0.01 && !(u.uFr.value.x > 0.5));
	}

	get animReady() {
		return !!this._animCloud;
	}

	_trailDrop() {
		const tr = this._trail;
		if (!tr) return;
		tr.group.removeFromParent();
		for (const ghost of tr.ghosts) {
			ghost.geometry.dispose();
			ghost.material.dispose();
		}
		this._trail = null;
	}

	_trailMake(cloud, size, count, stride) {
		const colors = new THREE.BufferAttribute(new Float32Array(size * 3), 3);
		const group = new THREE.Group();
		group.userData.helper = true;
		const ghosts = Array.from({ length: count }, () => {
			const geometry = new THREE.BufferGeometry();
			geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage));
			geometry.setAttribute('color', colors);
			const material = new THREE.ShaderMaterial({
				uniforms: { uSize: { value: 1 }, uAlpha: { value: 0 }, uTint: { value: 0 }, uTintC: { value: new THREE.Color() } },
				vertexShader: 'attribute vec3 color; uniform float uSize; uniform float uTint; uniform vec3 uTintC; varying vec3 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uSize * 3.8 / max(-mv.z, 0.4), 1.0, 60.0); vC = mix(color, uTintC, uTint); }',
				fragmentShader: 'precision highp float; uniform float uAlpha; varying vec3 vC; void main() {\n if (length(gl_PointCoord - 0.5) > 0.5) discard;\n  gl_FragColor = vec4(vC, uAlpha);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
				transparent: true,
				depthWrite: false,
				blending: THREE.NormalBlending,
			});
			const ghost = new THREE.Points(geometry, material);
			ghost.frustumCulled = false;
			ghost.userData.helper = true;
			group.add(ghost);
			return ghost;
		});
		this.points.add(group);
		this._trail = { group, ghosts, colors, pending: new Float32Array(size * 3), cloud, mm: size, n: count, stride, geo: this.geometry, last: this._time, stale: true };
		return this._trail;
	}

	_trailSample(tr, source, out) {
		for (let i = 0, p = 0; i < out.length; i += 3, p += tr.stride * 3) {
			out[i] = source[p];
			out[i + 1] = source[p + 1];
			out[i + 2] = source[p + 2];
		}
	}

	_trailRefill(tr) {
		tr.stale = false;
		tr.last = this._time;
		this._trailSample(tr, this.geometry.attributes.aColorB.array, tr.colors.array);
		tr.colors.needsUpdate = true;
		this._trailSample(tr, this._animBuf, tr.pending);
		for (const ghost of tr.ghosts) {
			ghost.geometry.attributes.position.array.set(tr.pending);
			ghost.geometry.attributes.position.needsUpdate = true;
		}
	}

	_trailStep(tr, pause) {
		tr.last = Math.max(tr.last + pause, this._time - pause);
		const ghost = tr.ghosts.pop();
		ghost.geometry.attributes.position.array.set(tr.pending);
		ghost.geometry.attributes.position.needsUpdate = true;
		tr.ghosts.unshift(ghost);
		this._trailSample(tr, this._animBuf, tr.pending);
	}

	_trailTick(T) {
		const cloud = this._animCloud;
		const amount = T.on && cloud && this._animVer >= 0 && this.geometry && this.points && this._animBuf?.length === cloud.count * 3 && this.state.source === 'model' && this._poseShown ? clamp(this._eff(T), 0, 1) : 0;
		if (amount < 0.005) {
			if (this._trail) {
				this._trail.group.visible = false;
				this._trail.stale = true;
			}
			return;
		}
		const wanted = Math.max(1000, Math.min(Math.round(T.pts), cloud.count));
		const stride = Math.max(1, Math.floor(cloud.count / wanted));
		const size = Math.floor(cloud.count / stride);
		const count = Math.max(2, Math.round(T.count));
		let tr = this._trail;
		if (!tr || tr.group.parent !== this.points || tr.mm !== size || tr.n !== count || tr.geo !== this.geometry || tr.cloud !== cloud) {
			this._trailDrop();
			tr = this._trailMake(cloud, size, count, stride);
		}
		if (tr.stale) this._trailRefill(tr);
		tr.group.visible = true;
		const moving = this.app.anim.playing || (this._charSync && this.animPlaying);
		if (moving && this._time - tr.last >= T.step - 1e-4) this._trailStep(tr, T.step);
		const u = this.shared;
		const base = u.uSize.value * u.uPR.value * T.size;
		tr.ghosts.forEach((ghost, k) => {
			const values = ghost.material.uniforms;
			ghost.renderOrder = -1 - k * 0.001;
			values.uAlpha.value = amount * Math.pow(T.fade, k + 1) * 0.75;
			values.uSize.value = base * (1 - T.shrink * (k / Math.max(1, count - 1)));
			values.uTint.value = T.tint;
			values.uTintC.value.copy(u.uP2.value);
		});
	}
}
