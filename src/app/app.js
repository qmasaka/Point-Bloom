import { PointEditor } from '../points/point-edit.js';
import { $, createEmitter } from '../core/util.js';
import { loadSettings, saveSettings } from '../core/settings.js';
import { Viewport } from '../scene/viewport.js';
import { Model } from '../scene/model.js';
import { Display } from '../scene/display.js';
import { History } from '../core/history.js';
import { Nav } from '../scene/nav.js';
import { Ops, snapOf } from '../scene/ops.js';
import { UI } from '../ui/ui.js';
import { MediaController } from '../points/media-controller.js';
import { AnimController } from '../animation/anim-controller.js';
import { setTextureLimits, SLOTS } from '../scene/materials.js';
import { makeDemoFiles, makeDemoCharacterFile } from './demo.js';
import * as THREE from 'three';

const MATERIAL_NUMBERS = ['roughness', 'metalness', 'opacity', 'envMapIntensity', 'emissiveIntensity', 'bumpScale', 'aoMapIntensity', 'displacementScale', 'displacementBias', 'alphaTest', 'side'];
const MATERIAL_COLORS = ['color', 'emissive'];
const MATERIAL_MAPS = [...SLOTS.map((s) => s.key), 'alphaMap', 'bumpMap', 'displacementMap'];
const MATERIAL_FLAGS = ['transparent', 'depthWrite', 'wireframe', 'flatShading', 'vertexColors'];
const FADED_KEYS = ['opacity', 'transparent', 'depthWrite'];

const textureTransform = (t) => ({ flipY: t.flipY, vFlipped: !!t.userData?.vFlipped, repeat: [t.repeat.x, t.repeat.y], offset: [t.offset.x, t.offset.y] });
const applyTextureTransform = (t, st) => {
	t.repeat.set(...st.repeat);
	t.offset.set(...st.offset);
	if (t.flipY === st.flipY) return;
	t.flipY = st.flipY;
	t.userData.vFlipped = st.vFlipped;
	t.needsUpdate = true;
};

export class App {
	constructor() {
		this.settings = loadSettings();
		this.bus = createEmitter();
		const el = $('#viewport');
		this.viewport = new Viewport(this, el, $('.stage', el));
		setTextureLimits(this.viewport.maxAnisotropy, this.viewport.maxTextureSize);
		this.model = new Model(this);
		this.display = new Display(this);
		this.history = new History(this);
		this.nav = new Nav(this);
		this.ops = new Ops(this);
		this.media = new MediaController(this);
		this.anim = new AnimController(this);
		this.bus.on('scene', () => this.anim.scan());
		this._matSnaps = new WeakMap();
		this.bus.on('material', () => this._recordMaterials());
		this.bus.on('scene', () => this._recordMaterials(true));
		this.ui = new UI(this);
		this.pointEdit = new PointEditor(this);
		this._setLast = this._settingsSnap();
	}

	start() {
		this.ui.init();
		this.wireGizmo();
		this.wirePointer();
		this.viewport.setActiveCamera(this.nav.camera);
		this.display.apply();
		this.viewport.updateSceneBounds();
		this.nav.frameAll(false);
		this.nav.applyCamera();
		this.model.applySnap();
		this.viewport.start();
		const q = new URLSearchParams(location.search);
		const model = q.get('model');
		if (model) {
			const ok = /^https?:\/\//i.test(model) && q.getAll('texture').every((t) => /^https?:\/\//i.test(t));
			if (ok) {
				const host = (() => {
					try {
						return new URL(model).host;
					} catch (e) {
						return model;
					}
				})();
				this.ui.choose({ title: 'Открыть модель по ссылке?', text: `Страница просит загрузить файл с сайта ${host}. Открывайте только то, чему доверяете.`, buttons: [{ label: 'Не открывать', value: false }, { label: 'Открыть', variant: 'primary', value: true }] }).then((yes) => {
					if (yes) this.ui.loadFromUrl(model, { textures: q.getAll('texture') });
				});
			}
		}
	}

