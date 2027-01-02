import * as THREE from 'three';
import { clamp, screenRect } from '../../core/util.js';
import { ExperimentField, FIELD_STEP } from './experiment-field.js';
import { CHEMISTRY } from './chemistry-field.js';

const ANCHORS = 12;
const TAU = Math.PI * 2;

function copyAnchors({ aVis, aHide }, position) {
	const candidates = [];
	const count = Math.min(192, position.count);
	const stride = position.count / Math.max(1, count);
	for (let i = 0; i < count; i++) {
		const start = Math.floor((i + 0.5) * stride);
		let point = start;
		for (let j = 0; j < 48 && (aVis.getY(point) < 0.01 || aHide.getX(point) > 0.5); j++) point = (point + 1) % position.count;
		if (aVis.getY(point) >= 0.01 && aHide.getX(point) <= 0.5) candidates.push({ point, distance: Infinity });
	}
	const pos = position.array;
	const result = [];
	let next = candidates[0];
	for (let i = 0; i < ANCHORS; i++) {
		const point = next?.point ?? result[0] ?? 0;
		result.push(point);
		const p = point * 3;
		next = null;
		for (const candidate of candidates) {
			const q = candidate.point * 3;
			const dx = pos[p] - pos[q], dy = pos[p + 1] - pos[q + 1], dz = pos[p + 2] - pos[q + 2];
			candidate.distance = Math.min(candidate.distance, dx * dx + dy * dy + dz * dz);
			if (!next || candidate.distance > next.distance) next = candidate;
		}
	}
	return result;
}

export class ExperimentsPart {
	resetAutophagy() { this._experimentField?.resetFeedback(); }
	resetReactionSkin() { this._experimentField?.resetReaction(); }
	resetCausalWounds() { this._experimentField?.resetWounds(); }

	_experimentPointer(event, type) {
		const rect = screenRect(this.app.viewport.canvas);
		if (rect.width <= 0 || rect.height <= 0) return;
		this._experimentPicks ||= {};
		this._experimentPicks[type] = new THREE.Vector2((event.clientX - rect.left) * 2 / rect.width - 1, 1 - (event.clientY - rect.top) * 2 / rect.height);
	}

	_experimentRendered() {
		const cfg = this.state.layers.autophagy;
		if (this.frozen || !this.active || !cfg.on || cfg.amount <= 0 || !this._experimentField || !this.points) return;
		if (!(this._experimentGains?.autophagy > 0.001)) return;
		this._experimentField.capture(this.app.viewport, this.points, this.backend?.kind === 'webgpu' ? this.backend.canvas : null);
	}

	_experimentShapesTick(geometry, key) {
		const { position } = this._shownSide();
		let shapes = this._experimentShapes;
		if (shapes?.geo !== geometry || shapes.key !== key) {
			this._clearExperimentShapes();
			const tex = new THREE.DataTexture(new Float32Array(ANCHORS * 4), ANCHORS, 1, THREE.RGBAFormat, THREE.FloatType);
			shapes = this._experimentShapes = { geo: geometry, key, tex, anchors: copyAnchors(geometry.attributes, position), anchorVersion: -1 };
			this.shared.uExperimentShapes.value = tex;
		}
		if (shapes.anchorVersion >= 0 && this.morphing && this.morph < 0.5) return;
		if (shapes.anchorVersion === position.version && shapes.source === position) return;
		shapes.anchorVersion = position.version;
		shapes.source = position;
		for (let i = 0; i < ANCHORS; i++) {
			const j = shapes.anchors[i] * 3;
			shapes.tex.image.data.set(position.array.subarray(j, j + 3), i * 4);
		}
		shapes.tex.needsUpdate = true;
	}

	_clearExperimentShapes() {
		if (!this._experimentShapes) return;
		this._experimentShapes.tex.dispose();
		this._experimentShapes = null;
		if (this.shared) this.shared.uExperimentShapes.value = null;
	}

	_disposeExperiments() {
		this._experimentField?.dispose();
		this._experimentField = null;
		this._experimentPicks = {};
		if (this.shared) this.shared.uExperimentField.value = null;
		this._clearExperimentShapes();
	}

