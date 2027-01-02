import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { SLIME_STYLES, SlimeMold } from './slime-mold.js';

const TAU = Math.PI * 2;
const ARC_LIMIT = 12;
const SPOTS = 360;
const FLOWS = { lorenz: 0, aizawa: 1, thomas: 2, halvorsen: 3, rossler: 4 };
const PEELS = { unwind: 0, spring: 1, tornado: 2 };
const SCANS = { rows: 0, columns: 1, rings: 2, mesh: 3 };
const SIGNALS = { light: 0, sound: 1, hills: 2 };
const RASTERS = { text: 0, print: 1, dither: 2, engrave: 3, led: 4 };
const GLYPH_SETS = { ramp: 0, binary: 1, matrix: 2, contour: 3 };
const LIQUIDS = { smoke: 0, ink: 1, crystal: 2, funnel: 3 };
const POINT_LAYERS = ['attractor', 'ferro', 'slime', 'octree', 'peel', 'rutt', 'arcs'];

const _aim = new THREE.Vector3();
const _spot = new THREE.Vector3();
const _drift = new THREE.Vector3();

export class GenerativePart {
	resetSlime() {
		this._slime?.reset();
	}

	resetLiquid() {
		if (this.backend?.post) this.backend.post.liquidHist = false;
	}

	_disposeGenerative() {
		this._slime?.dispose();
		this._slime = null;
		this._surfaceSpots = null;
		if (this._generative) this._generative.arcs.length = 0;
		if (this.shared) {
			this.shared.uSlime.value.x = 0;
			this.shared.uSlimeTex.value = this._slimeBlank || this.shared.uSlimeTex.value;
		}
	}

	_surfaceSamples() {
		const geometry = this.geometry;
		const shape = this._shape.id;
		if (this._surfaceSpots?.geometry === geometry && this._surfaceSpots.shape === shape) return this._followSurface(this._surfaceSpots);
		const { aVis, aHide } = geometry.attributes;
		const { position, normal } = this._shownSide();
		const points = [];
		for (let tries = 0; tries < SPOTS * 6 && points.length < SPOTS; tries++) {
			const i = Math.floor(Math.random() * position.count);
			if (aVis.getY(i) > 0.01 && aHide.getX(i) <= 0.5) {
				const spot = new THREE.Vector3().fromBufferAttribute(position, i);
				spot.normal = new THREE.Vector3().fromBufferAttribute(normal, i).normalize();
				spot.point = i;
				points.push(spot);
			}
		}
		if (!points.length) points.push(Object.assign(new THREE.Vector3(), { normal: new THREE.Vector3() }));
		this._surfaceSpots = { geometry, shape, points, pose: this._animVer };
		return points;
	}

	_followSurface(spots) {
		if (!this._poseShown || this.morphing || spots.pose === this._animVer) return spots.points;
		spots.pose = this._animVer;
		const { position, normal } = this._shownSide();
		for (const spot of spots.points) {
			if (spot.point === undefined) continue;
			spot.fromBufferAttribute(position, spot.point);
			spot.normal.fromBufferAttribute(normal, spot.point).normalize();
		}
		return spots.points;
	}

	_surfaceToward(direction, center, out) {
		let best = -Infinity;
		for (const p of this._surfaceSamples()) {
			const reach = (p.x - center.x) * direction.x + (p.y - center.y) * direction.y + (p.z - center.z) * direction.z;
			const aside = Math.hypot(p.x - center.x - direction.x * reach, p.y - center.y - direction.y * reach, p.z - center.z - direction.z * reach);
			const score = reach - aside * 1.2;
			if (score > best) {
				best = score;
				out.copy(p);
			}
		}
		return out;
	}