	wireGizmo() {
		const tc = this.viewport.tc;
		let before = null;
		let multi = null;
		let pending = false;
		const m4 = new THREE.Matrix4();
		const par = new THREE.Matrix4();
		const applyPending = () => {
			if (!pending) return;
			pending = false;
			if (multi && this.model.pivot) {
				const pv = this.model.pivot;
				pv.updateMatrixWorld(true);
				for (const it of multi) {
					m4.copy(pv.matrixWorld).multiply(it.rel);
					it.obj.parent.updateWorldMatrix(true, false);
					par.copy(it.obj.parent.matrixWorld).invert();
					m4.premultiply(par).decompose(it.obj.position, it.obj.quaternion, it.obj.scale);
					it.obj.updateMatrix();
					it.obj.updateMatrixWorld(true);
				}
			}
			this.viewport.updateSelectionBox();
			this.bus.emit('transform');
		};
		tc.addEventListener('dragging-changed', (e) => {
			this.nav.enabled = !e.value;
			applyPending();
			const pivot = this.model.pivot;
			if (pivot && tc.object === pivot) {
				if (e.value) {
					pivot.updateMatrixWorld(true);
					const inv = pivot.matrixWorld.clone().invert();
					multi = this.model.topSelection().map((o) => ({ obj: o, rel: inv.clone().multiply(o.matrixWorld), before: snapOf(o) }));
				} else if (multi) {
					this.ops.commitMulti(multi.map((m) => ({ obj: m.obj, before: m.before, after: snapOf(m.obj) })), 'Трансформация группы');
					multi = null;
					this.model.attachGizmo();
				}
				return;
			}
			if (e.value && tc.object) before = snapOf(tc.object);
			else if (!e.value && before && tc.object) {
				const names = { translate: 'Перемещение', rotate: 'Вращение', scale: 'Масштаб' };
				this.ops.commitTransform(tc.object, before, snapOf(tc.object), names[tc.mode] || 'Трансформация');
				before = null;
			}
		});
		tc.addEventListener('objectChange', () => {
			if (pending) return;
			pending = true;
			requestAnimationFrame(applyPending);
		});
	}

	wirePointer() {
		this.bus.on('click', (e) => {
			const hit = this.viewport.pick(e.clientX, e.clientY);
			let obj = hit ? hit.object : null;
			if (obj && !e.altKey) while (obj.parent && obj.parent !== this.viewport.root) obj = obj.parent;
			this.model.select(obj, { add: e.shiftKey });
		});
		this.bus.on('dblclick', (e) => {
			const hit = this.viewport.pick(e.clientX, e.clientY);
			if (hit) this.nav.focusPoint(hit.point);
		});
	}

	setDisplay(mode) {
		this.settings.display = mode;
		this.display.apply();
		this.saveSettings();
		this.bus.emit('view');
	}

	toast(msg, type, ms) {
		this.ui.toast(msg, type, ms);
	}

	saveSettings({ record = true } = {}) {
		saveSettings(this.settings);
		if (record) this._recordSettings();
		else this._setLast = this._settingsSnap();
		this.bus.emit('settings');
	}

	_settingsSnap() {
		const { exportOpts, importOpts, text, ...rest } = this.settings;
		return JSON.stringify(rest);
	}

	_recordSettings() {
		const snap = this._settingsSnap();
		if (this._setLast === undefined || this.history.replaying) {
			this._setLast = snap;
			return;
		}
		if (snap === this._setLast) return;
		const prev = this._setLast;
		this._setLast = snap;
		const now = performance.now();
		const top = this.history.mergeTarget((c) => c.kind === 'settings');
		if (top) {
			top.after = snap;
			top.t = now;
			return;
		}
		const app = this;
		this.history.push({
			kind: 'settings',
			label: 'Настройки',
			before: prev,
			after: snap,
			t: now,
			undo() {
				app._restoreSettings(this.before);
			},
			redo() {
				app._restoreSettings(this.after);
			},
		});
	}

	_materialList() {
		const out = new Set();
		for (const m of this.model.meshes()) {
			const o = this.display.getOriginal(m);
			for (const x of Array.isArray(o) ? o : [o]) if (x && x.isMaterial) out.add(x);
		}
		return [...out];
	}

	captureMaterial(m) {
		const st = { n: {}, c: {}, t: {}, v: {}, x: {} };
		const settled = m.userData._fade || m;
		const read = (k) => (FADED_KEYS.includes(k) ? settled[k] : m[k]);
		for (const k of MATERIAL_NUMBERS) if (typeof m[k] === 'number') st.n[k] = read(k);
		for (const k of MATERIAL_FLAGS) if (k in m) st.v[k] = read(k);
		for (const k of MATERIAL_COLORS) if (m[k] && m[k].isColor) st.c[k] = m[k].getHex();
		for (const key of MATERIAL_MAPS) {
			if (!(key in m)) continue;
			const t = m[key] || null;
			st.t[key] = t;
			if (t) st.x[key] = textureTransform(t);
		}
		if (m.normalScale) st.ns = [m.normalScale.x, m.normalScale.y];
		return st;
	}