	_experimentTick(dt, layers) {
		const g = this.geometry, u = this.shared;
		const { autophagy: auto, reactionSkin: skin, causalWounds: scar, recursiveAnatomy: recursive, brush } = layers;
		const motion = this._experimentMotion ||= { beat: this._tb };
		const beat = !!(this.soundActive && this._tb !== motion.beat);
		motion.beat = this._tb;
		const gain = (layer) => clamp(this._eff(layer), 0, 2);
		const gains = this._experimentGains ||= {};
		const scars = brush.on && brush.tool === 'scars';
		gains.autophagy = gain(auto);
		gains.reactionSkin = gain(skin);
		gains.causalWounds = scars ? gain(brush) : 0;
		if (recursive.on || auto.on || scars || skin.on) this.points.updateMatrixWorld(true);
		const zoom = clamp((recursive.revealAt + 2.5 - this.app.nav.distance) / 5, 0, 1);
		const reveal = zoom * zoom * (3 - 2 * zoom);
		u.uExperimentView.value.set(Math.min(1, gains.reactionSkin), auto.erosion * Math.min(1, gains.autophagy), reveal, g.attributes.position.count);
		u.uRecursion.value.set(gain(recursive), recursive.levels, recursive.scale, recursive.density);
		u.uRecursionStyle.value.set(recursive.copies, recursive.spread, recursive.rotation * TAU / 360, { surface: 0, ring: 1, spiral: 2 }[recursive.layout] ?? 0);
		u.uRecursionLook.value.set(recursive.detail, recursive.ink, 0, 0);
		if (recursive.on) this._experimentShapesTick(g, this._shape.id);
		else this._clearExperimentShapes();
		const enabled = scars || (auto.on && auto.amount > 0) || (skin.on && skin.amount > 0);
		u.uExperimentSim.value.set(enabled ? 1 : 0, skin.ink, scar.ink, auto.ink * Math.min(1, gains.autophagy));
		u.uExperimentTint.value.set(auto.hue, 0, skin.hue, skin.dye === 'model' ? 1 : 0);
		const look = CHEMISTRY[skin.style] || CHEMISTRY.spots;
		u.uChemistry.value.set((look.lift * skin.growth * skin.scale) / look.freq, look.shape, look.freq / skin.scale, look.glow * skin.rim);
		u.uChemistryB.value.set(skin.soft, skin.warp, skin.cover, skin.dots);
		if (!enabled) {
			const field = this._experimentField;
			if (field && ((!auto.on && !skin.on) || field.geometry !== g)) {
				field.dispose();
				this._experimentField = null;
				u.uExperimentField.value = null;
			} else if (field) {
				if (!auto.on && field.autoOn) {
					field.resetFeedback();
					field.autoOn = false;
				}
				if (!skin.on && field.chem) field.resetReaction();
			}
			this._experimentPicks = {};
			return;
		}
		let field = this._experimentField;
		const faces = this.state.source === 'media' && !this.morphing;
		const shape = this._shape.id + (faces ? ':faces' : '');
		const leaving = this.morphing && this.morph < 0.5;
		if (field?.geometry !== g || (field.shape !== shape && !leaving)) {
			field?.dispose();
			this._experimentField = field = new ExperimentField(g, this._shownSide().position.array, faces);
			field.shape = shape;
			u.uExperimentField.value = field.texture;
		}
		field.next += dt;
		field.beat ||= beat;
		const elapsed = Math.floor(field.next / FIELD_STEP) * FIELD_STEP;
		field.next -= elapsed;
		u.uExperimentTint.value.y = field.next / FIELD_STEP;
		const refresh = field.refresh || field.autoOn !== auto.on || field.woundOn !== scars ||
			(skin.on ? field.chem?.style !== skin.style || field.colonySize !== skin.colony : !!field.chem) ||
			(field.autoGain !== gains.autophagy && (!dt || auto.amount === 0 || !field.autoGain));
		if (!elapsed && !refresh && !this._experimentPicks?.wound && !this._experimentPicks?.seed) return;
		const wounds = Object.assign(this._scarSettings ||= {}, scar, { on: scars, radius: brush.radius, depth: brush.scarDepth, memory: brush.scarMemory });
		field.step(auto, skin, wounds, this.morph, this.app.viewport, this.points, this._experimentPicks || {}, gains, field.beat, elapsed);
		field.beat = false;
		this._experimentPicks = {};
	}
}
