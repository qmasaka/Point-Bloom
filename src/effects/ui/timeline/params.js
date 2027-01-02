import { h } from '../../../core/util.js';
import { icon } from '../../../ui/icons.js';
import { field } from '../../../ui/ui-kit.js';
import { FX_LAYERS } from '../../state/layers.js';

const EXTRA_LAYERS = {
	morph: { id: 'morph', name: 'Морфинг', icon: 'shapes', hint: 'Форма перетекает в другую за время блока' },
	rotate: { id: 'rotate', name: 'Вращение', icon: 'arrows-clockwise', hint: 'Форма вращается вокруг вертикальной оси, пока идёт блок' },
	bloom: { id: 'bloom', name: 'Вспышка', icon: 'sparkle', hint: 'Свечение точек усиливается на время блока' },
	scene: { id: 'scene', name: 'Вид сцены', icon: 'sliders-horizontal', hint: 'Ключи параметров со вкладки «Вид»' },
};
const CONSTANT = new Set(['brush', 'cursor', 'camTrack', 'frames', 'chrono', 'tracking']);

export const TIMELINE_LAYERS = ['morph', 'rotate', 'bloom', ...FX_LAYERS.filter((l) => !l.hidden && !l.noAmount && !CONSTANT.has(l.id)).map((l) => l.id)];

export function layerInfo(id) {
	return EXTRA_LAYERS[id] || FX_LAYERS.find((l) => l.id === id) || { id, name: id, icon: 'sparkle', hint: '' };
}

export function createParams(engine) {
	const items = new Map();

	const paint = (item) => {
		const track = engine.timelineOpen ? engine.animTrack(item.id) : null;
		const here = !!track && !!engine.animTrackKey(item.id);
		const look = track ? (here ? 2 : 1) : 0;
		if (look === item.look) return;
		item.look = look;
		item.btn.classList.toggle('has-track', !!track);
		item.btn.classList.toggle('is-here', here);
		item.btn.setAttribute('aria-pressed', String(here));
		item.btn.dataset.tip = here ? 'Убрать ключ в этом месте' : track ? 'Поставить ещё один ключ там, где курсор времени' : 'Поставить ключ: значение будет меняться по времени. Дальше двигайте курсор времени и ползунок, ключи поставятся сами';
	};

	const keyed = (id, label, ctl, meta) => {
		const factor = meta.factor || 1;
		const btn = h('button', { type: 'button', class: 'tl-dia', 'aria-label': 'Ключ параметра', 'aria-pressed': 'false' }, h('i'));
		const item = { id, label: label.replace(/\s*\(.*\)$/, ''), ctl, btn, look: -1, factor, unit: '', ...meta };
		btn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			engine.animParamToggle(id);
			paint(item);
		});
		const touch = () => {
			const target = engine._trackTarget(id);
			if (target) engine.animParamTouch(id, target[0][target[1]]);
		};
		ctl.el.addEventListener('input', (e) => e.target.type === 'range' && touch());
		ctl.el.addEventListener('change', touch);
		const row = field(label, ctl.el);
		row.classList.add('is-keyable');
		row.querySelector('.field-control').append(btn);
		items.set(id, item);
		paint(item);
		return row;
	};

	const follow = () => {
		for (const item of items.values()) {
			paint(item);
			if (!engine.timelineOpen || !engine.animTrack(item.id) || (!engine.animPlaying && item.ctl.el.contains(document.activeElement))) continue;
			const target = engine._trackTarget(item.id);
			if (target) item.ctl.set(target[0][target[1]] * item.factor);
		}
	};

	const info = (id) => items.get(id) || { id, label: id.split('.').pop(), min: 0, max: 1, step: 0.01, factor: 1, unit: '' };
	const show = (id, v) => {
		const { factor, unit, step } = info(id);
		const shown = v * factor;
		return (step >= 1 ? String(Math.round(shown)) : shown.toFixed(2)) + (unit || '');
	};

	return { keyed, follow, info, show };
}
