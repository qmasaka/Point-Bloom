import { saveJSON } from '../../core/util.js';
import { KEY } from '../state/defaults.js';
import { CLIP_SHAPES, clipEnvelope, ease, isEase } from '../state/easing.js';
import { FX_SHAPES, MORPH_STYLES } from '../state/options.js';
import { fitCount } from '../shapes/cloud-utils.js';
import { recDefaults } from './recording.js';

const CAM_PASSES = ['smooth', 'stop', 'linear', 'hold'];

export class KeyframesPart {
	animCapture() {
		const nav = this.app.nav;
		return { cam: { yaw: nav.yaw, pitch: nav.pitch, dist: nav.distance, tx: nav.target.x, ty: nav.target.y, tz: nav.target.z }, fov: nav.fovOverride || this.app.settings.render.fov, roll: nav.roll || 0 };
	}

	animSetKey(key, patch) {
		if (!key) return;
		for (const k of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) if (patch[k] !== undefined) key.cam[k] = patch[k];
		if (patch.fov !== undefined) key.fov = Math.max(10, Math.min(120, patch.fov));
		if (patch.roll !== undefined) key.roll = patch.roll;
		if (patch.ease !== undefined && CAM_PASSES.includes(patch.ease)) key.ease = patch.ease;
		this.touch();
		this.animSeek(key.t);
		this.emit();
	}

