import * as THREE from 'three';
import { perf } from '../../core/perf.js';
import { loadJSON, mergeDeep, saveJSON } from '../../core/util.js';
import { DepthAI } from '../input/depth-ai.js';
import { createBackend, pickBackendKind } from '../render/select.js';
import { defaultState, KEY } from '../state/defaults.js';
import { FX_LAYERS } from '../state/layers.js';
import { AUDIO_DEF } from '../state/options.js';
import { TrackerHud } from '../ui/fx-hud.js';
import { FramesPart } from './frames.js';
import { KeyframesPart } from './keyframes.js';
import { ParamTracksPart, migrateAnim } from './param-tracks.js';
import { SourcePart } from './source.js';
import { BuildPart } from '../render/webgl/scene-build.js';
import { LinksPart } from './links.js';
import { ToolsPart } from './tools.js';
import { TrackingPart } from './tracking.js';
import { HistoryPart } from './history.js';
import { ScopeTrailPart } from './scope-trail.js';
import { ShaderCachePart } from '../render/webgl/shader-cache.js';
import { DepthPart } from './depth.js';
import { AudioPart } from './audio.js';
import { InteractionPart } from './interaction.js';
import { LoopPart } from './loop.js';
import { RecordingPart } from './recording.js';
import { ScreenPart } from './screen.js';
import { SlitPart } from './slitscan.js';
import { CrumblePart } from './crumble.js';
import { SplatPart } from './splats.js';
import { ChladniPart } from './chladni.js';
import { ShootsPart } from './shoots.js';
import { ShadowPart } from './shadow.js';
import { ChronoPart } from './chrono.js';
import { PixelSortPart } from './pixelsort.js';
import { VideoEffectsPart } from './video-effects.js';
import { TrackPickPart } from './track-pick.js';
import { ExperimentsPart } from './experiments.js';
import { GenerativePart } from './generative.js';
import { MaterialPart } from './material-effects.js';
import { mixin } from './mixin.js';

