import * as THREE from 'three';
import { h, fmt, formatInt, deg } from '../../core/util.js';
import { icon } from '../icons.js';
import { section, field, numberField, fxSlider as slider, button, iconButton, empty } from '../ui-kit.js';
import { triangleCount } from '../../core/geom.js';
import { createSplatControls } from '../splat-controls.js';

const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n));

export function createScenePanel(app, root) {
	const model = app.model;
	const ops = app.ops;
	const expanded = new WeakMap();

	const tree = h('div', { class: 'tree', role: 'tree', 'aria-label': 'Объекты сцены' });
	const treeCount = h('div', { class: 'field-hint' });
	const addBtn = iconButton({ icon: 'plus', title: 'Добавить модель в сцену', onClick: () => app.ui.openFiles('add') });
	const showAll = iconButton({
		icon: 'eye',
		title: 'Показать все скрытые объекты',
		onClick: () => {
			const n = ops.showAll();
			app.toast(n ? `Показано объектов: ${n}` : 'Скрытых объектов нет', 'info');
		},
	});
	const clearBtn = iconButton({
		icon: 'broom',
		title: 'Очистить сцену',
		onClick: async () => {
			if (!model.renderables().length) return;
			const ok = await app.ui.choose({
				title: 'Очистить сцену?',
				text: 'Все объекты и история изменений будут удалены. Отменить это действие нельзя.',
				buttons: [
					{ label: 'Отмена', value: null },
					{ label: 'Очистить', value: true, variant: 'primary', icon: 'broom' },
				],
			});
			if (ok) {
				model.clear();
				app.toast('Сцена очищена', 'info', 1800);
			}
		},
	});
	const secObjects = section('Объекты', { actions: [clearBtn, showAll, addBtn], key: 'objects' }, tree, treeCount);

	function renderTree() {
		tree.textContent = '';
		const top = model.root.children.filter((c) => !c.userData.helper);
		if (!top.length) {
			tree.append(empty('Сцена пуста', 'Откройте модель, чтобы увидеть её части'));
			treeCount.textContent = '';
			return;
		}
		const walk = (obj, depth) => {
			const kids = obj.children.filter((c) => !c.userData.helper && (c.isMesh || c.isPoints || c.isGroup || c.type === 'Object3D' || c.children.length));
			const isMesh = obj.isMesh || obj.isPoints;
			const hasKids = kids.length > 0 && !(isMesh && !kids.some((k) => k.isMesh || k.isPoints));
			let open = expanded.get(obj);
			if (open === undefined) open = depth < 1 && kids.length <= 40;
			const selected = model.selection.includes(obj);
			const toggle = h('button', { type: 'button', class: 'tree-toggle', 'aria-expanded': String(open), tabindex: '-1', 'aria-label': open ? 'Свернуть' : 'Развернуть', style: { visibility: hasKids ? 'visible' : 'hidden', marginLeft: depth * 14 + 'px' }, html: icon('caret-right', 13) });
			toggle.addEventListener('click', (e) => {
				e.stopPropagation();
				expanded.set(obj, !open);
				renderTree();
			});
			const iconName = obj.isPoints ? 'dots-nine' : obj.isMesh ? 'cube' : 'stack';
			const nameEl = h('span', { class: 'tree-name' }, obj.name || (obj.isMesh ? 'Меш' : obj.isPoints ? 'Точки' : 'Группа'));
			const meta = obj.isMesh ? h('span', { class: 'tree-meta' }, compact(triangleCount(obj.geometry))) : obj.isPoints ? h('span', { class: 'tree-meta' }, compact(obj.geometry.attributes.position.count)) : null;
			const eye = iconButton({
				icon: obj.visible ? 'eye' : 'eye-slash',
				title: obj.visible ? 'Скрыть' : 'Показать',
				size: 16,
				onClick: (e) => {
					e.stopPropagation();
					ops.setVisible(obj, !obj.visible);
				},
			});
			const del = iconButton({
				icon: 'trash',
				title: 'Удалить из сцены',
				size: 15,
				cls: 'tree-del',
				onClick: (e) => {
					e.stopPropagation();
					model.select(obj);
					ops.deleteSelected();
				},
			});
			const row = h(
				'div',
				{ class: 'tree-row' + (selected ? ' is-selected' : '') + (!obj.visible ? ' is-hidden' : ''), role: 'treeitem', 'aria-selected': String(selected), 'aria-expanded': hasKids ? String(open) : undefined },
				toggle,
				h('span', { class: 'tree-icon', html: icon(iconName, 16) }),
				h('span', { style: { display: 'flex', alignItems: 'baseline', minWidth: 0 } }, nameEl, meta),
				h('div', { class: 'tree-actions' }, del, eye)
			);
			row.addEventListener('click', (e) => model.select(obj, { add: e.shiftKey }));
			row.addEventListener('dblclick', (e) => {
				e.preventDefault();
				const input = h('input', { class: 'tree-name-input', value: obj.name || '', 'aria-label': 'Имя объекта' });
				nameEl.replaceWith(input);
				input.focus();
				input.select();
				let done = false;
				const finish = (ok) => {
					if (done) return;
					done = true;
					if (ok && input.value.trim()) ops.rename(obj, input.value.trim());
					else renderTree();
				};
				input.addEventListener('keydown', (ev) => {
					ev.stopPropagation();
					if (ev.key === 'Enter') finish(true);
					if (ev.key === 'Escape') finish(false);
				});
				input.addEventListener('blur', () => finish(true));
				input.addEventListener('click', (ev) => ev.stopPropagation());
			});
			tree.append(row);
			if (hasKids && open) for (const k of kids) walk(k, depth + 1);
		};
		for (const o of top) walk(o, 0);
		const st = model.stats(false);
		treeCount.textContent = `Объектов: ${formatInt(st.objects)}`;
		const sel = tree.querySelector('.is-selected');
		if (sel) sel.scrollIntoView({ block: 'nearest' });
	}

	const nameInput = h('input', { type: 'text', class: 'num-in', style: { textAlign: 'left', fontFamily: 'var(--font)', fontSize: '13px', height: '32px' }, 'aria-label': 'Имя объекта', spellcheck: 'false' });
	nameInput.addEventListener('change', () => {
		const o = model.selected;
		if (o && nameInput.value.trim()) ops.rename(o, nameInput.value.trim());
	});
	nameInput.addEventListener('keydown', (e) => {
		e.stopPropagation();
		if (e.key === 'Enter') nameInput.blur();
	});

	const PERM = [2, 0, 1];
	const tf = { p: [], r: [], s: [] };
	const TRANSFORM_READ = {
		p: (o) => o.position.toArray(),
		r: (o) => [o.rotation.x, o.rotation.y, o.rotation.z].map(deg),
		s: (o) => o.scale.toArray(),
	};
	const TRANSFORM_KEY = { p: 'position', r: 'rotation', s: 'scale' };
	const applyComponent = (kind, component, value) => {
		const o = model.selected;
		if (!o) return;
		const next = TRANSFORM_READ[kind](o);
		next[component] = value;
		ops.setTransform(o, { [TRANSFORM_KEY[kind]]: next });
	};
	const mk = (kind, axis, step, cls, digits, min) => {
		const component = PERM[tf[kind].length];
		const f = numberField({ value: 0, step, axis, digits, cls, min, onChange: (v) => applyComponent(kind, component, v) });
		tf[kind].push(f);
		return f.el;
	};
	const xform = h(
		'div',
		{ class: 'xform' },
		h('div', { class: 'xform-row' }, h('span', {}, 'Положение'), mk('p', 'X', 0.1, 'ax-x', 5), mk('p', 'Y', 0.1, 'ax-y', 5), mk('p', 'Z', 0.1, 'ax-z', 5)),
		h('div', { class: 'xform-row' }, h('span', {}, 'Поворот °'), mk('r', 'X', 1, 'ax-x', 3), mk('r', 'Y', 1, 'ax-y', 3), mk('r', 'Z', 1, 'ax-z', 3)),
		h('div', { class: 'xform-row' }, h('span', {}, 'Масштаб'), mk('s', 'X', 0.05, 'ax-x', 4, 1e-6), mk('s', 'Y', 0.05, 'ax-y', 4, 1e-6), mk('s', 'Z', 0.05, 'ax-z', 4, 1e-6))
	);
	const dimsVal = h('b', { id: 'dimsVal' }, '');
	const dims = h('div', { class: 'dims' }, h('span', {}, 'Размер'), dimsVal);
	const noSel = empty('Ничего не выбрано', 'Кликните по модели в сцене или выберите её в списке');
	const objBody = h('div', { class: 'sec-body', style: { padding: 0 } }, field('Имя', nameInput), xform, dims);
	const secObject = section('Выбранный объект', { key: 'object' }, noSel, objBody);
	const _sizeVec = new THREE.Vector3();
	const _boundsBox = new THREE.Box3();

	function refreshObject(precise = true) {
		const o = model.selected;
		noSel.hidden = !!o;
		objBody.hidden = !o;
		if (!o) return;
		nameInput.value = o.name || '';
		for (const kind of Object.keys(tf)) {
			const now = TRANSFORM_READ[kind](o);
			tf[kind].forEach((f, i) => f.set(now[PERM[i]]));
		}
		const b = app.viewport.getBounds(o, _boundsBox, precise);
		const s = b.getSize(_sizeVec);
		dimsVal.textContent = b.isEmpty() ? 'нет геометрии' : `${fmt(s.z, 3)} × ${fmt(s.x, 3)} × ${fmt(s.y, 3)}`;
	}

	const need = [];
	const meshOnly = [];
	const tbtn = (label, iconName, fn, title, cls = '') => {
		const b = button({ label, icon: iconName, onClick: fn, title, size: 16, cls });
		need.push(b);
		return b;
	};
	const meshBtn = (...args) => {
		const b = tbtn(...args);
		meshOnly.push(b);
		return b;
	};
	const smooth = { angle: 60 };
	const angleSlider = slider({ noNorm: true, min: 5, max: 180, step: 1, value: 60, digits: 0, unit: '°', onInput: (v) => (smooth.angle = v) });
	const simplify = { keep: 50 };
	const simplifyHint = h('div', { class: 'field-hint' });
	const updateSimplifyHint = () => {
		const sel = model.selected;
		const meshes = sel ? (sel.isMesh ? [sel] : model.meshesOf(sel)) : [];
		const tris = meshes.reduce((n, m) => n + triangleCount(m.geometry), 0);
		simplifyHint.textContent = tris ? `Граней: ${formatInt(tris)}, останется около ${formatInt(Math.round((tris * simplify.keep) / 100))}` : 'Выберите объект';
	};
	const simplifySlider = slider({ noNorm: true, min: 5, max: 95, step: 5, value: 50, digits: 0, unit: '%', onInput: (v) => { simplify.keep = v; updateSimplifyHint(); } });
	const mirrorRow = h(
		'div',
		{ class: 'tool-grid', style: { gridTemplateColumns: 'repeat(3, minmax(0,1fr))' } },
		tbtn('X', 'flip-horizontal', () => ops.mirror('x'), 'Отразить по оси X'),
		tbtn('Y', 'flip-vertical', () => ops.mirror('y'), 'Отразить по оси Y'),
		tbtn('Z', 'arrows-left-right', () => ops.mirror('z'), 'Отразить по оси Z')
	);
	const toolsBody = h(
		'div',
		{ class: 'sec-body', style: { padding: 0 } },
		h(
			'div',
			{ class: 'tool-grid' },
			tbtn('Ось в центр', 'crosshair-simple', () => ops.centerOrigin(), 'Перенести ось объекта в центр его геометрии'),
			tbtn('На пол', 'align-bottom-simple', () => ops.toGround(), 'Опустить объект так, чтобы он стоял на плоскости Z = 0'),
			tbtn('Применить масштаб', 'check', () => ops.applyTransform(), 'Запечь трансформацию в вершины, масштаб станет 1'),
			meshBtn('Склеить вершины', 'arrows-merge', () => ops.weld(), 'Объединить одинаковые вершины: меньше размер файла'),
			meshBtn('Вывернуть нормали', 'arrows-vertical', () => ops.flipNormals(), 'Вывернуть грани и нормали наизнанку'),
			meshBtn('Плоское затенение', 'square-half', () => ops.flat(), 'Пересчитать нормали по граням'),
			meshBtn('Перевернуть UV', 'repeat', () => ops.flipUV(), 'Отразить UV по вертикали (V → 1 − V)'),
			tbtn('Дублировать', 'copy', () => ops.duplicateSelected(), 'Создать копию (Shift+D)')
		)
	);
	const meshBody = h('div', { class: 'sec-body', style: { padding: 0 } },
		field('Сглаживание', angleSlider.el, {}),
		tbtn('Сгладить нормали', 'circle-half', () => ops.smooth(smooth.angle), 'Авто-сглаживание нормалей по углу', 'btn-block'),
		field('Оставить граней', simplifySlider.el),
		simplifyHint,
		tbtn('Упростить сетку', 'arrows-in-simple', () => ops.simplify(simplify.keep), 'Уменьшить число граней (децимация) с сохранением формы и UV', 'btn-block'),
		field('Отразить', mirrorRow)
	);
	const splatCtl = createSplatControls(app);
	const secSplat = section('Сплаты', { key: 'splat' }, splatCtl.el);
	function refreshSplat() {
		secSplat.el.hidden = !splatCtl.refresh();
	}
	const secTools = section('Правка', { key: 'tools' }, toolsBody);
	const secMesh = section('Сетка и нормали', { key: 'mesh', open: false }, meshBody);

	root.append(secObjects.el, secObject.el, secSplat.el, secTools.el, secMesh.el);

	const syncEnabled = () => {
		const sel = model.selected;
		const has = !!sel;
		for (const b of need) b.disabled = !has;
		const hasMesh = !!sel && (sel.isMesh || model.meshesOf(sel).length > 0);
		for (const b of meshOnly) b.hidden = has && !hasMesh;
		secMesh.el.hidden = has && !hasMesh;
	};
	let dirty = false;
	const refreshAll = () => {
		if (root.hidden) {
			dirty = true;
			return;
		}
		dirty = false;
		renderTree();
		refreshObject(true);
		syncEnabled();
		refreshSplat();
		updateSimplifyHint();
	};
	app.bus.on('scene', refreshAll);
	app.bus.on('selection', refreshAll);
	app.bus.on('transform', () => {
		if (root.hidden) {
			dirty = true;
			return;
		}
		refreshObject(false);
	});
	app.bus.on('history', () => {
		if (root.hidden) {
			dirty = true;
			return;
		}
		refreshObject(true);
	});
	refreshAll();
	return {
		refresh() {
			if (dirty || !root.hidden) refreshAll();
		},
	};
}
