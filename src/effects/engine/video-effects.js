import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { FrameFlow, MotionMap } from './video-motion.js';

const W = 2048;
const WALL_ORDER = { wave: 0, center: 1, random: 2 };
const SCULPT_DIR = { back: 0, front: 1, side: 2 };

export class VideoEffectsPart {
	_onVideo() {
		const pm = this.pm;
		return this.state.source === 'media' && pm.ready && (pm.kind === 'video' || pm.isRec) && this.geometry?.attributes.position.count === pm.count;
	}

	_videoMotion(rgb, layer) {
		const { cols, rows } = this.pm;
		let map = this._motion;
		if (!map || map.cols !== cols || map.rows !== rows) map = this._motion = new MotionMap(cols, rows);
		if (rgb) map.feed(rgb, layer);
		return map;
	}

	_pointTex(n, tall) {
		const blocks = tall ? 2 : 1;
		let P = this._ptTex;
		if (!P || P.n !== n || P.blocks !== blocks) {
			P?.tex.dispose();
			const height = Math.ceil(n / W);
			const data = new Float32Array(W * height * blocks * 4);
			if (tall) data.fill(-1e6, W * height * 4);
			const tex = new THREE.DataTexture(data, W, height * blocks, THREE.RGBAFormat, THREE.FloatType);
			tex.minFilter = tex.magFilter = THREE.NearestFilter;
			tex.generateMipmaps = false;
			P = this._ptTex = { n, blocks, height, tex, data };
			if (this._sort) this._sort.sig = '';
		}
		this.shared.uSortTex.value = P.tex;
		this.shared.uSculptG.value.set(this.pm.cols, this.pm.rows, n, P.height);
		return P;
	}

	_videoClear() {
		this._slit?.tex.dispose();
		this._ptTex?.tex.dispose();
		this._slit = this._ptTex = this._sort = this._motion = this._flow = this._sculpt = null;
	}

	_streamTick(rgb, dt, u) {
		const S = this.state.layers.stream;
		const amount = S.on && this._onVideo() ? clamp(this._eff(S), 0, 1.5) : 0;
		u.uStream.value.x = amount;
		if (amount <= 0.001) {
			this._flow = null;
			return;
		}
		const { cols, rows, aspect } = this.pm;
		let F = this._flow;
		if (!F || F.cols !== cols || F.rows !== rows) F = this._flow = new FrameFlow(cols, rows);
		if (rgb) F.feed(rgb);
		const width = aspect >= 1 ? 2.2 : 2.2 * aspect;
		F.step(Math.min(dt, 0.05), { mode: S.mode, force: S.force * 2.2, hold: S.hold, width, height: width / aspect });
		const P = this._pointTex(cols * rows, this._sculpting());
		const { offset } = F;
		for (let i = 0, k = 2, n = cols * rows * 2; i < n; i += 2, k += 4) {
			P.data[k] = offset[i];
			P.data[k + 1] = offset[i + 1];
		}
		P.tex.needsUpdate = true;
		u.uStream.value.set(amount, S.lift, S.tint, S.glow);
	}

	_sculpting() {
		const S = this.state.layers.sculpt;
		return S.on && this._onVideo() && this._eff(S) > 0.001;
	}

	_sculptTick(rgb, dt, u) {
		const S = this.state.layers.sculpt;
		if (!this._sculpting()) {
			u.uSculpt.value.x = 0;
			this._sculpt = null;
			return;
		}
		const { cols, rows, aspect } = this.pm;
		const n = cols * rows;
		const P = this._pointTex(n, true);
		const span = Math.max(2, Math.min(Math.round(S.frames), this._slit?.M ?? 2) - 1);
		let T = this._sculpt;
		if (!T || T.data !== P.data) {
			T = this._sculpt = { data: P.data, serial: 0, cursor: 0, since: 0, gap: 1 / 30, seed: 1, order: shuffled(n) };
		}
		if (this._histJump) P.data.fill(-1e6, W * P.height * 4);
		T.since += dt;
		if (rgb) {
			T.gap += (clamp(T.since, 0.01, 0.1) - T.gap) * 0.2;
			T.since = 0;
			T.serial++;
			const batch = Math.ceil((n * S.share) / span);
			const pool = Math.min(n, batch * span);
			const { body, bodyCount } = this._motion;
			for (let i = 0; i < batch; i++) {
				T.cursor = (T.cursor + 1) % pool;
				const at = (W * P.height + T.order[T.cursor]) * 4;
				T.seed = Math.imul(T.seed, 1664525) + 1013904223 | 0;
				P.data[at] = bodyCount ? body[(T.seed >>> 0) % bodyCount] : 0;
				P.data[at + 1] = bodyCount ? T.serial : -1e6;
			}
			P.tex.needsUpdate = true;
		}
		const width = aspect >= 1 ? 2.2 : 2.2 * aspect;
		u.uSculpt.value.set(Math.min(this._eff(S), 1.5), T.serial, clamp(T.since / T.gap, 0, 1), span);
		u.uSculptP.value.set(S.depth, SCULPT_DIR[S.dir] ?? 0, S.fade, S.tint);
		u.uSculptQ.value.set(S.size, S.dim, width, width / aspect);
	}

	_wallTick(u, phase) {
		const V = this.state.layers.wall;
		const pm = this.pm;
		const ok = V.on && this.state.source === 'media' && pm.ready && this.geometry?.attributes.position.count === pm.count;
		const amount = ok ? clamp(this._eff(V), 0, 1.5) : 0;
		u.uWall.value.x = amount;
		if (amount <= 0.001) return;
		const width = pm.aspect >= 1 ? 2.2 : 2.2 * pm.aspect;
		u.uWall.value.set(amount, Math.round(V.tiles), V.mode === 'copies' ? 1 : 0, V.delay);
		u.uWallP.value.set(V.gap, V.tilt, V.lift, phase);
		u.uWallQ.value.set(WALL_ORDER[V.order] ?? 0, V.kick, width, width / pm.aspect);
	}
}

function shuffled(n) {
	const order = Int32Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const keep = order[i];
		order[i] = order[j];
		order[j] = keep;
	}
	return order;
}