	_sameMat(a, b) {
		const eq = (x, y) => Object.keys(x).every((k) => x[k] === y[k]);
		return eq(a.n, b.n) && eq(a.c, b.c) && eq(a.t, b.t) && eq(a.v, b.v) && JSON.stringify([a.x, a.ns]) === JSON.stringify([b.x, b.ns]);
	}

	applyMaterialState(m, st) {
		Object.assign(m, st.n, st.v, st.t);
		if (m.userData._fade) for (const k of FADED_KEYS) m.userData._fade[k] = k in st.n ? st.n[k] : st.v[k];
		for (const k of Object.keys(st.c)) m[k].setHex(st.c[k]);
		for (const k of Object.keys(st.x)) applyTextureTransform(st.t[k], st.x[k]);
		if (st.ns && m.normalScale) m.normalScale.set(st.ns[0], st.ns[1]);
		m.needsUpdate = true;
	}

	recordMaterials(label = 'Материал') {
		this._recordMaterials(false, label);
	}

	_recordMaterials(baselineOnly = false, label = 'Материал') {
		const changes = [];
		for (const m of this._materialList()) {
			const now = this.captureMaterial(m);
			const prev = this._matSnaps.get(m);
			this._matSnaps.set(m, now);
			if (baselineOnly || !prev || this._sameMat(prev, now)) continue;
			changes.push({ m, before: prev, after: now });
		}
		if (!changes.length || this.history.replaying) return;
		const t = performance.now();
		const key = changes.map((c) => c.m.uuid).join();
		const top = this.history.mergeTarget((c) => c.kind === 'material' && c.key === key && c.label === label);
		if (top) {
			top.t = t;
			for (const c of top.changes) c.after = changes.find((x) => x.m === c.m)?.after || c.after;
			return;
		}
		const app = this;
		const cmd = {
			kind: 'material',
			label,
			key,
			t,
			changes,
			undo() {
				for (const c of this.changes) {
					app._matSnaps.set(c.m, c.before);
					app.applyMaterialState(c.m, c.before);
				}
				app.afterMaterialChange({ record: false });
			},
			redo() {
				for (const c of this.changes) {
					app._matSnaps.set(c.m, c.after);
					app.applyMaterialState(c.m, c.after);
				}
				app.afterMaterialChange({ record: false });
			},
		};
		this.history.push(cmd);
	}

	_restoreSettings(snap) {
		const data = JSON.parse(snap);
		const put = (dst, src) => {
			for (const k of Object.keys(src)) {
				if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object') put(dst[k], src[k]);
				else dst[k] = src[k];
			}
		};
		const s = this.settings;
		const orthoBefore = s.nav.ortho;
		const mediaBefore = JSON.stringify(s.media);
		const ptsBefore = s.media.pts;
		put(s, data);
		this._setLast = snap;
		saveSettings(s);
		if (s.nav.ortho !== orthoBefore) this.nav.setOrtho(s.nav.ortho);
		this.viewport.applyRenderSettings();
		this.display.apply();
		this.model.applySnap();
		this.nav.applyCamera();
		this.viewport.updateSelectionBox();
		if (s.media.pts !== ptsBefore) this.media.setPts(s.media.pts);
		else if (JSON.stringify(s.media) !== mediaBefore) this.media.styleChanged();
		this.ui.syncSettingsPanels();
		this.bus.emit('view');
		this.bus.emit('tool');
		this.bus.emit('settings');
		this.viewport.invalidate();
	}

	afterMaterialChange({ record = true, label } = {}) {
		const mode = this.settings.display;
		if (mode !== 'material' && mode !== 'points') this.setDisplay('material');
		else this.display.apply();
		this._recordMaterials(!record, label);
		this.bus.emit('material');
		this.bus.emit('geometry');
		this.viewport.invalidate();
	}

	async loadDemoCharacter() {
		await this.ui.handleFiles([await makeDemoCharacterFile()], { mode: 'replace' });
	}

	async loadDemo() {
		const files = await makeDemoFiles();
		await this.ui.handleFiles(files, { mode: 'replace' });
	}
}