	_generativeTick(dt, L, u) {
		const S = (this._generative ||= { phase: {}, arcs: [], arcClock: 0, open: 0, seenBeat: this._tb, magnets: [new THREE.Vector3(), new THREE.Vector3()], kick: 0, focus: 0 });
		const beat = this.soundActive && this._tb !== S.seenBeat;
		S.seenBeat = this._tb;
		const power = {};
		let any = 0;
		for (const id of POINT_LAYERS) {
			power[id] = clamp(this._eff(L[id]), 0, 1.6);
			any = Math.max(any, power[id]);
		}
		u.uGen.value.set(any > 0.001 ? 1 : 0, 0, 0, 0);
		const run = (id, speed) => (S.phase[id] = (S.phase[id] || 0) + dt * speed);
		u.uGenT.value.set(run('attractor', L.attractor.speed), run('ferro', L.ferro.speed), run('slime', L.slime.pulse), run('octree', L.octree.speed));
		u.uGenU.value.set(0, run('peel', L.peel.speed), run('rutt', L.rutt.beam), run('arcs', L.arcs.speed));
		run('liquid', L.liquid.speed);

		const A = L.attractor;
		u.uAttr.value.set(power.attractor, FLOWS[A.kind] ?? 1, A.length, A.speed);
		u.uAttrP.value.set(1.2 + A.count * 0.42, A.threads, A.drift, A.size);
		u.uAttrQ.value.set(A.hue, A.ink, A.glow, 0);
		this._ferroTick(S, L.ferro, power.ferro, dt, beat, u);
		this._slimeTick(L.slime, power.slime, dt, beat, u);

		const O = L.octree;
		u.uOct.value.set(power.octree, O.depth - 1, O.speed, O.split);
		u.uOctP.value.set(O.gap, O.wire, O.apart, O.ink);
		u.uOctQ.value.set(O.hue, O.glow, 1 - O.dark, O.kick);

		this._peelTick(S, L.peel, power.peel, dt, beat, u);

		const R = L.rutt;
		u.uRutt.value.set(power.rutt, R.lines, R.height, SCANS[R.scan] ?? 0);
		u.uRuttP.value.set(R.tear, R.ink, R.glow, R.beam);
		u.uRuttQ.value.set(SIGNALS[R.signal] ?? 0, R.push === 'up' ? 1 : 0, R.hue, R.contrast);
		this._arcsTick(S, L.arcs, power.arcs, dt, beat, u);
	}

	_ferroTick(S, F, power, dt, beat, u) {
		u.uFerro.value.set(power, F.cell, F.height, F.speed);
		u.uFerroP.value.set(F.chaos, F.sharp, F.gloss, F.magnet === 'all' ? 0 : 1);
		u.uFerroQ.value.set(F.hue, F.ink, F.glow, 0);
		if (beat) S.kick = 1;
		S.kick *= Math.exp(-dt * 5);
		if (power <= 0.001 || F.magnet === 'all' || !this.geometry) return;
		const center = u.uCen.value;
		const time = S.phase.ferro * 0.55;
		const flat = u.uFlat.value > 0.5;
		const chase = 1 - Math.exp(-dt * 7);
		const orbit = 1 - Math.exp(-dt * 2.45);
		const cursor = F.magnet === 'cursor' && this.mouseOn;
		const radius = F.reach * (1 + S.kick * F.kick * 0.6);
		for (let i = 0; i < 2; i++) {
			const a = time * (i ? -0.8 : 1) + i * 2.6;
			if (cursor && i === 0) _spot.copy(this.mouse);
			else {
				_aim.set(Math.cos(a), Math.sin(a * 0.73 + i * 1.7) * 0.75, flat ? 0 : Math.sin(a)).normalize();
				if (flat) _spot.copy(center).addScaledVector(_aim, (u.uYR.value.y - u.uYR.value.x) * 0.3);
				else this._surfaceToward(_aim, center, _spot);
			}
			if (S.magnets[i].lengthSq() === 0) S.magnets[i].copy(_spot);
			else S.magnets[i].lerp(_spot, cursor && i === 0 ? chase : orbit);
		}
		const [first, second] = S.magnets;
		u.uFerroM.value.set(first.x, first.y, first.z, radius);
		u.uFerroN.value.set(second.x, second.y, second.z, F.magnet === 'cursor' && this.mouseOn ? 0 : radius * 0.8);
	}

