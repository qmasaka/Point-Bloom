import { isEase, keysValue } from '../state/easing.js';
import { SCENARIOS } from '../state/scenarios.js';

const NEAR = 0.04;
const cents = (t) => Math.round(t * 100) / 100;

export class ParamTracksPart {
	get animTracks() {
		return this.state.anim.tracks || (this.state.anim.tracks = []);
	}

	_trackTarget(id) {
		const [kind, a, b] = String(id).split('.');
		if (kind === 'layer') return this.state.layers[a] ? [this.state.layers[a], b] : null;
		if (kind === 'look') return [this.state.look, a];
		if (kind === 'point') return [this.app.settings.point, a];
		return null;
	}

	animTrackLayer(id) {
		const [kind, layer] = String(id).split('.');
		return kind === 'layer' ? layer : 'scene';
	}

	animTrack(id) {
		return this.animTracks.find((tr) => tr.id === id) || null;
	}

	animTrackKey(id, t = this.animT) {
		return this.animTrack(id)?.keys.find((k) => Math.abs(k.t - t) < NEAR) || null;
	}

	_trackMuted(tr) {
		if (this._laneOff(this.animTrackLayer(tr.id))) return true;
		const [kind, layer, key] = tr.id.split('.');
		return kind === 'layer' && key === 'amount' && this.animClips.some((c) => c.layerId === layer);
	}

	_trackPut(id, t, v, e) {
		const target = this._trackTarget(id);
		if (!target) return null;
		let tr = this.animTrack(id);
		if (!tr) {
			tr = { id, keys: [], base: target[0][target[1]] };
			this.animTracks.push(tr);
		}
		t = cents(Math.max(0, Math.min(this.state.anim.dur, t)));
		let key = tr.keys.find((k) => Math.abs(k.t - t) < NEAR);
		if (key) key.v = v;
		else {
			const next = tr.keys.find((k) => k.t > t);
			key = { t, v, e: e || next?.e || 'smooth' };
			tr.keys.push(key);
			tr.keys.sort((a, b) => a.t - b.t);
		}
		if (e) key.e = e;
		return key;
	}

	_trackNotify() {
		this.touch();
		this.app.bus.emit('fxanim');
	}

	animParamKey(id, t = this.animT, v) {
		const target = this._trackTarget(id);
		if (!target) return null;
		this._histFlush();
		const key = this._trackPut(id, t, v ?? target[0][target[1]]);
		this._trackWake(id);
		this._trackNotify();
		return key;
	}

	_trackWake(id) {
		const layer = this.animTrackLayer(id);
		const L = this.state.layers[layer];
		if (!L || L.on || id.endsWith('.amount') || this.animClips.some((c) => c.layerId === layer)) return;
		this._batch = true;
		this.animAddClip(layer, { start: 0, dur: this.state.anim.dur, fadeIn: 0, fadeOut: 0 });
		this._batch = false;
	}

	animParamToggle(id) {
		const key = this.animTrackKey(id);
		if (!key) return this.animParamKey(id);
		this.animParamRemove(id, key);
		return null;
	}

	animParamTouch(id, v) {
		if (!this.timelineOpen || !this.animTrack(id)) return false;
		if (this.animPlaying) this.animPause();
		const target = this._trackTarget(id);
		const record = this._driven?.get(target[0])?.[target[1]];
		if (record) record.value = v;
		this._trackPut(id, this.animT, v);
		this._trackNotify();
		return true;
	}

	animParamRemove(id, key) {
		const tr = this.animTrack(id);
		if (!tr) return;
		this._histFlush();
		tr.keys = tr.keys.filter((k) => k !== key);
		if (!tr.keys.length) this._trackDrop(tr);
		else this.animApply(this.animT);
		this._trackNotify();
		this.emit();
	}

	animParamMove(id, key, t) {
		const tr = this.animTrack(id);
		if (!tr) return;
		key.t = cents(Math.max(0, Math.min(this.state.anim.dur, t)));
		tr.keys.sort((a, b) => a.t - b.t);
		this._trackNotify();
	}

	animParamSettle(id, key) {
		const tr = this.animTrack(id);
		if (!tr) return;
		tr.keys = tr.keys.filter((k) => k === key || Math.abs(k.t - key.t) >= NEAR);
		this._trackNotify();
	}

