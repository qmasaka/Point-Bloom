import * as THREE from 'three';
import * as G from '../core/geom.js';
import { triangleCount } from '../core/geom.js';
import { Display } from './display.js';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { cloneSplatData, shiftedSplatSource } from '../points/splat-tools.js';

const MIRROR_AXIS = { x: 'z', y: 'x', z: 'y' };

const snapOf = (o) => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() });
const restoreSnap = (o, s) => {
	o.position.copy(s.p);
	o.quaternion.copy(s.q);
	o.scale.copy(s.s);
	o.updateMatrix();
	o.updateMatrixWorld(true);
};
const sameSnap = (a, b) => a.p.equals(b.p) && a.q.equals(b.q) && a.s.equals(b.s);

export class Ops {
	constructor(app) {
		this.app = app;
	}

	get sel() {
		return this.app.model.selected;
	}
	get model() {
		return this.app.model;
	}

	targets() {
		const s = this.sel;
		if (!s) return [];
		return s.isMesh ? [s] : this.model.meshesOf(s);
	}

	nodesOf(obj) {
		const out = [];
		obj.traverse((o) => {
			if (!o.userData.helper) out.push(o);
		});
		return out;
	}

	isRigged(obj) {
		return this.nodesOf(obj).some((o) => o.isSkinnedMesh || o.isBone || o.userData.animPts || (o.userData.clips && o.userData.clips.length));
	}

	isLiveMedia(obj) {
		return this.nodesOf(obj).some((o) => o.userData.media);
	}

	afterChange({ display = true } = {}) {
		this.model.changed({ display });
		this.app.bus.emit('geometry');
	}

	geometryOp(label, fn) {
		const meshes = this.targets();
		if (!meshes.length) {
			this.app.toast('Сначала выберите объект с мешем', 'warn');
			return false;
		}
		const before = new Map();
		const after = new Map();
		for (const m of meshes) {
			before.set(m, m.geometry);
			after.set(m, fn(m.geometry, m));
		}
		const apply = (map) => {
			for (const [m, g] of map) m.geometry = g;
			this.afterChange();
		};
		this.app.history.push({ label, undo: () => apply(before), redo: () => apply(after) }, true);
		this.app.toast(label + ': готово', 'ok');
		return true;
	}

	flipNormals() {
		return this.geometryOp('Нормали развёрнуты', (g) => G.flipNormals(g));
	}
	smooth(angle = 60) {
		return this.geometryOp('Сглаживание по углу ' + angle + '°', (g) => G.smoothNormals(g, angle));
	}
	flat() {
		return this.geometryOp('Плоское затенение', (g) => G.flatNormals(g));
	}
	weld() {
		const meshes = this.targets();
		const before = meshes.reduce((n, m) => n + (m.geometry.attributes.position?.count || 0), 0);
		const ok = this.geometryOp('Вершины объединены', (g) => G.weldExact(g));
		if (ok) {
			const after = meshes.reduce((n, m) => n + (m.geometry.attributes.position?.count || 0), 0);
			this.app.toast(`Вершин было ${before}, стало ${after}`, 'ok');
		}
		return ok;
	}
	mirror(axis) {
		return this.geometryOp('Отражение по ' + axis.toUpperCase(), (g) => G.mirrorGeometry(g, MIRROR_AXIS[axis]));
	}
	flipUV() {
		return this.geometryOp('UV перевёрнуты по V', (g) => G.flipUVV(g));
	}

