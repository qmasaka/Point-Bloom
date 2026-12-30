import { h } from '../../core/util.js';
import { icon } from '../icons.js';
import { select, iconButton } from '../ui-kit.js';

const fmt = (t) => {
	const tenths = Math.max(0, Math.round((t || 0) * 10));
	const m = Math.floor(tenths / 600);
	const s = (tenths - m * 600) / 10;
	return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

export function createAnimSettings(app) {
	const A = app.anim;
	const clipSel = select({ options: [{ value: '0', label: '-' }], value: '0', onChange: (v) => A.setClip(parseInt(v, 10)) });
	const clipWrap = h('div', { class: 'as-clip' }, clipSel.el);
	const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3];
	const speed = h('button', { type: 'button', class: 'as-speed', 'data-tip': 'Скорость анимации: нажмите, чтобы переключить' });
	speed.addEventListener('click', () => {
		const i = SPEEDS.findIndex((x) => Math.abs(x - A.speed) < 1e-6);
		A.setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
	});
	const loop = iconButton({ icon: 'repeat', title: 'Повторять анимацию', onClick: () => A.setLoop(!A.loop) });
	const el = h('div', { class: 'anim-settings' }, clipWrap, speed, loop);
	let lastKey = '';
	function sync() {
		if (!A.has) return;
		const k = A.clips.map((c) => c.name).join('|');
		if (k !== lastKey) {
			lastKey = k;
			clipSel.setOptions(A.clips.map((c, i) => ({ value: String(i), label: c.name || 'Анимация ' + (i + 1), sub: `${(c.duration || 0).toFixed(1)} с` })));
		}
		clipWrap.hidden = A.clips.length < 2;
		clipSel.set(String(A.clipIndex));
		speed.textContent = A.speed + '×';
		loop.setAttribute('aria-pressed', String(A.loop));
	}
	A.onChange(sync);
	sync();
	return { el, sync };
}

export function createAnimBar(app, host) {
	const A = app.anim;
	const play = iconButton({ icon: 'pause', title: 'Играть или пауза', onClick: () => A.toggle() });
	const time = h('span', { class: 'mb-time' }, '0:00.0');
	const total = h('span', { class: 'mb-time mb-total' }, '0:00.0');
	const seek = h('input', { type: 'range', class: 'range mb-seek', min: 0, max: 1, step: 0.01, value: 0, 'aria-label': 'Перемотка анимации' });
	seek.addEventListener('input', () => {
		A.pause();
		A.seek(parseFloat(seek.value));
	});
	const settings = createAnimSettings(app);
	const el = h('div', { class: 'media-bar anim-bar vp-pill', hidden: true, role: 'region', 'aria-label': 'Анимация' }, play, time, seek, total, settings.el);
	host.append(el);
	let lastTime = '', lastTotal = '', lastDur = -1, lastPlay = null;
	const appEl = document.getElementById('app') || document.body;
	let lastFxAnim = appEl.classList.contains('fx-anim-active');
	function paint() {
		const dur = A.duration;
		const ts = fmt(A.time);
		if (ts !== lastTime) {
			lastTime = ts;
			time.textContent = ts;
		}
		if (dur !== lastDur) {
			lastDur = dur;
			const tot = fmt(dur);
			if (tot !== lastTotal) {
				lastTotal = tot;
				total.textContent = tot;
			}
			seek.max = dur > 0 ? dur : 1;
		}
		if (document.activeElement !== seek) seek.value = A.time;
		const pct = dur > 0 ? Math.min(100, Math.max(0, (A.time / dur) * 100)) : 0;
		seek.style.setProperty('--p', pct + '%');
	}
	function sync() {
		const vid = (app.media.pm.kind === 'video' || app.media.pm.kind === 'rec') && app.media.present;
		el.hidden = !A.has || vid || appEl.classList.contains('fx-anim-active');
		if (el.hidden) return;
		if (lastPlay !== A.playing) {
			lastPlay = A.playing;
			play.innerHTML = '<span class="ic-wrap">' + icon(A.playing ? 'pause' : 'play', 18) + '</span>';
			play.dataset.tip = A.playing ? 'Пауза' : 'Играть';
			play.classList.toggle('is-paused', !A.playing);
		}
		paint();
	}
	A.onChange(sync);
	app.bus.on('animpose', () => {
		if (!el.hidden) paint();
	});
	app.bus.on('media', sync);
	app.bus.on('fxanim', sync);
	new MutationObserver(() => {
		const cur = appEl.classList.contains('fx-anim-active');
		if (cur === lastFxAnim) return;
		lastFxAnim = cur;
		sync();
	}).observe(appEl, { attributes: true, attributeFilter: ['class'] });
	sync();
	return { el, sync };
}