	_slimeTick(L, power, dt, beat, u) {
		if (power <= 0.001 || !this.geometry) {
			u.uSlime.value.x = 0;
			if (this._slime && !L.on) {
				this._slime.dispose();
				this._slime = null;
				u.uSlimeTex.value = this._slimeBlank;
			}
			return;
		}
		if (this._slime?.geometry !== this.geometry || this._slime.shape !== this._shape.id) {
			if (!this._slime) this._slimeBlank ||= u.uSlimeTex.value;
			this._slime?.dispose();
			this._slime = new SlimeMold(this.geometry, this._shownSide(), u.uFlat.value > 0.5);
			this._slime.shape = this._shape.id;
			this._slime.home = u.uCen.value.clone();
			u.uSlimeTex.value = this._slime.texture;
		}
		const mold = this._slime;
		const drift = this._poseShown ? _drift.subVectors(u.uCen.value, mold.home) : _drift.set(0, 0, 0);
		if (L.food !== 'none' && dt > 0) {
			if (L.food === 'cursor' && this.mouseOn) mold.feed(_spot.subVectors(this.mouse, drift), 0.16, 1.6);
			if (L.food === 'beat' && beat) mold.burst();
		}
		mold.step(dt, SLIME_STYLES[L.style] || SLIME_STYLES.net, 0.35 + L.growth * 0.75, L.wander);
		u.uSlime.value.set(power, L.lift, L.glow, L.swell);
		u.uSlimeP.value.set(1.35 - L.width * 1.45, L.pulse, L.hue, L.dark);
		u.uSlimeQ.value.set(L.ink, 0, 0, 0);
		u.uSlimeG.value.set(mold.origin[0] + drift.x, mold.origin[1] + drift.y, mold.origin[2] + drift.z, mold.scale);
		u.uSlimeD.value.set(mold.dims[0], mold.dims[1], mold.dims[2], mold.texture.image.width);
	}

	_peelTick(S, P, power, dt, beat, u) {
		let want = P.open;
		if (P.motion === 'cycle') {
			const wave = 0.5 - 0.5 * Math.cos((S.phase.peel * 0.45) % TAU);
			want = P.open * clamp(wave * 1.3 - 0.15, 0, 1);
		} else if (P.motion === 'beat') {
			S.peelHit = beat ? 1 : (S.peelHit || 0) * Math.exp(-dt * 1.6);
			want = P.open * (this.soundActive ? S.peelHit : 0.5 - 0.5 * Math.cos(S.phase.peel % TAU));
		}
		if (P.motion === 'hand') S.open = want;
		else S.open += (want - S.open) * (1 - Math.exp(-dt * 6));
		u.uPeel.value.set(power, P.turns, P.gap, PEELS[P.kind] ?? 0);
		u.uPeelP.value.set(S.open, P.roll * 2.4, P.spread, P.speed);
		u.uPeelQ.value.set(P.hue, P.spin * Math.PI, P.ink, P.glow);
	}

	_arcsTick(S, A, power, dt, beat, u) {
		const count = clamp(Math.round(A.count), 1, ARC_LIMIT);
		u.uArc.value.set(power, A.share, A.rough, 0);
		u.uArcP.value.set(A.lift, A.branches, A.halo, A.hue);
		u.uArcQ.value.set(A.speed, A.glow, A.ink, count);
		const live = S.arcs;
		if (power <= 0.001 || !this.geometry) {
			live.length = 0;
			S.arcsLit = false;
			return;
		}
		const spots = this._surfaceSamples();
		const tall = Math.max(0.3, u.uYR.value.y - u.uYR.value.x);
		const pick = () => spots[Math.floor(Math.random() * spots.length)];
		const flat = u.uFlat.value > 0.5;
		const strike = (slot) => {
			const onCursor = A.from === 'cursor' && this.mouseOn;
			const last = live[slot];
			const start = onCursor || A.from === 'core' ? null : last?.end.normal && Math.random() < 0.45 ? last.end : pick();
			const from = start || (onCursor ? this.mouse : u.uCen.value);
			const goal = tall * A.reach * (0.35 + Math.random() * 0.65);
			let end = from;
			let sag = 0;
			let miss = Infinity;
			for (let i = 0; i < 28; i++) {
				const p = pick();
				_aim.subVectors(p, from);
				const span = _aim.length();
				if (span < 0.02) continue;
				_aim.divideScalar(span);
				const dip = flat ? 0 : Math.max(0, start ? -start.normal.dot(_aim) : 0, start ? p.normal.dot(_aim) : 0);
				const score = Math.abs(span - goal) + Math.max(0, dip - 0.25) * tall * 1.6;
				if (score < miss) {
					miss = score;
					end = p;
					sag = dip * span * 0.5;
				}
			}
			const lift = new THREE.Vector3();
			if (end.normal) lift.copy(end.normal);
			if (start) lift.add(start.normal);
			if (flat) lift.set(0, 0, 1);
			const open = Math.min(1, lift.length() * 0.75);
			lift.normalize().multiplyScalar((sag + from.distanceTo(end) * A.lift * 0.6 + 0.02) * open);
			live[slot] = { from: from.clone(), till: end.clone(), start, end, lift, age: 0, span: A.life * (0.6 + Math.random() * 0.8), seed: Math.random(), strokes: 1 + Math.floor(Math.random() * 3) };
		};
		for (let i = 0; i < count; i++) {
			const arc = live[i];
			if (arc) {
				arc.age += dt;
				if (arc.age > arc.span) arc.over = true;
			}
			if (!arc || arc.over) {
				const calm = A.trigger === 'beat' && this.soundActive;
				if (calm ? beat : Math.random() < dt * (A.trigger === 'beat' ? 1.5 : 5) || !S.arcsLit) strike(i);
			}
		}
		S.arcsLit = true;
		live.length = Math.min(live.length, count);
		for (let i = 0; i < ARC_LIMIT; i++) {
			const arc = live[i];
			const head = u.uArcA.value[i];
			if (!arc || arc.over) {
				head.set(0, 0, 0, 0);
				continue;
			}
			const q = Math.min(1, arc.age / arc.span);
			const flash = 0.4 + 0.6 * Math.exp(-((q * arc.strokes) % 1) * 4.5);
			if (A.from === 'cursor' && this.mouseOn) arc.from.lerp(this.mouse, 1 - Math.exp(-dt * 12));
			else if (this._poseShown && arc.start) arc.from.copy(arc.start);
			if (this._poseShown && arc.end.normal) arc.till.copy(arc.end);
			head.set(arc.from.x, arc.from.y, arc.from.z, flash * (1 - q) ** 0.6);
			u.uArcB.value[i].set(arc.till.x, arc.till.y, arc.till.z, arc.seed);
			u.uArcN.value[i].set(arc.lift.x, arc.lift.y, arc.lift.z, Math.min(1, arc.age / 0.08 + 0.08));
		}
	}

