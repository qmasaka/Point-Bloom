import * as THREE from 'three';
import { clamp } from '../../core/util.js';

export class SlitPart {
	_slitTick(rgbNew, u, sweep, rotation) {
		const { slitscan: S, tsplit: T, mrelief: R, sculpt: C, wall: V } = this.state.layers;
		const pm = this.pm;
		const ok = this._onVideo();
		const still = !ok && this.state.source === 'media' && pm.ready && pm.kind === 'image' && this.geometry?.attributes.position.count === pm.count;
		const es = ok && S.on ? clamp(this._eff(S), 0, 1.5) : 0;
		const et = (ok || still) && T.on ? clamp(this._eff(T), 0, 1.5) : 0;
		const er = ok && R.on ? clamp(this._eff(R), 0, 1.5) : 0;
		u.uTsplit.value.x = et;
		u.uMrel.value.x = er;
		if (es <= 0.001) u.uSlit.value.x = 0;
		const sculpting = this._sculpting();
		const walled = (ok || still) && V.on && this._eff(V) > 0.001;
		this._histJump = false;
		if (es <= 0.001 && et <= 0.001 && er <= 0.001 && !sculpting && !walled) {
			this._motion = null;
			return;
		}
		const need = still ? 4 : Math.max(es > 0.001 ? S.frames || 48 : 0, et > 0.001 ? Math.ceil(T.spread * 3) + 4 : 0, er > 0.001 ? 4 : 0, sculpting ? C.frames : 0, walled ? Math.min(120, V.delay * (V.order === 'random' ? 8 : V.tiles * 2) + 4) : 0);
		const clock = pm.time ?? 0;
		const last = this._histClock;
		const looped = pm.loop && last > pm.duration - 1 && clock < 1;
		if (this._slit && last !== undefined && !looped && (clock < last - 0.05 || clock - last > 0.6)) {
			this._slit.filled = false;
			this._histJump = true;
			if (this._motion) this._motion.fresh = true;
		}
		this._histClock = clock;
		const shown = rgbNew && pm.shown(rgbNew);
		if (er > 0.001 || sculpting) this._videoMotion(shown || (this._motion ? null : pm.shown()), er > 0.001 ? R : undefined);
		else this._motion = null;
		const H = this._ringTick(shown, need);
		if (u.uSlitTex.value !== H.tex) u.uSlitTex.value = H.tex;
		u.uHist.value.set(H.cols, H.rows, H.head, H.M);
		if (es > 0.001) {
			u.uSlit.value.set(es, S.length ?? 0.8, H.head, { rows: 0, cols: 1, radial: 2, depth: 3, noise: 4 }[S.mode] ?? 0);
			u.uSlitP.value.set(S.dir === 'back' ? -1 : 1, sweep, S.push || 0, Math.round(S.bands || 0));
			u.uSlitG.value.set(H.cols, H.rows, H.cols * H.rows, H.M);
		}
		if (et > 0.001) {
			const angle = rotation * Math.PI / 180;
			u.uTsplit.value.set(et, still ? 1 : { time: 0, space: 1, both: 2 }[T.mode] ?? 0, T.spread * et, T.soft ?? 0.15);
			u.uTsplit2.value.set(T.shift * et, angle, T.sat, T.gain);
		}
		if (er > 0.001) {
			u.uMrel.value.set(er, { push: 0, scatter: 1, lift: 2 }[R.mode] ?? 0, R.height, 0);
			u.uMrel2.value.set(0, R.dim, R.size, R.tint);
		}
	}

	_ringTick(rgbNew, need) {
		const pm = this.pm;
		const cols = pm.cols, rows = pm.rows;
		const per = cols * rows * 4;
		const M = Math.max(4, Math.min(Math.round(need), Math.floor(64e6 / per)));
		let H = this._slit;
		if (!H || H.cols !== cols || H.rows !== rows || H.M !== M) {
			H?.tex.dispose();
			const data = new Uint8Array(per * M);
			const tex = new THREE.DataArrayTexture(data, cols, rows, M);
			tex.format = THREE.RGBAFormat;
			tex.type = THREE.UnsignedByteType;
			tex.colorSpace = THREE.SRGBColorSpace;
			tex.minFilter = tex.magFilter = THREE.NearestFilter;
			tex.generateMipmaps = false;
			tex.unpackAlignment = 1;
			H = this._slit = { cols, rows, M, data, tex, head: 0, filled: false };
		}
		const rgb = rgbNew || (!H.filled ? pm.shown() : null);
		if (rgb) {
			const write = (layer) => {
				const d = H.data;
				const motion = this._motion?.n === cols * rows ? this._motion.alpha : null;
				let o = layer * per;
				for (let i = 0, cell = 0; i < rgb.length; i += 3, cell++) {
					d[o] = rgb[i];
					d[o + 1] = rgb[i + 1];
					d[o + 2] = rgb[i + 2];
					d[o + 3] = motion ? motion[cell] : 0;
					o += 4;
				}
			};
			if (!H.filled) {
				for (let l = 0; l < M; l++) write(l);
				H.filled = true;
				H.tex.clearLayerUpdates?.();
			} else {
				H.head = (H.head + 1) % M;
				write(H.head);
				H.tex.addLayerUpdate?.(H.head);
			}
			H.tex.needsUpdate = true;
		}
		return H;
	}
}