	animParamSet(id, key, patch) {
		if (patch.v !== undefined) key.v = patch.v;
		if (patch.e !== undefined && isEase(patch.e)) key.e = patch.e;
		this.animApply(this.animT);
		this._trackNotify();
	}

	animTrackRemove(id) {
		const tr = this.animTrack(id);
		if (!tr) return;
		this._histFlush();
		this._trackDrop(tr);
		this._trackNotify();
		this.emit();
	}

	_trackDrop(tr) {
		this._trackRestore(tr);
		this.state.anim.tracks = this.animTracks.filter((x) => x !== tr);
	}

	_trackRestore(tr) {
		if (tr.base === undefined) return;
		const target = this._trackTarget(tr.id);
		if (target) {
			target[0][target[1]] = tr.base;
			const record = this._driven?.get(target[0]);
			if (record) delete record[target[1]];
		}
		if (tr.on !== undefined && target) {
			target[0].on = tr.on;
			const record = this._driven?.get(target[0]);
			if (record) delete record.on;
		}
		delete tr.base;
		delete tr.on;
	}

	_tracksYield() {
		for (const tr of this.animTracks) if (this._trackMuted(tr)) this._trackRestore(tr);
	}

	_tracksApply(t) {
		for (const tr of this.animTracks) {
			const target = this._trackTarget(tr.id);
			if (!target || !tr.keys.length) continue;
			if (this._trackMuted(tr)) continue;
			const [obj, field] = target;
			if (tr.base === undefined) tr.base = obj[field];
			const v = keysValue(tr.keys, t);
			this._drive(obj, field, v);
			if (field !== 'amount') continue;
			if (tr.on === undefined) tr.on = !!obj.on;
			this._drive(obj, 'on', v > 0.003);
		}
	}

	_tracksRelease() {
		for (const tr of this.animTracks) this._trackRestore(tr);
	}

	animOpen(on) {
		this.timelineOpen = !!on;
		if (on) {
			this.animT = Math.min(this.animT, this.state.anim.dur);
			this.animApply(this.animT);
		} else {
			this.animPause();
			this._tracksRelease();
			this.animCamRelease();
			this._videoRelease();
			this._releaseCharSync();
		}
		this.emit();
		this.app.bus.emit('fxanim');
	}

	animLayerUsed(layerId) {
		return this.animClips.some((c) => c.layerId === layerId) || this.animTracks.some((tr) => this.animTrackLayer(tr.id) === layerId);
	}

	animIsEmpty() {
		return !this.animClips.length && !this.animTracks.length && !this.animKeys.length;
	}

	animCanPlay() {
		return this.animClips.length > 0 || this.animKeys.length > 1 || this.animTracks.some((tr) => tr.keys.length > 1) || this.app.anim.has || this._videoFollows();
	}

	_videoFollows() {
		const pm = this.pm;
		return this.state.anim.video !== false && !!this.videoLoaded && pm.kind === 'video' && !!pm.el && pm.duration > 0;
	}

	_videoAt(t) {
		const d = this.pm.duration;
		return (((t + (this.state.anim.videoFrom || 0)) % d) + d) % d;
	}

	_videoSync(t, jump) {
		if (!this.timelineOpen || this._recOff || !this._videoFollows()) return;
		const pm = this.pm;
		const at = this._videoAt(t);
		const rate = this.state.anim.speed || 1;
		if (pm.el.playbackRate !== rate) pm.el.playbackRate = rate;
		const d = pm.duration;
		const gap = Math.abs(pm.time - at);
		if (jump || (Math.min(gap, d - gap) > 0.35 && !pm.el.seeking)) pm.seek(at);
		if (this.animPlaying !== pm.playing) {
			if (this.animPlaying) pm.play();
			else pm.pause();
		}
	}

	_videoRelease() {
		const el = this.pm?.el;
		if (el && el.playbackRate !== 1) el.playbackRate = 1;
	}

