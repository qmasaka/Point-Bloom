import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Grid } from './grid.js';
import { perf } from '../core/perf.js';
import { screenRect } from '../core/util.js';
import { SplatView } from '../points/splat-view.js';

export const LAYER = { MESH: 1, POINTS: 2, WIRE: 3, FACES: 4 };

export const BACKGROUNDS = {
	dark: { label: 'Тёмный градиент', css: 'radial-gradient(ellipse at 50% 25%, #3d4149 0%, #24272d 62%, #1b1d22 100%)', solid: '#2a2d33', light: false, paint: { type: 'radial', at: [0.5, 0.25], stops: [[0, '#3d4149'], [0.62, '#24272d'], [1, '#1b1d22']] } },
	blender: { label: 'Серый (Blender)', css: 'linear-gradient(#4d4d4d, #323232)', solid: '#3d3d3d', light: false, paint: { type: 'linear', stops: [[0, '#4d4d4d'], [1, '#323232']] } },
	mid: { label: 'Средне-серый', css: '#6b7079', solid: '#6b7079', light: false },
	light: { label: 'Светлый градиент', css: 'radial-gradient(ellipse at 50% 25%, #eef0f3 0%, #c3c8d0 85%)', solid: '#d6d9df', light: true, paint: { type: 'radial', at: [0.5, 0.25], stops: [[0, '#eef0f3'], [0.85, '#c3c8d0'], [1, '#c3c8d0']] } },
	white: { label: 'Белый', css: '#ffffff', solid: '#ffffff', light: true },
	black: { label: 'Чёрный', css: '#000000', solid: '#000000', light: false },
	checker: {
		label: 'Прозрачный (шахматка)',
		css: 'conic-gradient(#8a8d94 25%, #a9acb3 0 50%, #8a8d94 0 75%, #a9acb3 0) 0 0 / 24px 24px',
		solid: null,
		light: false,
	},
};

export function paintBackground(ctx, w, h, spec) {
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	if (!spec || spec.type === 'solid' || !spec.stops) {
		ctx.fillStyle = spec?.c || '#2a2d33';
		ctx.fillRect(0, 0, w, h);
	} else if (spec.type === 'linear') {
		const g = ctx.createLinearGradient(0, 0, 0, h);
		for (const [o, c] of spec.stops) g.addColorStop(o, c);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
	} else {
		const cx = spec.at[0] * w;
		const cy = spec.at[1] * h;
		const rx = Math.max(cx, w - cx) * Math.SQRT2;
		const ry = Math.max(cy, h - cy) * Math.SQRT2;
		ctx.translate(cx, cy);
		ctx.scale(1, ry / Math.max(rx, 1e-6));
		const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
		for (const [o, c] of spec.stops) g.addColorStop(o, c);
		ctx.fillStyle = g;
		const k = rx / Math.max(ry, 1e-6);
		ctx.fillRect(-cx, -cy * k, w, h * k);
	}
	ctx.restore();
}

const TONE = {
	none: THREE.NoToneMapping,
	neutral: THREE.NeutralToneMapping,
	aces: THREE.ACESFilmicToneMapping,
	agx: THREE.AgXToneMapping,
};

const _box = new THREE.Box3();
const _tmpBox = new THREE.Box3();
const _selTmp = new THREE.Box3();
const _boundSphere = new THREE.Sphere();
const _headOff = new THREE.Vector3();
const _pickNdc = new THREE.Vector2();

