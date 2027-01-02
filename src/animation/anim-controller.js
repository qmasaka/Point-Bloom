import * as THREE from 'three';
import { skinWithKernel } from './skin-kernel.js';

const SELECTION_BOUNDS_REST = 20;
const _jointPos = new THREE.Vector3();
const _evalM4 = new THREE.Matrix4();

export class AnimController {
	constructor(app) {
		this.app = app;
		this.models = [];
		this.playing = false;
		this.speed = 1;
		this.loop = true;
		this.clipIndex = 0;
		this.time = 0;
		this.skeletonOn = false;
		this.version = 0;
		this._skippedClouds = new WeakSet();
		this._listeners = new Set();
	}

	onChange(fn) {
		this._listeners.add(fn);
		return () => this._listeners.delete(fn);
	}

	_emit() {
		for (const f of this._listeners) f();
	}

	get has() {
		return this.models.length > 0;
	}

	get clips() {
		return this.models.length ? this.models[0].clips : [];
	}

	get duration() {
		const c = this.clips[this.clipIndex];
		return c ? Math.max(c.duration, 0.01) : 1;
	}

	scan() {
		const root = this.app.viewport.root;
		const found = [];
		for (const o of root.children) {
			if (o.userData.helper) continue;
			if (o.userData.clips && o.userData.clips.length) found.push(o);
		}
		const keep = [];
		for (const m of this.models) {
			if (found.includes(m.obj) && m.obj.parent === root) keep.push(m);
			else this._dispose(m);
		}
		for (const obj of found) {
			if (keep.some((m) => m.obj === obj)) continue;
			obj.traverse((o) => {
				if (o.isSkinnedMesh) o.frustumCulled = false;
			});
			const mixer = new THREE.AnimationMixer(obj);
			const m = { obj, mixer, clips: obj.userData.clips, helper: null, action: null };
			keep.push(m);
		}
		const same = keep.length === this.models.length && keep.every((m, i) => m === this.models[i]);
		const had = this.models.length;
		this.models = keep;
		if (same) {
			this._movePoints(true);
			return;
		}
		if (this.clipIndex >= this.clips.length) this.clipIndex = 0;
		if (this.models.length && !had) {
			this.playing = true;
			this.time = 0;
		}
		if (!this.models.length) this.playing = false;
		this._setClip();
		this._helpers();
		this.apply();
		this._emit();
	}

	_dispose(m) {
		try {
			m.mixer.stopAllAction();
			m.mixer.uncacheRoot(m.obj);
		} catch (e) {
		}
		if (m.helper) {
			m.helper.removeFromParent();
			m.helper.dispose();
			m.helper = null;
		}
		if (m.joints) {
			m.joints.removeFromParent();
			m.joints.geometry.dispose();
			m.joints.material?.dispose();
			m.joints = null;
		}
	}

	_setClip() {
		for (const m of this.models) {
			if (m.action) m.action.stop();
			const clip = m.clips[Math.min(this.clipIndex, m.clips.length - 1)];
			m.action = clip ? m.mixer.clipAction(clip) : null;
			if (m.action) {
				m.action.setLoop(THREE.LoopRepeat, Infinity);
				m.action.play();
			}
		}
	}

	_helpers() {
		for (const m of this.models) {
			let hasBones = false;
			m.obj.traverse((o) => {
				if (o.isBone || o.isSkinnedMesh) hasBones = true;
			});
			if (this.skeletonOn && hasBones && !m.helper) {
				m.helper = new THREE.SkeletonHelper(m.obj);
				m.helper.userData.helper = true;
				m.helper.material.depthTest = false;
				m.helper.material.transparent = true;
				m.helper.renderOrder = 999;
				m.helper.frustumCulled = false;
				m.helper.material.toneMapped = false;
				m.helper.material.vertexColors = false;
				m.helper.material.color.set('#ffd27a');
				m.bones = [];
				m.obj.traverse((o) => o.isBone && m.bones.push(o));
				const jg = new THREE.BufferGeometry();
				jg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.bones.length * 3), 3));
				m.joints = new THREE.Points(jg, new THREE.PointsMaterial({ size: 8, sizeAttenuation: false, color: '#ff9a3c', depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
				m.joints.userData.helper = true;
				m.joints.frustumCulled = false;
				m.joints.renderOrder = 1000;
				m.joints.matrixAutoUpdate = false;
				this.app.viewport.root.add(m.joints);
				this.app.viewport.root.add(m.helper);
			}
			if (m.helper) m.helper.visible = this.skeletonOn;
			if (m.joints) m.joints.visible = this.skeletonOn;
		}
	}

	setClip(i) {
		this.clipIndex = Math.max(0, Math.min(this.clips.length - 1, i | 0));
		this.time = 0;
		this._setClip();
		this.apply();
		this._emit();
	}

	play() {
		if (!this.has) return;
		this.playing = true;
		this.app.viewport.invalidate();
		this._emit();
	}