	async simplify(keepPercent) {
		const all = this.targets();
		if (!all.length) {
			this.app.toast('Сначала выберите объект с мешем', 'warn');
			return false;
		}
		const meshes = all.filter((m) => !Array.isArray(this.app.display.getOriginal(m)) && m.geometry.groups.length <= 1 && triangleCount(m.geometry) > 24);
		const skipped = all.length - meshes.length;
		if (!meshes.length) {
			this.app.toast('Эти меши нельзя упростить: слишком простые или с несколькими материалами в одном меше', 'warn');
			return false;
		}
		const ui = this.app.ui;
		const before = new Map();
		const after = new Map();
		const mod = new SimplifyModifier();
		let trisBefore = 0;
		let trisAfter = 0;
		try {
			for (let i = 0; i < meshes.length; i++) {
				const m = meshes[i];
				ui.busy(`Упрощаю сетку (${i + 1} из ${meshes.length})`, i / meshes.length);
				await new Promise((r) => setTimeout(r, 20));
				const src = m.geometry.index ? m.geometry : G.weldExact(m.geometry);
				const remove = Math.round(src.attributes.position.count * (1 - keepPercent / 100));
				const out = await mod.modify(src, remove);
				before.set(m, m.geometry);
				after.set(m, out);
				trisBefore += triangleCount(m.geometry);
				trisAfter += triangleCount(out);
			}
		} catch (e) {
			console.error(e);
			ui.idle();
			this.app.toast('Не удалось упростить сетку: ' + (e.message || e), 'error');
			return false;
		}
		ui.idle();
		const apply = (map) => {
			for (const [m, g] of map) m.geometry = g;
			this.afterChange();
		};
		this.app.history.push({ label: 'Упрощение сетки', undo: () => apply(before), redo: () => apply(after) }, true);
		const f = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u{202f}');
		this.app.toast(`Граней было ${f(trisBefore)}, стало ${f(trisAfter)}` + (skipped ? `. Пропущено мешей: ${skipped}` : ''), 'ok', 5000);
		return true;
	}

	commitMulti(list, label = 'Трансформация группы') {
		const changed = list.filter((i) => !sameSnap(i.before, i.after));
		if (!changed.length) return;
		this.app.history.push(
			{
				label,
				undo: () => {
					changed.forEach((i) => restoreSnap(i.obj, i.before));
					this.afterChange({ display: false });
				},
				redo: () => {
					changed.forEach((i) => restoreSnap(i.obj, i.after));
					this.afterChange({ display: false });
				},
			},
			false
		);
		this.afterChange({ display: false });
	}

	commitTransform(obj, before, after, label = 'Трансформация', key = null) {
		if (sameSnap(before, after)) return;
		const h = this.app.history;
		const now = performance.now();
		const last = key ? h.mergeTarget((c) => c.key === key) : null;
		if (last) {
			last.state.after = after;
			last.t = now;
			this.afterChange({ display: false });
			h.emit();
			return;
		}
		const state = { before, after };
		h.push(
			{
				label,
				key,
				t: now,
				state,
				undo: () => {
					restoreSnap(obj, state.before);
					this.afterChange({ display: false });
				},
				redo: () => {
					restoreSnap(obj, state.after);
					this.afterChange({ display: false });
				},
			},
			false
		);
		this.afterChange({ display: false });
	}

	setTransform(obj, { position, rotation, scale }, label = 'Трансформация') {
		const before = snapOf(obj);
		if (position) obj.position.set(...position);
		if (rotation) obj.rotation.set(...rotation.map((d) => THREE.MathUtils.degToRad(d)));
		if (scale) obj.scale.set(...scale);
		obj.updateMatrix();
		obj.updateMatrixWorld(true);
		this.commitTransform(obj, before, snapOf(obj), label, 'xf:' + obj.uuid);
	}

	centerOrigin() {
		const s = this.sel;
		if (!s) return this.app.toast('Выберите объект', 'warn');
		const box = this.app.viewport.getBounds(s);
		if (box.isEmpty()) return;
		if (this.isRigged(s)) return this.app.toast('У модели с анимацией ось переносить нельзя: она двигает кости', 'warn');
		if (this.isLiveMedia(s)) return this.app.toast('У фото и видео ось уже в центре', 'info');
		const centerWorld = box.getCenter(new THREE.Vector3());
		const own = s.isMesh || s.isPoints;
		const splat = s.userData.splat;
		const kids = s.children.filter((k) => !k.userData.helper);
		const nodes = [s, ...kids];
		const capture = () => ({ geo: own ? s.geometry : null, src: splat ? splat.src : null, snaps: nodes.map((n) => [n, snapOf(n)]) });
		const restore = (st) => {
			if (st.geo) s.geometry = st.geo;
			if (st.src) splat.src = st.src;
			st.snaps.forEach(([n, sn]) => restoreSnap(n, sn));
			this.afterChange();
		};
		const before = capture();
		const c = new THREE.Vector3();
		if (own) {
			s.geometry.computeBoundingBox();
			s.geometry.boundingBox.getCenter(c);
			const g = s.geometry.clone();
			g.translate(-c.x, -c.y, -c.z);
			s.geometry = g;
			if (splat) splat.src = shiftedSplatSource(splat.src, -c.x, -c.y, -c.z);
		} else c.copy(s.worldToLocal(centerWorld));
		for (const k of kids) k.position.sub(c);
		s.updateMatrix();
		s.position.copy(c.applyMatrix4(s.matrix));
		s.updateMatrix();
		s.updateMatrixWorld(true);
		const after = capture();
		this.app.history.push({ label: 'Ось в центр', undo: () => restore(before), redo: () => restore(after) }, false);
		this.afterChange();
		this.app.toast('Ось перенесена в центр объекта', 'ok');
	}

