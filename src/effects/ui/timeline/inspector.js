import { h } from '../../../core/util.js';
import { icon } from '../../../ui/icons.js';
import { button, field, fxSlider as slider, iconButton, section, segmented, select, switchRow } from '../../../ui/ui-kit.js';
import { createAnimSettings } from '../../../ui/panels/anim.js';
import { CLIP_EASES, EASES, MORPH_EASE_IDS } from '../../state/easing.js';
import { MORPH_STYLES } from '../../state/options.js';
import { easeSvg, envelopeSvg, passSvg, shapeSvg } from './draw.js';
import { layerInfo } from './params.js';
import { createScenarioGrid } from './scenario-grid.js';

const DEG = Math.PI / 180;
const SHAPES = [
	['plateau', 'Ровно', 'Сила держится на одном уровне весь блок', {}],
	['ramp', 'Растёт', 'Сила растёт от нуля к концу блока', {}],
	['fall', 'Спадает', 'Сила падает от полной к концу блока', {}],
	['peak', 'Пик', 'Сила растёт к середине блока и падает', {}],
	['pulse', 'Волна', 'Сила плавно качается вверх и вниз', {}],
	['flicker', 'Мерцание', 'Сила рвано вспыхивает и гаснет, как при сбое', {}],
];
const PASSES = [
	['smooth', 'Плавно', 'Камера проходит ракурс без остановки'],
	['stop', 'Стоп', 'Камера мягко замирает в этом ракурсе и едет дальше'],
	['linear', 'Ровно', 'Камера едет сюда по прямой с постоянной скоростью'],
	['hold', 'Склейка', 'Ракурс меняется сразу, как при монтажной склейке'],
];

const sec = { precise: true, noNorm: true, step: 0.05, digits: 2, unit: ' с' };

function tiles(label, options, value, onPick) {
	const box = h('div', { class: 'tl-tiles' + (options.length % 3 ? ' is-pairs' : ''), role: 'radiogroup', 'aria-label': label });
	const list = options.map(([id, name, hint, art]) => {
		const b = h('button', { type: 'button', class: 'tl-tile', role: 'radio', 'data-tip': hint, 'data-tip-pos': 'top', html: art });
		b.append(h('span', {}, name));
		b.addEventListener('click', () => {
			onPick(id);
			set(id);
		});
		box.append(b);
		return [id, b];
	});
	const set = (v) => list.forEach(([id, b]) => b.setAttribute('aria-checked', String(id === v)));
	set(value);
	return { el: h('div', { class: 'tl-group' }, h('div', { class: 'fx-sub' }, label), box), set };
}

const easeTiles = (label, list, value, onPick) => tiles(label, list.map((e) => [e.id, e.name, e.hint, easeSvg(e.id)]), value, onPick);

