import * as THREE from 'three';
import { DepthSorter } from '../../points/depth-sorter.js';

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
		if (!this._splatSorter) this._splatSorter = new DepthSorter((out) => this._onSplatSorted(out), Uint32Array);
		this._splatSorter.load(c.positions);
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

	_onSplatSorted(out) {
		const ix = this.geometry?.index;
		if (!ix || ix.count !== out.length) return;
		this._splatSorter.recycle(ix.array);
		ix.array = out;
		ix.needsUpdate = true;
	}

	_splatFrame(add) {
		const sh = this.shared;
		const r = this.app.viewport.renderer;
		r.getDrawingBufferSize(_px);
		sh.uPx.value.copy(_px);
		const u = sh.uSplat.value;
		if (u.x < 0.5) return false;
		u.y = Math.sqrt(Math.max(0.05, this.app.settings.point.size) / 3);
		u.z = this._splatMaxPx();
		if (!add && this.points && this._splatSorter) {
			const cam = this.app.viewport.camera;
			this.points.updateWorldMatrix(true, false);
			const e = _mv.multiplyMatrices(cam.matrixWorldInverse, this.points.matrixWorld).elements;
			this._splatSorter.want([e[2], e[6], e[10], e[14]]);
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
