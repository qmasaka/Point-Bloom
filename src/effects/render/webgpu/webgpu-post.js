import { makeLayout, packLayout } from './frame-layout.js';
import { POST_PASSES } from '../../shaders/wgsl/generated/post-passes.js';

export const RT_FORMAT = 'rgba16float';

const PASSES = { ...POST_PASSES, outSplat: POST_PASSES.out };
const SPLAT_OUT_BLEND = {
	color: { srcFactor: 'src-alpha', dstFactor: 'zero', operation: 'add' },
	alpha: { srcFactor: 'one', dstFactor: 'zero', operation: 'add' },
};

const MIP_WGSL = `
@group(0) @binding(0) var src: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
	let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
	return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
	let d = vec2i(textureDimensions(src)) - 1;
	let p = vec2i(pos.xy) * 2;
	let a = textureLoad(src, min(p, d), 0);
	let b = textureLoad(src, min(p + vec2i(1, 0), d), 0);
	let c = textureLoad(src, min(p + vec2i(0, 1), d), 0);
	let e = textureLoad(src, min(p + vec2i(1, 1), d), 0);
	return (a + b + c + e) * 0.25;
}`;

export class WebGPUPost {
	constructor(device, canvasFormat) {
		this.device = device;
		this.canvasFormat = canvasFormat;
		this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' });
		this.pipelines = {};
		this.layouts = {};
		this.ubufs = {};
		this.data = {};
		for (const [name, p] of Object.entries(PASSES)) {
			this.layouts[name] = makeLayout(p.spec);
			this.ubufs[name] = device.createBuffer({ size: Math.max(16, this.layouts[name].bytes), usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
			this.data[name] = new Float32Array(Math.max(16, this.layouts[name].bytes) / 4);
		}
		this.rts = {};
		this.size = [0, 0];
		this.mipModule = device.createShaderModule({ code: MIP_WGSL });
	}

	async prepare() {
		const D = this.device;
		const t0 = performance.now();
		const jobs = [];
		const modules = new Map();
		for (const [name, p] of Object.entries(PASSES)) {
			if (this.pipelines[name]) continue;
			let module = modules.get(p.wgsl);
			if (!module) {
				module = D.createShaderModule({ code: p.wgsl });
				modules.set(p.wgsl, module);
			}
			const format = name === 'out' || name === 'outSplat' ? this.canvasFormat : RT_FORMAT;
			const blend = name === 'outSplat' ? SPLAT_OUT_BLEND : undefined;
			jobs.push(
				D.createRenderPipelineAsync({
					layout: 'auto',
					vertex: { module, entryPoint: 'vs' },
					fragment: { module, entryPoint: 'fs', targets: [{ format, blend }] },
					primitive: { topology: 'triangle-list' },
				}).then((pl) => {
					this.pipelines[name] = pl;
				})
			);
		}
		if (!this.mipPipeline) {
			jobs.push(
				D.createRenderPipelineAsync({
					layout: 'auto',
					vertex: { module: this.mipModule, entryPoint: 'vs' },
					fragment: { module: this.mipModule, entryPoint: 'fs', targets: [{ format: RT_FORMAT }] },
					primitive: { topology: 'triangle-list' },
				}).then((pl) => {
					this.mipPipeline = pl;
				})
			);
		}
		const blockedMs = performance.now() - t0;
		await Promise.all(jobs);
		return { blockedMs, readyMs: performance.now() - t0 };
	}

	ready(name) {
		return !!this.pipelines[name];
	}

	rt(key, w, h, { mips = false } = {}) {
		const cur = this.rts[key];
		const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
		if (cur && cur.width === w && cur.height === h && cur.mipLevelCount === levels) return cur;
		cur?.destroy();
		const t = this.device.createTexture({
			size: [w, h],
			format: RT_FORMAT,
			mipLevelCount: levels,
			usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST,
		});
		this.rts[key] = t;
		return t;
	}

	generateMips(enc, tex) {
		if (!this.mipPipeline) return false;
		for (let l = 1; l < tex.mipLevelCount; l++) {
			const group = this.device.createBindGroup({
				layout: this.mipPipeline.getBindGroupLayout(0),
				entries: [{ binding: 0, resource: tex.createView({ baseMipLevel: l - 1, mipLevelCount: 1 }) }],
			});
			const rp = enc.beginRenderPass({ colorAttachments: [{ view: tex.createView({ baseMipLevel: l, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
			rp.setPipeline(this.mipPipeline);
			rp.setBindGroup(0, group);
			rp.draw(3);
			rp.end();
		}
		return true;
	}

	run(enc, name, target, targetSize, values, textures, clear = true) {
		const pass = PASSES[name];
		const pipeline = this.pipelines[name];
		if (!pipeline) return false;
		packLayout(this.layouts[name], null, { uTarget: targetSize, uExposure: 1, ...values }, this.data[name]);
		this.device.queue.writeBuffer(this.ubufs[name], 0, this.data[name]);
		const entries = [{ binding: 0, resource: { buffer: this.ubufs[name] } }];
		pass.textures.forEach((tn, i) => {
			if (!textures[tn]) throw new Error(`проход ${name}: не передана текстура ${tn}`);
			entries.push({ binding: i + 1, resource: textures[tn] });
		});
		entries.push({ binding: pass.textures.length + 1, resource: this.sampler });
		const group = this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries });
		const rp = enc.beginRenderPass({ colorAttachments: [{ view: target, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: clear ? 'clear' : 'load', storeOp: 'store' }] });
		rp.setPipeline(pipeline);
		rp.setBindGroup(0, group);
		rp.draw(3);
		rp.end();
		return true;
	}

	moshStep(enc, m, size) {
		const post = this;
		const [w, h] = size;
		const block = m.block;
		const mw = Math.max(1, Math.ceil(w / block));
		const mh = Math.max(1, Math.ceil(h / block));
		const key = block + '/' + w + 'x' + h;
		if (this.moshKey !== key) {
			this.moshKey = key;
			this.moshHist = false;
		}
		const hist = this.moshHist;
		const k = h / 1080;
		const range = 4 * block + 0.03 * h;
		const scene = post.rts.scene;
		const sceneB = post.rt('sceneB', w, h, { mips: true });
		const mvA = post.rt('mvA', mw, mh);
		const mvB = post.rt('mvB', mw, mh);
		const moshA = post.rt('moshA', w, h);
		const moshB = post.rt('moshB', w, h);
		post.generateMips(enc, scene);
		post.run(
			enc,
			'mv',
			mvB.createView(),
			[mw, mh],
			{
				uRes: size,
				uBlock: block,
				uRange: range,
				uGain: m.gain,
				uInertia: hist ? m.inertia : 0,
				uSceneMix: m.sceneMix,
				uHasPrev: hist ? 1 : 0,
				uDrift: [Math.cos(m.angle) * m.drift * 6 * k, Math.sin(m.angle) * m.drift * 6 * k],
				uFlow: m.flow * 4 * k,
				uTime: m.time,
			},
			{ uCur: scene.createView(), uPrev: sceneB.createView(), uPrevMV: mvA.createView() }
		);
		post.rts.mvA = mvB;
		post.rts.mvB = mvA;
		post.run(
			enc,
			'mosh',
			moshB.createView(),
			size,
			{
				uRes: size,
				uMVSize: [mw, mh],
				uBlock: block,
				uRange: range,
				uSmooth: m.smooth,
				uHold: m.hold,
				uResid: m.detail,
				uChroma: m.chroma,
				uQuant: m.quant,
				uStyle: m.style,
				uStale: m.stale,
				uJit: m.jit,
				uTime: m.time,
				uHasHist: hist ? 1 : 0,
				uLeak: m.leak,
				uCoh: m.coh,
				uVoid: m.void,
				uTrail: m.trail,
			},
			{ uCur: scene.createView(), uPrevSrc: sceneB.createView(), uMoshPrev: moshA.createView(), uMV: mvB.createView() }
		);
		post.rts.moshA = moshB;
		post.rts.moshB = moshA;
		post.rts.scene = sceneB;
		post.rts.sceneB = scene;
		this.moshHist = true;
		return moshB.createView();
	}

	liquidStep(enc, source, values, size) {
		const [w, h] = size;
		const key = w + 'x' + h;
		if (this.liquidKey !== key) {
			this.liquidKey = key;
			this.liquidHist = false;
		}
		const prev = this.rt('liquidA', w, h);
		const next = this.rt('liquidB', w, h);
		this.run(enc, 'liquid', next.createView(), size, { ...values, uRes: size, uHasPrev: this.liquidHist ? 1 : 0 }, { uScene: source, uPrev: prev.createView() });
		this.rts.liquidA = next;
		this.rts.liquidB = prev;
		this.liquidHist = true;
		return next.createView();
	}

	liquidOff() {
		this.liquidHist = false;
	}

	rasterStep(enc, source, values, size) {
		const grid = [Math.max(1, Math.ceil(size[0] / values.uCell[0])), Math.max(1, Math.ceil(size[1] / values.uCell[1]))];
		const cells = this.rt('cells', grid[0], grid[1]);
		this.run(enc, 'cells', cells.createView(), grid, { uRes: size, uCell: values.uCell }, { uCur: source });
		const styled = this.rt('raster', size[0], size[1]);
		this.run(enc, 'raster', styled.createView(), size, { ...values, uRes: size, uGrid: grid }, { uCur: source, uCells: cells.createView() });
		return styled.createView();
	}

	moshOff() {
		if (!this.moshHist && !this.rts.sceneB) return;
		this.moshHist = false;
		for (const k of ['sceneB', 'mvA', 'mvB', 'moshA', 'moshB']) {
			this.rts[k]?.destroy();
			delete this.rts[k];
		}
	}

	dispose() {
		for (const t of Object.values(this.rts)) t.destroy();
		for (const b of Object.values(this.ubufs)) b.destroy();
		this.rts = {};
	}
}
