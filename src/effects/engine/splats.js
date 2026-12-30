import * as THREE from 'three';
import { DepthSorter } from '../../points/depth-sorter.js';
import { SplatBudget } from '../../points/splat-budget.js';

const TEX_W = 2048;
const _px = new THREE.Vector2();
const _mv = new THREE.Matrix4();

export class SplatPart {
	_applySplat(c) {
		const sh = this.shared;
		const g = this.geometry;
		if (!sh || !g) return;
		const n = g.attributes.aOrigin.count;
		const data = c && c.splat && c.count === n ? c.splat : null;
		const old = sh.uSplatTex.value;
		if (!data) {
			sh.uSplat.value.x = 0;
			if (g.index) g.setIndex(null);
			g.setDrawRange(0, Infinity);
			this._splatSorter?.dispose();
			this._splatSorter = null;
			return;
		}
		const rows = Math.max(1, Math.ceil((n * 2) / TEX_W));
		const buf = new Float32Array(TEX_W * rows * 4);
		buf.set(data.subarray(0, n * 8));
		const tex = new THREE.DataTexture(buf, TEX_W, rows, THREE.RGBAFormat, THREE.FloatType);
		tex.minFilter = tex.magFilter = THREE.NearestFilter;
		tex.generateMipmaps = false;
		tex.needsUpdate = true;
		tex.userData.splat = true;
		sh.uSplatTex.value = tex;
		if (old && old !== tex && old.userData.splat) old.dispose();
		sh.uSplat.value.set(1, 1, this._splatMaxPx(), n);
		const order = new Uint32Array(n);
		for (let i = 0; i < n; i++) order[i] = i;
		const ix = new THREE.BufferAttribute(order, 1);
		ix.setUsage(THREE.DynamicDrawUsage);
		g.setIndex(ix);
		this._splatApplied = 1;
		this._splatAdd = false;
		this._splatBudget?.reset();
		{
			const stepM = Math.max(1, Math.floor(n / 20000));
			const sizes = [];
			for (let i = 0; i < n; i += stepM) sizes.push(Math.sqrt(Math.max(0, (data[i * 8] + data[i * 8 + 3] + data[i * 8 + 5]) / 3)));
			sizes.sort((a, b) => a - b);
			this._splatMed = sizes[Math.floor(sizes.length / 2)] || 1e-3;
		}
		if (!this._splatSorter) this._splatSorter = new DepthSorter((out, limit) => this._onSplatSorted(out, limit), Uint32Array);
		this._splatSorter.load(c.positions);
	}

	_splatCfg() {
		const o = this.app.viewport.root;
		let lod = true;
		let eq = 0;
		let soft = 0.5;
		o.traverse((c) => {
			const S = c.userData.splat;
			if (!S) return;
			if (S.cfg.lod === false) lod = false;
			eq = S.cfg.eq ?? 0;
			soft = S.cfg.soft ?? 0.5;
		});
		this._lodOn = lod;
		this._splatEq = eq;
		this._splatK = Math.pow(2, 1 - 2 * soft);
	}

	_splatMaxPx() {
		if (this._splatMax) return this._splatMax;
		let max = 256;
		try {
			const gl = this.app.viewport.renderer.getContext();
			const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
			if (range && range[1] > 1) max = Math.min(512, range[1]);
		} catch (e) {
			max = 256;
		}
		return (this._splatMax = max);
	}

	_onSplatSorted(out, limit) {
		const g = this.geometry;
		const ix = g?.index;
		if (!ix || ix.count !== out.length) return;
		if (this.state.look.blend === 'add') {
			this._splatSorter.recycle(out);
			this._splatSorter.lastRow = null;
			return;
		}
		this._splatSorter.recycle(ix.array);
		ix.array = out;
		ix.needsUpdate = true;
		const used = limit || out.length;
		g.setDrawRange(0, used);
		this._splatApplied = used / out.length;
	}

	_splatFrame(add) {
		const sh = this.shared;
		const r = this.app.viewport.renderer;
		r.getDrawingBufferSize(_px);
		sh.uPx.value.copy(_px);
		const u = sh.uSplat.value;
		if (u.x < 0.5) return false;
		const g = this.geometry;
		const n = u.w;
		let fraction = 1;
		this._lodTick = (this._lodTick || 0) + 1;
		if (this._lodTick % 30 === 1) this._splatCfg();
		if (n > 150000 && this._lodOn && !this.frozen) fraction = (this._splatBudget ||= new SplatBudget()).tick(performance.now(), true);
		else this._splatBudget?.reset();
		if (add !== this._splatAdd) {
			this._splatAdd = add;
			if (this._splatSorter) this._splatSorter.lastRow = null;
			if (add && g.index) {
				const ix = g.index;
				for (let i = 0; i < ix.count; i++) ix.array[i] = i;
				ix.needsUpdate = true;
			}
		}
		if (add) {
			const used = Math.max(1, Math.round(n * fraction));
			g.setDrawRange(0, used);
			this._splatApplied = used / n;
		}
		u.y = Math.sqrt(Math.max(0.05, this.app.settings.point.size) / 3 / Math.max(0.2, this._splatApplied ?? 1));
		u.z = this._splatMaxPx();
		if (!add && this.points && this._splatSorter) {
			const cam = this.app.viewport.camera;
			this.points.updateWorldMatrix(true, false);
			const e = _mv.multiplyMatrices(cam.matrixWorldInverse, this.points.matrixWorld).elements;
			this._splatSorter.want([e[2], e[6], e[10], e[14]], Math.round(n * fraction));
		}
		return true;
	}

	_disposeSplat() {
		this._splatSorter?.dispose();
		this._splatSorter = null;
		const t = this.shared?.uSplatTex.value;
		if (t && t.userData.splat) t.dispose();
	}
}