	animScenario(id) {
		const plan = SCENARIOS.find((x) => x.id === id);
		if (!plan) return false;
		this._histFlush();
		this.animPause();
		this._tracksRelease();
		const A = this.state.anim;
		Object.assign(A, { dur: plan.dur, loop: true, keys: [], clips: [], tracks: [], markers: [], work: null, lanes: {} });
		this.animT = 0;
		this._animGate(0);
		for (const [layer, values] of Object.entries(plan.set || {})) Object.assign(this.state.layers[layer], values);
		this._batch = true;
		try {
			for (const { layer, from, to, form, fadeIn, fadeOut, ...rest } of plan.clips) {
				const dur = (to - from) * plan.dur;
				const fade = (v, usual) => (v === undefined ? Math.min(usual, dur * 0.3) : v * plan.dur);
				this.animAddClip(layer, { ...rest, start: from * plan.dur, dur, form, fadeIn: fade(fadeIn, 0.4), fadeOut: fade(fadeOut, 0.5) });
			}
			for (const [track, keys] of plan.tracks) {
				const [target, field] = this._trackTarget(track) || [];
				if (!target) continue;
				const base = target[field];
				for (const [at, v, e, unit] of keys) this._trackPut(track, at * plan.dur, unit === 'x' ? base * v : v, e || 'smooth');
			}
			if (plan.camera) this.animCamPreset(plan.camera);
		} finally {
			this._batch = false;
		}
		this.animSeek(0);
		this.touch();
		this.emit();
		this.app.bus.emit('fxanim');
		return true;
	}

	animFit() {
		const A = this.state.anim;
		const ends = [...this.animClips.map((c) => c.start + c.dur), ...this.animKeys.map((k) => k.t), ...this.animTracks.flatMap((tr) => tr.keys.map((k) => k.t))];
		const last = Math.max(0, ...ends);
		if (last < 0.1) return false;
		const k = A.dur / last;
		if (Math.abs(k - 1) < 0.005) return false;
		this._histFlush();
		for (const c of this.animClips) for (const f of ['start', 'dur', 'fadeIn', 'fadeOut']) c[f] = cents(c[f] * k);
		for (const key of this.animKeys) key.t = cents(key.t * k);
		for (const tr of this.animTracks) for (const key of tr.keys) key.t = cents(key.t * k);
		for (const m of A.markers || []) m.t = Math.min(A.dur, cents(m.t * k));
		this.animSeek(this.animT);
		this.touch();
		this.emit();
		return true;
	}
}

export function migrateAnim(state, point) {
	const A = state.anim;
	if (!Array.isArray(A.tracks)) A.tracks = [];
	const put = (id, pairs) => {
		if (A.tracks.some((tr) => tr.id === id)) return;
		A.tracks.push({ id, keys: pairs.map(([t, v]) => ({ t, v, e: 'smooth' })) });
	};
	A.keys = (A.keys || []).filter((k) => k && Number.isFinite(k.t) && k.cam && ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz'].every((f) => Number.isFinite(k.cam[f])));
	const { keys } = A;
	const differs = (get) => keys.length > 1 && keys.every((k) => Number.isFinite(get(k))) && keys.some((k) => Math.abs(get(k) - get(keys[0])) > 0.004);
	for (const [id, get] of [['point.size', (k) => k.size], ['look.bright', (k) => k.bright], ['look.glow', (k) => k.glow]]) if (differs(get)) put(id, keys.map((k) => [k.t, get(k)]));
	if (!(A.clips || []).length) {
		for (const id of new Set(keys.flatMap((k) => Object.keys(k.layers || {})))) {
			const get = (k) => k.layers?.[id] ?? 0;
			if (state.layers[id] && differs(get)) put(`layer.${id}.amount`, keys.map((k) => [k.t, get(k)]));
		}
	}
	for (const k of keys) for (const f of ['size', 'bright', 'glow', 'layers']) delete k[f];
	const roots = { look: state.look, point };
	A.tracks = A.tracks.filter((tr) => tr && typeof tr.id === 'string' && Array.isArray(tr.keys) && tr.keys.length);
	for (const tr of A.tracks) {
		const [kind, a, b] = tr.id.split('.');
		const [obj, field] = kind === 'layer' ? [state.layers[a], b] : [roots[kind], a];
		if (obj && tr.base !== undefined) {
			obj[field] = tr.base;
			if (tr.on !== undefined) obj.on = tr.on;
		}
		delete tr.base;
		delete tr.on;
	}
}
