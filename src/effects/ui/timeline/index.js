import { h, screenRect, toCss, uiZoom } from '../../../core/util.js';
import { icon } from '../../../ui/icons.js';
import { button, iconButton } from '../../../ui/ui-kit.js';
import { clipActivity } from '../../../animation/anim-activity.js';
import { envelopeSvg, timecode, trackRange, trackSvg } from './draw.js';
import { closeMenu, openMenu } from './menu.js';
import { layerInfo, TIMELINE_LAYERS } from './params.js';
import { createScenarioGrid } from './scenario-grid.js';

const HEIGHT_KEY = 'objglb.fx.anim.h';
const LANE_PAD = 10;
const DEFAULT_H = 264;
const MIN_H = 150;
const MAX_ZOOM = 24;
const SPEEDS = [0.5, 1, 1.5, 2];
const RULER_STEPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120];
const RULER_PARTS = { 0.05: 5, 0.1: 5, 0.2: 4, 0.5: 5, 1: 5, 2: 4, 5: 5, 10: 5, 15: 3, 30: 6, 60: 6, 120: 4 };
const DRAG_MIME = 'application/x-fx-layer';
const EMPTY_TEXT = 'Пока нечего проигрывать: добавьте блок эффекта, два ключа или выберите сценарий';

const pct = (v) => (v * 100).toFixed(3) + '%';
const round = (t) => Math.round(t * 20) / 20;