	pause() {
		this.playing = false;
		this.app.viewport.updateSelectionBox();
		this._emit();
	}

	toggle() {
		if (this.playing) this.pause();
		else this.play();
	}

	seek(t) {
		this.time = Math.max(0, Math.min(this.duration, t));
		this.apply();
		this._emit();
	}

	setSpeed(v) {
		this.speed = v;
		this._emit();
	}

	setLoop(v) {
		this.loop = v;
		this._emit();
	}

	setSkeleton(v) {
		this.skeletonOn = v;
		this._helpers();
		this.app.viewport.invalidate();
		this._emit();
	}

	syncTime(t) {
		if (!this.has) return;
		const d = this.duration;
		const raw = t * this.speed;
		this.time = this.loop ? ((raw % d) + d) % d : Math.max(0, Math.min(d, raw));
		this.apply();
	}

	animatedBounds(samples = 14) {
		const box = new THREE.Box3();
		const saved = this.time;
		for (let i = 0; i <= samples; i++) {
			this.time = (i / samples) * this.duration;
			this.apply();
			for (const m of this.models) {
				m.obj.updateWorldMatrix(true, true);
				m.obj.traverse((o) => o.isSkinnedMesh && o.computeBoundingBox());
				box.union(new THREE.Box3().setFromObject(m.obj));
			}
		}
		this.time = saved;
		this.apply();
		return box;
	}

	tick(dt) {
		if (!this.has || !this.playing) return false;
		this.time += dt * this.speed;
		const d = this.duration;
		if (this.time >= d) {
			if (this.loop) this.time %= d;
			else {
				this.time = d;
				this.playing = false;
				this._emit();
			}
		} else if (this.time < 0) this.time = this.loop ? d + (this.time % d) : 0;
		this.apply(this.playing);
		this.app.viewport.invalidate();
		return true;
	}

	_movePoints(shownAgainOnly = false) {
		for (const o of this.app.viewport.root.children) {
			const a = o.userData.animPts;
			if (!a || !o.isPoints) continue;
			if (!o.visible) {
				if (!shownAgainOnly) this._skippedClouds.add(o);
				continue;
			}
			if (!this._skippedClouds.delete(o) && shownAgainOnly) continue;
			const pos = o.geometry.attributes.position;
			if (pos.count !== a.part.length) continue;
			if (pos.usage !== THREE.DynamicDrawUsage) pos.setUsage(THREE.DynamicDrawUsage);
			evalAnimPoints(a, null, pos.array);
			pos.needsUpdate = true;
			o.geometry.boundingSphere = null;
			o.geometry.boundingBox = null;
		}
	}

	apply(playingFrame = false) {
		for (const m of this.models) {
			if (!m.action) continue;
			const clip = m.action.getClip();
			m.mixer.setTime(clip.duration > 0 ? Math.max(0, Math.min(this.time, Math.max(0, clip.duration - 1e-4))) : 0);
			m.obj.updateMatrixWorld(true);
			m.obj.traverse((o) => {
				if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
			});
			if (this.skeletonOn && m.joints && m.joints.visible && m.bones) {
				const a = m.joints.geometry.attributes.position.array;
				for (let i = 0; i < m.bones.length; i++) {
					m.bones[i].getWorldPosition(_jointPos);
					a[i * 3] = _jointPos.x;
					a[i * 3 + 1] = _jointPos.y;
					a[i * 3 + 2] = _jointPos.z;
				}
				m.joints.geometry.attributes.position.needsUpdate = true;
			}
		}
		this._movePoints();
		if (this.app.model?.selection?.length) {
			const now = performance.now();
			const preciseSkin = !playingFrame || now - (this._selectionBoundsAt ?? -Infinity) >= (this._selectionBoundsCost ?? 0) * SELECTION_BOUNDS_REST;
			this.app.viewport.updateSelectionBox(preciseSkin);
			if (preciseSkin) {
				this._selectionBoundsAt = now;
				this._selectionBoundsCost = performance.now() - now;
			}
		} else this.app.viewport.invalidate();
		this.version++;
		this.app.bus.emit('animpose');
	}
}