export class EffectsEngine {
	constructor(app) {
		this.app = app;
		this.active = false;
		const stored = loadJSON(KEY, {});
		this.state = mergeDeep(defaultState(), stored);
		for (const key of Object.keys(stored)) if (/^_m\d+$/.test(key)) this.state[key] = stored[key];
		for (const key of ['lanes', 'saved']) this.state.anim[key] = { ...stored.anim?.[key] };
		const { anim } = this.state;
		for (const gone of ['impossible', 'foam']) {
			delete this.state.layers[gone];
			anim.clips = anim.clips.filter((clip) => clip.layerId !== gone);
			for (const key of anim.keys) if (key.layers) delete key.layers[gone];
		}
		migrateAnim(this.state, app.settings.point);
		if (!this.state._m9) {
			const { arcs, reactionSkin: skin } = this.state.layers;
			for (const layer of [arcs, skin]) {
				if (!layer) continue;
				const { def } = FX_LAYERS.find((l) => l.id === (layer === arcs ? 'arcs' : 'reactionSkin'));
				for (const key in def) if (!['on', 'amount', 'band', 'react', 'from', 'trigger', 'style'].includes(key)) layer[key] = def[key];
			}
			this.state._m9 = 1;
		}
		if (!this.state._m10) {
			const looks = { tsplit: ['mode', 'shift', 'spin'], mrelief: ['mode'], chrono: ['mask', 'sens', 'dir', 'follow'] };
			for (const [id, kept] of Object.entries(looks)) {
				const layer = this.state.layers[id];
				if (!layer) continue;
				const { def } = FX_LAYERS.find((l) => l.id === id);
				for (const key in def) if (!['on', 'amount', 'band', 'react', ...kept].includes(key)) layer[key] = def[key];
			}
			this.state._m10 = 1;
		}
		if (!this.state.audio.idleSet) this.state.audio.idle = false;
		this.state.mask = { ...defaultState().mask };
		for (const l of FX_LAYERS) this.state.layers[l.id] = { ...AUDIO_DEF, ...l.def, ...this.state.layers[l.id] };
		const { brush, causalWounds, phaseInterference, reactionSkin } = this.state.layers;
		if (causalWounds.on && !brush.on) {
			Object.assign(brush, { on: true, tool: 'scars', radius: causalWounds.radius, scarDepth: causalWounds.depth, scarMemory: causalWounds.memory });
		}
		causalWounds.on = false;
		this.state.layers.hyper.amount = Math.min(1, this.state.layers.hyper.amount);
		this.state.layers.links.on = false;
		this.state.layers.camTrack.on = false;
		if (!['growth', 'network', 'skeleton'].includes(this.state.layers.inners.mode)) this.state.layers.inners.mode = 'growth';
		phaseInterference.on = false;
		if (reactionSkin.trigger !== 'beat') reactionSkin.trigger = 'manual';
		{
			const fl = this.state.layers.flow;
			const cl = this.state.layers.curl;
			if (fl && cl && fl.on && !cl.on && !this.state._m6) {
				Object.assign(cl, { on: true, mode: 'surface', amount: fl.amount, fscale: fl.scale, fdir: fl.dir, speed: fl.speed, band: fl.band, react: fl.react });
				fl.on = false;
			}
			this.state._m6 = true;
		}
		this.state.look = { ...defaultState().look, ...this.state.look };
		if (this.state.layers.brush && this.state.layers.brush.radius > 0.3 && !this.state._m5) {
			this.state.layers.brush.radius = 0.14;
			this.state.layers.brush.dry = 3;
		}
		this.state._m5 = 1;
		if (!this.state._m7 && this.state.layers.frames) {
			Object.assign(this.state.layers.frames, { edge: 0, curEdge: 0, thin: 0 });
			if (this.state.layers.chrono) Object.assign(this.state.layers.chrono, { count: 14, every: 0.12, fade: 0.4, bgKeep: 0, thin: 0.15, tint: 0.15, drift: 1.1, depthZ: 0.04, dkeep: 0.5, size: 1.4, budget: 480000 });
			this.state._m7 = 1;
		}
		if (!this.state._m4) {
			if (this.state.layers.slice) this.state.layers.slice.color = 'model';
			this.state._m4 = 1;
		}
		if (this.state.look.colorBy === 'height' || this.state.look.colorBy === 'index') this.state.look.colorBy = 'disp';
		if (this.state.look.palette === 'brand') this.state.look.palette = 'cyber';
		if (this.state.layers.twist) this.state.layers.twist.on = false;
		const Ch = this.state.layers.chrono;
		if (Ch && Ch.mask === 'any') Ch.mask = 'person';
		const Dp = this.state.layers.depth;
		if (Dp && !this.state._m8) {
			if (['wave', 'ripple', 'twist', 'burst'].includes(Dp.mode)) Dp.mode = 'relief';
			if (Dp.sway === 0.35) Dp.sway = 0;
			this.state._m8 = 1;
		}

		this.ctx = null;
		this.analyser = null;
		this.bus = null;
		this.out = null;
		this.recDest = null;
		this.freqData = null;
		this.synth = null;
		this.source = null;
		this.micStream = null;
		this.audioBuffer = null;
		this.playing = false;
		this.sourceType = 'synth';
		this.audioName = '';
		this.levels = { bass: 0, mid: 0, high: 0, beat: 0 };
		this.spec = new Float32Array(64);
		this._beatHist = new Float32Array(48);
		this._beatIdx = 0;
		this._lastBeat = 0;

		this.points = null;
		this.geometry = null;
		this.material = null;
		this.specTex = null;
		this.cache = new Map();
		this.cloudKey = null;
		this.morph = 1;
		this.morphing = false;
		this.mouse = new THREE.Vector3();
		this.mouseOn = false;
		this._time = 0;
		this._raf = null;
		this._lastT = 0;
		this.recording = false;
		this.modelProvider = null;
		this.depthAI = new DepthAI();
		this._dListeners = new Set();
		this.depthAI.onChange = () => this._depthEmit();
		this._D = { key: null, map: null, mapSrc: '', aiHas: false, st: {}, tgt: null, geo: null, dirty: false, snap: false, moving: false, busy: false, rgb: null, rgbN: 0, lumaN: -1, reqT: -1e9, force: false, err: '', n: 0 };
		app.bus.on('settings', () => this._histSoon());
		app.bus.on('scene', () => {
			clearTimeout(this._warmT);
			if (!this.active) this.cache.clear();
			this._warmT = setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => this.prewarm()), 1200);
		});
		const stale = () => {
			if (this.active) return;
			this.cache.clear();
			clearTimeout(this._warmT);
			this._warmT = setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => this.prewarm()), 900);
		};
		app.bus.on('material', stale);
		app.bus.on('geometry', stale);
		app.bus.on('pointtex', stale);
		app.bus.on('pointtex', () => {
			if (this.active) {
				this.cache.clear();
				this._onScene();
			}
		});
		this.mediaProgress = null;
		this.ghosts = [];
		this.linkObj = null;
		this.shocks = [];
		this.onFrame = null;
		this._ray = new THREE.Raycaster();
		this._plane = new THREE.Plane();
		this._move = (e) => this._onMove(e);
		this._leave = () => (this.mouseOn = false);
		this._dn = (e) => this._onDown(e);
		this._up = (e) => this._onUp(e);
		this._cancelPointer = (e) => this._onPointerCancel(e);
		this.isCollapsed = false;
		this.collapseProgress = 0;
		this.asm = 0;
		this.collapseTime = 0;
		this.animT = 0;
		this.animPlaying = false;
		this.animRec = false;
		this.brushHits = [];
		this.backend = null;
		this.camTracker = null;
		this._brushPointer = null;
	}

	toggleCollapse() {
		this.setCollapse(!this.isCollapsed);
	}

	setCollapse(v) {
		if (this.isCollapsed === v) return;
		this.isCollapsed = v;
		if (v) this.state.layers.physics.on = true;
		this.emit();
	}

	setColorBy(v) {
		const pt = this.app.settings.point;
		this._userColor = true;
		this.state.look.colorBy = v;
		const m = { model: 'texture', solid: 'solid', normal: 'normal' }[v];
		if (m) pt.color = m;
		this.app.saveSettings();
		this.touch();
		this.emit();
	}

	syncLookFromPoints() {
		const m = { texture: 'model', solid: 'solid', normal: 'normal' }[this.app.settings.point.color];
		const cur = this.state.look.colorBy;
		if (m && ((this.state.source === 'model' && !this._userColor) || (cur !== 'disp' && cur !== 'index'))) this.state.look.colorBy = m;
	}

	touch() {
		this._histSoon();
		clearTimeout(this._saveT);
		this._saveT = setTimeout(() => saveJSON(KEY, this.state), 250);
	}

	emit() {
		this.app.bus.emit('fx');
	}

	get pm() {
		return this.app.media.pm;
	}

	_n(source = this.state.source) {
		const mc = this.app.media;
		const inList = (this.playlist || []).map((k) => mc.entry(k)).find((e) => e && e.pm.ready);
		if (source === 'media' || inList) {
			const pm = source === 'media' && this.pm.ready ? this.pm : inList?.pm;
			if (pm && pm.ready) {
				mc.applyGrid(pm);
				return pm.count;
			}
		}
		const mp = this.modelProvider;
		if (mp && mp.kind() === 'cloud') return Math.max(1000, Math.min(this.state.count, mp.total()));
		return this.state.count;
	}

	async enter() {
		if (this.active) return;
		const app = this.app;
		const vp = app.viewport;
		const nav = app.nav;
		const st = this.state;
		const appEl = document.getElementById('app');
		const saved = this._saved = {
			rootVisible: vp.root.visible, fxHide: vp.fxHide, fxGrid: vp.fxGrid, fxFloorY: vp.fxFloorY,
			hadContent: !vp.getBounds(vp.root).isEmpty(),
			camera: { target: nav.target.clone(), yaw: nav.yaw, pitch: nav.pitch, distance: nav.distance, refDistance: nav.refDistance, roll: nav.roll, fovOverride: nav.fovOverride, ortho: nav.ortho, autoOrtho: nav.autoOrtho },
			entry: { selection: [...app.model.selection], source: st.source, curKey: this.curKey, cloudKey: this.cloudKey, count: st.count, autoRotate: st.look.autoRotate, colorBy: st.look.colorBy, frames: st.layers.frames.on, chrono: st.layers.chrono?.on, media: this.pm, mediaPlaying: this.pm.playing, sourceType: this.sourceType, vidEl: this._vidEl, focus: appEl.classList.contains('fx-focus') },
		};
		this.active = true;
		try {
			st.look.autoRotate = false;
			st.layers.frames.on = false;
			if (st.layers.chrono) st.layers.chrono.on = false;
			this._fxCur = new Set();
			this._fxSeen = new Map();
			this._fxBusy = false;
			this._warm = new Map();
			this._tgtWarm = {};
			this._tgtRT = this._postOn();
			this._framesOn = false;
			const maxFxCount = perf.isApple ? 2000000 : perf.windows ? (perf.tier === 'high' ? 450000 : perf.tier === 'mid' ? 160000 : 100000) : perf.tier === 'high' ? 1000000 : 250000;
			st.count = Math.max(20000, Math.min(maxFxCount, app.settings.point.surfaceCount));
			app.model.select(null);
			vp.root.visible = false;
			vp.fxHide = true;
			nav.cancelTween();
			if (nav.ortho) nav.setOrtho(false);
			appEl.classList.add('fx-mode');
			st.source = this.pm.ready ? 'media' : this.hasModel ? 'model' : st.source === 'model' ? 'sphere' : st.source;
			this.curKey = st.source === 'media' ? app.media.activeKey() || 'media' : st.source;
			await this._build(this.curKey);
			if (this._saved !== saved) return;
			this.curKey = this.cloudKey;
			const backend = await createBackend(pickBackendKind(app.settings.render.backend), this);
			if (this._saved !== saved) {
				backend.warm?.pts.dispose();
				backend.warm?.post.dispose();
				return;
			}
			this.backend = backend;
			backend.create();
			const buildPts = this.points;
			if (buildPts) buildPts.visible = false;
			try {
				const kinds = [this._vertKind()];
				if (this.linkObj && st.layers.links.on) kinds.push('line');
				await backend.prepare(kinds);
			} catch (e) {
			}
			if (this._saved !== saved) return;
			if (buildPts && this.points === buildPts) buildPts.visible = true;
			app.ui.idle();
			this._prefetchT = setTimeout(() => this._prefetch(this.playlist), 400);
			const stage = document.querySelector('.stage');
			stage.addEventListener('pointermove', this._move);
			stage.addEventListener('pointerleave', this._leave);
			stage.addEventListener('pointerdown', this._dn);
			window.addEventListener('pointerup', this._up, true);
			window.addEventListener('pointercancel', this._cancelPointer, true);
			this._offScene = app.bus.on('scene', () => this._onScene());
			this.hud = new TrackerHud(document.getElementById('viewport'));
			vp.fxGrid = !!st.look.grid;
			this.applyBg();
			backend.install();
			this._offExperimentFrame = app.bus.on('rendered', () => this._experimentRendered());
			nav.animateTo({ target: new THREE.Vector3(0, 0, 0), distance: 5.2 }, 0);
			this.syncLookFromPoints();
			if (this.pm.ready) {
				st.look.colorBy = 'model';
				this.pm.play();
				if (this.pm.kind === 'video') this.useVideoAudio().catch(() => {});
			}
			clearTimeout(this._histT);
			this._histT = null;
			this._hist = { undo: [], redo: [], last: this._snap() };
			this._lastT = performance.now();
			vp.invalidate();
			this.emit();
			saved.entry = null;
		} catch (e) {
			if (this._saved !== saved) return;
			console.error(e);
			this.exit();
			app.ui.idle();
			throw e;
		}
	}

	exit() {
		if (!this.active) return;
		const saved = this._saved;
		const app = this.app;
		const vp = app.viewport;
		const nav = app.nav;
		this.active = false;
		this._saved = null;
		this._buildVersion = (this._buildVersion || 0) + 1;
		this._pfT = (this._pfT || 0) + 1;
		this.animPlaying = false;
		this.timelineOpen = false;
		this._animGate(0);
		this._tracksRelease();
		this._videoRelease();
		this._releaseCharSync();
		this.stopRecording();
		this.animRec = false;
		this.pause();
		this._videoToEditor();
		cancelAnimationFrame(this._raf);
		this._syncPaintLock(true);
		this._brushPointer = this._down = null;
		this.mouseOn = false;
		clearTimeout(this._sceneT);
		clearTimeout(this._prefetchT);
		clearTimeout(this._histT);
		this._histT = null;
		this._histBusy = false;
		this._hist = null;
		this._cancelScreenLoad();
		if (this._scrFile?.media && this._scrFile.media.pause) this._scrFile.media.pause();
		this._scrCur?.tex.dispose();
		this._scrCur = null;
		this._scrDepTex?.dispose();
		this._scrDepTex = null;
		this._scrMTex?.dispose();
		this._scrMTex = null;
		this._scrMF = null;
		this._scrM = null;
		this._videoClear();
		if (this._tp) {
			this._tp.pts.geometry.dispose();
			this._tp.pts.material.dispose();
			this._tp.rt.dispose();
			this._tp = null;
		}
		if (this._mt) {
			this._mt.clouds.clear();
			this._mt.loading.clear();
			this._mt.bad.clear();
		}
		this._D.request = null;
		this._D.busy = false;
		this._offScene?.();
		this._offScene = null;
		this._offExperimentFrame?.();
		this._offExperimentFrame = null;
		this.hud?.dispose();
		this.hud = null;
		this.backend?.dispose();
		this.backend = null;
		if (this.camTracker || this._camRequest || this.camBox) this._stopCam();
		this._clearFrames();
		this._mtTransition = false;
		this._mtStyle = null;
		this._disposePoints();
		this.shared = null;
		this._experimentMotion = null;
		this._experimentGains = null;
		this._materialVideo = this._materialScreen = null;
		vp.root.visible = saved.rootVisible;
		vp.fxHide = saved.fxHide;
		vp.fxGrid = saved.fxGrid;
		vp.fxFloorY = saved.fxFloorY;
		const stage = document.querySelector('.stage');
		stage.removeEventListener('pointermove', this._move);
		stage.removeEventListener('pointerleave', this._leave);
		stage.removeEventListener('pointerdown', this._dn);
		window.removeEventListener('pointerup', this._up, true);
		window.removeEventListener('pointercancel', this._cancelPointer, true);
		const appEl = document.getElementById('app');
		appEl.classList.remove('fx-mode', 'fx-focus');
		const entry = saved.entry;
		if (entry) {
			const st = this.state;
			st.source = entry.source;
			st.count = entry.count;
			st.look.autoRotate = entry.autoRotate;
			st.look.colorBy = entry.colorBy;
			st.layers.frames.on = entry.frames;
			if (st.layers.chrono) st.layers.chrono.on = entry.chrono;
			this.curKey = entry.curKey;
			this.cloudKey = entry.cloudKey;
			this.sourceType = entry.sourceType;
			this._vidEl = entry.vidEl;
			if (!entry.mediaPlaying && entry.media.playing) entry.media.pause();
			for (const obj of entry.selection) if (app.model.isDescendant(obj, vp.root)) app.model.select(obj, { add: true });
			if (entry.focus) appEl.classList.add('fx-focus');
		}
		vp.applyRenderSettings();
		app.display.apply();
		const { target, ortho, autoOrtho, ...camera } = saved.camera;
		nav.cancelTween();
		nav.target.copy(target);
		Object.assign(nav, camera);
		const projectionChanged = nav.ortho !== ortho;
		nav.setOrtho(ortho, autoOrtho);
		if (!entry && !saved.hadContent && !vp.getBounds(vp.root).isEmpty()) nav.frameAll(false);
		else if (!projectionChanged) nav.applyCamera();
		vp.invalidate();
		this.emit();
	}

	_eff(l) {
		if (!l.on) return 0;
		const g = this._fxGate ?? 1;
		if (l.band === 'none') return l.amount * g;
		const b = this._bandLevel(l);
		if (l.amode === 'gate') {
			const envs = (this._envs ||= new WeakMap());
			let e = envs.get(l);
			if (!e) {
				e = { v: 0, t: this._time, open: false };
				envs.set(l, e);
			}
			if (e.t !== this._time) {
				const dt = Math.min(0.1, Math.max(0, this._time - e.t));
				e.t = this._time;
				e.open = b > l.thr ? true : b < l.thr * 0.8 ? false : e.open;
				const tc = Math.max(0.005, e.open ? l.atk : l.rel);
				e.v += ((e.open ? 1 : 0) - e.v) * (1 - Math.exp(-dt / tc));
			}
			return l.amount * e.v * g;
		}
		if (!l.react) return l.amount * g;
		const lvl = this.soundActive ? b : 0.5;
		return l.amount * (1 - l.react + l.react * lvl * 2) * g;
	}

	setFrozen(v) {
		v = !!v;
		if (v === !!this.frozen) return;
		this.frozen = v;
		const ctx = this.ctx;
		if (v) {
			this._ctxWasRunning = !!ctx && ctx.state === 'running';
			if (this._ctxWasRunning) ctx.suspend().catch(() => {});
		} else if (this._ctxWasRunning && ctx) {
			ctx.resume().catch(() => {});
			this._ctxWasRunning = false;
		}
		this.app.viewport.invalidate();
	}

	_syncPaintLock(off) {
		const B = this.state.layers.brush;
		const want = !off && this.active && B?.on && B.lock !== 'off';
		const nav = this.app.nav;
		if (nav.paintLock === want) return;
		nav.paintLock = want;
		this.app.viewport.container.classList.toggle('paint-lock', want);
	}
}

mixin(EffectsEngine, VideoEffectsPart, FramesPart, KeyframesPart, ParamTracksPart, SourcePart, BuildPart, LinksPart, ToolsPart, TrackingPart, HistoryPart, ScopeTrailPart, ShaderCachePart, DepthPart, AudioPart, InteractionPart, LoopPart, RecordingPart, ScreenPart, SlitPart, ChladniPart, ShootsPart, ShadowPart, ChronoPart, PixelSortPart, TrackPickPart, ExperimentsPart, GenerativePart, MaterialPart, CrumblePart, SplatPart);