	_generativePost() {
		return (this._postReaders ||= { liquid: (height) => this._liquidValues(this.state.layers.liquid, height), raster: (height) => this._rasterValues(this.state.layers.raster, height) });
	}

	_paletteTriple() {
		const { uP0, uP1, uP2 } = this.shared;
		return { uP0: uP0.value.toArray(), uP1: uP1.value.toArray(), uP2: uP2.value.toArray() };
	}

	_liquidValues(L, height) {
		const power = clamp(this._eff(L), 0, 1.5);
		if (power <= 0.001) return null;
		const dt = this._lastDt || 0;
		const frames = dt * 60;
		const life = L.life * Math.min(1, power);
		const heading = (L.angle * TAU) / 360;
		return {
			uMode: LIQUIDS[L.kind] ?? 0,
			uKeep: dt > 0 ? Math.exp(-dt / Math.max(0.05, life)) : 1,
			uFlow: L.flow * 0.0062 * power,
			uDrift: [Math.cos(heading) * L.drift * 0.004, Math.sin(heading) * L.drift * 0.004],
			uScale: 9 / L.scale,
			uZoom: 1 + L.zoom * 0.012 * frames,
			uTwist: L.twist * 0.012 * frames,
			uHue: (L.hue * TAU * dt) / 6,
			uSharp: dt > 0 ? (L.sharp > 0 ? L.sharp * 0.9 : L.sharp * 0.7) * Math.min(1, frames) : 0,
			uTime: this._generative?.phase.liquid ?? 0,
			uGain: 1,
			uShade: dt > 0 ? L.relief : 0,
			uInk: dt > 0 ? L.ink : 0,
			uStep: frames * (height > 0 ? 1 : 0),
			...this._paletteTriple(),
		};
	}

	_rasterValues(L, height) {
		const power = clamp(this._eff(L), 0, 1);
		if (power <= 0.001) return null;
		const unit = Math.max(2, Math.round((L.cell * height) / 1080));
		const narrow = L.kind === 'text' ? Math.max(6, Math.round(unit * 0.75)) : unit;
		const cell = L.kind === 'text' ? [narrow, Math.max(8, unit)] : L.kind === 'led' ? [Math.max(3, unit), Math.max(3, unit)] : [unit, unit];
		return {
			uMode: RASTERS[L.kind] ?? 0,
			uSet: GLYPH_SETS[L.glyphs] ?? 0,
			uCell: cell,
			uMix: power,
			uInk: L.ink,
			uGain: L.gain,
			uEdge: L.edge,
			uPaper: L.sheet === 'paper' ? 1 : 0,
			uTime: this._time,
			uAngle: (L.angle * TAU) / 360,
			uLevels: L.levels,
			uLive: L.live,
			uRelief: L.relief,
			...this._paletteTriple(),
		};
	}
}
