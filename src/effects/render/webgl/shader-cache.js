import * as THREE from 'three';
import { perf } from '../../../core/perf.js';
import { waitPrograms } from './programs.js';
import { FX_GUARDS, specializeFx } from './specialize.js';
import { frag } from '../../shaders/glsl/frag.js';
import { shadowFrag } from '../../shaders/glsl/shadow-frag.js';
import { lineFrag } from '../../shaders/glsl/line-frag.js';
import { lineVert } from '../../shaders/glsl/line-vert.js';
import { scopeFrag } from '../../shaders/glsl/scope-frag.js';
import { scopeVert } from '../../shaders/glsl/scope-vert.js';
import { vert } from '../../shaders/glsl/vert.js';
import { pickFrag } from '../../engine/track-pick.js';

const TIMELINE_UNIFORMS = {
	depth: ['uDepth'], pixelsort: ['uSort'], sculpt: ['uSculpt'], stream: ['uStream'], wall: ['uWall'], slitscan: ['uSlit'], tsplit: ['uTsplit'], mrelief: ['uMrel'],
	curl: ['uCurl', 'uFlow'], gravity: ['uGrav'], attractor: ['uAttr'], ferro: ['uFerro'], twist: ['uTwist'], flow: ['uFlow'], jitter: ['uJitter'],
	wave: ['uWave'], pulse: ['uPulse'], blast: ['uBlast', 'uPulse'], shoots: ['uShoot'], chladni: ['uCh'], scope: ['uScope'],
	physics: ['uPhysics'], explode: ['uExp'], peel: ['uPeel'], voxel: ['uVoxel'], octree: ['uOct'], glitch: ['uGlitch'],
	slice: ['uSlice'], rutt: ['uRutt'], arcs: ['uArc'], hyper: ['uHyp'], slime: ['uSlime'], vscreen: ['uScr'],
};

export class ShaderCachePart {
	_timelineGuards() {
		if (!this.timelineOpen) return null;
		const names = new Set();
		for (const clip of this.animClips) for (const name of TIMELINE_UNIFORMS[clip.layerId] || []) names.add(name);
		for (const track of this.animTracks) for (const name of TIMELINE_UNIFORMS[this.animTrackLayer(track.id)] || []) names.add(name);
		return names;
	}

	_fxSource(kind, on) {
		const cache = this._fxCache || (this._fxCache = new Map());
		const sig = [...on].sort().join(',');
		const ck = kind + '|' + sig;
		let v = cache.get(ck);
		if (!v) {
			const base = kind === 'line' ? lineVert : kind === 'scope' ? scopeVert : vert;
			v = specializeFx(base, (name, comp, thr) => (FX_GUARDS.has(name + '.' + comp + '>' + thr) ? on.has(name + '.' + comp + '>' + thr) : undefined));
			if (kind === 'vert') v = '#define VSCREEN 1\n#define VSHOOT 1\n' + v;
			cache.set(ck, v);
		}
		return v;
	}

	_fxCheck() {
		if (!this.shared || !this.points || this._glDormant) return;
		if (this._fxBusy && !(this._fxBusy === 'drop' && !this._fxCovered(true))) return;
		const cur = this._fxCur || (this._fxCur = new Set());
		const now = performance.now();
		const seen = this._fxSeen || (this._fxSeen = new Map());
		const planned = this._timelineGuards();
		let add = null;
		for (const [key, [name, comp, thr]] of FX_GUARDS) {
			const v = this.shared[name]?.value?.[comp];
			const on = v > thr * 0.5 || (comp === 'x' && !!planned?.has(name));
			if (on) seen.set(key, now);
			if (on && !cur.has(key)) (add || (add = new Set())).add(key);
		}
		let stale = null;
		for (const key of cur) if (now - (seen.get(key) || 0) > 20000) (stale || (stale = new Set())).add(key);
		if (!add && !(stale && stale.size >= 2)) {
			this._fxDeb = 0;
			return;
		}
		if (!this._fxDeb) this._fxDeb = now;
		if (now - this._fxDeb < (add ? 60 : 250)) return;
		this._fxDeb = 0;
		this._fxApply(add || new Set(), add ? null : stale);
	}

	_fxCovered(evenBusy = false) {
		if (!this.shared || (this._fxBusy && !evenBusy)) return false;
		const cur = this._fxCur;
		if (!cur) return false;
		for (const [key, [name, comp, thr]] of FX_GUARDS) {
			if (this.shared[name]?.value?.[comp] > thr * 0.5 && !cur.has(key)) return false;
		}
		return true;
	}