export function evalAnimPoints(anim, norm, out, outN = null) {
	const { parts, part, bp, bi, bw, bn } = anim;
	const n = part.length;
	const post = anim._post || (anim._post = parts.map(() => ({ e: new Float32Array(16), bones: null })));
	for (let pi = 0; pi < parts.length; pi++) {
		const p = parts[pi];
		const slot = post[pi];
		if (p.skinned) {
			p.mesh.updateWorldMatrix(true, false);
			const e = _evalM4.multiplyMatrices(p.mesh.matrixWorld, p.mesh.bindMatrixInverse).elements;
			slot.e.set(e);
			const B = p.mesh.skeleton.boneMatrices;
			const blen = B.length;
			let comb = slot.bones;
			if (!comb || comb.length !== blen) comb = slot.bones = new Float32Array(blen);
			const e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10];
			for (let o = 0; o < blen; o += 16) {
				const b0 = B[o], b1 = B[o + 1], b2 = B[o + 2];
				const b4 = B[o + 4], b5 = B[o + 5], b6 = B[o + 6];
				const b8 = B[o + 8], b9 = B[o + 9], b10 = B[o + 10];
				const b12 = B[o + 12], b13 = B[o + 13], b14 = B[o + 14];
				comb[o] = e0 * b0 + e4 * b1 + e8 * b2;
				comb[o + 1] = e1 * b0 + e5 * b1 + e9 * b2;
				comb[o + 2] = e2 * b0 + e6 * b1 + e10 * b2;
				comb[o + 4] = e0 * b4 + e4 * b5 + e8 * b6;
				comb[o + 5] = e1 * b4 + e5 * b5 + e9 * b6;
				comb[o + 6] = e2 * b4 + e6 * b5 + e10 * b6;
				comb[o + 8] = e0 * b8 + e4 * b9 + e8 * b10;
				comb[o + 9] = e1 * b8 + e5 * b9 + e9 * b10;
				comb[o + 10] = e2 * b8 + e6 * b9 + e10 * b10;
				comb[o + 12] = e0 * b12 + e4 * b13 + e8 * b14;
				comb[o + 13] = e1 * b12 + e5 * b13 + e9 * b14;
				comb[o + 14] = e2 * b12 + e6 * b13 + e10 * b14;
			}
		} else {
			slot.e.set(p.mesh.matrixWorld.elements);
			slot.bones = null;
		}
	}
	const cx = norm ? norm.cx : 0, cy = norm ? norm.cy : 0, cz = norm ? norm.cz : 0, k = norm ? norm.k : 1;
	const doN = !!(outN && bn);
	const bounds = skinWithKernel(anim, post, { cx, cy, cz, k }, out, doN ? outN : null);
	if (bounds) return bounds;
	for (let i = 0; i < n; i++) {
		const P = post[part[i]];
		const i3 = i * 3;
		const x = bp[i3], y = bp[i3 + 1], z = bp[i3 + 2];
		const e = P.e;
		const B = P.bones;
		if (B) {
			const i4 = i * 4;
			let wx = 0, wy = 0, wz = 0, wsum = 0;
			let gx = 0, gy = 0, gz = 0;
			const nx = doN ? bn[i3] : 0, ny = doN ? bn[i3 + 1] : 0, nz = doN ? bn[i3 + 2] : 0;
			const hasN = doN && (nx !== 0 || ny !== 0 || nz !== 0);
			for (let j = 0; j < 4; j++) {
				const w = bw[i4 + j];
				if (w <= 0) continue;
				const o = bi[i4 + j] * 16;
				wx += w * (B[o] * x + B[o + 4] * y + B[o + 8] * z + B[o + 12]);
				wy += w * (B[o + 1] * x + B[o + 5] * y + B[o + 9] * z + B[o + 13]);
				wz += w * (B[o + 2] * x + B[o + 6] * y + B[o + 10] * z + B[o + 14]);
				if (hasN) {
					gx += w * (B[o] * nx + B[o + 4] * ny + B[o + 8] * nz);
					gy += w * (B[o + 1] * nx + B[o + 5] * ny + B[o + 9] * nz);
					gz += w * (B[o + 2] * nx + B[o + 6] * ny + B[o + 10] * nz);
				}
				wsum += w;
			}
			if (wsum < 1e-6) {
				wx = e[0] * x + e[4] * y + e[8] * z + e[12];
				wy = e[1] * x + e[5] * y + e[9] * z + e[13];
				wz = e[2] * x + e[6] * y + e[10] * z + e[14];
				if (doN) {
					gx = e[0] * nx + e[4] * ny + e[8] * nz;
					gy = e[1] * nx + e[5] * ny + e[9] * nz;
					gz = e[2] * nx + e[6] * ny + e[10] * nz;
				}
			} else {
				wx += e[12];
				wy += e[13];
				wz += e[14];
			}
			out[i3] = (wx - cx) * k;
			out[i3 + 1] = (wy - cy) * k;
			out[i3 + 2] = (wz - cz) * k;
			if (doN) {
				const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
				outN[i3] = gx / gl;
				outN[i3 + 1] = gy / gl;
				outN[i3 + 2] = gz / gl;
			}
		} else {
			const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
			const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
			const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
			out[i3] = (wx - cx) * k;
			out[i3 + 1] = (wy - cy) * k;
			out[i3 + 2] = (wz - cz) * k;
			if (doN) {
				const nx = bn[i3], ny = bn[i3 + 1], nz = bn[i3 + 2];
				const gx = e[0] * nx + e[4] * ny + e[8] * nz;
				const gy = e[1] * nx + e[5] * ny + e[9] * nz;
				const gz = e[2] * nx + e[6] * ny + e[10] * nz;
				const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
				outN[i3] = gx / gl;
				outN[i3 + 1] = gy / gl;
				outN[i3 + 2] = gz / gl;
			}
		}
	}
	return null;
}
