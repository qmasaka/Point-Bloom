import { h, formatInt } from '../core/util.js';
import { field, fxSlider as slider, segmented, switchRow } from './ui-kit.js';
import { applySplat, stretchSplat } from '../points/splat-tools.js';

export function findSplats(app, selectedOnly) {
	if (selectedOnly) {
		const o = app.model.selected;
		if (o) return o.isPoints && o.userData.splat ? [o] : [];
		const all = [];
		app.viewport.root.children.forEach((c) => {
			if (c.isPoints && c.userData.splat && !c.userData.helper) all.push(c);
		});
		return all.length === 1 ? all : [];
	}
	const out = [];
	app.viewport.root.traverse((o) => {
		if (o.isPoints && o.userData.splat && !o.userData.helper) out.push(o);
	});
	return out;
}

export function createSplatControls(app, { selectedOnly = true, viewTitle = 'Показывать как', count: withCount = true, view: withView = true, depth: withDepth = true, size: withSize = true } = {}) {
	const info = h('div', { class: 'field-hint' });
	const count = slider({ noNorm: true, log: true, min: 2000, max: 1500000, step: 1000, value: 200000, format: (v) => formatInt(v), onInput: (v) => apply({ count: v }), onChange: () => {} });
	const minOp = slider({ min: 0, max: 0.9, step: 0.01, value: 0.05, onInput: (v) => apply({ minOp: v }) });
	const depth = slider({ noNorm: true, min: 0.1, max: 4, step: 0.05, value: 1, digits: 2, onInput: (v) => apply({ depth: v }) });
	const eq = slider({ min: 0, max: 1, step: 0.05, value: 0, onInput: (v) => live({ eq: v }) });
	const scale = slider({ noNorm: true, min: 0.3, max: 3, step: 0.05, value: 1, digits: 2, unit: ' ×', onInput: (v) => live({ scale: v }) });
	const soft = slider({ min: 0, max: 1, step: 0.05, value: 0.5, onInput: (v) => live({ soft: v }) });
	const view = segmented({
		label: viewTitle,
		options: [
			{ value: 'splats', label: 'Сплаты', title: 'Мягкие пятна, как в настоящем скане' },
			{ value: 'points', label: 'Точки', title: 'Обычное облако точек: форма, размер и цвет как у всех точек' },
		],
		value: 'splats',
		onChange: (v) => setView(v),
	});
	const lod = switchRow('Упрощать при движении', { value: true, onChange: (v) => setLod(v) }, 'Пока вы вращаете сцену, часть мелких сплатов не рисуется: так плавнее, а в покое картинка полная');
	const el = h(
		'div',
		{ class: 'sec-body', style: { padding: 0 } },
		info,
		...(withView ? [field(viewTitle, view.el, { hint: 'Одинаково в редакторе и в режиме «Эффекты»' })] : []),
		...(withCount ? [field('Сколько точек оставить', count.el, { hint: 'Детализация: чем меньше, тем быстрее' })] : []),
		field('Отсечь прозрачные', minOp.el, { hint: 'Убирает почти невидимые сплаты и «пыль» вокруг объекта' }),
		field('Выровнять размер', eq.el, { hint: 'Больше: все сплаты почти одного размера, крупные пятна и мелкая пыль сближаются' }),
		...(withSize ? [field('Размер сплатов', scale.el, { hint: 'Общий масштаб всех пятен' })] : []),
		field('Мягкость краёв', soft.el, { hint: 'Мягче: размытые пятна, резче: чёткие мелкие детали' }),
		...(withDepth ? [field('Глубина', depth.el, { hint: '1 это как посчитала нейросеть, больше растягивает сцену вглубь' })] : []),
		lod.el
	);
	let timer = 0;
	const targets = () => findSplats(app, selectedOnly);
	const text = () => {
		const list = targets();
		const total = list.reduce((n, o) => n + o.userData.splat.total, 0);
		const shown = list.reduce((n, o) => n + (o.userData.splat.shown || 0), 0);
		info.textContent = `В файле ${formatInt(total)} сплатов, сейчас точек: ${formatInt(shown)}`;
	};
	function apply(patch) {
		const list = targets();
		if (!list.length) return;
		for (const o of list) {
			const { cfg } = o.userData.splat;
			Object.assign(cfg, patch);
			if ('depth' in patch) stretchSplat(o);
		}
		if ('depth' in patch) app.viewport.updateSelectionBox();
		clearTimeout(timer);
		timer = setTimeout(() => {
			let updated = false;
			for (const o of list) {
				if (!o.parent || !o.userData.splat) continue;
				applySplat(o);
				updated = true;
			}
			if (!updated) return;
			app.viewport.updateSceneBounds();
			app.viewport.invalidate();
			app.bus.emit('scene');
			text();
		}, 60);
	}
	function live(patch) {
		for (const o of targets()) Object.assign(o.userData.splat.cfg, patch);
		app.viewport.invalidate();
	}
	function setView(v) {
		const list = targets();
		if (!list.length) return;
		for (const o of list) o.userData.splat.cfg.view = v;
		app.display.apply();
		app.viewport.invalidate();
		app.bus.emit('scene');
	}
	function setLod(v) {
		for (const o of targets()) o.userData.splat.cfg.lod = v;
		app.viewport.invalidate();
	}
	function refresh() {
		const list = targets();
		if (!list.length) return false;
		const S = list[0].userData.splat;
		const room = list.reduce((n, o) => n + o.userData.splat.src.pos.length / 3, 0);
		count.setRange && count.setRange(2000, Math.max(2001, room));
		count.set(S.cfg.count);
		minOp.set(S.cfg.minOp);
		depth.set(S.cfg.depth);
		eq.set(S.cfg.eq ?? 0);
		scale.set(S.cfg.scale ?? 1);
		soft.set(S.cfg.soft ?? 0.5);
		view.set(S.cfg.view || 'points');
		lod.set(S.cfg.lod !== false);
		text();
		return true;
	}
	return { el, refresh, setView, has: () => targets().length > 0, targets };
}