	async _fxApply(add, drop) {
		this._fxBusy = add.size ? 'add' : 'drop';
		const gen = (this._fxGen = (this._fxGen || 0) + 1);
		const next = new Set([...(this._fxCur || [])].filter((k) => !(drop && drop.has(k))));
		for (const k of add) next.add(k);
		try {
			const done = new Set();
			for (let kinds = this._warmKinds(); kinds.length; kinds = this._warmKinds().filter((k) => !done.has(k))) {
				kinds.forEach((k) => done.add(k));
				await Promise.all(kinds.map((k) => this._warmKind(k, next)));
			}
		} catch (e) {
		}
		if (gen !== this._fxGen) return;
		this._fxCur = next;
		this._fxSwap();
		this._fxBusy = false;
	}

	fxPreparing() {
		return !this._glDormant && !!this.shared && !!this._fxCur && !this._fxCovered(true);
	}

	_gradeOn() {
		const look = this.state.look;
		return (look.merge || 0) > 0.01 || Math.abs((look.sat ?? 1) - 1) > 0.01;
	}

	_postOn() {
		const L = this.state.layers;
		const fb = L.feedback;
		const dm = L.datamosh;
		return this._gradeOn() || (this.state.look.bloom || 0) > 0.01 || (this.state.look.aberration || 0) > 0.01 || !!(fb && fb.on && fb.amount > 0.01) || !!(dm && dm.on) || L.liquid.on || L.raster.on;
	}

	_fxSig(set) {
		return [...(set || this._fxCur || [])].sort().join(',');
	}

	_vertKind() {
		const add = this.material ? this.material.blending === THREE.AdditiveBlending : this.state.look.blend === 'add';
		return add ? 'vert|add' : 'vert|norm';
	}

	_warmKinds() {
		const kinds = [this._vertKind()];
		const now = performance.now();
		const wanted = (k) => now - ((this._wantT && this._wantT[k]) || -1e9) < 800;
		if (kinds[0] !== 'vert|add' && wanted('vert|add')) kinds.push('vert|add');
		if (this.hero) kinds.push('hero');
		if (this._tp && wanted('pick')) kinds.push('pick');
		if (this._shadow?.pts.parent === this.points && (this._shadow.pts.visible || wanted('shadow'))) kinds.push('shadow');
		if (this.linkObj && (this.linkObj.visible || wanted('line'))) kinds.push('line');
		if (this._scopeLine && (this._scopeLine.visible || wanted('scope'))) kinds.push('scope');
		return kinds;
	}

	_curTgt() {
		return this.active ? !!this._tgtRT : this._postOn();
	}

	async _warmScene(scene, camera, rt = this._curTgt(), stage = this.app.viewport.scene) {
		const r = this.app.viewport.renderer;
		const prev = r.getRenderTarget();
		const mats = new Set();
		try {
			const target = rt ? this._warmRT || (this._warmRT = new THREE.WebGLRenderTarget(4, 4)) : null;
			r.setRenderTarget(target);
			r.compile(scene, camera, stage).forEach((m) => mats.add(m));
		} catch (e) {
			return;
		} finally {
			r.setRenderTarget(prev);
		}
		await waitPrograms(r, mats);
	}

