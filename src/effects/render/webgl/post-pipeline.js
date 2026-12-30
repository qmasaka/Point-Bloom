import * as THREE from 'three';
import { waitPrograms } from './programs.js';
import { fbFrag, moshFrag, mvFrag, outFrag } from '../../shaders/glsl/post.js';
import { cellsFrag, liquidFrag, rasterFrag } from '../../shaders/glsl/post-generative.js';
import { applyPassValues, passUniforms } from './pass-uniforms.js';

const TARGET_KEYS = ['rtScene', 'rtSceneB', 'rtPing', 'rtPong', 'rtMoshA', 'rtMoshB', 'rtMvA', 'rtMvB', 'rtCells', 'rtRaster', 'rtLiquidA', 'rtLiquidB'];

export class PostPipeline {
	constructor(renderer) {
		this.renderer = renderer;
		this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		this.quadGeo = new THREE.PlaneGeometry(2, 2);
		this.bufferSize = new THREE.Vector2();
		this.width = 0;
		this.height = 0;

		const gl = renderer.getContext();
		let canHalfFloat = false;
		try {
			const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
			if (isWebGL2) {
				canHalfFloat = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
			} else {
				canHalfFloat = !!(gl.getExtension('EXT_color_buffer_half_float') && gl.getExtension('OES_texture_half_float'));
			}
		} catch (e) {
			canHalfFloat = false;
		}

		this.targetType = canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
		this._disabled = false;

		this._buildTargets(this.targetType);
		this._buildMosh();
		this._buildGenerative();

		this.fbMat = new THREE.ShaderMaterial({
			uniforms: {
				uScene: { value: null },
				uPrev: { value: null },
				uDecay: { value: 0.92 },
				uZoom: { value: 1.0 },
				uTwist: { value: 0.0 },
				uHasPrev: { value: 0.0 },
				uTint: { value: new THREE.Color(1, 1, 1) },
				uTintK: { value: 0.0 },
			},
			vertexShader: `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = vec4(position.xy, 0.0, 1.0);
				}
			`,
			fragmentShader: fbFrag,
			depthTest: false,
			depthWrite: false,
		});
		this.fbMesh = new THREE.Mesh(this.quadGeo, this.fbMat);

		this.outMat = new THREE.ShaderMaterial({
			uniforms: {
				uTex: { value: null },
				uBloom: { value: 0.0 },
				uAberration: { value: 0.0 },
				uSat: { value: 1.0 },
				uMerge: { value: 0.0 },
				uMergeR: { value: 0.4 },
				uSplatAlpha: { value: 0 },
				uRes: { value: new THREE.Vector2(1, 1) },
			},
			vertexShader: `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = vec4(position.xy, 0.0, 1.0);
				}
			`,
			fragmentShader: outFrag,
			depthTest: false,
			depthWrite: false,
			transparent: true,
		});
		this.outMesh = new THREE.Mesh(this.quadGeo, this.outMat);

		this.fbScene = new THREE.Scene();
		this.fbScene.add(this.fbMesh);
		this.outScene = new THREE.Scene();
		this.outScene.add(this.outMesh);
		this.mvScene = new THREE.Scene();
		this.mvScene.add(this.mvMesh);
		this.moshScene = new THREE.Scene();
		this.moshScene.add(this.moshMesh);
		this._white = new THREE.Color(1, 1, 1);
		this.hasHistory = false;
		this.rewarm = () => {
			this.hasHistory = this.moshHist = this.liquidHist = false;
			this.warm();
		};
	}