export class Viewport {
	constructor(app, container, stage) {
		this.app = app;
		this.container = container;
		this.stage = stage;
		this.size = { width: 800, height: 600 };
		this.sceneRadius = 1;
		this.dirty = true;
		this.raycaster = new THREE.Raycaster();
		this.raycaster.layers.set(LAYER.MESH);

		this.canvas = document.createElement('canvas');
		this.canvas.className = 'gl';
		stage.appendChild(this.canvas);
		const tries = [
			{ antialias: perf.antialias, alpha: true, powerPreference: 'high-performance' },
			{ antialias: false, alpha: true, powerPreference: 'default' },
			{ antialias: false, alpha: true, powerPreference: 'low-power', depth: true, stencil: false },
		];
		let lastErr = null;
		for (const opt of tries) {
			try {
				this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, ...opt });
				break;
			} catch (e) {
				lastErr = e;
				this.canvas.remove();
				this.canvas = document.createElement('canvas');
				this.canvas.className = 'gl';
				stage.appendChild(this.canvas);
			}
		}
		if (!this.renderer) throw lastErr;
		this.contextLost = false;
		this.canvas.addEventListener('webglcontextlost', (e) => {
			e.preventDefault();
			this.contextLost = true;
			app.toast && app.toast('Графика приостановлена. Восстанавливаю…', 'info', 2500);
		});
		this.canvas.addEventListener('webglcontextrestored', () => {
			this.contextLost = false;
			this._buildEnv();
			this.resize(true);
			app.display && app.display.apply();
			this.invalidate();
			app.toast && app.toast('Графика восстановлена, сцена обновлена', 'ok', 2500);
		});
		this._qs = 1;
		this.renderer.setPixelRatio(this._pr());
		this.renderer.setClearColor(0x000000, 0);
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
		this.maxTextureSize = this.renderer.capabilities.maxTextureSize;

		this.scene = new THREE.Scene();
		this.perspCam = new THREE.PerspectiveCamera(app.settings.render.fov, 1, 0.01, 1000);
		this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
		this.camera = app.settings.nav.ortho ? this.orthoCam : this.perspCam;
		this.scene.add(this.perspCam, this.orthoCam);

		this.root = new THREE.Group();
		this.root.name = 'Model';
		this.scene.add(this.root);
		this.splatView = new SplatView(this);

		this.grid = new Grid();
		this.scene.add(this.grid);

		this._buildEnv();
		this.headlight = new THREE.DirectionalLight(0xffffff, 1.4);
		this.scene.add(this.headlight, this.headlight.target);

		this.selBox = new THREE.Box3Helper(new THREE.Box3(), 0xf0a060);
		this.selBox.material.toneMapped = false;
		this.selBox.renderOrder = 20;
		this.selBox.visible = false;
		this.selBox.userData.helper = true;
		this.scene.add(this.selBox);

		this.tc = new TransformControls(this.camera, this.canvas);
		this.tc.size = 0.85;
		this.tc.setColors('#86c85a', '#4f8ff0', '#e5565f', '#ffd24a');
		this.scene.add(this.tc.getHelper());
		this.canvas.addEventListener(
			'pointerdown',
			(e) => {
				if (e.shiftKey && this.tc.mode === 'scale' && this.tc.axis && this.tc.axis !== 'XYZ') {
					this.tc.axis = 'XYZ';
					this.tc.getHelper().updateMatrixWorld(true);
				}
			},
			true
		);
		this.tc.addEventListener('change', () => this.invalidate());

		this.ro = new ResizeObserver(() => this.requestResize());
		this.ro.observe(stage);
		this.resize();
		this.applyRenderSettings();
	}

	_buildEnv() {
		this._envRT?.dispose();
		const pmrem = new THREE.PMREMGenerator(this.renderer);
		const envScene = new RoomEnvironment();
		this._envRT = pmrem.fromScene(envScene, 0.04);
		envScene.dispose();
		pmrem.dispose();
		this.envTexture = this._envRT.texture;
		this.scene.environment = this.envTexture;
	}

	applyRenderSettings() {
		const r = this.app.settings.render;
		this.renderer.toneMapping = TONE[r.tone] ?? THREE.NeutralToneMapping;
		this.renderer.toneMappingExposure = r.exposure;
		this.scene.environmentIntensity = r.env;
		this.headlight.visible = !!r.headlight;
		const bg = BACKGROUNDS[r.bg] || BACKGROUNDS.dark;
		this.stage.style.background = bg.css;
		this.grid.setTheme(bg.light);
		this.invalidate();
	}

	setActiveCamera(cam) {
		this.camera = cam;
		this.tc.camera = cam;
		this.app.display?.syncCameraLayers();
		this.invalidate();
	}

	requestResize() {
		this._resizePending = true;
		this.invalidate();
	}

	_flushResize() {
		if (!this._resizePending || this.recLock) return;
		this._resizePending = false;
		this.resize();
	}

	resize(force = false) {
		if (this.recLock) return;
		const pr = this._pr();
		const w = Math.max(1, this.stage.clientWidth);
		const h = Math.max(1, this.stage.clientHeight);
		this.size = { width: w, height: h };
		const samePr = Math.abs(this.renderer.getPixelRatio() - pr) <= 1e-6;
		if (force || !samePr || this.canvas.width !== Math.floor(w * pr) || this.canvas.height !== Math.floor(h * pr)) {
			if (!samePr) this.renderer.setPixelRatio(pr);
			this.renderer.setSize(w, h, false);
		}
		this.app.nav?.applyCamera();
		this.invalidate();
	}

	invalidate() {
		this.dirty = true;
	}

	setViewFrame(shift, refH = 0) {
		shift = Math.max(0, Math.round(shift));
		refH = Math.max(0, Math.round(refH));
		if (shift === this.viewShift && refH === this.viewRef) return;
		this.viewShift = shift;
		this.viewRef = refH;
		this.app.nav?.applyCamera();
	}

	getBounds(obj, target = new THREE.Box3(), preciseSkin = true) {
		target.makeEmpty();
		obj.updateWorldMatrix(true, true);
		obj.traverse((o) => {
			if (o.userData.helper || !o.geometry || !(o.isMesh || o.isPoints || o.isLine)) return;
			if (o.isSkinnedMesh && o.skeleton) {
				if (preciseSkin || !o.boundingBox) o.computeBoundingBox();
			}
			else if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
			const b = o.isSkinnedMesh && o.boundingBox ? o.boundingBox : o.geometry.boundingBox;
			if (!b || b.isEmpty()) return;
			target.union(_tmpBox.copy(b).applyMatrix4(o.matrixWorld));
		});
		return target;
	}

	updateSceneBounds() {
		this.getBounds(this.root, _box);
		this.sceneBox = _box.clone();
		this.sceneRadius = _box.isEmpty() ? 1 : Math.max(_box.getBoundingSphere(_boundSphere).radius, 1e-4);
		this.updateSelectionBox();
	}

	updateSelectionBox(preciseSkin = true) {
		const list = this.app.model?.selection || [];
		if (!list.length || !this.app.settings.overlays.bbox || this.fxHide) {
			this.selBox.visible = false;
		} else {
			const box = this.selBox.box;
			box.makeEmpty();
			for (const o of list) box.union(this.getBounds(o, _selTmp, preciseSkin));
			this.selBox.visible = !box.isEmpty();
		}
		this.invalidate();
	}

	isVisibleInTree(o) {
		for (let p = o; p; p = p.parent) if (!p.visible) return false;
		return true;
	}

	pick(clientX, clientY) {
		const rect = screenRect(this.canvas);
		if (rect.width < 1 || rect.height < 1) return null;
		_pickNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
		this.raycaster.setFromCamera(_pickNdc, this.camera);
		const nav = this.app.nav;
		const fov = THREE.MathUtils.degToRad(this.app.settings.render.fov);
		const wpp = (2 * nav.distance * Math.tan(fov / 2)) / this.size.height;
		this.raycaster.params.Points.threshold = wpp * (this.app.settings.point.size * 0.5 + 4);
		this.raycaster.params.Line.threshold = wpp * 3;
		this.root.traverse((o) => {
			if (o.isSkinnedMesh) o.boundingSphere = null;
		});
		const hits = this.raycaster.intersectObject(this.root, true);
		for (const h of hits) {
			if (h.object.userData.helper) continue;
			if (!this.isVisibleInTree(h.object)) continue;
			return h;
		}
		return null;
	}

	render() {
		this._flushResize();
		const app = this.app;
		const nav = app.nav;
		const o = app.settings.overlays;
		this.grid.floorY = this.fxHide ? (this.fxFloorY ?? 0) : 0;
		const showGrid = this.fxHide ? !!this.fxGrid : o.grid;
		this.grid.visible = showGrid;
		this.grid.material.uniforms.uAxes.value = o.axes && !this.fxHide ? 1 : 0;
		if (showGrid) this.grid.update(nav, this.camera);
		if (!this.fxHide) app.display.updateUniforms(this.camera, this.size, nav);

		if (this.headlight.visible) {
			const cam = this.camera;
			_headOff.set(-0.6, 0.9, 0.4).multiplyScalar(nav.distance).applyQuaternion(cam.quaternion);
			this.headlight.position.copy(nav.target).add(_headOff);
			this.headlight.target.position.copy(nav.target);
			this.headlight.target.updateMatrixWorld();
		}
		if (this.fxHide) {
			if (this.splatView.group.visible) this.splatView.group.visible = false;
		} else {
			this.splatView.update(this.camera);
		}
		if (this.renderHook) this.renderHook(this.renderer, this.scene, this.camera);
		else this.renderer.render(this.scene, this.camera);
		const now = performance.now();
		const dt = now - (this._lastT || 0);
		const steady = !this._gap;
		this._gap = false;
		if (dt < 150) this.fps = (this.fps || 60) * 0.85 + (1000 / Math.max(dt, 1)) * 0.15;
		this._lastT = now;
		if (steady) this._autoQuality(dt, now);
		app.bus.emit('rendered');
	}

	_autoQuality(dt, now) {
		const s = this.app.settings.render;
		const fx = this.app.ui?.effectsEngine;
		if (!s.autoQuality) {
			if (this._qs !== 1) this.setScale(1);
			document.documentElement.classList.remove('perf-flat');
			return;
		}
		if (fx?.recording || fx?.animBusy) return;
		if (!document.hasFocus()) {
			this._qLow = 0;
			this._qEma = 0;
			return;
		}
		const sustained = !!fx?.active && dt > 150 && (this._prevDt || 0) > 150;
		this._prevDt = dt;
		if (dt > 150 && !sustained) return;
		if (sustained) dt = Math.min(dt, 600);
		this._qEma = (this._qEma || 16.7) * 0.9 + dt * 0.1;
		if (now - (this._qT || 0) < 1500) return;
		this._qT = now;
		const fps = 1000 / this._qEma;
		const cap = s.fpsCap || perf.maxFps || 60;
		this._qLow = fps < Math.min(30, cap * 0.85) ? (this._qLow || 0) + 1 : 0;
		if (this._qLow >= 3 && this._qs > 0.6) {
			this._qLow = 0;
			this._qDown = now;
			this.setScale(Math.max(0.6, this._qs * 0.85));
			document.documentElement.classList.add('perf-flat');
		} else if (fps > Math.min(56, cap * 0.93) && this._qs < 1 && now - (this._qDown || 0) > 20000) {
			this.setScale(Math.min(1, this._qs * 1.15));
			if (this._qs >= 0.999) document.documentElement.classList.remove('perf-flat');
		}
	}

	_pr() {
		return Math.min(window.devicePixelRatio || 1, perf.maxPR) * this._qs;
	}

	setScale(v) {
		this._qs = v;
		this.requestResize();
	}

	frame(now) {
		this._flushResize();
		const fx = this.app.ui?.effectsEngine;
		const off = fx?._recOff;
		const dtA = off ? (off.busy ? 0 : 1 / off.fps) : Math.min(0.1, (now - (this._animT || now)) / 1000);
		this._animT = now;
		this.app.anim?.tick(dtA);
		this.app.media?.update(dtA);
		if (fx?.active) fx._tick(now);
		const animating = this.app.nav.tick(now);
		if (this.dirty || animating) {
			this.dirty = false;
			this.render();
		} else this._gap = true;
	}

	start() {
		let lastF = 0;
		const loop = (now) => {
			requestAnimationFrame(loop);
			if (this.contextLost || document.hidden) return;
			const off = this.app.ui?.effectsEngine?._recOff;
			const cap = off ? 0 : this.app.settings.render.fpsCap || perf.maxFps;
			if (cap && now - lastF < 1000 / cap - 3) return;
			lastF = now;
			this.frame(now);
		};
		requestAnimationFrame(loop);
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) return;
			lastF = 0;
			const now = performance.now();
			this._animT = now;
			const fx = this.app.ui?.effectsEngine;
			if (fx?.active) fx._lastT = now;
			this.invalidate();
		});
	}

	captureCanvas() {
		return this.fxCompose ? this.fxCompose() : this.canvas;
	}

	async screenshot({ transparent = false } = {}) {
		this.render();
		const src = this.canvas;
		const out = document.createElement('canvas');
		out.width = src.width;
		out.height = src.height;
		const ctx = out.getContext('2d');
		const fx = this.app.ui?.effectsEngine;
		const bg = BACKGROUNDS[this.app.settings.render.bg] || BACKGROUNDS.dark;
		if (!transparent) paintBackground(ctx, out.width, out.height, fx ? fx._recBgSpec() : bg.paint || { type: 'solid', c: bg.solid || '#2a2d33' });
		ctx.drawImage(src, 0, 0);
		if (this.fxOverlay && this.fxOverlay.style.visibility !== 'hidden') ctx.drawImage(this.fxOverlay, 0, 0, out.width, out.height);
		return new Promise((res) => out.toBlob(res, 'image/png'));
	}
}