	toGround() {
		const target = this.sel || null;
		const vp = this.app.viewport;
		const objs = target ? [target] : this.model.root.children.filter((c) => !c.userData.helper);
		if (!objs.length) return;
		const box = target ? vp.getBounds(target) : vp.getBounds(vp.root);
		if (box.isEmpty()) return;
		const dy = -box.min.y;
		if (Math.abs(dy) < 1e-12) return;
		const before = objs.map((o) => [o, snapOf(o)]);
		for (const o of objs) {
			const w = o.getWorldPosition(new THREE.Vector3());
			w.y += dy;
			o.position.copy(o.parent ? o.parent.worldToLocal(w) : w);
			o.updateMatrix();
			o.updateMatrixWorld(true);
		}
		const after = objs.map((o) => [o, snapOf(o)]);
		const apply = (list) => {
			list.forEach(([o, s]) => restoreSnap(o, s));
			this.afterChange({ display: false });
		};
		this.app.history.push({ label: 'На пол', undo: () => apply(before), redo: () => apply(after) }, false);
		this.afterChange({ display: false });
		this.app.toast('Объект поставлен на пол', 'ok');
	}

	applyTransform() {
		const s = this.sel;
		if (!s) return this.app.toast('Выберите объект', 'warn');
		if (this.isRigged(s)) return this.app.toast('У модели с анимацией масштаб запечь нельзя: он двигает кости', 'warn');
		if (this.isLiveMedia(s)) return this.app.toast('У фото и видео масштаб запечь нельзя: точки обновляются с каждым кадром', 'info');
		const nodes = this.nodesOf(s);
		if (nodes.some((o) => o.userData.splat)) return this.app.toast('У сплатов масштаб запечь нельзя: он хранится в самом облаке', 'info');
		const solids = nodes.filter((o) => o.geometry && o.geometry.attributes.position);
		const parentInv = new THREE.Matrix4();
		s.parent.updateWorldMatrix(true, false);
		parentInv.copy(s.parent.matrixWorld).invert();
		s.updateWorldMatrix(true, true);
		const before = { geo: new Map(), snaps: nodes.map((n) => [n, snapOf(n)]) };
		const after = { geo: new Map() };
		for (const m of solids) {
			before.geo.set(m, m.geometry);
			const rel = new THREE.Matrix4().multiplyMatrices(parentInv, m.matrixWorld);
			let g = m.geometry.clone().applyMatrix4(rel);
			if (m.isMesh && rel.determinant() < 0) g = G.flipWinding(g);
			after.geo.set(m, g);
		}
		const identity = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) };
		const run = (geoMap, snaps) => {
			for (const [m, g] of geoMap) m.geometry = g;
			snaps.forEach(([n, sn]) => restoreSnap(n, sn));
			this.afterChange();
		};
		const afterSnaps = nodes.map((n) => [n, identity]);
		this.app.history.push({ label: 'Трансформация применена', undo: () => run(before.geo, before.snaps), redo: () => run(after.geo, afterSnaps) }, true);
		this.app.toast('Трансформация применена к вершинам', 'ok');
	}

	addObject(obj, label = 'Добавить объект', { select = true } = {}) {
		const parent = this.model.root;
		const cmd = {
			label,
			redo: () => {
				this.model.add(obj, parent);
				if (select) this.model.select(obj);
			},
			undo: () => this.model.remove(obj),
		};
		this.app.history.push(cmd, true);
	}

	deleteSelected() {
		const list = this.model.topSelection();
		if (!list.length) return;
		const infos = list.map((o) => ({ o, parent: o.parent, index: o.parent.children.indexOf(o) }));
		const cmd = {
			label: list.length > 1 ? `Удалить объекты (${list.length})` : 'Удалить «' + (list[0].name || 'объект') + '»',
			redo: () => infos.forEach((i) => this.model.remove(i.o)),
			undo: () => {
				[...infos].sort((a, b) => a.index - b.index).forEach((i) => {
					i.parent.children.splice(Math.min(i.index, i.parent.children.length), 0, i.o);
					i.o.parent = i.parent;
					i.o.dispatchEvent({ type: 'added' });
				});
				this.model.changed();
				this.app.nav.applyCamera();
				this.app.viewport.invalidate();
				this.model.select(infos[0].o);
				infos.slice(1).forEach((i) => this.model.select(i.o, { add: true }));
			},
		};
		this.app.history.push(cmd, true);
	}

	duplicateSelected() {
		const sources = this.model.topSelection();
		if (!sources.length) return;
		if (sources.some((o) => this.isLiveMedia(o))) return this.app.toast('Фото и видео дублировать нельзя. Сохраните кадр в сцену на вкладке «Медиа» в «Эффектах»', 'info');
		const display = this.app.display;
		const copies = sources.map((src) => ({ clone: this.cloneObject(src), parent: src.parent }));
		this.app.history.push(
			{
				label: 'Дублировать',
				redo: () => {
					for (const { clone, parent } of copies) {
						parent.add(clone);
						clone.traverse((o) => display.attach(o));
					}
					this.model.changed();
					copies.forEach(({ clone }, i) => this.model.select(clone, { add: i > 0 }));
				},
				undo: () => copies.forEach(({ clone }) => this.model.remove(clone)),
			},
			true
		);
	}

	cloneObject(src) {
		const display = this.app.display;
		const nodes = [];
		src.traverse((o) => nodes.push(o));
		const skinned = nodes.some((o) => o.isSkinnedMesh);
		const kept = nodes.map((o) => o.userData);
		for (const o of nodes) o.userData = {};
		let clone;
		try {
			clone = skinned ? SkeletonUtils.clone(src) : src.clone(true);
		} finally {
			nodes.forEach((o, i) => (o.userData = kept[i]));
		}
		const pair = (a, b) => {
			b.userData = { ...a.userData };
			if (a.userData.helper) return;
			if (a.userData.splat) b.userData.splat = cloneSplatData(a.userData.splat);
			if (a.isPoints) b.geometry = a.geometry.clone();
			if (a.isMesh || a.isPoints) {
				const orig = display.getOriginal(a);
				b.material = orig;
				display.setOriginal(b, orig);
			}
			for (let i = 0; i < a.children.length; i++) pair(a.children[i], b.children[i]);
		};
		pair(src, clone);
		Display.stripHelpers(clone);
		clone.name = (src.name || 'Объект') + ' копия';
		const size = this.app.viewport.getBounds(src).getSize(new THREE.Vector3());
		clone.position.x += (size.x || 1) * 0.12;
		clone.position.z += (size.z || 1) * 0.12;
		return clone;
	}

	rename(obj, name) {
		const old = obj.name;
		if (old === name) return;
		this.app.history.push(
			{
				label: 'Переименовать',
				redo: () => {
					obj.name = name;
					this.app.bus.emit('scene');
				},
				undo: () => {
					obj.name = old;
					this.app.bus.emit('scene');
				},
			},
			true
		);
	}

	showAll() {
		const hidden = this.nodesOf(this.model.root).filter((o) => o !== this.model.root && !o.visible);
		if (!hidden.length) return 0;
		const set = (v) => {
			for (const o of hidden) o.visible = v;
			this.afterChange({ display: false });
		};
		this.app.history.push({ label: 'Показать всё', redo: () => set(true), undo: () => set(false) }, true);
		return hidden.length;
	}

	setVisible(obj, visible) {
		const old = obj.visible;
		if (old === visible) return;
		this.app.history.push(
			{
				label: visible ? 'Показать' : 'Скрыть',
				redo: () => {
					obj.visible = visible;
					this.afterChange({ display: false });
				},
				undo: () => {
					obj.visible = old;
					this.afterChange({ display: false });
				},
			},
			true
		);
	}
}

export { snapOf, restoreSnap };
