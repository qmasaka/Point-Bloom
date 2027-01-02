import { h } from '../../../core/util.js';
import { icon } from '../../../ui/icons.js';
import { SCENARIOS } from '../../state/scenarios.js';
import { envelopeSvg } from './draw.js';

function preview(plan) {
	const box = h('span', { class: 'tl-sc-map', 'aria-hidden': 'true' });
	const layers = [...new Set(plan.clips.map((c) => c.layer))];
	for (const layer of layers) {
		const row = h('span', { class: 'tl-sc-row' });
		for (const c of plan.clips.filter((x) => x.layer === layer)) {
			const dur = (c.to - c.from) * plan.dur;
			const clip = { layerId: layer, start: 0, dur, fadeIn: (c.fadeIn ?? 0.05) * plan.dur, fadeOut: (c.fadeOut ?? 0.06) * plan.dur, shape: c.shape || 'plateau', ease: c.ease || 'smooth', repeat: c.repeat || 1 };
			row.append(h('span', { class: 'tl-sc-clip', style: { left: c.from * 100 + '%', width: (c.to - c.from) * 100 + '%' }, html: envelopeSvg(clip) }));
		}
		box.append(row);
	}
	if (plan.camera) box.append(h('span', { class: 'tl-sc-row is-cam' }, h('i'), h('i'), h('i')));
	return box;
}

export function createScenarioGrid(onPick) {
	return h('div', { class: 'tl-sc-grid' }, SCENARIOS.map((plan) => {
		const card = h('button', { type: 'button', class: 'tl-sc', 'data-scenario': plan.id, 'data-tip': plan.hint, 'data-tip-pos': 'top' }, preview(plan), h('span', { class: 'tl-sc-name' }, h('span', { class: 'ic-wrap', html: icon(plan.icon, 14) }), h('span', {}, plan.name)));
		card.addEventListener('click', () => onPick(plan));
		return card;
	}));
}
