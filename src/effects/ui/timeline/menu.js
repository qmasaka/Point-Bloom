import { h, uiZoom } from '../../../core/util.js';
import { icon } from '../../../ui/icons.js';

let closeOpen = null;

export function closeMenu() {
	closeOpen?.();
}

export function openMenu(x, y, items) {
	closeOpen?.();
	const menu = h('div', { class: 'fx-ctx popover', role: 'menu' });
	const close = () => {
		menu.remove();
		document.removeEventListener('pointerdown', outside, true);
		window.removeEventListener('keydown', escape, true);
		if (closeOpen === close) closeOpen = null;
	};
	const outside = (e) => !menu.contains(e.target) && close();
	const escape = (e) => {
		if (e.code !== 'Escape') return;
		e.preventDefault();
		e.stopImmediatePropagation();
		close();
	};
	for (const item of items) {
		if (!item) continue;
		if (item === '-') {
			menu.append(h('div', { class: 'fx-ctx-sep' }));
			continue;
		}
		const row = h('button', { type: 'button', role: 'menuitem', class: 'fx-ctx-item' + (item.danger ? ' is-danger' : ''), disabled: !!item.disabled }, h('span', { class: 'ic-wrap', html: item.icon ? icon(item.icon, 14) : '' }), h('span', {}, item.label), item.key ? h('kbd', { class: 'tip-key' }, item.key) : null);
		row.addEventListener('click', () => {
			close();
			item.run?.();
		});
		menu.append(row);
	}
	document.body.append(menu);
	const z = uiZoom();
	menu.style.left = Math.max(8, Math.min(window.innerWidth / z - menu.offsetWidth - 8, x / z)) + 'px';
	menu.style.top = Math.max(8, Math.min(window.innerHeight / z - menu.offsetHeight - 8, y / z)) + 'px';
	closeOpen = close;
	document.addEventListener('pointerdown', outside, true);
	window.addEventListener('keydown', escape, true);
}