	_warmObj(kind, set) {
		const g = this._warmGeo || (this._warmGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)));
		const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {} };
		if (kind === 'line') return new THREE.Mesh(g, new THREE.ShaderMaterial({ ...base, side: THREE.DoubleSide, vertexShader: this._fxSource('line', set), fragmentShader: lineFrag }));
		if (kind === 'scope') return new THREE.Mesh(g, new THREE.ShaderMaterial({ ...base, side: THREE.DoubleSide, vertexShader: this._fxSource('scope', set), fragmentShader: scopeFrag }));
		if (kind === 'pick') return new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: {}, defines: { TRACKPICK: 1 }, depthTest: false, depthWrite: false, vertexShader: this._fxSource('vert', set), fragmentShader: pickFrag }));
		if (kind === 'shadow') {
			const bl = this._shadow?.pts.material.blending ?? THREE.NormalBlending;
			return new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: bl, uniforms: {}, defines: { SHADOW: 1 }, vertexShader: this._fxSource('vert', set), fragmentShader: shadowFrag }));
		}
		const hero = kind === 'hero';
		const add = kind !== 'vert|norm';
		const { transparent, depthWrite, blending } = hero && this.hero ? this.hero.material : { transparent: add, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending };
		const par = { transparent, depthWrite, blending, uniforms: {}, vertexShader: this._fxSource('vert', set), fragmentShader: frag };
		if (hero) par.defines = { HERO: 1 };
		return new THREE.Points(g, new THREE.ShaderMaterial(par));
	}

	async _warmKind(kind, set, rt = this._curTgt()) {
		set = set || this._fxCur || new Set();
		const sig = this._fxSig(set);
		const keep = this._keep || (this._keep = new Map());
		const warm = this._warm || (this._warm = new Map());
		const id = kind + (rt ? '@r' : '@s');
		const kid = id + '#' + sig;
		const want = this._warmWant || (this._warmWant = {});
		want[id] = sig;
		const prev = keep.get(kid);
		if (prev) {
			keep.delete(kid);
			keep.set(kid, prev);
			if (prev.job) await prev.job;
			if (want[id] === sig) warm.set(id, sig);
			return;
		}
		const obj = this._warmObj(kind, set);
		const sc = new THREE.Scene();
		sc.add(obj);
		const rec = { sig, mat: obj.material, job: null };
		keep.set(kid, rec);
		for (const [k, r] of keep) {
			if (keep.size <= 10) break;
			if (r.job || k === kid || r.sig === this._fxSig()) continue;
			keep.delete(k);
			setTimeout(() => r.mat.dispose(), 1500);
		}
		rec.job = (async () => {
			await null;
			try {
				if (kind === 'pick') await this._warmScene(sc, this.app.viewport.camera, true, sc);
				else await this._warmScene(sc, this.app.viewport.camera, rt);
			} catch (e) {
			}
			if (want[id] === sig) warm.set(id, sig);
			rec.job = null;
			this.app.viewport.invalidate();
		})();
		await rec.job;
	}

	_isWarm(id, sig) {
		if (this._warm?.get(id) === sig) return true;
		const rec = this._keep?.get(id + '#' + sig);
		return !!rec && !rec.job;
	}

	_gate(kind, want) {
		if (!want) return false;
		if (this._glDormant) {
			if (kind.startsWith('vert') || kind === 'hero') return true;
			const g = this.backend?.gpuMesh?.(kind);
			if (g !== undefined) return g;
			this.backend?.wakeGl?.();
		}
		(this._wantT || (this._wantT = {}))[kind] = performance.now();
		const sig = this._fxSig();
		const id = kind + (this._curTgt() ? '@r' : '@s');
		if (!this._isWarm(id, sig)) {
			const k = this._keep && this._keep.get(id + '#' + sig);
			if (!(k && k.job)) this._warmKind(kind, this._fxCur);
			return false;
		}
		return true;
	}

	_tgtSync() {
		const want = this._postOn();
		if (want === !!this._tgtRT) return;
		const sig = this._fxSig();
		let ready = true;
		const tw = this._tgtWarm || (this._tgtWarm = {});
		const sk = want ? 'r' : 's';
		if (tw[sk] !== 2) {
			ready = false;
			if (!tw[sk]) {
				tw[sk] = 1;
				this._warmScene(this.app.viewport.scene, this.app.viewport.camera, want).then(() => (tw[sk] = 2));
			}
		}
		for (const k of this._warmKinds()) {
			if (!this._isWarm(k + (want ? '@r' : '@s'), sig)) {
				ready = false;
				this._warmKind(k, this._fxCur, want);
			}
		}
		if (ready) this._tgtRT = want;
	}

	_fxSwap() {
		if (!this.points) return;
		this.points.traverse((o) => {
			const m = o.material;
			const k = m && m.userData && m.userData.fxKind;
			if (k) {
				m.vertexShader = this._fxSource(k, this._fxCur);
				m.needsUpdate = true;
			}
		});
		this.app.viewport.invalidate();
	}

	async prewarm() {
		if (this.active) return;
		try {
			if (this.hasModel && !this.pm.ready) {
				const saved = this.state.count;
				const maxFxCount = perf.isApple ? 2000000 : perf.windows ? (perf.tier === 'high' ? 450000 : perf.tier === 'mid' ? 160000 : 100000) : perf.tier === 'high' ? 1000000 : 250000;
				this.state.count = Math.max(20000, Math.min(maxFxCount, this.app.settings.point.surfaceCount));
				this._quiet = true;
				try {
					await this._cloudFor('model');
				} finally {
					this.state.count = saved;
					this._quiet = false;
				}
			}
		} catch (e) {
		}
		try {
			await this._warmKind(this._vertKind(), this._fxCur || new Set(), this._postOn());
		} catch (e) {
		}
	}
}