	warm() {
		const r = this.renderer;
		r.domElement.removeEventListener('webglcontextrestored', this.rewarm);
		r.domElement.addEventListener('webglcontextrestored', this.rewarm);
		const prev = r.getRenderTarget();
		const mats = new Set();
		const tmpRt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: this.targetType, depthBuffer: false, stencilBuffer: false });
		try {
			for (const [mat, sc, rt] of [[this.fbMat, this.fbScene, tmpRt], [this.outMat, this.outScene, null], [this.mvMat, this.mvScene, tmpRt], [this.moshMat, this.moshScene, tmpRt], ...this.generativePasses.map((pass) => [pass.mat, pass.scene, tmpRt])]) {
				r.setRenderTarget(rt);
				const compiled = r.compile(sc, this.quadCam);
				if (mat === this.fbMat || mat === this.outMat) compiled.forEach((m) => mats.add(m));
			}
		} catch (e) {
			return Promise.resolve();
		} finally {
			r.setRenderTarget(prev);
			tmpRt.dispose();
		}
		return waitPrograms(r, mats);
	}

	_buildTargets(type) {
		for (const k of TARGET_KEYS) {
			if (this[k]) this[k].dispose();
			this[k] = null;
		}
		this.moshHist = false;
		this.liquidHist = false;
		this.hasHistory = false;
	}

	_ensureScene() {
		if (!this.rtScene) {
			const w = this.width || 1;
			const h = this.height || 1;
			this.rtScene = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: this.targetType, stencilBuffer: false });
		}
	}

	_ensureFeedback() {
		if (!this.rtPing) {
			const w = this.width || 1;
			const h = this.height || 1;
			const flat = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: this.targetType, depthBuffer: false, stencilBuffer: false };
			this.rtPing = new THREE.WebGLRenderTarget(w, h, flat);
			this.rtPong = new THREE.WebGLRenderTarget(w, h, flat);
			this.hasHistory = false;
		}
	}

	_buildMosh() {
		const vert = `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = vec4(position.xy, 0.0, 1.0);
			}
		`;
		this.mvMat = new THREE.ShaderMaterial({
			uniforms: {
				uCur: { value: null },
				uPrev: { value: null },
				uPrevMV: { value: null },
				uRes: { value: new THREE.Vector2(1, 1) },
				uBlock: { value: 16 },
				uRange: { value: 64 },
				uGain: { value: 1 },
				uInertia: { value: 0.5 },
				uSceneMix: { value: 1 },
				uHasPrev: { value: 0 },
				uDrift: { value: new THREE.Vector2() },
				uFlow: { value: 0 },
				uTime: { value: 0 },
			},
			vertexShader: vert,
			fragmentShader: mvFrag,
			depthTest: false,
			depthWrite: false,
		});
		this.moshMat = new THREE.ShaderMaterial({
			uniforms: {
				uCur: { value: null },
				uPrevSrc: { value: null },
				uMoshPrev: { value: null },
				uMV: { value: null },
				uRes: { value: new THREE.Vector2(1, 1) },
				uMVSize: { value: new THREE.Vector2(1, 1) },
				uBlock: { value: 16 },
				uRange: { value: 64 },
				uSmooth: { value: 0.6 },
				uHold: { value: 0 },
				uResid: { value: 0.2 },
				uChroma: { value: 0 },
				uQuant: { value: 0 },
				uStyle: { value: 0 },
				uStale: { value: 0 },
				uJit: { value: 0 },
				uTime: { value: 0 },
				uHasHist: { value: 0 },
				uLeak: { value: 0.03 },
				uCoh: { value: 0.6 },
				uVoid: { value: 1 },
				uTrail: { value: 0.6 },
			},
			vertexShader: vert,
			fragmentShader: moshFrag,
			depthTest: false,
			depthWrite: false,
		});
		this.mvMesh = new THREE.Mesh(this.quadGeo, this.mvMat);
		this.moshMesh = new THREE.Mesh(this.quadGeo, this.moshMat);
		this.moshBlock = 0;
		this.moshHist = false;
	}

	_buildGenerative() {
		const vertexShader = 'varying vec2 vUv;\nvoid main() {\n\tvUv = uv;\n\tgl_Position = vec4(position.xy, 0.0, 1.0);\n}\n';
		const pass = (fragmentShader) => {
			const mat = new THREE.ShaderMaterial({ uniforms: passUniforms(fragmentShader), vertexShader, fragmentShader, depthTest: false, depthWrite: false });
			const scene = new THREE.Scene();
			scene.add(new THREE.Mesh(this.quadGeo, mat));
			return { mat, scene };
		};
		this.cellsPass = pass(cellsFrag);
		this.rasterPass = pass(rasterFrag);
		this.liquidPass = pass(liquidFrag);
		this.generativePasses = [this.cellsPass, this.rasterPass, this.liquidPass];
	}

	_target(key, w, h, magFilter = THREE.LinearFilter) {
		const cur = this[key];
		if (cur && cur.width === w && cur.height === h) return cur;
		cur?.dispose();
		return (this[key] = new THREE.WebGLRenderTarget(w, h, { minFilter: magFilter, magFilter, format: THREE.RGBAFormat, type: this.targetType, depthBuffer: false, stencilBuffer: false }));
	}

	_passReady(...passes) {
		return passes.every((pass) => this.renderer.properties.get(pass.mat).currentProgram?.isReady());
	}

	_runPass(pass, target, values) {
		applyPassValues(pass.mat.uniforms, values);
		this.renderer.setRenderTarget(target);
		this.renderer.clear();
		this.renderer.render(pass.scene, this.quadCam);
	}

	_liquidStep(source, values) {
		const fresh = !this.rtLiquidA || this.rtLiquidA.width !== this.width || this.rtLiquidA.height !== this.height;
		if (fresh) this.liquidHist = false;
		const prev = this._target('rtLiquidA', this.width, this.height);
		const next = this._target('rtLiquidB', this.width, this.height);
		this._runPass(this.liquidPass, next, { ...values, uScene: source, uPrev: prev.texture, uRes: [this.width, this.height], uHasPrev: this.liquidHist ? 1 : 0 });
		this.rtLiquidA = next;
		this.rtLiquidB = prev;
		this.liquidHist = true;
		return next.texture;
	}

	_rasterStep(source, values) {
		const [cw, ch] = values.uCell;
		const grid = [Math.max(1, Math.ceil(this.width / cw)), Math.max(1, Math.ceil(this.height / ch))];
		const size = [this.width, this.height];
		const cells = this._target('rtCells', grid[0], grid[1]);
		this._runPass(this.cellsPass, cells, { uCur: source, uRes: size, uCell: values.uCell });
		const styled = this._target('rtRaster', this.width, this.height);
		this._runPass(this.rasterPass, styled, { ...values, uCur: source, uCells: cells.texture, uRes: size, uGrid: grid });
		return styled.texture;
	}

	_ensureMosh(block) {
		const w = this.width;
		const h = this.height;
		const mw = Math.max(1, Math.ceil(w / block));
		const mh = Math.max(1, Math.ceil(h / block));
		const type = this.targetType;
		const flat = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type, depthBuffer: false, stencilBuffer: false };
		const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, type, depthBuffer: false, stencilBuffer: false };
		if (!this.rtSceneB) {
			this.rtSceneB = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type, stencilBuffer: false, generateMipmaps: true });
			this.moshHist = false;
		}
		if (!this.rtMoshA) {
			this.rtMoshA = new THREE.WebGLRenderTarget(w, h, flat);
			this.rtMoshB = new THREE.WebGLRenderTarget(w, h, flat);
			this.moshHist = false;
		}
		if (!this.rtMvA) {
			this.rtMvA = new THREE.WebGLRenderTarget(mw, mh, near);
			this.rtMvB = new THREE.WebGLRenderTarget(mw, mh, near);
			this.moshHist = false;
		}
		if (this.moshBlock !== block || this.rtMvA.width !== mw || this.rtMvA.height !== mh) {
			this.rtMvA.setSize(mw, mh);
			this.rtMvB.setSize(mw, mh);
			this.moshBlock = block;
			this.moshHist = false;
		}
		return [mw, mh];
	}

	_moshStep(m) {
		const r = this.renderer;
		const block = m.block;
		const [mw, mh] = this._ensureMosh(block);
		const hist = this.moshHist;
		const k = this.height / 1080;
		const range = 4 * block + 0.03 * this.height;
		const mu = this.mvMat.uniforms;
		mu.uCur.value = this.rtScene.texture;
		mu.uPrev.value = this.rtSceneB.texture;
		mu.uPrevMV.value = this.rtMvA.texture;
		mu.uRes.value.set(this.width, this.height);
		mu.uBlock.value = block;
		mu.uRange.value = range;
		mu.uGain.value = m.gain;
		mu.uInertia.value = hist ? m.inertia : 0;
		mu.uSceneMix.value = m.sceneMix;
		mu.uHasPrev.value = hist ? 1 : 0;
		mu.uDrift.value.set(Math.cos(m.angle) * m.drift * 6 * k, Math.sin(m.angle) * m.drift * 6 * k);
		mu.uFlow.value = m.flow * 4 * k;
		mu.uTime.value = m.time;
		r.setRenderTarget(this.rtMvB);
		r.render(this.mvScene, this.quadCam);
		let t = this.rtMvA;
		this.rtMvA = this.rtMvB;
		this.rtMvB = t;

		const u = this.moshMat.uniforms;
		u.uCur.value = this.rtScene.texture;
		u.uPrevSrc.value = this.rtSceneB.texture;
		u.uMoshPrev.value = this.rtMoshA.texture;
		u.uMV.value = this.rtMvA.texture;
		u.uRes.value.set(this.width, this.height);
		u.uMVSize.value.set(mw, mh);
		u.uBlock.value = block;
		u.uRange.value = range;
		u.uSmooth.value = m.smooth;
		u.uHold.value = m.hold;
		u.uResid.value = m.detail;
		u.uChroma.value = m.chroma;
		u.uQuant.value = m.quant;
		u.uStyle.value = m.style;
		u.uStale.value = m.stale;
		u.uJit.value = m.jit;
		u.uTime.value = m.time;
		u.uHasHist.value = hist ? 1 : 0;
		u.uLeak.value = m.leak;
		u.uCoh.value = m.coh;
		u.uVoid.value = m.void;
		u.uTrail.value = m.trail;
		r.setRenderTarget(this.rtMoshB);
		r.render(this.moshScene, this.quadCam);
		t = this.rtMoshA;
		this.rtMoshA = this.rtMoshB;
		this.rtMoshB = t;
		t = this.rtScene;
		this.rtScene = this.rtSceneB;
		this.rtSceneB = t;
		this.moshHist = true;
		return this.rtMoshA.texture;
	}

	setSize(w, h) {
		const rw = Math.max(1, w);
		const rh = Math.max(1, h);
		if (rw === this.width && rh === this.height) return;
		this.width = rw;
		this.height = rh;
		if (this.rtScene) this.rtScene.setSize(rw, rh);
		if (this.rtSceneB) this.rtSceneB.setSize(rw, rh);
		if (this.rtPing) {
			this.rtPing.setSize(rw, rh);
			this.rtPong.setSize(rw, rh);
		}
		if (this.rtMoshA) {
			this.rtMoshA.setSize(rw, rh);
			this.rtMoshB.setSize(rw, rh);
		}
		this.moshHist = false;
		this.liquidHist = false;
		this.outMat.uniforms.uRes.value.set(rw, rh);
		this.hasHistory = false;
	}

	render(scene, camera, feedbackCfg, bloomVal, abVal, mosh, forceBuffer, grade = null, splatAlpha = false, generative = null) {
		const r = this.renderer;
		r.getDrawingBufferSize(this.bufferSize);
		this.setSize(this.bufferSize.x, this.bufferSize.y);

		const useFb = feedbackCfg && feedbackCfg.on && feedbackCfg.amount > 0.01;
		const useBloom = bloomVal > 0.01;
		const useAb = abVal > 0.01;
		const useMosh = !!(mosh?.on && r.properties.get(this.mvMat).currentProgram?.isReady() && r.properties.get(this.moshMat).currentProgram?.isReady());

		const liquid = generative?.liquid(this.height);
		const raster = generative?.raster(this.height);
		const useLiquid = !!liquid && this._passReady(this.liquidPass);
		const useRaster = !!raster && this._passReady(this.cellsPass, this.rasterPass);

		if ((!forceBuffer && !useFb && !useBloom && !useAb && !useMosh && !useLiquid && !useRaster) || this._disabled) {
			r.setRenderTarget(null);
			r.render(scene, camera);
			this.hasHistory = false;
			this.moshHist = false;
			this.liquidHist = false;
			return;
		}

		try {
			this._ensureScene();
			const needMips = useMosh;
			if (this.rtScene.texture.generateMipmaps !== needMips) {
				this.rtScene.texture.generateMipmaps = needMips;
				this.rtScene.texture.minFilter = needMips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
			}
			if (this.rtSceneB && this.rtSceneB.texture.generateMipmaps !== needMips) {
				this.rtSceneB.texture.generateMipmaps = needMips;
				this.rtSceneB.texture.minFilter = needMips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
			}
			r.setRenderTarget(this.rtScene);
			r.clear();
			r.render(scene, camera);

			let sourceTex = this.rtScene.texture;
			if (useMosh) sourceTex = this._moshStep(mosh);
			else this.moshHist = false;
			const preFb = sourceTex;

			if (useFb) {
				this._ensureFeedback();
				const tun = feedbackCfg.mode === 'tunnel';
				const zoom = tun ? feedbackCfg.zoom || 1.0 : 1.0;
				const twist = tun ? feedbackCfg.twist || 0.0 : 0.0;
				const decay = Math.min(0.99, feedbackCfg.amount || 0.92);
				this.fbMat.uniforms.uTint.value.copy(this.tint || this._white);
				this.fbMat.uniforms.uTintK.value = feedbackCfg.tint ?? 0.5;

				this.fbMat.uniforms.uScene.value = preFb;
				this.fbMat.uniforms.uPrev.value = this.rtPing.texture;
				this.fbMat.uniforms.uDecay.value = decay;
				this.fbMat.uniforms.uZoom.value = zoom;
				this.fbMat.uniforms.uTwist.value = twist;
				this.fbMat.uniforms.uHasPrev.value = this.hasHistory ? 1.0 : 0.0;

				r.setRenderTarget(this.rtPong);
				r.clear();
				r.render(this.fbScene, this.quadCam);

				const tmp = this.rtPing;
				this.rtPing = this.rtPong;
				this.rtPong = tmp;
				this.hasHistory = true;

				sourceTex = this.rtPing.texture;
			} else {
				this.hasHistory = false;
			}
			if (useLiquid) sourceTex = this._liquidStep(sourceTex, liquid);
			else this.liquidHist = false;
			if (useRaster) sourceTex = this._rasterStep(sourceTex, raster);

			this.outMat.uniforms.uTex.value = sourceTex;
			this.outMat.uniforms.uBloom.value = bloomVal;
			this.outMat.uniforms.uAberration.value = abVal;
			this.outMat.uniforms.uSat.value = grade?.sat ?? 1;
			this.outMat.uniforms.uMerge.value = grade?.merge || 0;
			this.outMat.uniforms.uMergeR.value = grade?.mergeR ?? 0.4;
			this.outMat.uniforms.uSplatAlpha.value = splatAlpha ? 1 : 0;

			r.setRenderTarget(null);
			r.render(this.outScene, this.quadCam);
		} catch (e) {
			console.warn('PostPipeline fallback to direct render:', e);
			if (this.targetType === THREE.HalfFloatType) {
				this.targetType = THREE.UnsignedByteType;
				this._buildTargets(THREE.UnsignedByteType);
			} else {
				this._disabled = true;
			}
			r.setRenderTarget(null);
			r.render(scene, camera);
		}
	}

	dispose() {
		this.renderer.domElement.removeEventListener('webglcontextrestored', this.rewarm);
		for (const k of TARGET_KEYS) if (this[k]) this[k].dispose();
		for (const pass of this.generativePasses) pass.mat.dispose();
		this.mvMat.dispose();
		this.moshMat.dispose();
		this.fbMat.dispose();
		this.outMat.dispose();
		this.quadGeo.dispose();
	}
}