	animCamPreset(id) {
		if (!this._batch) this._histFlush();
		const A = this.state.anim;
		const nav = this.app.nav;
		const [a, b] = this._animRange();
		const base = this.animCapture();
		const key = (t, cam, extra = {}) => ({ ...base, ...extra, t: Math.round(t * 100) / 100, cam: { ...base.cam, ...cam }, ease: extra.ease || 'smooth' });
		const d = nav.distance;
		let keys;
		if (id === 'orbit') {
			keys = [0, 1, 2, 3, 4].map((i) => key(a + ((b - a) * i) / 4, { yaw: nav.yaw + (i * Math.PI) / 2 }));
		} else if (id === 'push') keys = [key(a, { dist: d * 1.45 }), key(b, { dist: d * 0.72 }, { ease: 'stop' })];
		else if (id === 'pull') keys = [key(a, { dist: d * 0.72 }), key(b, { dist: d * 1.45 }, { ease: 'stop' })];
		else if (id === 'rise') keys = [key(a, { pitch: Math.max(-1.35, nav.pitch + 0.55), dist: d * 1.15 }), key(b, { pitch: Math.min(0.35, nav.pitch - 0.35), dist: d * 0.9 }, { ease: 'stop' })];
		else if (id === 'arc') keys = [key(a, { yaw: nav.yaw - 0.7 }), key((a + b) / 2, { yaw: nav.yaw, dist: d * 0.85 }), key(b, { yaw: nav.yaw + 0.7 }, { ease: 'stop' })];
		else return;
		A.keys = keys;
		this.touch();
		this.animSeek(a);
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animCamRelease() {
		const nav = this.app.nav;
		if (!nav || (!nav.roll && !nav.fovOverride)) return;
		nav.roll = 0;
		nav.fovOverride = 0;
		nav.applyCamera();
	}

	_camRing(poses) {
		if (!this.state.anim.loop || poses.length < 3) return false;
		const first = poses[0];
		const last = poses[poses.length - 1];
		const turn = Math.PI * 2;
		return first.every((x, c) => {
			const d = Math.abs(last[c] - x);
			return (c ? d : Math.abs(d - Math.round(d / turn) * turn)) < 0.01;
		});
	}

	_camApply(keys, t) {
		const n = keys.length;
		const fov0 = this.app.settings.render.fov;
		const vec = (k) => [k.cam.yaw, k.cam.pitch, Math.log(Math.max(1e-4, k.cam.dist)), k.cam.tx, k.cam.ty, k.cam.tz, k.fov ?? fov0, k.roll ?? 0];
		const V = keys.map(vec);
		const D = V[0].length;
		let out;
		let a = 0;
		let u = 0;
		if (n === 1 || t <= keys[0].t) out = V[0].slice();
		else if (t >= keys[n - 1].t) {
			out = V[n - 1].slice();
			a = n - 1;
		} else {
			while (a < n - 2 && t > keys[a + 1].t) a++;
			const b = a + 1;
			const h = Math.max(1e-6, keys[b].t - keys[a].t);
			u = (t - keys[a].t) / h;
			const ease = keys[b].ease || 'smooth';
			if (ease === 'hold') out = V[a].slice();
			else if (ease === 'linear') out = V[a].map((x, i) => x + (V[b][i] - x) * u);
			else {
				const ring = this._camRing(V);
				const tan = (i) => {
					if (keys[i].ease === 'stop') return new Array(D).fill(0);
					if (i <= 0 || i >= n - 1) {
						if (!ring || keys[0].ease === 'stop' || keys[n - 1].ease === 'stop') return new Array(D).fill(0);
						const span = Math.max(1e-6, keys[1].t - keys[0].t + keys[n - 1].t - keys[n - 2].t);
						return V[i].map((_, c) => (V[1][c] - V[0][c] + V[n - 1][c] - V[n - 2][c]) / span);
					}
					const dt = Math.max(1e-6, keys[i + 1].t - keys[i - 1].t);
					return V[i].map((_, c) => (V[i + 1][c] - V[i - 1][c]) / dt);
				};
				const ma = tan(a);
				const mb = tan(b);
				const s = u, s2 = s * s, s3 = s2 * s;
				const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
				out = V[a].map((x, c) => h00 * x + h10 * h * ma[c] + h01 * V[b][c] + h11 * h * mb[c]);
			}
		}
		const sh = this.state.anim.camShake || 0;
		if (sh > 0.001) {
			const w = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.31 + p * 1.7) * 0.4;
			out[0] += sh * 0.035 * w(0.9, 1.3);
			out[1] += sh * 0.025 * w(1.1, 4.1);
			out[7] += sh * 0.018 * w(0.7, 2.2);
		}
		const nav = this.app.nav;
		nav.cancelTween?.();
		nav.yaw = out[0];
		nav.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, out[1]));
		nav.distance = Math.exp(out[2]);
		nav.target.set(out[3], out[4], out[5]);
		const fov = Math.max(10, Math.min(120, out[6]));
		nav.fovOverride = Math.abs(fov - fov0) > 0.01 ? fov : 0;
		nav.roll = out[7];
		nav.applyCamera();
	}

	get animKeys() {
		return this.state.anim.keys || (this.state.anim.keys = []);
	}

	get animClips() {
		return this.state.anim.clips || (this.state.anim.clips = []);
	}

	_animSort() {
		this.animKeys.sort((a, b) => a.t - b.t);
	}

	animAddKey(t = this.animT) {
		this._histFlush();
		const A = this.state.anim;
		if (!A.keys) A.keys = [];
		const snap = { t: Math.round(Math.min(A.dur, Math.max(0, t)) * 100) / 100, ...this.animCapture() };
		const near = A.keys.find((k) => Math.abs(k.t - snap.t) < 0.06);
		if (near) Object.assign(near, snap, { t: near.t });
		else A.keys.push(snap);
		this._animSort();
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return near || snap;
	}

	animUpdateKey(key) {
		Object.assign(key, this.animCapture(), { t: key.t });
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animRemoveKey(key) {
		this._histFlush();
		const A = this.state.anim;
		if (!A.keys) return;
		A.keys = A.keys.filter((k) => k !== key);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animMoveKey(key, t) {
		key.t = Math.round(Math.min(this.state.anim.dur, Math.max(0, t)) * 100) / 100;
		this._animSort();
		this.touch();
		this.app.bus.emit('fxanim');
	}

	animAddClip(layerId, opts = {}) {
		if (!this._batch) this._histFlush();
		const A = this.state.anim;
		if (!A.clips) A.clips = [];
		const durTotal = A.dur || 8;
		const dur = Math.max(0.3, Math.min(durTotal, opts.dur ?? 2.5));
		const defaultStart = Math.min(Math.max(0, this.animT), Math.max(0, durTotal - dur));
		const start = Math.max(0, Math.min(durTotal - 0.2, opts.start ?? defaultStart));
		const actualDur = Math.min(dur, Math.max(0.2, durTotal - start));
		const fadeIn = Math.max(0, Math.min(actualDur * 0.45, opts.fadeIn ?? 0.4));
		const fadeOut = Math.max(0, Math.min(actualDur * 0.45, opts.fadeOut ?? 0.5));
		const defAmt = this.state.layers[layerId]?.amount ?? 1.0;
		const amount = Math.max(0.05, Math.min(2.0, opts.amount ?? (defAmt > 0 ? defAmt : 1.0)));

		const clip = {
			id: 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
			layerId,
			start: Math.round(start * 100) / 100,
			dur: Math.round(actualDur * 100) / 100,
			fadeIn: Math.round(fadeIn * 100) / 100,
			fadeOut: Math.round(fadeOut * 100) / 100,
			amount: Math.round(amount * 100) / 100,
			shape: opts.shape || 'plateau',
			ease: opts.ease || 'smooth',
			off: !!opts.off,
			repeat: Math.max(1, Math.min(12, Math.round(opts.repeat || 1))),
			rev: !!opts.rev,
		};
		if (layerId === 'morph') {
			clip.form = opts.form || this._morphDefaultForm(clip.start);
			clip.style = opts.style || '';
		}
		A.clips.push(clip);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return clip;
	}

	animUpdateClip(clipId, patch = {}) {
		const A = this.state.anim;
		if (!A.clips) return null;
		const clip = A.clips.find((c) => c.id === clipId);
		if (!clip) return null;
		const durTotal = A.dur || 8;

		if (patch.start !== undefined) {
			clip.start = Math.max(0, Math.min(durTotal - 0.2, patch.start));
			if (clip.start + clip.dur > durTotal) {
				clip.dur = Math.max(0.2, durTotal - clip.start);
			}
		}
		if (patch.dur !== undefined) {
			clip.dur = Math.max(0.2, Math.min(durTotal - clip.start, patch.dur));
		}
		if (patch.fadeIn !== undefined) {
			clip.fadeIn = Math.max(0, Math.min(clip.dur, patch.fadeIn));
		}
		if (patch.fadeOut !== undefined) {
			clip.fadeOut = Math.max(0, Math.min(clip.dur, patch.fadeOut));
		}
		if (clip.fadeIn + clip.fadeOut > clip.dur) {
			const ratio = clip.dur / (clip.fadeIn + clip.fadeOut);
			clip.fadeIn *= ratio;
			clip.fadeOut *= ratio;
		}
		if (patch.amount !== undefined) {
			clip.amount = Math.max(0.05, Math.min(2.0, patch.amount));
		}
		if (patch.shape !== undefined && CLIP_SHAPES.includes(patch.shape)) clip.shape = patch.shape;
		if (patch.ease !== undefined && patch.ease !== 'hold' && isEase(patch.ease)) clip.ease = patch.ease;
		if (patch.off !== undefined) clip.off = !!patch.off;
		if (patch.repeat !== undefined) clip.repeat = Math.max(1, Math.min(12, Math.round(patch.repeat)));
		if (patch.rev !== undefined) clip.rev = !!patch.rev;
		if (patch.form !== undefined && clip.layerId === 'morph') clip.form = String(patch.form);
		if (patch.style !== undefined && clip.layerId === 'morph') clip.style = MORPH_STYLES.some((s) => s.id === patch.style) ? patch.style : '';
		if (patch.layerId !== undefined && (this.state.layers[patch.layerId] || ['morph', 'rotate', 'bloom'].includes(patch.layerId))) {
			clip.layerId = patch.layerId;
		}

		clip.start = Math.round(clip.start * 100) / 100;
		clip.dur = Math.round(clip.dur * 100) / 100;
		clip.fadeIn = Math.round(clip.fadeIn * 100) / 100;
		clip.fadeOut = Math.round(clip.fadeOut * 100) / 100;
		clip.amount = Math.round(clip.amount * 100) / 100;

		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return clip;
	}

	animAddMarker(t, name = '') {
		const A = this.state.anim;
		(A.markers ||= []).push({ t: Math.round(Math.max(0, Math.min(A.dur, t)) * 100) / 100, name });
		A.markers.sort((a, b) => a.t - b.t);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return A.markers.find((m) => m.t === Math.round(Math.max(0, Math.min(A.dur, t)) * 100) / 100 && m.name === name);
	}

	animUpdateMarker(m, patch = {}) {
		const A = this.state.anim;
		if (!A.markers || !A.markers.includes(m)) return;
		if (patch.t !== undefined) m.t = Math.round(Math.max(0, Math.min(A.dur, patch.t)) * 100) / 100;
		if (patch.name !== undefined) m.name = String(patch.name).slice(0, 24);
		A.markers.sort((a, b) => a.t - b.t);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animRemoveMarker(m) {
		const A = this.state.anim;
		A.markers = (A.markers || []).filter((x) => x !== m);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animSetWork(a, b) {
		this._histFlush();
		const A = this.state.anim;
		if (a == null) A.work = null;
		else {
			const lo = Math.max(0, Math.min(a, b));
			const hi = Math.min(A.dur, Math.max(a, b));
			A.work = hi - lo >= 0.2 ? { a: Math.round(lo * 100) / 100, b: Math.round(hi * 100) / 100 } : null;
		}
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animSetLane(layerId, patch = {}) {
		this._histFlush();
		const A = this.state.anim;
		const l = ((A.lanes ||= {})[layerId] ||= {});
		Object.assign(l, patch);
		if (!l.mute && !l.solo && !l.lock) delete A.lanes[layerId];
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animPasteClips(list, t) {
		if (!list || !list.length) return [];
		this._histFlush();
		this._batch = true;
		try {
			return this._animPasteClips(list, t);
		} finally {
			this._batch = false;
		}
	}

	_animPasteClips(list, t) {
		const t0 = Math.min(...list.map((c) => c.start));
		const out = [];
		for (const c of list) {
			out.push(this.animAddClip(c.layerId, { start: t + (c.start - t0), dur: c.dur, fadeIn: c.fadeIn, fadeOut: c.fadeOut, amount: c.amount, shape: c.shape, ease: c.ease, off: c.off, repeat: c.repeat, rev: c.rev, form: c.form, style: c.style }));
		}
		return out;
	}

	animRemoveClip(clipId) {
		this._histFlush();
		const A = this.state.anim;
		if (!A.clips) return;
		A.clips = A.clips.filter((c) => c.id !== clipId);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animDuplicateClip(clipId, batch) {
		if (!batch) this._histFlush();
		this._batch = true;
		try {
			return this._animDuplicateClip(clipId);
		} finally {
			this._batch = false;
		}
	}

	_animDuplicateClip(clipId) {
		const A = this.state.anim;
		if (!A.clips) return null;
		const clip = A.clips.find((c) => c.id === clipId);
		if (!clip) return null;
		const durTotal = A.dur || 8;
		let newStart = clip.start + 0.5;
		if (newStart + clip.dur > durTotal) newStart = Math.max(0, durTotal - clip.dur);
		return this.animAddClip(clip.layerId, {
			start: newStart,
			dur: clip.dur,
			fadeIn: clip.fadeIn,
			fadeOut: clip.fadeOut,
			amount: clip.amount,
			shape: clip.shape,
			ease: clip.ease,
			off: clip.off,
			repeat: clip.repeat,
			rev: clip.rev,
			form: clip.form,
			style: clip.style,
		});
	}

	animSplitClip(clipId, t) {
		this._histFlush();
		const A = this.state.anim;
		const clip = (A.clips || []).find((c) => c.id === clipId);
		if (!clip || t <= clip.start + 0.3 || t >= clip.start + clip.dur - 0.3) return null;
		const end = clip.start + clip.dur;
		const outFade = clip.fadeOut;
		const left = t - clip.start;
		clip.dur = Math.round(left * 100) / 100;
		clip.fadeIn = Math.min(clip.fadeIn, clip.dur * 0.45);
		clip.fadeOut = Math.min(0.15, clip.dur * 0.3);
		this._batch = true;
		const right = this.animAddClip(clip.layerId, { start: t, dur: end - t, fadeIn: Math.min(0.15, (end - t) * 0.3), fadeOut: Math.min(outFade, (end - t) * 0.45), amount: clip.amount, shape: clip.shape, ease: clip.ease, repeat: clip.repeat, rev: clip.rev, form: clip.form, style: clip.style, off: clip.off });
		this._batch = false;
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return right;
	}

	animClear() {
		this._histFlush();
		const A = this.state.anim;
		this._tracksRelease();
		A.keys = [];
		A.clips = [];
		A.tracks = [];
		A.markers = [];
		A.work = null;
		A.lanes = {};
		this.animT = 0;
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animMorphForms() {
		const out = [{ key: 'self', name: 'Исходная форма', icon: 'arrow-counter-clockwise' }, ...this.uiForms().map((f) => ({ key: f.key, name: f.name, icon: f.icon }))];
		for (const s of FX_SHAPES) if (s.id !== 'model' && s.id !== 'media') out.push({ key: s.id, name: s.name, icon: s.icon });
		return out;
	}

	_morphDefaultForm(start) {
		const shapes = FX_SHAPES.filter((s) => s.id !== 'model' && s.id !== 'media').map((s) => s.id);
		const prev = (this.state.anim.clips || []).filter((c) => c.layerId === 'morph' && c.start <= start && c.form).sort((a, b) => a.start - b.start).pop();
		const from = prev ? prev.form : this.curKey || this.state.source;
		const i = shapes.indexOf(from);
		return shapes[(i + 1) % shapes.length];
	}

	_morphChain(clips) {
		if (this._laneOff('morph')) return [];
		return clips.filter((c) => c.layerId === 'morph' && !c.off).sort((a, b) => a.start - b.start);
	}

	_mtCloud(key) {
		const M = (this._mt ||= { clouds: new Map(), loading: new Set(), bad: new Set() });
		const n = this.geometry.attributes.position.count;
		const ck = key + ':' + n;
		if (M.clouds.has(ck)) return M.clouds.get(ck);
		if (!M.loading.has(ck) && !M.bad.has(ck)) {
			M.loading.add(ck);
			const session = this._saved;
			this._cloudFor(key)
				.then((c) => {
					if (!c || !c.count) return M.bad.add(ck);
					const f = fitCount(c, n);
					const shape = FX_SHAPES.some((s) => s.id === key);
					M.clouds.set(ck, { pos: f.positions, nrm: f.normals, col: !shape && f.colors && f.colors.length === n * 3 ? f.colors : null });
				})
				.catch(() => M.bad.add(ck))
				.finally(() => {
					M.loading.delete(ck);
					if (this.active && this._saved === session && this.timelineOpen) this.animApply(this.animT);
				});
		}
		return null;
	}

	_mtBase() {
		const g = this.geometry;
		if (!this._mtB || this._mtB.geo !== g) {
			const A = g.attributes;
			this._mtB = { geo: g, pos: new Float32Array(A.aTarget.array), nrm: new Float32Array(A.aNormalB.array), col: new Float32Array(A.aColorB.array) };
			this._mtPair = '';
		}
		return this._mtB;
	}

	_morphTrackApply(clips, t) {
		const g = this.geometry;
		if (!g) return;
		const chain = this._morphChain(clips);
		for (const c of chain) if (!c.form) c.form = this._morphDefaultForm(c.start);
		const base = this._mtBase();
		let i = -1;
		for (let k = 0; k < chain.length; k++) if (chain[k].start <= t + 1e-4) i = k;
		const formOf = (k) => (k < 0 || chain[k].form === 'self' ? base : chain[k].form ? this._mtCloud(chain[k].form) : null);
		let from = i - 1;
		while (from >= 0 && chain[from].rev) from--;
		from = Math.max(-1, from);
		let to = i;
		let p = 1;
		const c = chain[i];
		if (c && t < c.start + c.dur) {
			let u = Math.min(1, Math.max(0, (t - c.start) / Math.max(0.05, c.dur)));
			if (c.rev) u = 1 - u;
			p = Math.min(1, Math.max(0, ease(c.ease, u)));
		} else from = to = c?.rev ? from : to;
		let A = formOf(from);
		let B = formOf(to);
		if (!B) {
			B = A || base;
			p = 1;
			to = from;
		}
		if (!A) A = B;
		const pair = from + '>' + to + ':' + (chain[from]?.form || 'base') + '>' + (chain[to]?.form || 'base') + '|' + (A === base ? 1 : 0) + (B === base ? 1 : 0);
		if (pair !== this._mtPair) {
			this._mtPair = pair;
			const at = g.attributes;
			const colOf = (k) => {
				for (let j = k; j >= 0; j--) {
					const f = formOf(j);
					if (f && f.col) return f.col;
				}
				return base.col;
			};
			at.aOrigin.array.set(A.pos);
			at.aTarget.array.set(B.pos);
			at.aNormal.array.set(A.nrm);
			at.aNormalB.array.set(B.nrm);
			at.aColor.array.set(colOf(from));
			at.aColorB.array.set(colOf(to));
			at.aOrigin.needsUpdate = at.aTarget.needsUpdate = at.aNormal.needsUpdate = at.aNormalB.needsUpdate = at.aColor.needsUpdate = at.aColorB.needsUpdate = true;
			this._mtActive = true;
		}
		this._mtTransition = from !== to;
		const sty = c && this._mtTransition && c.style ? MORPH_STYLES.find((s) => s.id === c.style) : null;
		this._mtStyle = sty ? { idx: MORPH_STYLES.indexOf(sty), ...sty.v } : null;
		this.morph = from === to ? 1 : p;
		if (this.shared?.uMorph) this.shared.uMorph.value = this.morph;
	}

	_blockFall() {
		const P = this.state.layers.physics;
		if (!this.timelineOpen || P.mode === 'crumble' || this._laneOff('physics')) return null;
		const clips = this.animClips.filter((c) => c.layerId === 'physics' && !c.off);
		if (!clips.length) return null;
		const clip = clips.find((c) => this.animT >= c.start && this.animT < c.start + c.dur);
		if (!clip) return { time: 0, back: 0, amount: 0 };
		const span = clip.dur / (clip.repeat || 1);
		const passed = (this.animT - clip.start) % span;
		const t = clip.rev ? span - passed : passed;
		const gather = Math.min(P.asm, span * 0.4);
		return { time: Math.min(t, span - gather), back: Math.max(0, (t - span + gather) / gather), amount: clip.amount };
	}

	_releaseMorphTrack() {
		const g = this.geometry;
		const B = this._mtB;
		if (g && B && B.geo === g && this._mtActive) {
			const at = g.attributes;
			at.aOrigin.array.set(B.pos);
			at.aTarget.array.set(B.pos);
			at.aNormal.array.set(B.nrm);
			at.aNormalB.array.set(B.nrm);
			at.aColor.array.set(B.col);
			at.aColorB.array.set(B.col);
			at.aOrigin.needsUpdate = at.aTarget.needsUpdate = at.aNormal.needsUpdate = at.aNormalB.needsUpdate = at.aColor.needsUpdate = at.aColorB.needsUpdate = true;
		}
		this._mtB = null;
		this._mtPair = '';
		this._mtActive = false;
		this._mtTransition = false;
		this._mtStyle = null;
		if (!this.morphing) {
			this.morph = 1;
			if (this.shared?.uMorph) this.shared.uMorph.value = 1;
		}
	}

	animSetDuration(d) {
		const A = this.state.anim;
		A.dur = Math.max(1, Math.min(120, d));
		A.work = this._animWorkRange();
		this.animT = Math.min(this.animT, A.dur);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
	}

	_clipEnv(c, t) {
		return clipEnvelope(c, t);
	}

	_animGate(t) {
		const clips = this.timelineOpen ? this.state.anim.clips || [] : [];
		const L = this.state.layers;
		const clipLayerIds = new Set(clips.map((c) => c.layerId));
		const S = (this.state.anim.saved ||= {});
		let changed = false;
		for (const id of clipLayerIds) {
			if (!L[id] || S[id]) continue;
			S[id] = { on: !!L[id].on, amount: L[id].amount };
			L[id].on = false;
			L[id].amount = 0;
			changed = true;
		}
		for (const id of Object.keys(S)) {
			if (clipLayerIds.has(id)) continue;
			if (L[id]) {
				L[id].on = S[id].on;
				L[id].amount = S[id].amount;
			}
			delete S[id];
			changed = true;
		}
		if (changed) {
			this.touch();
			this.emit();
		}
		for (const layerId of clipLayerIds) {
			if (!L[layerId]) continue;
			const maxVal = this._trackVal(clips, layerId, t);
			if (maxVal > 0.003) {
				L[layerId].on = true;
				L[layerId].amount = maxVal;
			} else {
				L[layerId].on = false;
			}
		}
	}

	_laneOff(layerId) {
		const lanes = this.state.anim.lanes || {};
		const anySolo = Object.values(lanes).some((x) => x && x.solo);
		return !!(lanes[layerId] && lanes[layerId].mute) || (anySolo && !(lanes[layerId] && lanes[layerId].solo));
	}

	_trackVal(clips, layerId, t) {
		if (this._laneOff(layerId)) return 0;
		let v = 0;
		for (const c of clips) {
			if (c.layerId !== layerId || c.off || t < c.start || t > c.start + c.dur) continue;
			v = Math.max(v, (c.amount ?? 1.0) * this._clipEnv(c, t));
		}
		return v;
	}

	_trackArea(clips, layerId, t) {
		if (this._laneOff(layerId)) return 0;
		const cache = (this._clipAreas ||= new WeakMap());
		let s = 0;
		for (const c of clips) {
			if (c.layerId !== layerId || c.off || t <= c.start || !(c.dur > 0)) continue;
			const key = [c.start, c.dur, c.fadeIn, c.fadeOut, c.shape, c.ease, c.repeat, c.rev].join('|');
			let record = cache.get(c);
			if (record?.key !== key) {
				const n = Math.max(8, Math.ceil(c.dur * 30));
				const h = c.dur / n;
				const area = new Float64Array(n + 1);
				for (let i = 0; i < n; i++) area[i + 1] = area[i] + this._clipEnv(c, c.start + (i + 0.5) * h) * h;
				record = { key, area };
				cache.set(c, record);
			}
			const area = record.area;
			const n = area.length - 1;
			const x = Math.min(1, (t - c.start) / c.dur) * n;
			const i = Math.floor(x);
			s += (c.amount ?? 1) * (area[i] + (area[Math.min(i + 1, n)] - area[i]) * (x - i));
		}
		return s;
	}

	animApply(t, save = false) {
		const clips = this.animClips;
		if (this.timelineOpen && this.animKeys.length > 1 && !this.state.anim.lanes?.camera?.mute) this._camApply(this.animKeys, t);
		if (this.timelineOpen) {
			this._tracksYield();
			this._animGate(t);
			this._tracksApply(t);
		}
		this._animBloom = this._trackVal(clips, 'bloom', t);
		if (this.timelineOpen && !this.morphing && this._morphChain(clips).length) this._morphTrackApply(clips, t);
		if (this.points && clips.some((c) => c.layerId === 'rotate')) {
			const area = this._trackArea(clips, 'rotate', t);
			const d = area - (this._rotArea ?? area);
			this._rotArea = area;
			if (Math.abs(d) > 1e-6) {
				this.points.rotation.y += 1.6 * d;
				this.points.updateMatrixWorld();
			}
		} else this._rotArea = undefined;
		if (save) {
			clearTimeout(this._saveT);
			this._saveT = setTimeout(() => saveJSON(KEY, this.state), 500);
		}
	}

	animSeek(t) {
		this.animT = Math.max(0, Math.min(this.state.anim.dur, t));
		this.animApply(this.animT, true);
		this._videoSync(this.animT, true);
		this.app.bus.emit('fxanim');
	}

	animPlay() {
		if (this.animRec) {
			this.animPause();
			return true;
		}
		if (!this.animCanPlay()) return false;
		const [ra, rb] = this._animRange();
		if (this.animT >= rb - 0.01 || this.animT < ra - 0.001) this.animT = ra;
		this.animPlaying = true;
		this._videoSync(this.animT, true);
		this.app.bus.emit('fxanim');
		return true;
	}

	animPause() {
		if (!this.animPlaying && !this.animRec) return;
		this.animPlaying = false;
		this._videoSync(this.animT);
		if (this.animRec) this.stopRecording();
		else this.emit();
		this.app.bus.emit('fxanim');
	}

	animRecord() {
		if (!this.animCanPlay() || this.recording) return false;
		this.animPause();
		this.animSeek(this._animRange()[0]);
		this.animRec = true;
		const d = recDefaults();
		this.startRecording({
			offline: d.tlMode !== 'live',
			duration: 0,
			onStart: () => {
				this.animPlaying = true;
				this.app.bus.emit('fxanim');
			},
		});
		if (!this.recording) this.animRec = false;
		this.app.bus.emit('fxanim');
		return true;
	}

	_animWorkRange() {
		const A = this.state.anim;
		if (!A.work) return null;
		const a = Math.max(0, Math.min(A.dur, A.work.a));
		const b = Math.max(0, Math.min(A.dur, A.work.b));
		return b - a >= 0.2 - 1e-9 ? { a, b } : null;
	}

	_animRange() {
		const w = this._animWorkRange();
		return w ? [w.a, w.b] : [0, this.state.anim.dur];
	}

	_animStep(dt) {
		const A = this.state.anim;
		const [ra, rb] = this._animRange();
		this.animT += dt * (A.speed || 1);
		if (this.animT >= rb) {
			if (this.animRec) {
				this.animT = rb;
				this.animApply(rb);
				this.animRec = false;
				this.animPlaying = false;
				this.stopRecording();
				this.emit();
			} else if (A.loop) {
				this.animT = ra + ((this.animT - ra) % Math.max(0.05, rb - ra));
				this._videoSync(this.animT, true);
			}
			else {
				this.animT = rb;
				this.animPlaying = false;
				this.emit();
			}
		} else if (this.animT < ra && A.work) this.animT = ra;
		this.animApply(this.animT);
		this._videoSync(this.animT);
		this._animEmitT = (this._animEmitT || 0) + dt;
		if (this._animEmitT > 0.05) {
			this._animEmitT = 0;
			this.app.bus.emit('fxanim');
		}
	}
}