export function createInspector({ app, engine, params, timeline, onOpenEffect }) {
	const box = h('div', { class: 'tl-insp' });
	const sect = section('Анимация', { key: 'fx-timeline' }, box);
	const modelSettings = createAnimSettings(app);
	const anim = () => engine.state.anim;
	let shown = null;
	let update = null;

	const title = (glyph, name, sub, actions = []) => h('div', { class: 'tl-insp-head' }, h('span', { class: 'tl-insp-ic', html: icon(glyph, 16) }), h('span', { class: 'tl-insp-name' }, h('b', {}, name), sub ? h('small', {}, sub) : null), h('span', { class: 'tl-insp-acts' }, actions));
	const act = (glyph, tip, run, cls) => iconButton({ icon: glyph, title: tip, size: 15, cls, onClick: run });
	const note = (text) => h('p', { class: 'field-hint' }, text);
	const live = (clip, patch) => {
		engine.animUpdateClip(clip.id, patch);
		engine.animSeek(engine.animT);
	};

	function clipActions(clip) {
		const many = timeline().sel.clips.size > 1;
		const off = timeline().pickedClips().every((c) => c.off);
		return [
			many ? null : act('scissors', 'Разрезать по курсору времени (S)', () => timeline().split()),
			act('copy', 'Дублировать (Ctrl+D)', () => timeline().duplicate()),
			act(off ? 'eye' : 'eye-slash', off ? 'Включить блок' : 'Выключить блок, не удаляя', () => timeline().setOff(!off)),
			act('trash', 'Удалить (Delete)', () => timeline().remove(), 'is-danger'),
		];
	}

	function timing(clip) {
		const from = slider({ ...sec, min: 0, max: anim().dur, value: clip.start, onInput: (v) => live(clip, { start: Math.min(v, anim().dur - clip.dur) }) });
		const len = slider({ ...sec, min: 0.2, max: anim().dur, value: clip.dur, onInput: (v) => live(clip, { dur: v }) });
		return {
			rows: [field('Начало', from.el), field('Длина', len.el)],
			update: () => {
				from.setRange(0, Math.max(0.1, anim().dur - clip.dur));
				from.set(clip.start);
				len.setRange(0.2, Math.max(0.3, anim().dur - clip.start));
				len.set(clip.dur);
			},
		};
	}

	function clipView(clip) {
		const info = layerInfo(clip.layerId);
		const graph = h('div', { class: 'tl-graph' });
		const time = timing(clip);
		const amount = slider({ precise: true, noNorm: true, min: 0.05, max: 2, step: 0.01, value: clip.amount, digits: 2, unit: ' ×', onInput: (v) => live(clip, { amount: v }) });
		const fadeIn = slider({ ...sec, min: 0, max: clip.dur, value: clip.fadeIn, onInput: (v) => live(clip, { fadeIn: v }) });
		const fadeOut = slider({ ...sec, min: 0, max: clip.dur, value: clip.fadeOut, onInput: (v) => live(clip, { fadeOut: v }) });
		const repeat = slider({ precise: true, noNorm: true, min: 1, max: 12, step: 1, digits: 0, value: clip.repeat || 1, unit: ' ×', onInput: (v) => live(clip, { repeat: v }) });
		const shape = tiles('Как меняется сила', SHAPES.map(([id, name, hint]) => [id, name, hint, shapeSvg({ shape: id })]), clip.shape || 'plateau', (v) => live(clip, { shape: v }));
		const curve = easeTiles('Плавность', CLIP_EASES, clip.ease || 'smooth', (v) => live(clip, { ease: v }));
		const rev = switchRow('Задом наперёд', { value: !!clip.rev, onChange: (v) => live(clip, { rev: v }) });
		let drawn = '';
		update = () => {
			time.update();
			amount.set(clip.amount);
			fadeIn.setRange(0, clip.dur);
			fadeIn.set(clip.fadeIn);
			fadeOut.setRange(0, clip.dur);
			fadeOut.set(clip.fadeOut);
			repeat.set(clip.repeat || 1);
			shape.set(clip.shape || 'plateau');
			curve.set(clip.ease || 'smooth');
			rev.set(!!clip.rev);
			const art = envelopeSvg(clip);
			if (art !== drawn) graph.innerHTML = drawn = art;
		};
		return [
			title(info.icon || 'sparkle', info.name, 'Блок эффекта', clipActions(clip)),
			graph,
			field('Сила', amount.el),
			...time.rows,
			field('Нарастание', fadeIn.el),
			field('Затухание', fadeOut.el),
			field('Повторить внутри блока', repeat.el),
			shape.el,
			curve.el,
			rev.el,
			engine.state.layers[clip.layerId] ? button({ label: 'Настройки эффекта', icon: 'sparkle', variant: 'secondary', cls: 'btn-block', title: 'Открыть параметры эффекта. Ромбик у ползунка делает параметр живым', onClick: () => onOpenEffect(clip.layerId) }) : null,
		];
	}

	function morphView(clip) {
		const forms = engine.animMorphForms();
		const chain = engine._morphChain(engine.animClips);
		const before = chain[chain.indexOf(clip) - 1];
		const from = forms.find((f) => f.key === (before ? before.form : engine.curKey || engine.state.source))?.name || 'Исходная форма';
		const time = timing(clip);
		const to = select({ options: forms.map((f) => ({ value: f.key, label: f.name, icon: f.icon })), value: clip.form, onChange: (v) => live(clip, { form: v }) });
		const style = select({ options: [{ value: '', label: 'Как в «Морфинге»', sub: 'Вид и настройки из раздела «Морфинг» на вкладке «Форма»', icon: 'sliders-horizontal' }, ...MORPH_STYLES.filter((s) => !s.hidden).map((s) => ({ value: s.id, label: s.name, sub: s.hint, icon: s.icon }))], value: clip.style || '', onChange: (v) => live(clip, { style: v }) });
		const curve = easeTiles('Плавность', EASES.filter((e) => MORPH_EASE_IDS.includes(e.id)), clip.ease || 'smooth', (v) => live(clip, { ease: v }));
		const rev = switchRow('Задом наперёд', { value: !!clip.rev, onChange: (v) => live(clip, { rev: v }) });
		update = () => {
			time.update();
			to.set(clip.form);
			style.set(clip.style || '');
			curve.set(clip.ease || 'smooth');
			rev.set(!!clip.rev);
		};
		return [
			title('shapes', 'Морфинг', 'Переход между формами', clipActions(clip)),
			h('div', { class: 'tl-from' }, h('span', {}, 'Откуда'), h('b', {}, from)),
			field('Во что превращается', to.el, { wide: true }),
			field('Вид перехода', style.el, { wide: true }),
			...time.rows,
			curve.el,
			rev.el,
			button({ label: 'Следующее превращение', icon: 'plus', variant: 'secondary', cls: 'btn-block', title: 'Добавить ещё один переход сразу после этого', onClick: () => timeline().addClip('morph', { start: Math.min(anim().dur - 0.3, clip.start + clip.dur + 0.5), dur: clip.dur, ease: clip.ease, style: clip.style }) }),
		];
	}

	function manyView() {
		const n = timeline().sel.clips.size;
		update = null;
		return [title('stack', `Выбрано блоков: ${n}`, '', clipActions()), note('Тяните любой из них, и сдвинутся все.')];
	}

	function shotView(key) {
		const fov0 = app.settings.render.fov;
		const set = (patch) => engine.animSetKey(key, patch);
		const angle = { precise: true, noNorm: true, step: 1, digits: 0, unit: '°' };
		const time = slider({ ...sec, min: 0, max: anim().dur, value: key.t, onInput: (v) => { engine.animMoveKey(key, v); engine.animSeek(key.t); } });
		const pass = tiles('Как камера проходит ракурс', PASSES.map(([id, name, hint]) => [id, name, hint, passSvg(id)]), key.ease || 'smooth', (v) => set({ ease: v }));
		const yaw = slider({ ...angle, min: -720, max: 720, value: key.cam.yaw / DEG, onInput: (v) => set({ yaw: v * DEG }) });
		const pitch = slider({ ...angle, min: -85, max: 85, value: -key.cam.pitch / DEG, onInput: (v) => set({ pitch: -v * DEG }) });
		const dist = slider({ precise: true, noNorm: true, log: true, min: 0.1, max: 30, step: 0.01, digits: 2, value: key.cam.dist, onInput: (v) => set({ dist: v }) });
		const fov = slider({ ...angle, min: 10, max: 120, value: key.fov ?? fov0, onInput: (v) => set({ fov: v }) });
		const roll = slider({ ...angle, min: -45, max: 45, value: (key.roll || 0) / DEG, onInput: (v) => set({ roll: v * DEG }) });
		update = () => {
			time.setRange(0, anim().dur);
			time.set(key.t);
			pass.set(key.ease || 'smooth');
			yaw.set(key.cam.yaw / DEG);
			pitch.set(-key.cam.pitch / DEG);
			dist.set(key.cam.dist);
			fov.set(key.fov ?? fov0);
			roll.set((key.roll || 0) / DEG);
		};
		return [
			title('video-camera', 'Ракурс камеры', '', [act('trash', 'Удалить (Delete)', () => timeline().remove(), 'is-danger')]),
			note('Поверните сцену мышью и нажмите кнопку: ракурс запишется сюда.'),
			button({ label: 'Записать текущий ракурс', icon: 'camera', variant: 'primary', cls: 'btn-block', onClick: () => { engine._histFlush(); engine.animUpdateKey(key); app.toast('Ракурс записан', 'info', 1400); } }),
			field('Время', time.el),
			pass.el,
			h('div', { class: 'fx-sub' }, 'Точная настройка'),
			field('Поворот', yaw.el),
			field('Наклон', pitch.el),
			field('Расстояние', dist.el),
			field('Угол обзора', fov.el),
			field('Крен', roll.el),
		];
	}

	function paramView({ id, key }) {
		const info = params.info(id);
		const layer = layerInfo(engine.animTrackLayer(id));
		const k = info.factor || 1;
		const time = slider({ ...sec, min: 0, max: anim().dur, value: key.t, onInput: (v) => { engine.animParamMove(id, key, v); engine.animSeek(key.t); }, onChange: () => engine.animParamSettle(id, key) });
		const value = slider({ precise: true, noNorm: true, min: info.min, max: info.max, step: info.step, digits: info.step >= 1 ? 0 : 2, unit: info.unit, value: key.v * k, onInput: (v) => engine.animParamSet(id, key, { v: v / k }) });
		const first = () => engine.animTrack(id)?.keys[0] === key;
		const curve = easeTiles('Как приходит к этому ключу', EASES, key.e || 'smooth', (v) => engine.animParamSet(id, key, { e: v }));
		const lead = note('Это первый ключ: до него значение не меняется.');
		update = () => {
			time.setRange(0, anim().dur);
			time.set(key.t);
			value.set(key.v * k);
			curve.set(key.e || 'smooth');
			curve.el.hidden = first();
			lead.hidden = !first();
		};
		return [
			title(layer.icon || 'sparkle', info.label, layer.name, [act('trash', 'Удалить ключ (Delete)', () => timeline().remove(), 'is-danger')]),
			field('Значение', value.el),
			field('Время', time.el),
			lead,
			curve.el,
			button({ label: 'Убрать все ключи параметра', icon: 'broom', variant: 'secondary', cls: 'btn-block', onClick: () => { engine.animTrackRemove(id); timeline().pick(); } }),
		];
	}

	function markerView(marker) {
		const name = h('input', { type: 'text', class: 'num-in tl-name-in', maxlength: 24, placeholder: 'Например, припев', value: marker.name || '', 'aria-label': 'Название метки' });
		name.addEventListener('change', () => engine.animUpdateMarker(marker, { name: name.value.trim() }));
		const time = slider({ ...sec, min: 0, max: anim().dur, value: marker.t, onInput: (v) => engine.animUpdateMarker(marker, { t: v }) });
		update = () => {
			if (document.activeElement !== name) name.value = marker.name || '';
			time.setRange(0, anim().dur);
			time.set(marker.t);
		};
		return [title('flag', 'Метка', '', [act('trash', 'Удалить (Delete)', () => timeline().remove(), 'is-danger')]), field('Название', name, { wide: true }), field('Время', time.el), note('Блоки и ключи прилипают к меткам.')];
	}

	function modelView() {
		update = null;
		return [title('cube', 'Анимация модели', 'Идёт вместе с курсором времени'), modelSettings.el];
	}

	function videoView() {
		const follow = switchRow('Идёт вместе с таймлайном', { value: anim().video !== false, onChange: (v) => { anim().video = v; if (!v) engine._videoRelease(); engine.touch(); engine.animSeek(engine.animT); } });
		const from = slider({ ...sec, min: 0, max: Math.max(0.1, engine.pm.duration || 1), value: anim().videoFrom || 0, onInput: (v) => { anim().videoFrom = v; engine.animSeek(engine.animT); }, onChange: () => engine.touch() });
		const row = field('Начать с секунды', from.el);
		update = () => {
			follow.set(anim().video !== false);
			from.setRange(0, Math.max(0.1, engine.pm.duration || 1));
			from.set(anim().videoFrom || 0);
			row.hidden = anim().video === false;
		};
		return [title('film-strip', 'Видео', 'Ролик из сцены'), follow.el, row, note('Курсор времени перематывает ролик, эффекты попадают в нужный кадр.')];
	}

	function generalView() {
		const shake = slider({ precise: true, noNorm: true, min: 0, max: 100, step: 1, digits: 0, unit: '%', value: (anim().camShake || 0) * 100, onInput: (v) => { anim().camShake = v / 100; engine.animSeek(engine.animT); }, onChange: () => engine.touch() });
		const shakeRow = field('Покачивание камеры', shake.el);
		const speed = segmented({ options: [0.5, 1, 1.5, 2].map((v) => ({ value: String(v), label: v + '×' })), value: String(anim().speed || 1), onChange: (v) => { anim().speed = Number(v); engine.touch(); timeline().sync(); } });
		const moves = h('div', { class: 'tl-moves' }, timeline().shots.map(([id, label, glyph]) => button({ label, icon: glyph, variant: 'secondary', cls: 'btn-sm', onClick: () => timeline().applyShot(id) })));
		update = () => {
			shake.set((anim().camShake || 0) * 100);
			shakeRow.hidden = engine.animKeys.length < 2;
			speed.set(String(anim().speed || 1));
		};
		return [
			h('div', { class: 'fx-sub' }, 'Готовые сценарии'),
			createScenarioGrid((plan) => timeline().applyScenario(plan)),
			h('div', { class: 'fx-sub' }, 'Движение камеры'),
			moves,
			shakeRow,
			h('div', { class: 'fx-sub' }, 'Проигрывание'),
			field('Скорость', speed.el, { wide: true }),
			note('Выберите блок, ракурс или ключ на таймлайне, и здесь появятся его настройки.'),
		];
	}

	function target() {
		const { sel } = timeline();
		if (sel.clips.size > 1) return ['many', [...sel.clips].join() + timeline().pickedClips().every((c) => c.off)];
		if (sel.clip) return ['clip', sel.clip, sel.clip.off];
		if (sel.key) return ['shot', sel.key];
		if (sel.param) return ['param', sel.param.key];
		if (sel.marker) return ['marker', sel.marker];
		return [sel.lane === 'model' && app.anim.has ? 'model' : sel.lane === 'video' ? 'video' : 'general'];
	}

	function render() {
		if (!timeline().isOpen()) return;
		const next = target();
		if (shown && next.length === shown.length && next.every((x, i) => x === shown[i])) {
			if (box.offsetParent) update?.();
			return;
		}
		shown = next;
		update = null;
		const [kind, item] = next;
		const views = { many: manyView, clip: () => (item.layerId === 'morph' ? morphView(item) : clipView(item)), shot: () => shotView(item), param: () => paramView(timeline().sel.param), marker: () => markerView(item), model: modelView, video: videoView, general: generalView };
		box.replaceChildren(...views[kind]().filter(Boolean));
		update?.();
	}

	return { section: sect, render, reset: () => (shown = null) };
}