export function createTimeline({ app, engine, params, shell, onToggle, onSync, onSelect, onOpenEffect }) {
	const anim = () => engine.state.anim;
	const phone = window.matchMedia('(max-width: 900px)');
	const sel = { clips: new Set(), clip: null, key: null, param: null, marker: null, lane: null };
	const folded = new Set();
	const blocks = new Map();
	const keyDots = new Map();
	let clipboard = [];
	let zoom = 1;
	let busy = false;
	let drawn = '';
	let bonesOpen = false;
	let closing = 0;

	const lane = (id) => anim().lanes?.[id] || {};
	const pickedClips = () => engine.animClips.filter((c) => sel.clips.has(c.id));
	const say = (text, kind = 'info', ms = 1800) => app.toast(text, kind, ms);

	function clearPick() {
		sel.clips.clear();
		sel.clip = sel.key = sel.param = sel.marker = sel.lane = null;
	}

	function pick(what = {}) {
		clearPick();
		Object.assign(sel, what);
		if (what.clip) sel.clips.add(what.clip.id);
		sync();
		onSelect(what.clip || what.key || what.param || what.marker || what.lane ? true : false);
	}

	function toggleClip(clip) {
		const keep = new Set(sel.clips);
		if (keep.has(clip.id)) keep.delete(clip.id);
		else keep.add(clip.id);
		pickMany(keep);
	}

	function pickMany(ids) {
		clearPick();
		ids.forEach((id) => sel.clips.add(id));
		sel.clip = pickedClips().at(-1) || null;
		sync();
		onSelect(sel.clips.size > 0);
	}

	const isOpen = () => !panel.hidden && !panel.classList.contains('is-out');

	const playBtn = iconButton({ icon: 'play', title: 'Играть или пауза (Пробел)', size: 17, cls: 'tl-play', onClick: togglePlay });
	const startBtn = iconButton({ icon: 'rewind', title: 'В начало (Home)', size: 14, cls: 'tl-start', onClick: () => goTo(engine._animRange()[0]) });
	const now = h('span', { class: 'tl-now' }, '0:00.0');
	const length = h('input', { type: 'text', inputmode: 'decimal', class: 'tl-len', 'aria-label': 'Длина анимации, секунд', 'data-tip': 'Длина анимации в секундах. Блоки при этом остаются на местах' });
	length.addEventListener('change', () => {
		engine.animSetDuration(parseFloat(length.value.replace(',', '.')) || anim().dur);
		length.blur();
		sync();
	});
	length.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') length.blur();
		if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
		e.preventDefault();
		engine.animSetDuration(Math.round(anim().dur) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1));
		length.value = String(anim().dur);
		sync();
	});
	const clock = h('div', { class: 'tl-clock' }, now, h('span', { class: 'tl-slash' }, '/'), length, h('span', { class: 'tl-unit' }, 'с'));
	const loopBtn = iconButton({ icon: 'repeat', title: 'Повторять по кругу', size: 15, cls: 'tl-loop', onClick: () => { anim().loop = !anim().loop; engine.touch(); sync(); } });
	const speedBtn = h('button', { type: 'button', class: 'tl-speed', 'data-tip': 'Скорость проигрывания' }, '1×');
	speedBtn.addEventListener('click', () => {
		const next = SPEEDS[(SPEEDS.indexOf(anim().speed || 1) + 1) % SPEEDS.length];
		anim().speed = next;
		engine.touch();
		sync();
	});

	const addBtn = button({ label: 'Эффект', icon: 'plus', variant: 'secondary', cls: 'btn-sm tl-add-fx', title: 'Добавить блок эффекта там, где курсор времени', onClick: () => toggleShelf('effects') });
	const shotBtn = button({ label: 'Ракурс', icon: 'video-camera', variant: 'secondary', cls: 'btn-sm tl-shot', title: 'Запомнить ракурс камеры в этом моменте (C). Поставьте два и больше, и камера поедет между ними', onClick: () => addShot() });
	const plansBtn = button({ label: 'Сценарии', icon: 'magic-wand', variant: 'secondary', cls: 'btn-sm tl-plans', title: 'Готовые анимации: выберите одну и меняйте под себя', onClick: () => toggleShelf('scenarios') });
	const snapBtn = iconButton({ icon: 'magnet', title: 'Магнит: блоки и ключи прилипают к курсору, соседям и секундам. Alt при перетаскивании отключает', size: 15, cls: 'tl-snap', onClick: () => { anim().snap = anim().snap === false; engine.touch(); sync(); } });
	const zoomOut = iconButton({ icon: 'minus', title: 'Мельче шкала (Ctrl + колесо)', size: 12, onClick: () => setZoom(zoom / 1.6) });
	const zoomVal = h('button', { type: 'button', class: 'tl-zoom-val', 'data-tip': 'Показать всю анимацию' }, '1×');
	zoomVal.addEventListener('click', () => setZoom(1));
	const zoomIn = iconButton({ icon: 'plus', title: 'Крупнее шкала (Ctrl + колесо)', size: 12, onClick: () => setZoom(zoom * 1.6) });
	const moreBtn = iconButton({ icon: 'dots-three', title: 'Ещё', size: 16, cls: 'tl-more', onClick: (e) => {
		const r = screenRect(e.currentTarget);
		openMenu(r.left, r.top - 8 - 176 * uiZoom(), [
			{ label: 'Метка в этом месте', icon: 'flag', key: 'M', run: () => addMarker(engine.animT) },
			{ label: 'Растянуть на всю длину', icon: 'arrows-horizontal', run: () => { if (!engine.animFit()) say('Анимация уже занимает всю длину'); sync(); } },
			{ label: 'Вставить блоки', icon: 'clipboard-text', key: 'Ctrl+V', disabled: !clipboard.length, run: () => paste(engine.animT) },
			'-',
			{ label: 'Очистить таймлайн', icon: 'trash', danger: true, disabled: engine.animIsEmpty() && !anim().markers?.length, run: clearAll },
		]);
	} });
	const recBtn = button({ label: 'Записать', icon: 'record', variant: 'secondary', size: 14, cls: 'btn-sm tl-rec', title: 'Проиграть анимацию один раз и сохранить видео. Размер и качество берутся из параметров записи внизу', onClick: () => { if (!engine.animRecord()) say(EMPTY_TEXT); } });
	const closeBtn = iconButton({ icon: 'x', title: 'Закрыть таймлайн (Esc)', size: 14, cls: 'tl-close', onClick: () => toggle(false) });

	const bar = h('div', { class: 'tl-bar' },
		h('div', { class: 'tl-side is-left' }, startBtn, playBtn, clock, loopBtn, speedBtn),
		h('div', { class: 'tl-side is-mid' }, addBtn, shotBtn, plansBtn),
		h('div', { class: 'tl-side is-right' }, snapBtn, h('div', { class: 'tl-zoom' }, zoomOut, zoomVal, zoomIn), moreBtn, recBtn, closeBtn)
	);

	const ticks = h('div', { class: 'tl-ticks' });
	const markers = h('div', { class: 'tl-markers' });
	const workArea = h('div', { class: 'tl-work', hidden: true });
	const needle = h('div', { class: 'tl-needle' });
	const ruler = h('div', { class: 'tl-lane tl-ruler' }, workArea, ticks, markers, needle);
	const rulerRow = h('div', { class: 'tl-row tl-ruler-row' }, h('div', { class: 'tl-head tl-corner' }), ruler);
	const rows = h('div', { class: 'tl-rows' });
	const grid = h('div', { class: 'tl-grid', 'aria-hidden': 'true' });
	const playhead = h('div', { class: 'tl-playhead', 'aria-hidden': 'true' });
	const overlay = h('div', { class: 'tl-overlay' }, grid, playhead);
	const inner = h('div', { class: 'tl-inner' }, rulerRow, rows, overlay);
	const scroller = h('div', { class: 'tl-scroll' }, inner);
	const shelf = h('div', { class: 'tl-shelf', hidden: true });
	const grip = h('div', { class: 'tl-grip', 'data-tip': 'Потяните, чтобы изменить высоту. Двойной щелчок вернёт обычную' });
	const panel = h('div', { class: 'tl', hidden: true, role: 'region', 'aria-label': 'Режим анимации' }, grip, bar, h('div', { class: 'tl-body' }, scroller, shelf));
	document.getElementById('viewport').append(panel);

	let height = DEFAULT_H;
	try {
		const saved = Number(localStorage.getItem(HEIGHT_KEY));
		if (saved >= MIN_H) height = saved;
	} catch (_) {}
	const maxH = () => Math.max(MIN_H, Math.round((window.innerHeight / uiZoom()) * 0.62));
	function setHeight(v, keep) {
		height = Math.max(MIN_H, Math.min(maxH(), Math.round(v)));
		document.documentElement.style.setProperty('--fx-anim-h', height + 'px');
		if (!keep) return;
		try {
			localStorage.setItem(HEIGHT_KEY, String(height));
		} catch (_) {}
	}
	setHeight(height);

	let lift = 0;
	let lifting = 0;
	function liftScene(smooth) {
		cancelAnimationFrame(lifting);
		if (phone.matches) return;
		const vp = app.viewport;
		const z = uiZoom();
		const goal = isOpen() ? (height + 12) * z : 0;
		const put = (v) => {
			lift = v;
			vp.setViewFrame(v / 2, v > 1 ? vp.size.height - v : 0);
		};
		if (!smooth || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return put(goal);
		const from = lift;
		const t0 = performance.now();
		const step = () => {
			const u = Math.min(1, (performance.now() - t0) / 440);
			put(from + (goal - from) * (1 - Math.pow(1 - u, 4)));
			if (u < 1) lifting = requestAnimationFrame(step);
		};
		step();
	}
	window.addEventListener('resize', () => {
		if (!isOpen()) return;
		setHeight(height);
		liftScene();
	});

	function drag(e, el, { move, end, start }) {
		e.preventDefault();
		e.stopPropagation();
		const x0 = e.clientX;
		const y0 = e.clientY;
		let moved = false;
		el.setPointerCapture(e.pointerId);
		const onMove = (ev) => {
			if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return;
			if (!moved) {
				moved = true;
				busy = true;
				start?.();
			}
			move(ev, ev.clientX - x0, ev.clientY - y0);
		};
		const onEnd = (ev) => {
			el.removeEventListener('pointermove', onMove);
			el.removeEventListener('pointerup', onEnd);
			el.removeEventListener('pointercancel', onEnd);
			busy = false;
			end?.(moved, ev);
		};
		el.addEventListener('pointermove', onMove);
		el.addEventListener('pointerup', onEnd);
		el.addEventListener('pointercancel', onEnd);
	}

	grip.addEventListener('pointerdown', (e) => {
		const from = height;
		document.body.classList.add('is-resizing-h');
		drag(e, grip, {
			move: (ev, dx, dy) => {
				setHeight(from - dy / uiZoom());
				liftScene();
			},
			end: () => {
				document.body.classList.remove('is-resizing-h');
				busy = false;
				setHeight(height, true);
				sync();
			},
		});
	});
	grip.addEventListener('dblclick', () => {
		setHeight(DEFAULT_H, true);
		liftScene(true);
	});

	const laneRect = () => screenRect(ruler);
	const timeAt = (x, rect = laneRect()) => Math.max(0, Math.min(1, (x - rect.left) / Math.max(1, rect.width))) * anim().dur;

	function snap(t, ev, skip) {
		const A = anim();
		if (A.snap === false || ev?.altKey) return t;
		const reach = (8 / Math.max(1, laneRect().width)) * A.dur;
		const points = [0, A.dur, engine.animT];
		for (let i = 1; i < A.dur; i++) points.push(i);
		for (const c of engine.animClips) if (!skip?.has(c.id)) points.push(c.start, c.start + c.dur);
		for (const k of engine.animKeys) if (!skip?.has(k)) points.push(k.t);
		for (const tr of engine.animTracks) for (const k of tr.keys) if (!skip?.has(k)) points.push(k.t);
		for (const m of A.markers || []) if (!skip?.has(m)) points.push(m.t);
		if (A.work) points.push(A.work.a, A.work.b);
		let best = t;
		let gap = reach;
		for (const p of points) {
			const d = Math.abs(p - t);
			if (d < gap) {
				gap = d;
				best = p;
			}
		}
		return best;
	}

	function goTo(t) {
		engine.animPause();
		engine.animSeek(t);
		sync();
	}

	function togglePlay() {
		if (engine.animPlaying) engine.animPause();
		else if (!engine.animPlay()) say(EMPTY_TEXT, 'info', 2600);
	}

	function setZoom(next, anchor) {
		next = Math.max(1, Math.min(MAX_ZOOM, next));
		const view = scroller.clientWidth - headWidth();
		const t = anchor ? anchor.t : engine.animT;
		const at = () => LANE_PAD + (t / anim().dur) * (view * zoom - 2 * LANE_PAD);
		const x = anchor ? anchor.x : Math.max(0, Math.min(view, at() - scroller.scrollLeft));
		zoom = next;
		inner.style.setProperty('--tl-zoom', String(zoom));
		zoomVal.textContent = Math.round(zoom * 10) / 10 + '×';
		scroller.scrollLeft = Math.max(0, at() - x);
		drawRuler();
		drawBones();
	}
	const headWidth = () => rulerRow.firstChild.offsetWidth;

	scroller.addEventListener('wheel', (e) => {
		if (!(e.ctrlKey || e.metaKey)) return;
		e.preventDefault();
		const rect = screenRect(scroller);
		setZoom(zoom * Math.exp(-e.deltaY * 0.0022), { t: timeAt(e.clientX), x: Math.max(0, toCss(e.clientX - rect.left) - headWidth()) });
	}, { passive: false });
	scroller.addEventListener('scroll', () => scroller.classList.toggle('is-scrolled', scroller.scrollLeft > 2), { passive: true });

	function scrub(el) {
		el.addEventListener('pointerdown', (e) => {
			if (e.button !== 0 || e.target.closest('.tl-clip, .tl-key, .tl-mark, .tl-work-edge, button, input')) return;
			if (e.shiftKey && el !== ruler) return lasso(e);
			engine.animPause();
			const rect = laneRect();
			const at = (ev) => engine.animSeek(snap(timeAt(ev.clientX, rect), el === ruler ? ev : { altKey: true }, null));
			at(e);
			drag(e, el, {
				move: at,
				end: (moved) => {
					if (!moved && el !== ruler && (sel.clips.size || sel.key || sel.param || sel.marker || sel.lane)) pick();
					else sync();
				},
			});
		});
	}

	function lasso(e) {
		const box = h('div', { class: 'tl-lasso' });
		const before = new Set(sel.clips);
		let hit = before;
		document.body.append(box);
		const x0 = e.clientX;
		const y0 = e.clientY;
		drag(e, scroller, {
			move: (ev) => {
				const l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY), r = Math.max(x0, ev.clientX), b = Math.max(y0, ev.clientY);
				box.style.cssText = `left:${toCss(l)}px;top:${toCss(t)}px;width:${toCss(r - l)}px;height:${toCss(b - t)}px`;
				hit = new Set(before);
				for (const [id, { el }] of blocks) {
					const q = screenRect(el);
					if (q.right >= l && q.left <= r && q.bottom >= t && q.top <= b) hit.add(id);
					el.classList.toggle('is-sel', hit.has(id));
				}
			},
			end: () => {
				box.remove();
				pickMany(hit);
			},
		});
	}

	scrub(ruler);
	ruler.addEventListener('contextmenu', (e) => {
		e.preventDefault();
		const t = round(timeAt(e.clientX));
		const w = anim().work;
		openMenu(e.clientX, e.clientY, [
			{ label: 'Метка здесь', icon: 'flag', key: 'M', run: () => addMarker(t) },
			'-',
			{ label: 'Начало отрезка здесь', icon: 'caret-right', key: 'I', run: () => setWork(t, w && w.b > t + 0.2 ? w.b : anim().dur) },
			{ label: 'Конец отрезка здесь', icon: 'caret-left', key: 'O', run: () => setWork(w && w.a < t - 0.2 ? w.a : 0, t) },
			{ label: 'Играть всю анимацию', icon: 'x', key: 'X', disabled: !w, run: () => setWork(null) },
		]);
	});

	function setWork(a, b) {
		engine.animSetWork(a, b);
		sync();
	}

	function addMarker(t) {
		engine._histFlush();
		pick({ marker: engine.animAddMarker(t, '') });
	}

	function addShot() {
		const key = engine.animAddKey();
		pick({ key });
		say(engine.animKeys.length < 2 ? 'Ракурс записан. Передвиньте курсор времени, поверните сцену и запишите второй' : 'Ракурс записан', 'info', engine.animKeys.length < 2 ? 3200 : 1400);
	}

	async function clearAll() {
		const ok = await app.ui.choose({ title: 'Очистить таймлайн?', text: 'Удалятся все блоки, ключи и метки. Вернуть их можно через Ctrl+Z.', buttons: [{ label: 'Не очищать', value: false }, { label: 'Очистить', variant: 'primary', value: true }] });
		if (!ok) return;
		engine.animClear();
		pick();
	}

	async function applyScenario(plan) {
		if (!engine.animIsEmpty()) {
			const ok = await app.ui.choose({ title: 'Заменить анимацию?', text: 'Сценарий займёт весь таймлайн, текущие блоки и ключи уйдут. Вернуть их можно через Ctrl+Z.', buttons: [{ label: 'Оставить свою', value: false }, { label: 'Заменить', variant: 'primary', value: true }] });
			if (!ok) return;
		}
		closeShelf();
		if (!isOpen()) toggle(true);
		engine.animScenario(plan.id);
		setZoom(1);
		pick();
		engine.animPlay();
	}

	function closeShelf() {
		shelf.hidden = true;
		shelf.dataset.kind = '';
		addBtn.classList.remove('is-active');
		plansBtn.classList.remove('is-active');
	}

	function toggleShelf(kind) {
		if (!shelf.hidden && shelf.dataset.kind === kind) return closeShelf();
		closeShelf();
		shelf.dataset.kind = kind;
		shelf.hidden = false;
		(kind === 'effects' ? addBtn : plansBtn).classList.add('is-active');
		if (kind === 'scenarios') shelf.replaceChildren(createScenarioGrid(applyScenario));
		else {
			shelf.replaceChildren(h('div', { class: 'tl-chips' }, TIMELINE_LAYERS.map((id) => {
				const info = layerInfo(id);
				const chip = h('button', { type: 'button', class: 'tl-chip', 'data-tip': info.hint, 'data-tip-pos': 'top' }, h('span', { class: 'ic-wrap', html: icon(info.icon || 'sparkle', 14) }), h('span', {}, info.name));
				chip.addEventListener('click', () => {
					closeShelf();
					addClip(id);
				});
				return chip;
			})));
		}
		shelf.scrollTop = 0;
	}

	function addClip(id, opts) {
		folded.delete(id);
		const clip = engine.animAddClip(id, opts);
		engine.animSeek(engine.animT);
		pick({ clip });
		blocks.get(clip.id)?.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		return clip;
	}

	const copy = () => {
		clipboard = pickedClips().map((c) => ({ ...c }));
		if (clipboard.length) say(clipboard.length > 1 ? `Скопировано блоков: ${clipboard.length}` : 'Блок скопирован', 'info', 1400);
	};
	const paste = (t) => pickMany(engine.animPasteClips(clipboard, t).map((c) => c.id));
	const duplicate = () => pickMany(pickedClips().map((c, i) => engine.animDuplicateClip(c.id, i > 0)).filter(Boolean).map((c) => c.id));
	const setOff = (off) => {
		for (const c of pickedClips()) engine.animUpdateClip(c.id, { off });
		engine.animSeek(engine.animT);
		sync();
	};
	const split = () => {
		const part = sel.clip && engine.animSplitClip(sel.clip.id, engine.animT);
		if (part) pick({ clip: part });
		else say('Выберите блок и поставьте курсор времени туда, где его резать', 'info', 2400);
	};

	function remove() {
		if (sel.clips.size) for (const c of pickedClips()) lane(c.layerId).lock || engine.animRemoveClip(c.id);
		else if (sel.key) engine.animRemoveKey(sel.key);
		else if (sel.param) engine.animParamRemove(sel.param.id, sel.param.key);
		else if (sel.marker) engine.animRemoveMarker(sel.marker);
		else return false;
		pick();
		engine.animSeek(engine.animT);
		return true;
	}

	function jump(dir) {
		const A = anim();
		const points = [0, A.dur, ...engine.animClips.flatMap((c) => [c.start, c.start + c.dur]), ...engine.animKeys.map((k) => k.t), ...engine.animTracks.flatMap((tr) => tr.keys.map((k) => k.t)), ...(A.markers || []).map((m) => m.t)];
		const cur = engine.animT;
		const next = points.filter((t) => (dir > 0 ? t > cur + 0.02 : t < cur - 0.02)).sort((a, b) => (a - b) * dir)[0];
		if (next !== undefined) goTo(next);
	}

	function clipMenu(clip, x, y) {
		if (!sel.clips.has(clip.id)) pick({ clip });
		const many = sel.clips.size > 1;
		const off = pickedClips().every((c) => c.off);
		openMenu(x, y, [
			{ label: 'Копировать', icon: 'copy', key: 'Ctrl+C', run: copy },
			{ label: 'Дублировать', icon: 'copy-simple', key: 'Ctrl+D', run: duplicate },
			{ label: 'Разрезать по курсору', icon: 'scissors', key: 'S', disabled: many, run: split },
			{ label: off ? 'Включить' : 'Выключить', icon: off ? 'eye' : 'eye-slash', run: () => setOff(!off) },
			'-',
			{ label: 'Удалить', icon: 'trash', danger: true, key: 'Del', run: remove },
		]);
	}

	function laneMenu(id, x, y) {
		const state = lane(id);
		const isCam = id === 'camera';
		const set = (patch) => {
			engine.animSetLane(id, patch);
			engine.animSeek(engine.animT);
			sync();
		};
		openMenu(x, y, [
			isCam ? { label: 'Записать ракурс', icon: 'plus', key: 'C', run: addShot } : TIMELINE_LAYERS.includes(id) ? { label: 'Добавить блок', icon: 'plus', run: () => addClip(id) } : null,
			{ label: state.mute ? 'Включить дорожку' : 'Заглушить дорожку', icon: state.mute ? 'eye' : 'eye-slash', run: () => set({ mute: !state.mute }) },
			isCam ? null : { label: state.solo ? 'Показать все дорожки' : 'Оставить только её', icon: 'target', run: () => set({ solo: !state.solo }) },
			isCam ? null : { label: state.lock ? 'Открепить' : 'Закрепить от сдвига', icon: state.lock ? 'lock-simple-open' : 'lock-simple', run: () => set({ lock: !state.lock }) },
			'-',
			{ label: 'Удалить дорожку', icon: 'trash', danger: true, run: () => dropLane(id) },
		]);
	}

	function dropLane(id) {
		engine._histFlush();
		const A = anim();
		if (id === 'camera') A.keys = [];
		else {
			for (const tr of [...engine.animTracks]) if (engine.animTrackLayer(tr.id) === id) engine._trackDrop(tr);
			A.clips = engine.animClips.filter((c) => c.layerId !== id);
		}
		engine.animSeek(engine.animT);
		engine.touch();
		engine.emit();
		pick();
	}

	function headOf(id, name, glyph, { tools = [], caret, sub, onClick } = {}) {
		const state = lane(id);
		const mute = h('button', { type: 'button', class: 'tl-tool' + (state.mute ? ' is-on' : ''), 'aria-label': state.mute ? 'Включить дорожку' : 'Заглушить дорожку', 'data-tip': state.mute ? 'Включить дорожку' : 'Заглушить дорожку', html: icon(state.mute ? 'eye-slash' : 'eye', 13) });
		mute.addEventListener('click', () => {
			engine.animSetLane(id, { mute: !state.mute });
			engine.animSeek(engine.animT);
			sync();
		});
		const flags = [state.solo ? 'target' : '', state.lock ? 'lock-simple' : ''].filter(Boolean).map((name) => h('span', { class: 'tl-flag', html: icon(name, 12) }));
		const head = h('div', { class: 'tl-head' + (sel.lane === id ? ' is-sel' : '') }, caret || h('span', { class: 'tl-caret' }), h('span', { class: 'ic-wrap tl-head-ic', html: icon(glyph, 14) }), h('span', { class: 'tl-name' }, name, sub ? h('small', {}, sub) : null), h('span', { class: 'tl-tools' }, flags, tools, id ? mute : null));
		if (id) {
			head.addEventListener('contextmenu', (e) => {
				e.preventDefault();
				laneMenu(id, e.clientX, e.clientY);
			});
		}
		if (onClick) {
			head.classList.add('is-click');
			head.addEventListener('click', (e) => e.target.closest('button') || onClick());
		}
		return head;
	}

	const toolBtn = (name, tip, run) => {
		const b = h('button', { type: 'button', class: 'tl-tool', 'aria-label': tip, 'data-tip': tip, html: icon(name, 13) });
		b.addEventListener('click', run);
		return b;
	};

	function keyDot(key, { cls = '', tip, onPick, onMove, onEnd, onMenu, locked }) {
		const dot = h('button', { type: 'button', class: 'tl-key ' + cls, style: { left: pct(key.t / anim().dur) }, 'data-tip': tip, 'data-tip-pos': 'top', 'aria-label': tip }, h('i'));
		dot.addEventListener('pointerdown', (e) => {
			if (e.button !== 0) return;
			engine.animPause();
			onPick();
			engine.animSeek(key.t);
			if (locked) return;
			const rect = laneRect();
			const skip = new Set([key]);
			drag(e, dot, {
				move: (ev) => {
					onMove(snap(timeAt(ev.clientX, rect), ev, skip));
					dot.style.left = pct(key.t / anim().dur);
					engine.animSeek(key.t);
				},
				end: (moved) => {
					if (moved) onEnd?.();
					sync();
				},
			});
		});
		dot.addEventListener('contextmenu', (e) => {
			e.preventDefault();
			e.stopPropagation();
			onPick();
			onMenu(e.clientX, e.clientY);
		});
		keyDots.set(key, dot);
		return dot;
	}

	const shots = [['orbit', 'Облёт вокруг', 'arrows-clockwise'], ['push', 'Наезд', 'arrows-in'], ['pull', 'Отъезд', 'arrows-out-simple'], ['rise', 'Подъём', 'arrows-vertical'], ['arc', 'Дуга', 'path']];
	const shotMenu = (x, y) => openMenu(x, y, shots.map(([id, label, glyph]) => ({ label, icon: glyph, run: () => applyShot(id) })));
	function applyShot(id) {
		engine.animCamPreset(id);
		pick();
	}

	function cameraRow() {
		const keys = engine.animKeys;
		const body = h('div', { class: 'tl-lane tl-cam' });
		if (keys.length > 1) body.append(h('span', { class: 'tl-span', style: { left: pct(keys[0].t / anim().dur), width: pct((keys.at(-1).t - keys[0].t) / anim().dur) } }));
		for (const key of keys) {
			body.append(keyDot(key, {
				cls: 'is-' + (key.ease || 'smooth'),
				tip: `Ракурс, ${timecode(key.t)}`,
				onPick: () => pick({ key }),
				onMove: (t) => engine.animMoveKey(key, t),
				onMenu: (x, y) => openMenu(x, y, [
					{ label: 'Записать сюда текущий ракурс', icon: 'camera', run: () => { engine._histFlush(); engine.animUpdateKey(key); } },
					'-',
					{ label: 'Удалить', icon: 'trash', danger: true, key: 'Del', run: remove },
				]),
			}));
		}
		scrub(body);
		const wand = toolBtn('magic-wand', 'Готовые движения камеры', (e) => {
			const r = screenRect(e.currentTarget);
			shotMenu(r.left, r.bottom + 4);
		});
		return row('camera', headOf('camera', 'Камера', 'video-camera', { tools: [wand] }), body);
	}

	function row(id, head, body, cls = '') {
		const state = lane(id);
		return h('div', { class: 'tl-row ' + cls + (state.mute ? ' is-muted' : '') + (state.lock ? ' is-locked' : ''), 'data-lane': id }, head, body);
	}

	const bones = h('canvas', { class: 'tl-bones' });
	function boneRow() {
		const ctl = app.anim;
		const clip = ctl.clips[ctl.clipIndex];
		const body = h('div', { class: 'tl-lane tl-model' }, bones);
		scrub(body);
		const caret = h('button', { type: 'button', class: 'tl-caret', 'aria-expanded': String(bonesOpen), 'aria-label': 'Показать движение отдельных костей', html: icon('caret-down', 12) });
		caret.addEventListener('click', () => {
			bonesOpen = !bonesOpen;
			sync(true);
		});
		const head = headOf('', 'Анимация модели', 'cube', { caret, sub: clip ? `${clip.name || 'Клип'} · ${clip.duration.toFixed(1)} с` : '', onClick: () => pick({ lane: 'model' }) });
		head.classList.toggle('is-sel', sel.lane === 'model');
		return row('', head, body, 'tl-model-row');
	}

	function drawBones() {
		const ctl = app.anim;
		const clip = ctl.has && ctl.clips[ctl.clipIndex];
		if (!clip || !bones.isConnected) return;
		let act;
		try {
			act = clipActivity(clip);
		} catch (_) {
			act = null;
		}
		const list = bonesOpen && act?.bones.length ? act.bones.slice(0, 12).map((b) => [b.name, b.vals]) : [['', act?.total || new Float32Array([0.35, 0.35])]];
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const rowH = list.length > 1 ? 16 : 24;
		const W = Math.min(4096, Math.max(200, Math.round((bones.parentElement.clientWidth || 600) * ratio)));
		bones.width = W;
		bones.height = Math.round(list.length * rowH * ratio);
		bones.style.height = list.length * rowH + 'px';
		const g = bones.getContext('2d');
		const css = getComputedStyle(panel);
		const ink = css.getPropertyValue('--text-dim').trim();
		const faint = css.getPropertyValue('--text-faint').trim();
		const dur = anim().dur;
		const period = Math.max(0.05, clip.duration / Math.max(0.1, ctl.speed || 1));
		list.forEach(([name, vals], r) => {
			const y = r * rowH * ratio;
			const tall = (rowH - 6) * ratio;
			g.fillStyle = ink;
			g.beginPath();
			g.moveTo(0, y + tall + 3 * ratio);
			for (let x = 0; x <= W; x += 2) {
				const phase = (((x / W) * dur) % period) / period;
				g.lineTo(x, y + 3 * ratio + tall * (1 - Math.pow(vals[Math.min(vals.length - 1, Math.floor(phase * (vals.length - 1)))], 0.75)));
			}
			g.lineTo(W, y + tall + 3 * ratio);
			g.globalAlpha = 0.34;
			g.fill();
			g.globalAlpha = 0.5;
			g.fillStyle = faint;
			for (let k = 1; k * period < dur; k++) g.fillRect(Math.round(((k * period) / dur) * W), y, ratio, rowH * ratio);
			if (!name) return;
			g.globalAlpha = 1;
			g.fillStyle = ink;
			g.font = `${Math.round(10 * ratio)}px ${css.fontFamily}`;
			g.textBaseline = 'middle';
			g.fillText(name, 6 * ratio, y + (rowH / 2) * ratio);
		});
		g.globalAlpha = 1;
	}

	function videoRow() {
		const body = h('div', { class: 'tl-lane tl-video' });
		const d = engine.pm.duration;
		const from = anim().videoFrom || 0;
		if (engine._videoFollows()) {
			for (let t = -(((from % d) + d) % d); t < anim().dur; t += d) {
				const a = Math.max(0, t);
				const b = Math.min(anim().dur, t + d);
				if (b > a) body.append(h('span', { class: 'tl-reel', style: { left: pct(a / anim().dur), width: pct((b - a) / anim().dur) } }));
			}
		}
		scrub(body);
		const head = headOf('', 'Видео', 'film-strip', { sub: engine._videoFollows() ? '' : 'идёт само', onClick: () => pick({ lane: 'video' }) });
		head.classList.toggle('is-sel', sel.lane === 'video');
		return row('', head, body, 'tl-video-row');
	}

	function clipBlock(clip, info) {
		const dur = anim().dur;
		const isMorph = clip.layerId === 'morph';
		const form = isMorph ? engine.animMorphForms().find((f) => f.key === clip.form) : null;
		const env = h('span', { class: 'tl-env', html: envelopeSvg(clip) });
		const size = h('span', { class: 'tl-clip-len' }, clip.dur.toFixed(1));
		const left = h('span', { class: 'tl-edge is-left' });
		const right = h('span', { class: 'tl-edge is-right' });
		const fadeIn = isMorph ? null : h('span', { class: 'tl-fade is-in', 'data-tip': 'Нарастание: тяните вправо', 'data-tip-pos': 'top' });
		const fadeOut = isMorph ? null : h('span', { class: 'tl-fade is-out', 'data-tip': 'Затухание: тяните влево', 'data-tip-pos': 'top' });
		const el = h('div', { class: 'tl-clip' + (clip.off ? ' is-off' : ''), role: 'button', 'aria-label': info.name }, env, h('span', { class: 'tl-clip-name' }, form ? form.name : info.name), size, left, right, fadeIn, fadeOut);
		const place = () => {
			el.style.left = pct(clip.start / dur);
			el.style.width = pct(clip.dur / dur);
			size.textContent = clip.dur.toFixed(1);
			if (fadeIn) fadeIn.style.left = pct(clip.fadeIn / clip.dur);
			if (fadeOut) fadeOut.style.right = pct(clip.fadeOut / clip.dur);
		};
		place();
		const locked = () => lane(clip.layerId).lock;
		const skip = new Set([clip.id]);

		el.addEventListener('contextmenu', (e) => {
			e.preventDefault();
			e.stopPropagation();
			clipMenu(clip, e.clientX, e.clientY);
		});
		el.addEventListener('dblclick', () => TIMELINE_LAYERS.includes(clip.layerId) && onOpenEffect(clip.layerId));
		el.addEventListener('pointerdown', (e) => {
			if (e.button !== 0) return;
			engine.animPause();
			if (e.shiftKey || e.ctrlKey || e.metaKey) {
				e.preventDefault();
				toggleClip(clip);
				return;
			}
			if (!sel.clips.has(clip.id)) pick({ clip });
			else if (sel.clip !== clip) pickMany(new Set([...sel.clips].filter((id) => id !== clip.id).concat(clip.id)));
			if (locked()) return;
			const group = pickedClips().filter((c) => !lane(c.layerId).lock);
			const from = new Map(group.map((c) => [c, c.start]));
			const first = Math.min(...group.map((c) => c.start));
			const last = Math.max(...group.map((c) => c.start + c.dur));
			const width = laneRect().width;
			const held = new Set(group.map((c) => c.id));
			drag(e, el, {
				start: () => engine._histFlush(),
				move: (ev, dx) => {
					const base = from.get(clip);
					const want = base + (dx / Math.max(1, width)) * dur;
					const byStart = snap(want, ev, held);
					const byEnd = snap(want + clip.dur, ev, held) - clip.dur;
					const best = byStart !== want && (byEnd === want || Math.abs(byStart - want) <= Math.abs(byEnd - want)) ? byStart : byEnd;
					const shift = Math.max(-first, Math.min(dur - last, best - base));
					for (const c of group) {
						c.start = from.get(c) + shift;
						blocks.get(c.id)?.place();
					}
					engine.animApply(engine.animT);
				},
				end: (moved) => {
					if (moved) for (const c of group) engine.animUpdateClip(c.id, { start: round(c.start) });
					sync();
				},
			});
		});

		const grabEdge = (handle, apply) => {
			handle?.addEventListener('pointerdown', (e) => {
				if (e.button !== 0) return;
				engine.animPause();
				pick({ clip });
				if (locked()) return e.stopPropagation();
				const rect = laneRect();
				const was = { ...clip };
				drag(e, handle, {
					start: () => engine._histFlush(),
					move: (ev, dx) => {
						apply(was, (dx / Math.max(1, rect.width)) * dur, ev);
						place();
						env.innerHTML = envelopeSvg(clip);
						engine.animApply(engine.animT);
					},
					end: (moved) => {
						if (moved) engine.animUpdateClip(clip.id, { start: round(clip.start), dur: round(clip.dur), fadeIn: clip.fadeIn, fadeOut: clip.fadeOut });
						sync();
					},
				});
			});
		};
		grabEdge(left, (was, dt, ev) => {
			const end = was.start + was.dur;
			clip.start = Math.max(0, Math.min(end - 0.2, snap(was.start + dt, ev, skip)));
			clip.dur = end - clip.start;
		});
		grabEdge(right, (was, dt, ev) => {
			clip.dur = Math.max(0.2, Math.min(dur, snap(was.start + was.dur + dt, ev, skip)) - clip.start);
		});
		grabEdge(fadeIn, (was, dt) => {
			clip.fadeIn = Math.max(0, Math.min(clip.dur - clip.fadeOut, was.fadeIn + dt));
		});
		grabEdge(fadeOut, (was, dt) => {
			clip.fadeOut = Math.max(0, Math.min(clip.dur - clip.fadeIn, was.fadeOut - dt));
		});
		blocks.set(clip.id, { el, clip, place, live: null });
		return el;
	}

	function effectRows(id) {
		const info = layerInfo(id);
		const clips = engine.animClips.filter((c) => c.layerId === id);
		const tracks = engine.animTracks.filter((tr) => engine.animTrackLayer(tr.id) === id);
		const body = h('div', { class: 'tl-lane tl-fx' }, clips.map((c) => clipBlock(c, info)));
		if (!clips.length && tracks.length && id !== 'scene' && !tracks.some((tr) => tr.id.endsWith('.amount'))) body.append(h('span', { class: 'tl-lane-note' }, engine.state.layers[id]?.on ? 'Эффект включён всё время' : 'Эффект выключен'));
		scrub(body);
		body.addEventListener('contextmenu', (e) => {
			e.preventDefault();
			const t = round(timeAt(e.clientX));
			openMenu(e.clientX, e.clientY, [
				TIMELINE_LAYERS.includes(id) ? { label: 'Добавить блок здесь', icon: 'plus', run: () => addClip(id, { start: t }) } : null,
				{ label: 'Вставить сюда', icon: 'clipboard-text', key: 'Ctrl+V', disabled: !clipboard.length, run: () => paste(t) },
				{ label: 'Курсор сюда', icon: 'cursor', run: () => goTo(t) },
			]);
		});
		let caret = null;
		if (tracks.length) {
			caret = h('button', { type: 'button', class: 'tl-caret', 'aria-expanded': String(!folded.has(id)), 'aria-label': 'Показать или скрыть ключи', html: icon('caret-down', 12) });
			caret.addEventListener('click', () => {
				if (folded.has(id)) folded.delete(id);
				else folded.add(id);
				sync(true);
			});
		}
		const tools = TIMELINE_LAYERS.includes(id) ? [toolBtn('plus', 'Добавить блок там, где курсор времени', () => addClip(id))] : [];
		const out = [row(id, headOf(id, info.name, info.icon || 'sparkle', { caret, tools, onClick: engine.state.layers[id] ? () => onOpenEffect(id) : null }), body)];
		if (!folded.has(id)) for (const tr of tracks) out.push(trackRow(tr, id));
		return out;
	}

	const readouts = [];
	function trackRow(tr, layerId) {
		const info = params.info(tr.id);
		const dur = anim().dur;
		const curve = h('span', { class: 'tl-track-curve', html: trackSvg(tr.keys, dur, ...trackRange(tr.keys)) });
		const body = h('div', { class: 'tl-lane tl-track' }, curve);
		for (const key of tr.keys) {
			body.append(keyDot(key, {
				cls: key.e === 'hold' ? 'is-hold' : '',
				locked: lane(layerId).lock,
				tip: `${info.label}: ${params.show(tr.id, key.v)}`,
				onPick: () => pick({ param: { id: tr.id, key } }),
				onMove: (t) => {
					engine.animParamMove(tr.id, key, t);
					curve.innerHTML = trackSvg(tr.keys, dur, ...trackRange(tr.keys));
				},
				onEnd: () => engine.animParamSettle(tr.id, key),
				onMenu: (x, y) => openMenu(x, y, [
					{ label: 'Удалить ключ', icon: 'trash', danger: true, key: 'Del', run: remove },
					{ label: 'Убрать все ключи параметра', icon: 'broom', danger: true, run: () => { engine.animTrackRemove(tr.id); pick(); } },
				]),
			}));
		}
		scrub(body);
		body.addEventListener('dblclick', (e) => {
			if (e.target.closest('.tl-key')) return;
			const key = engine.animParamKey(tr.id, round(timeAt(e.clientX)));
			if (key) pick({ param: { id: tr.id, key } });
		});
		const value = h('span', { class: 'tl-value' });
		readouts.push(() => {
			const target = engine._trackTarget(tr.id);
			const text = target ? params.show(tr.id, target[0][target[1]]) : '';
			if (value.textContent !== text) value.textContent = text;
		});
		const head = h('div', { class: 'tl-head tl-sub' }, h('span', { class: 'tl-name' }, info.label), value);
		return row(layerId, head, body, 'tl-track-row');
	}

	function emptyRow() {
		return h('div', { class: 'tl-empty' },
			h('p', { class: 'tl-empty-text' }, 'Начните со сценария или добавьте свой блок: кнопка «Эффект» или плюс в списке слева. Любой ползунок оживает ромбиком рядом с ним.'),
			createScenarioGrid(applyScenario)
		);
	}

	function rulerLabel(t, step) {
		const m = Math.floor(t / 60);
		const s = t - m * 60;
		if (step >= 1) return m + ':' + String(Math.round(s)).padStart(2, '0');
		const d = step >= 0.1 ? 1 : 2;
		return m + ':' + s.toFixed(d).padStart(d + 3, '0');
	}

	function drawRuler() {
		const dur = anim().dur;
		const scale = toCss(laneRect().width || 600) / dur;
		const major = RULER_STEPS.find((x) => x * scale >= 78) || 120;
		const minor = major / RULER_PARTS[major];
		const list = [];
		for (let i = 0; i <= Math.floor(dur / minor + 1e-6); i++) {
			const t = Math.round(i * minor * 1000) / 1000;
			const big = i % RULER_PARTS[major] === 0;
			if (!big && minor * scale < 7) continue;
			list.push(h('span', { class: 'tl-tick' + (big ? ' is-big' : ''), style: { left: pct(t / dur) } }, big && ((dur - t) / dur) * laneRect().width > 62 * uiZoom() ? rulerLabel(t, major) : null));
		}
		ticks.replaceChildren(...list, h('span', { class: 'tl-tick is-big is-end', style: { left: '100%' } }, rulerLabel(dur, Number.isInteger(dur) ? 1 : 0.1)));
		grid.style.setProperty('--tl-cell', pct(major / dur));
	}

	function drawMarkers() {
		const A = anim();
		markers.replaceChildren(...(A.markers || []).map((m) => {
			const el = h('button', { type: 'button', class: 'tl-mark' + (sel.marker === m ? ' is-sel' : ''), style: { left: pct(m.t / A.dur) }, 'aria-label': m.name || 'Метка', 'data-tip': m.name || 'Метка', 'data-tip-pos': 'top' }, h('i'), m.name ? h('span', {}, m.name) : null);
			el.addEventListener('pointerdown', (e) => {
				if (e.button !== 0) return;
				pick({ marker: m });
				const rect = laneRect();
				drag(e, el, {
					start: () => engine._histFlush(),
					move: (ev) => {
						m.t = round(snap(timeAt(ev.clientX, rect), ev, new Set([m])));
						el.style.left = pct(m.t / A.dur);
					},
					end: (moved) => {
						if (moved) engine.animUpdateMarker(m, { t: m.t });
						else goTo(m.t);
						sync();
					},
				});
			});
			el.addEventListener('contextmenu', (e) => {
				e.preventDefault();
				e.stopPropagation();
				pick({ marker: m });
				openMenu(e.clientX, e.clientY, [{ label: 'Удалить метку', icon: 'trash', danger: true, key: 'Del', run: remove }]);
			});
			return el;
		}));
	}

	function drawWork() {
		const A = anim();
		workArea.hidden = !A.work;
		workArea.replaceChildren();
		if (!A.work) return;
		const show = (w) => {
			workArea.style.left = pct(w.a / A.dur);
			workArea.style.width = pct((w.b - w.a) / A.dur);
		};
		show(A.work);
		for (const side of ['a', 'b']) {
			const edge = h('span', { class: 'tl-work-edge is-' + side, 'data-tip': side === 'a' ? 'Начало отрезка' : 'Конец отрезка' });
			edge.addEventListener('pointerdown', (e) => {
				const rect = laneRect();
				const next = { ...A.work };
				drag(e, edge, {
					move: (ev) => {
						const t = snap(timeAt(ev.clientX, rect), ev);
						if (side === 'a') next.a = Math.min(t, next.b - 0.2);
						else next.b = Math.max(t, next.a + 0.2);
						show(next);
					},
					end: (moved) => moved && setWork(next.a, next.b),
				});
			});
			workArea.append(edge);
		}
	}

	let shownPlay = null;
	let shownTime = '';
	function syncTime() {
		const dur = anim().dur;
		const part = Math.max(0, Math.min(1, engine.animT / dur));
		if (zoom > 1 && engine.animPlaying && !busy) {
			const view = scroller.clientWidth - headWidth();
			const x = LANE_PAD + part * (view * zoom - 2 * LANE_PAD);
			if (x < scroller.scrollLeft + view * 0.04 || x > scroller.scrollLeft + view * 0.92) scroller.scrollLeft = Math.max(0, x - view * 0.12);
		}
		needle.style.left = pct(part);
		playhead.style.left = pct(part);
		const text = timecode(engine.animT);
		if (text !== shownTime) now.textContent = shownTime = text;
		for (const b of blocks.values()) {
			const live = !b.clip.off && engine.animT >= b.clip.start && engine.animT <= b.clip.start + b.clip.dur;
			if (live !== b.live) b.el.classList.toggle('is-live', (b.live = live));
		}
		for (const show of readouts) show();
		params.follow();
		if (shownPlay === engine.animPlaying) return;
		shownPlay = engine.animPlaying;
		playBtn.replaceChildren(h('span', { class: 'ic-wrap', html: icon(shownPlay ? 'pause' : 'play', 17) }));
		panel.classList.toggle('is-playing', shownPlay);
	}

	function repair() {
		const A = anim();
		const ids = new Set(engine.animClips.map((c) => c.id));
		for (const id of [...sel.clips]) if (!ids.has(id)) sel.clips.delete(id);
		if (sel.clip) sel.clip = engine.animClips.find((c) => c.id === sel.clip.id) || pickedClips()[0] || null;
		if (sel.key && !engine.animKeys.includes(sel.key)) sel.key = engine.animKeys.find((k) => k.t === sel.key.t) || null;
		if (sel.param) {
			const { id, key } = sel.param;
			const keys = engine.animTrack(id)?.keys || [];
			if (!keys.includes(key)) {
				const same = keys.find((k) => k.t === key.t);
				sel.param = same ? { id, key: same } : null;
			}
		}
		if (sel.marker && !A.markers?.includes(sel.marker)) sel.marker = null;
	}

	let lastObjects = [];
	function sync(force) {
		if (panel.hidden) return;
		if (!engine.active && isOpen()) return toggle(false);
		const A = anim();
		repair();
		if (document.activeElement !== length) length.value = String(Math.round(A.dur * 10) / 10);
		length.style.width = Math.max(1, length.value.length) + 'ch';
		loopBtn.classList.toggle('is-active', !!A.loop);
		snapBtn.classList.toggle('is-active', A.snap !== false);
		speedBtn.textContent = (A.speed || 1) + '×';
		speedBtn.classList.toggle('is-active', (A.speed || 1) !== 1);
		recBtn.disabled = engine.recording;
		if (!busy) {
			const empty = engine.animIsEmpty();
			const shape = { dur: A.dur, clips: A.clips, keys: A.keys.map((k) => [k.t, k.ease]), tracks: engine.animTracks.map((tr) => [tr.id, tr.keys]), markers: A.markers, work: A.work, lanes: A.lanes, video: engine._videoFollows() && [A.videoFrom, engine.pm.duration], on: engine.animTracks.map((tr) => engine.state.layers[engine.animTrackLayer(tr.id)]?.on && !engine.animClips.length) };
			const signature = JSON.stringify(shape) + engine.videoLoaded + app.anim.has + app.anim.clipIndex + bonesOpen + sel.lane;
			const objects = [...A.clips, ...A.keys, ...engine.animTracks.flatMap((tr) => tr.keys)];
			if (force || signature !== drawn || objects.length !== lastObjects.length || objects.some((o, i) => o !== lastObjects[i])) {
				drawn = signature;
				lastObjects = objects;
				draw(empty);
			}
		}
		for (const [id, { el }] of blocks) el.classList.toggle('is-sel', sel.clips.has(id));
		for (const [key, el] of keyDots) el.classList.toggle('is-sel', key === sel.key || key === sel.param?.key);
		for (const el of markers.children) el.classList.toggle('is-sel', !!sel.marker && el === markers.children[A.markers.indexOf(sel.marker)]);
		syncTime();
		onSync();
	}

	function draw(empty) {
		blocks.clear();
		keyDots.clear();
		readouts.length = 0;
		const order = [...new Set([...engine.animClips.map((c) => c.layerId), ...engine.animTracks.map((tr) => engine.animTrackLayer(tr.id))])];
		const top = scroller.scrollTop;
		rows.replaceChildren(
			cameraRow(),
			...(app.anim.has ? [boneRow()] : []),
			...(engine.videoLoaded ? [videoRow()] : []),
			...order.flatMap(effectRows),
			...(empty ? [emptyRow()] : [])
		);
		scroller.scrollTop = top;
		panel.classList.toggle('is-empty', empty);
		drawRuler();
		drawMarkers();
		drawWork();
		drawBones();
	}

	function toggle(on = !isOpen()) {
		on = !!on;
		if (on === isOpen()) return;
		clearTimeout(closing);
		closeMenu();
		closeShelf();
		if (on) {
			panel.classList.remove('is-out');
			panel.hidden = false;
			setHeight(height);
		} else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) panel.hidden = true;
		else {
			panel.classList.add('is-out');
			closing = setTimeout(() => {
				panel.hidden = true;
				panel.classList.remove('is-out');
			}, 440);
		}
		engine.animOpen(on);
		shell.classList.toggle('fx-anim-active', on);
		liftScene(true);
		if (!on) clearPick();
		onToggle(on);
		if (on) requestAnimationFrame(() => sync(true));
		params.follow();
	}

	function keys(e) {
		const mod = e.ctrlKey || e.metaKey;
		const code = e.code;
		if (mod && code === 'KeyA') return pickMany(new Set(engine.animClips.map((c) => c.id))), true;
		if (mod && code === 'KeyC' && sel.clips.size) return copy(), true;
		if (mod && code === 'KeyV' && clipboard.length) return paste(engine.animT), true;
		if (mod && code === 'KeyD' && sel.clips.size) return duplicate(), true;
		if (code === 'Delete' || code === 'Backspace') return remove();
		if (e.altKey && (code === 'ArrowLeft' || code === 'ArrowRight')) return nudge(code === 'ArrowLeft' ? -0.1 : 0.1);
		if (mod || e.altKey) return false;
		const t = engine.animT;
		const w = anim().work;
		if (code === 'KeyI') return setWork(t, w && w.b > t + 0.2 ? w.b : anim().dur), true;
		if (code === 'KeyO') return setWork(w && w.a < t - 0.2 ? w.a : 0, t), true;
		if (code === 'KeyX' && w) return setWork(null), true;
		if (code === 'Comma' || code === 'Period') return jump(code === 'Period' ? 1 : -1), true;
		if (code === 'KeyC') return addShot(), true;
		if (code === 'KeyM') return addMarker(t), true;
		if (code === 'KeyS') return split(), true;
		if (code === 'Home' || code === 'End') return goTo(code === 'Home' ? 0 : anim().dur), true;
		if (code === 'ArrowLeft' || code === 'ArrowRight') return goTo(t + (code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 0.1)), true;
		return false;
	}

	function nudge(d) {
		if (sel.clips.size) for (const c of pickedClips()) lane(c.layerId).lock || engine.animUpdateClip(c.id, { start: c.start + d });
		else if (sel.key) engine.animMoveKey(sel.key, sel.key.t + d);
		else if (sel.param) engine.animParamMove(sel.param.id, sel.param.key, sel.param.key.t + d);
		else return false;
		engine.animSeek(engine.animT);
		sync();
		return true;
	}

	const typing = (t) => !!t?.closest?.('input:not([type=range]), textarea, select, .custom-select-wrap, .custom-select-pop, .select');
	window.addEventListener('keydown', (e) => {
		if (!isOpen() || app.ui.workspace !== 'fx' || app.ui.dialog.open || typing(e.target)) return;
		if (e.target?.type === 'range' && /^(Arrow|Home|End)/.test(e.code)) return;
		if (!keys(e)) return;
		e.preventDefault();
		e.stopImmediatePropagation();
	}, true);

	const view = document.getElementById('viewport');
	view.addEventListener('pointerdown', (e) => {
		if (engine.animPlaying && !engine.animRec && engine.animKeys.length > 1 && !e.target.closest('.tl, .fx-bar, .popover, .media-bar')) engine.animPause();
	}, true);

	const carries = (e) => Array.from(e.dataTransfer?.types || []).includes(DRAG_MIME);
	function draggable(card, id, name) {
		card.draggable = true;
		card.addEventListener('dragstart', (e) => {
			e.dataTransfer.setData(DRAG_MIME, id);
			e.dataTransfer.setData('text/plain', name);
			e.dataTransfer.effectAllowed = 'copy';
			shell.classList.add('is-fx-dragging');
		});
		card.addEventListener('dragend', () => shell.classList.remove('is-fx-dragging'));
	}
	view.addEventListener('dragover', (e) => {
		if (!carries(e)) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = 'copy';
		panel.classList.toggle('is-drop', isOpen() && !!e.target.closest('.tl'));
	});
	view.addEventListener('dragleave', (e) => (!e.relatedTarget || !view.contains(e.relatedTarget)) && panel.classList.remove('is-drop'));
	view.addEventListener('drop', (e) => {
		if (!carries(e)) return;
		e.preventDefault();
		panel.classList.remove('is-drop');
		shell.classList.remove('is-fx-dragging');
		const id = e.dataTransfer.getData(DRAG_MIME);
		if (!TIMELINE_LAYERS.includes(id)) return;
		const inside = isOpen() && e.target.closest('.tl');
		if (!isOpen()) toggle(true);
		addClip(id, inside ? { start: round(timeAt(e.clientX)) } : undefined);
	});

	app.bus.on('fxanim', () => {
		if (panel.hidden) return;
		if (engine.animPlaying && shownPlay) syncTime();
		else sync();
	});
	app.bus.on('fx', () => sync());
	app.anim.onChange(() => sync());
	let raf = 0;
	new ResizeObserver(() => {
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(() => {
			if (panel.hidden) return;
			drawRuler();
			drawBones();
		});
	}).observe(scroller);

	function dismiss() {
		if (!isOpen()) return false;
		if (!shelf.hidden) closeShelf();
		else if (sel.clips.size || sel.key || sel.param || sel.marker || sel.lane) pick();
		else toggle(false);
		return true;
	}

	return { sel, pick, toggle, isOpen, dismiss, addClip, applyScenario, applyShot, shots, draggable, goTo, sync, split, duplicate, remove, setOff, pickedClips, phone };
}
