import { h, formatInt, placeAbove, screenRect } from '../../core/util.js';
import { icon } from '../../ui/icons.js';
import { section, field, fxSlider as slider, segmented, switchRow, toggle, button, iconButton, select, colorField, knob, knobRow, parsePct, parseSec } from '../../ui/ui-kit.js';
import * as THREE from 'three';
import { sampleSurface, overrideMats } from '../../points/pointcloud.js';
import { getDevice } from '../../ui/device-card.js';
import { formatCount } from '../../core/capabilities.js';
import { createMediaPanel } from '../../ui/panels/media.js';
import { attachPreview } from './fx-previews.js';
import { SHAPES as POINT_SHAPE_LIST } from '../../ui/panels/points.js';
import { FX_GROUP_NAMES, FX_LAYERS } from '../state/layers.js';
import { FX_PALETTES, BANDS, SYNTH_STYLES, MORPH_STYLES, MORPH_SORTS, MORPH_EASES } from '../state/options.js';
import { recDefaults, saveRecDefaults } from '../engine/recording.js';
import { createSplatControls } from '../../ui/splat-controls.js';
import { buildSplatGeometry } from '../../points/splat-tools.js';
import { createTimeline } from './timeline/index.js';
import { createInspector } from './timeline/inspector.js';
import { createParams, TIMELINE_LAYERS } from './timeline/params.js';

function worldCov(e, sp, i, out, o, fill) {
	const si = sp.idx[i];
	const c = sp.cov;
	const v = si * 6;
	const S = [c[v], c[v + 1], c[v + 2], c[v + 1], c[v + 3], c[v + 4], c[v + 2], c[v + 4], c[v + 5]];
	const M = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
	const T = new Array(9);
	for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) T[r * 3 + q] = M[r * 3] * S[q] + M[r * 3 + 1] * S[3 + q] + M[r * 3 + 2] * S[6 + q];
	const W = (r, q) => (T[r * 3] * M[q * 3] + T[r * 3 + 1] * M[q * 3 + 1] + T[r * 3 + 2] * M[q * 3 + 2]) * fill;
	out[o] = W(0, 0);
	out[o + 1] = W(0, 1);
	out[o + 2] = W(0, 2);
	out[o + 3] = W(1, 1);
	out[o + 4] = W(1, 2);
	out[o + 5] = W(2, 2);
	out[o + 6] = sp.op[si] ?? 1;
	out[o + 7] = 1;
}

export function makeModelProvider(app) {
	const root = app.viewport.root;
	const shown = (o) => {
		for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false;
		return true;
	};
	const clouds = () => {
		const a = [];
		root.traverse((o) => {
			if (o.isPoints && !o.userData.helper && !o.userData.media && o.geometry.attributes.position && shown(o)) a.push(o);
		});
		return a;
	};
	const meshes = () => app.model.meshes().filter(shown);
	const fitSplats = (list, want) => {
		const avail = list.reduce((n, o) => n + (o.userData.splat ? o.userData.splat.available || o.geometry.attributes.position.count : o.geometry.attributes.position.count), 0);
		return list.map((o) => {
			const S = o.userData.splat;
			if (!S) return o;
			const mine = Math.max(1000, Math.min(S.available, Math.round((want * S.available) / Math.max(1, avail))));
			if (Math.abs(mine - S.shown) <= 0.02 * mine) return o;
			const proxy = Object.create(o);
			proxy.geometry = buildSplatGeometry(S, mine).g;
			return proxy;
		});
	};
	const fromClouds = (list0, want) => {
		const list = fitSplats(list0, want);
		const total = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
		const n = Math.min(want, total);
		if (!(n > 0)) return null;
		const step = total / n;
		const positions = new Float32Array(n * 3);
		const normals = new Float32Array(n * 3);
		const colors = new Float32Array(n * 3).fill(1);
		const v = new THREE.Vector3();
		let k = 0;
		let seen = 0;
		let next = 0;
		const animated = list.some((o) => o.userData.animPts);
		const splatOf = (o) => {
			const S = o.userData.splat;
			const idx = o.geometry.attributes.aSplat;
			return S && S.src.cov && idx && S.cfg.view !== 'points' ? { cov: S.src.cov, op: S.src.op, idx: idx.array } : null;
		};
		const splat = list.some(splatOf) ? new Float32Array(n * 8) : null;
		const fill = Math.min(2, Math.sqrt(Math.max(1, total / n)));
		const A = animated ? { parts: [], part: new Uint16Array(n), bp: new Float32Array(n * 3), bi: new Uint16Array(n * 4), bw: new Float32Array(n * 4), bn: new Float32Array(n * 3) } : null;
		for (const o of list) {
			o.updateWorldMatrix(true, false);
			const g = o.geometry.attributes;
			let poff = 0;
			const src = o.userData.animPts;
			if (A) {
				poff = A.parts.length;
				if (src) A.parts.push(...src.parts);
				else A.parts.push({ mesh: o, skinned: false });
			}
			const cnt = g.position.count;
			const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
			const sp = splat && splatOf(o);
			const wm = sp ? o.matrixWorld.elements : null;
			for (let i = 0; i < cnt && k < n; i++, seen++) {
				if (seen < Math.floor(next)) continue;
				next += step;
				v.fromBufferAttribute(g.position, i).applyMatrix4(o.matrixWorld);
				positions.set([v.x, v.y, v.z], k * 3);
				if (A) {
					if (src && i < src.part.length) {
						A.part[k] = src.part[i] + poff;
						A.bp.set([src.bp[i * 3], src.bp[i * 3 + 1], src.bp[i * 3 + 2]], k * 3);
						if (src.bn) A.bn.set([src.bn[i * 3], src.bn[i * 3 + 1], src.bn[i * 3 + 2]], k * 3);
						for (let q = 0; q < 4; q++) {
							A.bi[k * 4 + q] = src.bi[i * 4 + q];
							A.bw[k * 4 + q] = src.bw[i * 4 + q];
						}
					} else {
						A.part[k] = poff;
						A.bp.set([g.position.getX(i), g.position.getY(i), g.position.getZ(i)], k * 3);
						if (g.normal) A.bn.set([g.normal.getX(i), g.normal.getY(i), g.normal.getZ(i)], k * 3);
					}
				}
				if (g.normal) {
					v.fromBufferAttribute(g.normal, i).applyMatrix3(nm).normalize();
					normals.set([v.x, v.y, v.z], k * 3);
				} else normals[k * 3 + 1] = 1;
				if (g.color) colors.set([g.color.getX(i), g.color.getY(i), g.color.getZ(i)], k * 3);
				if (sp) worldCov(wm, sp, i, splat, k * 8, fill);
				k++;
			}
		}
		const out = { positions: positions.slice(0, k * 3), normals: normals.slice(0, k * 3), colors: colors.slice(0, k * 3), count: k };
		if (splat) out.splat = splat.slice(0, k * 8);
		if (A && A.parts.some((q) => q.skinned) && app.anim.has) out.animBox = app.anim.animatedBounds();
		if (A && A.parts.some((q) => q.skinned)) out.anim = { parts: A.parts, part: A.part.slice(0, k), bp: A.bp.slice(0, k * 3), bi: A.bi.slice(0, k * 4), bw: A.bw.slice(0, k * 4), bn: A.bn.slice(0, k * 3) };
		return out;
	};
	const topObjects = () => root.children.filter((o) => !o.userData.helper && !o.userData.media && o.name !== '__fx' && (() => { let ok = false; o.traverse((c) => { if (!c.userData.helper && (c.isMesh || c.isPoints)) ok = true; }); return ok; })());
	return {
		volumeMeshes(key) {
			if (key === 'model') return meshes();
			const obj = key.startsWith('obj:') && topObjects().find((o) => o.uuid === key.slice(4));
			return obj ? app.model.meshesOf(obj).filter(shown) : [];
		},
		sizeOf: (obj) => {
			let n = 0;
			obj.traverse((c) => {
				if (c.userData.helper || !c.geometry) return;
				const g = c.geometry;
				if (c.isPoints) n += g.attributes.position.count;
				else if (c.isMesh) n += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
			});
			return n;
		},
		objects: () => topObjects().map((o) => ({ id: o.uuid, name: o.name || 'Объект', obj: o })),
		async getOf(obj, count) {
			const cl = [];
			obj.traverse((o) => {
				if (o.isPoints && !o.userData.helper && o.geometry.attributes.position) cl.push(o);
			});
			if (cl.length) return fromClouds(cl, count);
			const list = app.model.meshesOf(obj);
			if (!list.length) return null;
			const entries = list.map((m) => ({ mesh: m, mats: overrideMats(app.pointTexture, app.display.getOriginal(m)) }));
			const sc = await sampleSurface(entries, count, { anim: app.anim.has, rigid: true });
			if (sc && sc.anim && app.anim.has) sc.animBox = app.anim.animatedBounds();
			return sc;
		},
		available: () => clouds().length > 0 || meshes().length > 0,
		kind: () => (clouds().length ? 'cloud' : meshes().length ? 'mesh' : 'none'),
		total: () => clouds().reduce((n, o) => n + o.geometry.attributes.position.count, 0),
		async get(count) {
			const c = clouds();
			if (c.length) return fromClouds(c, count);
			const list = meshes();
			if (!list.length) return null;
			const entries = list.map((m) => ({ mesh: m, mats: overrideMats(app.pointTexture, app.display.getOriginal(m)) }));
			const cl = await sampleSurface(entries, count, { anim: app.anim.has, rigid: true, onProgress: (p) => {
				if (!app.ui.effectsEngine?._quiet) app.ui.busy('Беру точки с модели', 0.2 + p * 0.7);
			} });
			if (cl.anim && app.anim.has) cl.animBox = app.anim.animatedBounds();
			return cl;
		},
	};
}

const TRACK_COLORS = ['#ffffff', '#00f0ff', '#ff1fcb', '#ffd90f', '#7cff6b', '#ff4d4d'];

function colorChoice(L, key, done, natural = false) {
	const chips = [];
	const wrap = h('div', { class: 'fx-color' });
	const row = h('div', { class: 'fx-bg-sw' });
	const mkChip = (val, name, style) => {
		const b = h('button', { type: 'button', class: 'fx-bg-chip' + (val === 'auto' ? ' is-default' : ''), 'aria-label': name, 'data-tip': name, style: style || {} });
		b.addEventListener('click', () => pick(val));
		chips.push([val, b]);
		row.append(b);
	};
	if (natural) mkChip('model', 'Естественные цвета модели', { background: 'conic-gradient(#ff3d6e, #ffd90f, #7cff6b, #00f0ff, #b06bff, #ff3d6e)' });
	mkChip('auto', 'Цвета палитры');
	for (const c of TRACK_COLORS) mkChip(c, c, { background: c });
	const custom = colorField({ value: L[key] === 'auto' || L[key] === 'model' ? '#ffffff' : L[key], onInput: (v) => pick(v, true), onChange: done });
	wrap.append(row, custom.el);
	function mark() {
		for (const [v, b] of chips) b.classList.toggle('is-active', v === L[key]);
	}
	function pick(v, live) {
		L[key] = v;
		if (!live && v !== 'auto' && v !== 'model') custom.set(v);
		mark();
		done();
	}
	mark();
	return {
		el: wrap,
		set(v) {
			if (v !== 'auto' && v !== 'model') custom.set(v);
			mark();
		},
	};
}

export function createEffectsPanel(app, root, engine) {
	const st = engine.state;
	const params = createParams(engine);
	const save = () => engine.touch();

	const pset = app.settings.point;
	const size = slider({ noNorm: true, min: 1, max: 24, step: 0.5, value: pset.size, digits: 1, unit: ' px', onInput: (v) => { pset.size = v; }, onChange: () => app.saveSettings() });
	const cap = () => Math.max(100000, Math.min(2000000, getDevice(app).limits.cap));
	const count = slider({ noNorm: true,
		log: true,
		min: 20000,
		max: cap(),
		step: 10000,
		value: Math.min(st.count, cap()),
		format: (v) => formatInt(v),
		onInput: () => {},
		onChange: (v) => engine.setCount(v),
	});
	const countHint = h('div', { class: 'field-hint' });
	const addModel = button({ label: 'Добавить…', icon: 'plus', variant: 'secondary', cls: 'btn-block', title: 'Добавить модель, облако точек, видео или фото: всё это сразу встаёт в морфинг', onClick: () => app.ui.openFiles('fxadd') });
	const modelNote = h('div', { class: 'field-hint' });
	const mc = st.morphCfg;
	const formsList = h('div', { class: 'mf-list', role: 'list' });
	const formsBox = h('div', { class: 'mf-forms' }, formsList);
	const picked = [];
	const seenForms = new Set();
	let formsSig = '';
	const isMediaKey = (k) => k === 'media' || k.startsWith('media:');
	const formsSigNow = () => JSON.stringify([engine.uiForms().map((f) => f.key + f.name), picked, engine.curKey || engine.state.source, app.media.soundKey, app.media.soundEntry?.()?.id]);
	const renderForms = () => {
		const list = engine.uiForms();
		let changed = false;
		for (let i = picked.length - 1; i >= 0; i--) {
			if (!list.some((f) => f.key === picked[i])) {
				picked.splice(i, 1);
				changed = true;
			}
		}
		for (const f of list) {
			if (!seenForms.has(f.key)) {
				seenForms.add(f.key);
				if (!picked.includes(f.key)) {
					picked.push(f.key);
					changed = true;
				}
			}
		}
		if (changed) engine.setPlaylist([...picked]);
		const cur = engine.curKey || (engine.state.source === 'model' ? picked[0] : engine.state.source);
		formsList.textContent = '';
		for (const f of list) {
			const k = picked.indexOf(f.key);
			const on = k >= 0;
			const isCur = f.key === cur;
			const sw = toggle({
				value: on,
				label: 'Участвует в морфинге',
				onChange: (v) => {
					const at = picked.indexOf(f.key);
					if (!v && at >= 0) picked.splice(at, 1);
					if (v && at < 0) picked.push(f.key);
					engine.setPlaylist([...picked]);
					renderForms();
					syncMorph();
				},
			});
			const go = iconButton({ icon: 'play', title: isCur ? 'Эта форма сейчас на экране' : 'Перейти к этой форме сейчас', onClick: () => engine.morphTo(f.key) });
			go.classList.add('mf-go');
			go.disabled = !on || isCur || picked.length < 2;
			const me = isMediaKey(f.key) ? app.media.entry(f.key) : null;
			let snd = '';
			if (me && me.pm.kind === 'video') {
				const fixed = app.media.soundKey === f.key;
				const heard = app.media.soundEntry?.() === me;
				snd = iconButton({ icon: heard ? 'speaker-high' : 'speaker-slash', title: fixed ? 'Звук всегда из этого видео. Нажмите, чтобы звук шёл от показанного' : 'Брать звук всегда из этого видео', onClick: () => { app.media.setSoundKey(fixed ? 'follow' : f.key); renderForms(); } });
				snd.classList.add('mf-snd');
				snd.classList.toggle('is-active', fixed);
			}
			const row = h('div', { class: 'mf-row' + (on ? ' is-on' : '') + (isCur ? ' is-cur' : ''), role: 'listitem' },
				h('span', { class: 'mf-ic', html: icon(f.icon, 16) }),
				h('span', { class: 'mf-name', title: f.name }, f.name),
				h('span', { class: 'mf-n' }, on ? String(k + 1) : ''),
				snd || h('span'),
				go,
				sw.el
			);
			formsList.append(row);
		}
		const has = picked.length >= 2;
		morphHint.textContent = has ? '' : 'Отметьте минимум две формы: модели, видео или фото. Добавить их можно выше, в разделе «Форма».';
		morphSettings.hidden = !has;
		formsSig = formsSigNow();
	};
	const morphHint = h('div', { class: 'field-hint' });
	const styleSel = select({
		options: MORPH_STYLES.filter((ms) => !ms.hidden).map((ms) => ({ value: ms.id, label: ms.name, icon: ms.icon })),
		value: mc.style,
		onChange: (v) => {
			const ms = MORPH_STYLES.find((x) => x.id === v);
			if (!ms) return;
			mc.style = v;
			Object.assign(mc, ms.v);
			save();
			syncMorph();
			if (v === 'relief' && picked.some(isMediaKey)) engine.morphAIDepth();
		},
	});
	const styleHint = h('div', { class: 'field-hint mf-style-hint' });
	const aiState = h('div', { class: 'field-hint' });
	const aiBtn = button({ label: 'Построить глубину нейросетью', icon: 'mountains', variant: 'secondary', cls: 'btn-block', title: 'Нейросеть строит карту глубины для каждого видео и фото из списка. Первый раз загружается модель', onClick: () => engine.morphAIDepth() });
	const aiBox = h('div', { class: 'sec-body', style: { padding: 0 } }, aiBtn, aiState);
	const syncAI = () => {
		const show = (mc.style === 'relief' || mc.sort === 'depthnear' || mc.sort === 'depthfar') && picked.some(isMediaKey);
		aiBox.hidden = !show;
		if (!show) return;
		const ai = engine.depthAI;
		const ready = picked.filter(isMediaKey).every((k) => app.media.entry(k)?.ai);
		aiBtn.disabled = !!engine._aiBusy;
		aiState.textContent = engine._aiBusy
			? ai.phase === 'loading'
				? `Загружается нейросеть: ${Math.round((ai.prog || 0) * 100)}%`
				: `Считаю глубину: ${engine._aiDone || 0} из ${engine._aiTotal || 0}`
			: ready
				? 'Глубина от нейросети готова для всех видео и фото.'
				: 'Пока карты нет, глубина берётся по яркости кадра.';
	};
	engine.onDepthChange(syncAI);
	const morphMode = segmented({ cls: 'seg-tight', options: [{ value: 'manual', label: 'Кнопкой' }, { value: 'timer', label: 'По таймеру' }, { value: 'music', label: 'По музыке' }], value: mc.mode === 'beat' ? 'music' : mc.mode, onChange: (v) => { mc.mode = v; save(); syncMorph(); } });
	const morphOrder = segmented({ cls: 'seg-tight', options: [{ value: 'seq', label: 'По кругу' }, { value: 'pingpong', label: 'Туда и обратно' }, { value: 'random', label: 'Случайно' }], value: mc.order, onChange: (v) => { mc.order = v; save(); } });
	const morphScrub = slider({ noNorm: true, min: 0, max: 100, step: 1, value: 0, digits: 0, unit: '%', onInput: (v) => engine.morphScrub(v / 100), onChange: (v) => { engine.morphScrubEnd(); if (v >= 100) setTimeout(() => morphScrub.set(0), 250); } });
	const morphInt = slider({ noNorm: true, min: 1, max: 20, step: 0.5, value: mc.interval, digits: 1, unit: ' с', onInput: (v) => { mc.interval = v; }, onChange: save });
	morphScrub.el.addEventListener('pointerdown', () => {
		engine._scrubUser = true;
		const up = () => {
			engine._scrubUser = false;
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
		};
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	});
	const morphSpin = slider({ noNorm: true, min: -3, max: 3, step: 1, value: mc.spin || 0, digits: 0, format: (v) => (v ? (v > 0 ? '+' : '') + v + ' об.' : 'нет'), onInput: (v) => { mc.spin = v; }, onChange: save });
	const morphFsize = slider({ noNorm: true, min: 0.2, max: 3, step: 0.05, value: mc.fsize ?? 1, digits: 2, format: (v) => '×' + v.toFixed(2), onInput: (v) => { mc.fsize = v; }, onChange: save });
	const morphMusic = h('div', { class: 'sec-body morph-music', style: { padding: 0 } });
	const morphTime = slider({ noNorm: true, min: 0.4, max: 8, step: 0.1, value: mc.time, digits: 1, unit: ' с', onInput: (v) => { mc.time = v; }, onChange: save });
	const morphScatter = slider({ noNorm: true, min: 0, max: 2, step: 0.05, value: mc.scatter, digits: 2, onInput: (v) => { mc.scatter = v; }, onChange: save });
	const morphStagger = slider({ noNorm: true, min: 0, max: 3, step: 0.05, value: mc.stagger, digits: 2, onInput: (v) => { mc.stagger = v; }, onChange: save });
	const morphTurns = slider({ noNorm: true, unit: ' об.', min: 0, max: 3, step: 0.1, value: mc.turns, digits: 1, onInput: (v) => { mc.turns = v; }, onChange: save });
	const morphGlow = slider({ noNorm: true, min: 0, max: 1.5, step: 0.05, value: mc.glow, digits: 2, onInput: (v) => { mc.glow = v; }, onChange: save });
	const morphSort = select({ options: MORPH_SORTS.map(([value, label, sub]) => ({ value, label, sub })), value: mc.sort, onChange: (v) => { mc.sort = v; save(); syncAI(); } });
	const morphEase = segmented({ cls: 'seg-tight', options: MORPH_EASES.map(([value, label]) => ({ value, label })), value: mc.ease, onChange: (v) => { mc.ease = v; save(); } });
	const morphWeight = segmented({ options: [{ value: 'auto', label: 'Как в модели', title: 'У модели с меньшим числом точек лишние гаснут, при переходе к большей недостающие проявляются' }, { value: 'equal', label: 'Поровну', title: 'У всех моделей одинаковое число точек' }], value: mc.weight, onChange: (v) => { mc.weight = v; save(); } });
	const morphGo = button({ label: 'Следующая форма', icon: 'arrow-right', variant: 'primary', cls: 'btn-block', title: 'Запустить переход к следующей форме из списка', onClick: () => engine.morphNext() });
	const turnsRow = field('Закрутка', morphTurns.el);
	const timeRow = field('Длительность', morphTime.el);
	const intRow = field('Секунд на форму', morphInt.el);
	const scrubRow = field('Вручную', morphScrub.el);
	const morphSortRow = field('Какие точки первыми', morphSort.el, { wide: true });
	const staggerRow = field('Разнобой по времени', morphStagger.el);
	const scatterRow = field('Разлёт', morphScatter.el);
	const morphSettings = h('div', { class: 'sec-body', style: { padding: 0 } },
		h('div', { class: 'fx-sub' }, 'Запуск'),
		field('Переход', morphMode.el, { wide: true }),
		intRow,
		morphMusic,
		scrubRow,
		field('Порядок форм', morphOrder.el, { wide: true }),
		field('Число точек у моделей', morphWeight.el, { wide: true }),
		h('div', { class: 'fx-sub' }, 'Переход'),
		field('Вид перехода', styleSel.el, { wide: true }),
		styleHint,
		aiBox,
		timeRow,
		field('Характер движения', morphEase.el, { wide: true }),
		h('div', { class: 'fx-sub' }, 'Движение точек'),
		morphSortRow,
		staggerRow,
		scatterRow,
		turnsRow,
		h('div', { class: 'fx-sub' }, 'Вид в пути'),
		field('Вспышка в пути', morphGlow.el),
		field('Размер точек в пути', morphFsize.el),
		field('Обороты всей формы', morphSpin.el),
		morphGo
	);
	const morphBox = h('div', { class: 'sec-body', style: { padding: 0 } }, formsBox, morphHint, morphSettings);
	function syncMorph() {
		if (MORPH_STYLES.find((x) => x.id === mc.style)?.hidden) Object.assign(mc, MORPH_STYLES[0].v, { style: MORPH_STYLES[0].id });
		const cur = MORPH_STYLES.find((x) => x.id === mc.style) || MORPH_STYLES[0];
		styleSel.set(cur.id);
		styleHint.textContent = cur.hint;
		morphSortRow.hidden = cur.id === 'phase';
		staggerRow.querySelector('.field-label').textContent = cur.id === 'phase' ? 'Частота узора' : 'Разнобой по времени';
		scatterRow.querySelector('.field-label').textContent = cur.id === 'phase' ? 'Глубина границы' : 'Разлёт';
		turnsRow.hidden = cur.id !== 'swirl' && cur.id !== 'hyper';
		if (mc.mode === 'beat') Object.assign(mc, { mode: 'music', band: 'beat', amode: 'gate' });
		intRow.hidden = mc.mode === 'music';
		morphMusic.hidden = mc.mode !== 'music';
		scrubRow.hidden = false;
		const follow = mc.mode === 'music' && mc.amode === 'amp';
		timeRow.hidden = follow;
		scrubRow.querySelector('.field-label') && (scrubRow.querySelector('.field-label').textContent = follow ? 'Ход перехода (ведёт музыка)' : 'Вручную');
		morphSpin.set(mc.spin || 0);
		morphFsize.set(mc.fsize ?? 1);
		morphMusic.sync?.();
		morphMode.set(mc.mode);
		morphOrder.set(mc.order);
		morphInt.set(mc.interval);
		morphWeight.set(mc.weight);
		morphTime.set(mc.time);
		morphScatter.set(mc.scatter);
		morphStagger.set(mc.stagger);
		morphTurns.set(mc.turns);
		morphGlow.set(mc.glow);
		morphSort.set(mc.sort);
		morphEase.set(mc.ease);
		syncAI();
	}
	renderForms();
	syncMorph();
	const refreshForms = () => {
		if (formsSigNow() !== formsSig) {
			renderForms();
			syncAI();
		}
	};
	const splatFx = createSplatControls(app, { selectedOnly: false, count: false, view: false, depth: false, size: false });
	const secSource = section('Форма', { key: 'fx-source' }, addModel, modelNote, field('Частиц', count.el), params.keyed('point.size', 'Размер точек', size, { min: 1, max: 24, step: 0.5, unit: ' px' }), countHint);
	const secSplatFx = section('Сплаты', { key: 'fx-splat' }, splatFx.el);
	secSplatFx.el.hidden = true;
	const secMorph = section('Морфинг', { key: 'fx-morph' }, morphBox);

	const pickers = new Set();
	const meterVis = new WeakMap();
	const meterIO = new IntersectionObserver((es) => {
		for (let i = 0; i < es.length; i++) meterVis.set(es[i].target, es[i].isIntersecting);
	});
	function levelMeter(L, onThr, onSave) {
		const fill = h('div', { class: 'fx-lvl-fill' });
		const mark = h('div', { class: 'fx-lvl-mark' });
		const bar = h('div', { class: 'fx-lvl-bar' }, fill, mark);
		const num = h('div', { class: 'fx-lvl-num' });
		const lab = h('div', { class: 'fx-lvl-lab' });
		const el = h('div', { class: 'fx-lvl' }, bar, h('div', { class: 'fx-lvl-row' }, lab, num));
		meterIO.observe(el);
		function draw() {
			if (!meterVis.get(el) || el.hidden) return;
			const v = engine._bandLevel(L);
			const gate = L.amode === 'gate';
			const hot = gate && v > L.thr;
			fill.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
			fill.classList.toggle('is-hot', hot);
			mark.hidden = !gate;
			if (gate) mark.style.left = L.thr * 100 + '%';
			num.textContent = String(Math.round(v * 100));
			lab.textContent = !engine.soundActive ? 'Нет звука: включите музыку или микрофон' : gate ? (hot ? 'Сработало' : 'Ждёт') : 'Уровень звука';
		}
		bar.addEventListener('pointerdown', (e) => {
			if (L.amode !== 'gate') return;
			const r = screenRect(bar);
			const set = (ev) => {
				L.thr = Math.max(0.05, Math.min(0.95, (ev.clientX - r.left) / r.width));
				onThr(L.thr);
				draw();
			};
			const up = () => {
				bar.removeEventListener('pointermove', set);
				bar.removeEventListener('pointerup', up);
				bar.removeEventListener('pointercancel', up);
				onSave();
			};
			bar.setPointerCapture(e.pointerId);
			bar.addEventListener('pointermove', set);
			bar.addEventListener('pointerup', up);
			bar.addEventListener('pointercancel', up);
			set(e);
		});
		const api = { el, draw };
		pickers.add(api);
		return api;
	}
	let prepChip = null;
	let pickerRaf = 0;
	let pickerLast = 0;
	let slowLast = 0;
	let lastMorphPct = -1;
	let prepT = 0;
	const runPickerTick = (now) => {
		pickerRaf = 0;
		if (!engine.active) {
			prepT = 0;
			if (prepChip) prepChip.classList.remove('is-on');
			return;
		}
		pickerRaf = requestAnimationFrame(runPickerTick);
		if (now - pickerLast < 40) return;
		pickerLast = now;
		for (const p of pickers) p.draw();
		if (engine._scrubUser) lastMorphPct = -1;
		else {
			const pct = engine.morphing ? Math.round(engine.morph * 100) : 0;
			if (pct !== lastMorphPct) {
				lastMorphPct = pct;
				morphScrub.set(pct);
			}
		}
		if (now - slowLast >= 120) {
			slowLast = now;
			if (prepChip) {
				const busy = engine.fxPreparing?.();
				prepT = busy ? prepT || now : 0;
				prepChip.classList.toggle('is-on', !!busy && now - prepT > 330);
			}
		}
	};
	const ensurePicker = () => {
		if (engine.active && !pickerRaf) pickerRaf = requestAnimationFrame(runPickerTick);
	};

	{
		const pct = (v) => Math.round(v * 100);
		const tm = (v) => (v < 0.1 ? Math.round(v * 1000) + ' мс' : v.toFixed(2) + ' с');
		const thr = knob({ label: 'Порог', min: 0.05, max: 0.95, step: 0.01, value: mc.thr, format: (v) => pct(v) + '%', parse: parsePct, onInput: (v) => { mc.thr = v; }, onChange: save });
		const gap = knob({ label: 'Интервал', min: 0.2, max: 12, step: 0.1, value: mc.gap ?? 1, log: true, format: (v) => v.toFixed(1) + ' с', parse: parseSec, onInput: (v) => { mc.gap = v; }, onChange: save });
		const react = knob({ label: 'Сила', min: 0, max: 1, step: 0.01, value: mc.react ?? 0.6, format: (v) => pct(v) + '%', parse: parsePct, onInput: (v) => { mc.react = v; }, onChange: save });
		const atk = knob({ label: 'Нарастание', log: true, min: 0.01, max: 2, step: 0.005, value: mc.atk, format: tm, parse: parseSec, onInput: (v) => { mc.atk = v; }, onChange: save });
		const rel = knob({ label: 'Спад', log: true, min: 0.03, max: 4, step: 0.01, value: mc.rel, format: tm, parse: parseSec, onInput: (v) => { mc.rel = v; }, onChange: save });
		const autoThr = button({
			label: 'Подобрать порог по музыке',
			icon: 'lightning',
			variant: 'secondary',
			cls: 'btn-block',
			title: 'Порог ставится между фоновым уровнем и пиками за последние секунды',
			onClick: () => {
				const t = engine.autoThreshold(mc);
				if (t === null) {
					app.toast('Включите музыку или микрофон и подождите пару секунд: порог подбирается по тому, что слышит морфинг', 'info');
					return;
				}
				mc.thr = t;
				thr.set(t);
				save();
			},
		});
		const meter = levelMeter(mc, (v) => thr.set(v), save);
		const band = segmented({
			cls: 'seg-tight',
			options: BANDS.filter((b) => ['bass', 'mid', 'high', 'beat'].includes(b.id)).map((b) => ({ value: b.id, label: b.label, title: b.title })),
			value: mc.band === 'none' ? 'bass' : mc.band,
			onChange: (v) => {
				mc.band = v;
				save();
				meter.draw();
			},
		});
		const mode = segmented({
			cls: 'seg-tight',
			options: [
				{ value: 'gate', label: 'Скачок', title: 'Когда выбранные частоты громче порога, форма переходит к следующей' },
				{ value: 'amp', label: 'Плавно', title: 'Форма идёт за громкостью: тихо это прежняя форма, громко это следующая' },
			],
			value: mc.amode === 'amp' ? 'amp' : 'gate',
			onChange: (v) => {
				mc.amode = v;
				save();
				morphMusic.sync();
				syncMorph();
			},
		});
		const note = h('div', { class: 'field-hint' });
		const gateBox = h('div', { class: 'sec-body', style: { padding: 0 } }, knobRow(thr, gap), autoThr);
		const ampBox = h('div', { class: 'sec-body', style: { padding: 0 } }, knobRow(react, atk, rel));
		morphMusic.append(field('Слушает', band.el, { wide: true }), meter.el, field('Как реагирует', mode.el, { wide: true }), gateBox, ampBox, note);
		morphMusic.sync = () => {
			if (mc.band === 'none' || mc.band === 'custom') mc.band = 'bass';
			band.set(mc.band);
			mode.set(mc.amode === 'amp' ? 'amp' : 'gate');
			const amp = mc.amode === 'amp';
			gateBox.hidden = amp;
			ampBox.hidden = !amp;
			thr.set(mc.thr);
			gap.set(mc.gap ?? 1);
			react.set(mc.react ?? 0.6);
			atk.set(mc.atk);
			rel.set(mc.rel);
			note.textContent = amp
				? 'Форма идёт за громкостью: тихо это прежняя форма, громко это следующая. Дошла до конца, закрепилась, и после затишья начинается путь к следующей.'
				: 'Всплеск выбранных частот переключает форму на следующую.';
			meter.draw();
		};
		morphMusic.sync();
		syncMorph();
	}

	const cards = [];
	const left = document.getElementById('fxList');
	const leftCount = document.getElementById('fxActive');
	const inspBox = h('div', { class: 'fx-insp-box' });
	let selected = null;
	let fxTabHook = () => {};
	const select_ = (id) => {
		selected = id;
		for (const c of cards) {
			c.card.classList.toggle('is-selected', c.def.id === id);
			c.insp.classList.toggle('is-selected', c.def.id === id);
		}
	};
	let timeline = null;
	let chronoStat = null;
	const SPECIAL = { 'Видео': 1, 'Анимация': 1 };
	const special = h('div', { class: 'fx-special', hidden: true });
	left.append(special);
	for (const grp of FX_GROUP_NAMES) {
		const folder = h('div', { class: 'fx-folder' });
		const fhead = h('button', { type: 'button', class: 'fx-folder-head', 'aria-expanded': 'true' }, h('span', { class: 'fx-folder-caret', html: icon('caret-down', 13) }), h('span', { class: 'fx-folder-name' }, grp), h('span', { class: 'fx-folder-n' }));
		const fbody = h('div', { class: 'fx-folder-body' });
		fhead.addEventListener('click', () => {
			const closed = folder.classList.toggle('is-closed');
			fhead.setAttribute('aria-expanded', String(!closed));
		});
		folder.append(fhead, fbody);
		(SPECIAL[grp] ? special : left).append(folder);
		for (const def of FX_LAYERS.filter((d) => d.group === grp && !d.hidden)) {
			st.layers[def.id] = { ...def.def, ...(st.layers[def.id] || {}) };
			const L = st.layers[def.id];
			const sw = toggle({
				value: L.on,
				label: def.name,
				onChange: (v) => {
					L.on = v;
					card.classList.toggle('is-on', v);
					insp.classList.toggle('is-off', !v);
					if (v) {
						select_(def.id);
						fxTabHook();
					}
					countActive();
					save();
					if (def.id === 'camTrack' && v !== engine.camOn) engine.toggleMotionCam();
				},
			});
			const amount = slider({ precise: true, noNorm: true, min: 0, max: def.max, step: 0.01, value: L.amount, digits: 2, onInput: (v) => { L.amount = v; }, onChange: save });
			const body = h('div', { class: 'fx-layer-body' });
			if (def.id === 'datamosh' && typeof L.angle === 'number') L.angle = (((Math.round(L.angle / 45) * 45) % 360) + 360) % 360;
			if (def.id === 'physics') {
				const collapseBtn = button({
					label: engine.isCollapsed ? 'Собрать форму' : 'Разрушить форму',
					icon: 'atom',
					variant: 'primary',
					cls: 'btn-block',
					onClick: () => {
						engine.toggleCollapse();
						collapseBtn.querySelector('.btn-label').textContent = engine.isCollapsed ? 'Собрать форму' : 'Разрушить форму';
					},
				});
				collapseBtn.classList.add('fx-collapse');
				collapseBtn.hidden = L.mode === 'crumble';
				body.append(collapseBtn);
			} else if (def.id === 'frames') {
				body.append(h('div', { class: 'field-hint' }, 'Видео раскладывается на кадры, кадры собираются в блок из точек. Текущий кадр рисуется густо, остальные реже. Что сейчас показано, задаёт таймлайн внизу: играйте и перематывайте видео, блок следует за ним. Остальные эффекты работают поверх блока, «Объём по глубине» выдавливает каждый кадр по его карте глубины.'), button({ label: 'Снять кадры заново', icon: 'film-strip', variant: 'secondary', cls: 'btn-block', title: 'Снять кадры с видео заново с текущими настройками', onClick: () => engine.rebuildFramesSoon() }));
			} else if (def.id === 'chrono') {
				chronoStat = h('div', { class: 'field-hint fx-chrono-stat' });
				body.append(chronoStat);
			} else if (def.id === 'dissolve') {
				const disBtn = button({ label: 'Растворить / собрать', icon: 'snowflake', variant: 'primary', cls: 'btn-block', onClick: () => engine.toggleDissolve() });
				body.append(disBtn);
			} else if (def.id === 'depth') {
				const map = h('canvas', { class: 'fx-depth-map', width: 160, height: 100, 'aria-hidden': 'true' });
				const stat = h('div', { class: 'fx-depth-stat' });
				const goBtn = button({ label: 'Построить карту глубины', icon: 'mountains', variant: 'primary', cls: 'btn-block', title: 'Загрузить нейросеть (один раз) и посчитать карту глубины текущего кадра', onClick: () => engine.buildDepth() });
				const saveMap = button({ label: 'Сохранить карту (PNG)', icon: 'download-simple', variant: 'secondary', cls: 'btn-block', onClick: () => engine.saveDepthMap() });
				const depthUpd = () => {
					const I = engine.depthInfo();
					let t;
					if (!I.media) t = 'Откройте фото или видео: эффект работает с ними.';
					else if (I.src === 'file') t = I.file ? 'Своя карта глубины: ' + I.file + '. Светлое ближе, тёмное дальше' + (I.frames ? ', одна карта на все кадры.' : '.') : 'Загрузите картинку с картой глубины: светлое ближе, тёмное дальше. Пока видна карта по яркости.';
					else if (I.frames && I.src === 'luma') t = 'Раскадровка: у каждого кадра своя карта по яркости, светлое ближе. Для настоящей глубины выберите «Нейросеть».';
					else if (I.frames && I.phase === 'ready') t = I.fOk >= I.fAll ? 'Раскадровка: нейросеть посчитала глубину всех кадров (' + I.fAll + ').' : 'Раскадровка: нейросеть считает глубину кадров, ' + I.fOk + ' из ' + I.fAll + '. Остальные пока по яркости.';
					else if (I.src === 'luma') t = 'Быстрая карта по яркости: светлое считается ближе. Для настоящей глубины выберите «Нейросеть».';
					else if (I.phase === 'error') t = 'Нейросеть не запустилась: ' + (I.error || 'нет связи') + '. Пока работает быстрая карта по яркости. Нажмите кнопку, чтобы повторить.';
					else if (I.phase === 'loading') t = 'Загрузка нейросети: ' + Math.round(I.prog * 100) + '%. Это один раз, потом модель берётся из кеша браузера. Пока видна быстрая карта по яркости.';
					else if (I.phase === 'ready') t = (I.device === 'webgpu' ? 'Нейросеть работает на видеокарте.' : 'Нейросеть работает на процессоре, на видео это медленнее.') + (I.video ? ' Карта обновляется по ходу видео.' : '') + (I.error ? ' Ошибка: ' + I.error : '');
					else t = I.hasMap ? 'Пока видна быстрая карта по яркости. Нажмите кнопку или включите эффект, чтобы загрузить нейросеть.' : 'Нейросеть загрузится при включении эффекта (около 50 МБ один раз, нужен интернет).';
					stat.textContent = t;
					map.hidden = !I.hasMap;
					const now = performance.now();
					if (I.hasMap && engine.active && map.offsetParent) {
						if (now - (depthUpd.t || 0) > 160) {
							depthUpd.t = now;
							engine.drawDepthMap(map);
						} else if (!depthUpd.pend) {
							depthUpd.pend = setTimeout(() => {
								depthUpd.pend = 0;
								depthUpd();
							}, 200);
						}
					}
					goBtn.hidden = I.src !== 'ai';
					goBtn.disabled = !I.media || I.phase === 'loading';
					saveMap.hidden = !I.hasMap;
				};
				engine.onDepthChange(depthUpd);
				depthUpd();
				body.append(h('div', { class: 'fx-depth-box' }, map, stat), goBtn, saveMap);
			} else if (def.id === 'camTrack') {
				const camBtn = button({
					label: engine.camTracker?.running ? 'Выключить камеру' : 'Включить камеру',
					icon: 'video-camera',
					variant: 'secondary',
					cls: 'btn-block',
					onClick: () => engine.toggleMotionCam(),
				});
				body.append(camBtn);
				body.append(button({ label: 'Вернуть форму после лепки', icon: 'broom', variant: 'secondary', cls: 'btn-block', onClick: () => engine.clearSculpt() }));
				body.append(h('div', { class: 'field-hint' }, 'При первом включении загружается модель распознавания рук (около 10 МБ), нужен интернет. Видео с камеры никуда не отправляется.'));
			}
			const amountRow = params.keyed(`layer.${def.id}.amount`, 'Сила', amount, { min: 0, max: def.max, step: 0.01 });
			const amountNote = h('div', { class: 'field-hint', hidden: true }, 'Силу задают блоки на таймлайне: выберите блок, чтобы изменить её.');
			if (!def.noAmount && def.id !== 'frames' && def.id !== 'chrono') body.append(amountRow, amountNote);
			const extraCtl = {};
			const whenList = [];
			let cur = body;
			const groups = [];
			const put = (el, ex) => {
				cur.append(el);
				if (ex.when) whenList.push([el, ex.when]);
			};
			const startGroup = (label, open) => {
				const g = { open, box: h('div', { class: 'fx-grp-body' }) };
				g.head = h('button', { type: 'button', class: 'fx-sub fx-sub-toggle', 'aria-expanded': String(g.open) }, h('span', { class: 'ic-wrap', html: icon('caret-down', 12) }), label);
				g.head.addEventListener('click', () => {
					g.open = !g.open;
					g.head.setAttribute('aria-expanded', String(g.open));
					applyWhen();
				});
				groups.push(g);
				body.append(g.head, g.box);
				cur = g.box;
			};
			const autoSplit = !def.extras.some((x) => x.type === 'title') && def.extras.filter((x) => x.key).length > 7;
			let ctlN = 0;
			const applyWhen = () => {
				body.querySelector('.fx-collapse')?.toggleAttribute('hidden', L.mode === 'crumble');
				whenList.forEach(([el, w]) => (el.hidden = !w[1].includes(L[w[0]])));
				groups.forEach((g) => {
					const any = [...g.box.children].some((c) => !c.hidden);
					g.head.hidden = !any;
					g.box.hidden = !any || !g.open;
				});
			};
			if (def.extras.some((x) => x.key) && def.extras[0].type !== 'title' && def.extras[0].type !== 'row') body.append(h('div', { class: 'fx-sub' }, 'Параметры'));
			for (const ex of def.extras) {
				if (autoSplit && ex.key && ++ctlN === 6) startGroup('Ещё настройки', false);
				const after = () => {
					applyWhen();
					save();
					if (ex.relink) engine.relink();
					if (ex.reframe) engine.rebuildFramesSoon();
					if (ex.relayout) engine.relayoutFrames();
				};
				if (ex.type === 'select') {
					const sl = select({ options: ex.options.map(([value, label, sub]) => ({ value, label, sub })), value: L[ex.key], onChange: (v) => { L[ex.key] = v; if (ex.restyle) { engine[ex.restyle](L, v); for (const [k, ctl] of Object.entries(extraCtl)) if (k !== ex.key) ctl.set(L[k]); amount.set(L.amount); } after(); } });
					extraCtl[ex.key] = sl;
					put(field(ex.label, sl.el, { wide: true }), ex);
				} else if (ex.type === 'button') {
					const bt = button({
						label: ex.label,
						icon: ex.icon,
						variant: 'secondary',
						cls: ex.preset ? 'btn-sm' : 'btn-block',
						onClick: () => {
							if (ex.preset) {
								engine[ex.fn](L, ex.preset);
								for (const [k, ctl] of Object.entries(extraCtl)) ctl.set(L[k]);
								amount.set(L.amount);
								applyWhen();
								save();
								engine.emit();
							} else engine[ex.act]();
						},
					});
					put(bt, ex);
				} else if (ex.type === 'row') {
					const row = h('div', { class: 'fx-btn-row' + (ex.chips ? ' is-chips' : '') });
					for (const it of ex.items) {
						const bt = button({
							label: it.label,
							icon: it.icon,
							variant: it.primary ? 'primary' : 'secondary',
							cls: 'btn-sm',
							onClick: () => {
								if (it.preset) {
									engine[it.fn || ex.fn](L, it.preset);
									for (const [k, ctl] of Object.entries(extraCtl)) ctl.set(L[k]);
									amount.set(L.amount);
									row.querySelectorAll('.btn').forEach((b) => b.classList.toggle('is-picked', b === bt));
									applyWhen();
									save();
									engine.emit();
								} else engine[it.act]();
							},
						});
						row.append(bt);
					}
					put(row, ex);
				} else if (ex.type === 'note') {
					put(h('div', { class: 'field-hint' }, ex.text), ex);
				} else if (ex.type === 'title') {
					startGroup(ex.label, ex.open ?? groups.length === 0);
				} else if (ex.type === 'color') {
					const ctl = colorChoice(L, ex.key, after, !!ex.natural);
					extraCtl[ex.key] = ctl;
					put(field(ex.label, ctl.el, { wide: true }), ex);
				} else if (ex.type === 'seg') {
					const sg = segmented({ cls: ex.options.length > 3 || (ex.options.length === 3 && ex.options.some(([, label]) => label.length > 11)) ? 'seg-tight' : undefined, options: ex.options.map(([value, label]) => ({ value, label })), value: L[ex.key], onChange: (v) => { L[ex.key] = v; after(); } });
					extraCtl[ex.key] = sg;
					put(field(ex.label, sg.el, { wide: true }), ex);
				} else {
					const factor = ex.radians ? 180 / Math.PI : 1;
					const sl = slider({
						precise: true, noNorm: true, min: ex.min, max: ex.max, step: ex.step, value: L[ex.key] * factor,
						digits: ex.digits ?? (ex.int ? 0 : 3), unit: ex.unit, log: ex.log, format: ex.log ? formatInt : undefined,
						onInput: (v) => {
							L[ex.key] = v / factor;
							if (ex.relayout) engine.relayoutFrames();
						},
						onChange: after,
					});
					extraCtl[ex.key] = ex.radians ? { set: (v) => sl.set(v * factor) } : sl;
					const fixed = ex.relayout || ex.reframe || ex.relink || ex.log || !TIMELINE_LAYERS.includes(def.id);
					put(fixed ? field(ex.label, sl.el) : params.keyed(`layer.${def.id}.${ex.key}`, ex.label, sl, { min: ex.min, max: ex.max, step: ex.step, unit: ex.unit, factor }), ex);
				}
			}
			applyWhen();
			const react = knob({ label: 'Сила реакции', min: 0, max: 1, step: 0.01, value: L.react, format: (v) => Math.round(v * 100) + '%', parse: parsePct, onInput: (v) => { L.react = v; }, onChange: save });
			const reactRow = knobRow(react);
			const modeSeg = segmented({
				cls: 'seg-tight',
				options: [{ value: 'gate', label: 'Резко', title: 'Эффект включается, когда число звука выше порога, и гаснет после' }, { value: 'amp', label: 'Плавно', title: 'Сила эффекта плавно следует за числом звука' }],
				value: L.amode,
				onChange: (v) => {
					L.amode = v;
					audioUiFull();
					save();
				},
			});
			const pct = (v) => Math.round(v * 100);
			const thr = knob({ label: 'Порог', min: 0.05, max: 0.95, step: 0.01, value: L.thr, format: (v) => pct(v) + '%', parse: parsePct, onInput: (v) => { L.thr = v; }, onChange: save });
			const rel = knob({ label: 'Гаснет за', log: true, min: 0.03, max: 4, step: 0.01, value: L.rel, format: (v) => (v < 0.1 ? Math.round(v * 1000) + ' мс' : v.toFixed(2) + ' с'), parse: parseSec, onInput: (v) => { L.rel = v; }, onChange: save });
			const autoThr = button({
				label: 'Подобрать порог по музыке',
				icon: 'lightning',
				variant: 'secondary',
				cls: 'btn-block',
				title: 'Порог ставится между фоновым уровнем и пиками за последние секунды',
				onClick: () => {
					const t = engine.autoThreshold(L);
					if (t === null) {
						app.toast('Включите музыку или микрофон и подождите пару секунд: порог подбирается по тому, что слышит эффект', 'info');
						return;
					}
					L.thr = t;
					thr.set(t);
					save();
				},
			});
			const gateBox = h('div', { class: 'sec-body', style: { padding: 0 } }, knobRow(thr, rel), autoThr);
			const picker = levelMeter(L, (v) => thr.set(v), save);
			const band = segmented({
				cls: 'seg-tight',
				options: BANDS.filter((b) => b.id !== 'custom' || L.band === 'custom').map((b) => ({ value: b.id, label: b.label, title: b.title })),
				value: L.band,
				onChange: (v) => {
					L.band = v;
					if (v !== 'none' && !L.react) {
						L.react = 0.7;
						react.set(0.7);
					}
					audioUiFull();
					save();
				},
			});
			const modeRow = field('Как реагирует', modeSeg.el, { wide: true });
			const audioUiFull = () => {
				const on = L.band !== 'none';
				modeRow.hidden = !on;
				picker.el.hidden = !on;
				reactRow.hidden = !on || L.amode === 'gate';
				gateBox.hidden = !on || L.amode !== 'gate';
				picker.draw();
			};
			const audioWrap = h('div', { class: 'fx-grp-body' }, field('Слушает', band.el, { wide: true }), picker.el, modeRow, reactRow, gateBox);
			let audioOpen = L.band !== 'none';
			const audioHead = h('button', { type: 'button', class: 'fx-sub fx-sub-toggle', 'aria-expanded': String(audioOpen) }, h('span', { class: 'ic-wrap', html: icon('caret-down', 12) }), 'Реакция на звук');
			const audioState = h('span', { class: 'fx-sub-state' });
			audioHead.append(audioState);
			const syncAudioHead = () => {
				const deaf = def.id === 'physics' && L.mode !== 'crumble';
				audioHead.hidden = deaf;
				audioWrap.hidden = deaf || !audioOpen;
				audioHead.setAttribute('aria-expanded', String(audioOpen));
				audioState.textContent = L.band === 'none' ? 'выкл.' : L.band === 'custom' ? 'свои частоты' : (BANDS.find((x) => x.id === L.band) || { label: '' }).label;
			};
			audioHead.addEventListener('click', () => {
				audioOpen = !audioOpen;
				syncAudioHead();
				picker.draw();
			});
			band.el.addEventListener('click', () => requestAnimationFrame(syncAudioHead));
			if (def.id === 'physics') body.addEventListener('click', () => requestAnimationFrame(syncAudioHead));
			if (def.sound !== false) body.append(audioHead, audioWrap);
			syncAudioHead();
			audioUiFull();
			const prevCanvas = h('canvas', { class: 'fx-prev', 'aria-hidden': 'true' });
			const plus = TIMELINE_LAYERS.includes(def.id) ? iconButton({ icon: 'plus', title: 'Добавить блок на таймлайн там, где курсор времени', size: 14, cls: 'fx-layer-plus', onClick: () => timeline.addClip(def.id) }) : null;
			const row = h('div', { class: 'fx-layer-head', role: 'button', tabindex: '0' }, prevCanvas, h('span', { class: 'fx-layer-title' }, def.name), plus, sw.el);
			const card = h('div', { class: 'fx-layer' + (L.on ? ' is-on' : ''), 'data-layer': def.id, 'data-tip': def.hint, 'data-tip-pos': 'right', 'data-tip-delay': '1300' }, row);
			const insp = h('div', { class: 'fx-insp', 'data-layer': def.id }, body);
			insp.classList.toggle('is-off', !L.on);
			row.addEventListener('click', (e) => {
				if (!e.target.closest('.switch, .fx-layer-plus')) {
					select_(def.id);
					fxTabHook();
				}
			});
			row.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' && e.target === row) {
					select_(def.id);
					fxTabHook();
				}
			});
			fbody.append(card);
			attachPreview(prevCanvas, def.id, card, () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
			inspBox.append(insp);
			cards.push({ folder, def, L, sw, amount, react, band, reactRow, modeSeg, thr, rel, audioUi: audioUiFull, syncHead: syncAudioHead, picker, extraCtl, applyWhen, card, insp, fhead, amountRow, amountNote });
		}
	}
	const secInsp = section('Настройки эффекта', { key: 'fx-insp' }, inspBox);
	function countActive() {
		const n = cards.filter((c) => c.L.on).length;
		if (leftCount) leftCount.textContent = n ? `включено: ${n}` : 'ничего не включено';
		for (const grp of new Set(cards.map((c) => c.def.group))) {
			const cs = cards.filter((c) => c.def.group === grp);
			const k = cs.filter((c) => c.L.on).length;
			const el = cs[0].fhead.querySelector('.fx-folder-n');
			el.textContent = k ? String(k) : '';
		}
	}
	const hiddenGrp = (c) => c.def.group === 'Видео' || c.def.group === 'Анимация';
	select_((cards.find((c) => c.L.on && !hiddenGrp(c)) || cards.find((c) => !hiddenGrp(c)) || cards[0]).def.id);
	const sourceSeg = segmented({
		options: [
			{ value: 'synth', label: 'Музыка', title: 'Встроенная музыка: эмбиент, джангл, брейккор' },
			{ value: 'file', label: 'Файл', title: 'Загрузить свой аудиофайл' },
			{ value: 'video', label: 'Видео', title: 'Звук из открытого видео или из видео «Экрана»' },
			{ value: 'mic', label: 'Микроф.', title: 'Живой звук с микрофона' },
		],
		value: engine.sourceType,
		onChange: async (v) => {
			sourceSeg.set(engine.sourceType);
			try {
				if (v === 'synth') await engine.useSynth();
				else if (v === 'file') fileInput.click();
				else if (v === 'video') await engine.useVideoAudio();
				else await engine.useMic();
			} catch (e) {
				console.error(e);
				app.toast(v === 'mic' ? 'Нет доступа к микрофону' : v === 'video' ? e.message : 'Не удалось включить звук: ' + (e.message || e), v === 'video' ? 'warn' : 'error');
			}
			sync();
		},
	});
	const fileInput = h('input', { type: 'file', accept: 'audio/*', hidden: true });
	fileInput.addEventListener('change', async () => {
		const f = fileInput.files && fileInput.files[0];
		fileInput.value = '';
		if (!f) return;
		try {
			await engine.loadFile(f);
		} catch (e) {
			app.toast('Не удалось прочитать аудиофайл', 'error');
		}
		sync();
	});
	document.body.append(fileInput);
	const style = select({ options: SYNTH_STYLES.map((s) => ({ value: s.id, label: s.name, sub: s.sub || s.desc })), value: st.audio.style, onChange: (v) => engine.useSynth(v).then(sync) });
	const styleRow = field('Стиль', style.el);
	const gain = slider({ noNorm: true, unit: ' ×', min: 0.3, max: 3, step: 0.05, value: st.audio.gain, digits: 2, onInput: (v) => { st.audio.gain = v; }, onChange: save });
	const volume = slider({ min: 0, max: 1, step: 0.05, value: st.audio.volume, format: (v) => Math.round(v * 100) + '%', onInput: (v) => engine.setVolume(v) });
	const idle = switchRow('Живая сцена без звука', { value: st.audio.idle, onChange: (v) => { st.audio.idle = v; st.audio.idleSet = true; save(); } });
	const meters = makeMeters();
	const reactList = h('div', { class: 'fx-react-list' });
	const reactTitle = h('div', { class: 'fx-sub' }, 'Что реагирует на звук');
	const sceneBand = segmented({ cls: 'seg-tight', options: BANDS.filter((x) => ['bass', 'mid', 'high', 'beat'].includes(x.id)).map((x) => ({ value: x.id, label: x.label, title: x.title })), value: st.look.audioBand || 'bass', onChange: (v) => { st.look.audioBand = v; save(); } });
	const sceneBright = slider({ min: 0, max: 1, step: 0.05, value: st.look.brightAudio || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.brightAudio = v; }, onChange: save });
	const sceneTitle = h('div', { class: 'fx-sub' }, 'Вся сцена');
	const secAudio = section('Звук', { key: 'fx-audio' }, idle.el, sourceSeg.el, styleRow, meters.el, field('Чувствительность', gain.el), field('Громкость', volume.el), reactTitle, reactList, sceneTitle, field('Слушает', sceneBand.el, { wide: true }), field('Яркость в такт', sceneBright.el));
	let reactSig = null;
	function renderReactList() {
		sceneBand.set(st.look.audioBand || 'bass');
		sceneBright.set(st.look.brightAudio || 0);
		const act = cards.filter((c) => c.L.on && c.L.band !== 'none');
		const idle_ = cards.filter((c) => !(c.L.on && c.L.band !== 'none') && c.L.band !== undefined && c.def.sound !== false);
		const sig = act.map((c) => [c.def.id, c.L.band, c.L.react, c.L.lo, c.L.hi].join(':')).join() + '|' + idle_.map((c) => c.def.id + (c.L.on ? 1 : 0)).join();
		if (sig === reactSig) return;
		reactSig = sig;
		reactList.textContent = '';
		reactTitle.hidden = false;
		for (const c of act) {
			const L = c.L;
			const bandSeg = segmented({
				cls: 'seg-tight',
				options: BANDS.filter((x) => x.id !== 'none' && (x.id !== 'custom' || L.band === 'custom')).map((x) => ({ value: x.id, label: x.id === 'custom' ? `${engine.hzAt(L.lo)}–${engine.hzAt(L.hi)} Гц` : x.label, title: x.title })),
				value: L.band,
				onChange: (v) => {
					L.band = v;
					save();
					engine.emit();
				},
			});
			const power = slider({
				min: 0,
				max: 1,
				step: 0.05,
				value: L.react || 0,
				format: (v) => Math.round(v * 100) + '%',
				onInput: (v) => {
					L.react = v;
					if (L.amode === 'gate') return;
				},
				onChange: () => {
					save();
					engine.emit();
				},
			});
			const off = iconButton({
				icon: 'x',
				title: 'Больше не слушать звук',
				cls: 'fx-react-off',
				onClick: () => {
					L.band = 'none';
					save();
					engine.emit();
				},
			});
			const name = h('button', { type: 'button', class: 'fx-react-name' }, c.def.name);
			name.addEventListener('click', () => {
				select_(c.def.id);
				showFxTab('insp');
			});
			reactList.append(h('div', { class: 'fx-react-card' }, h('div', { class: 'fx-react-head' }, name, off), bandSeg.el, field('Сила реакции', power.el)));
		}
		if (!act.length) reactList.append(h('div', { class: 'field-hint' }, 'Пока ни один эффект не слушает звук. Добавьте эффект ниже и выберите частоты: бас, середину, верх или удар.'));
		if (idle_.length) {
			const pick = select({
				options: [{ value: '', label: 'Добавить эффект…' }, ...idle_.map((c) => ({ value: c.def.id, label: c.def.name, sub: c.L.on ? 'Слушать аудио' : 'Включить и связать' }))],
				value: '',
				onChange: (v) => {
					const c = cards.find((x) => x.def.id === v);
					if (!c) return;
					c.L.on = true;
					c.L.band = 'bass';
					if (!c.L.react) c.L.react = 0.7;
					save();
					engine.emit();
				},
			});
			reactList.append(pick.el);
		}
	}

	const palettes = h('div', { class: 'fx-palettes', role: 'radiogroup', 'aria-label': 'Палитра' });
	const palBtns = new Map();
	for (const p of FX_PALETTES) {
		const b = h('button', { type: 'button', class: 'fx-pal', role: 'radio', 'aria-label': p.name, 'data-tip': p.name }, h('span', { class: 'fx-pal-bar', style: { background: `linear-gradient(90deg, ${p.c[0]}, ${p.c[1]}, ${p.c[2]})` } }), h('span', { class: 'fx-pal-name' }, p.name));
		b.addEventListener('click', () => {
			st.look.palette = p.id;
			st.look.colorBy = 'disp';
			engine._userColor = true;
			for (const c of cards) {
				if (c.def.extras.some((x) => x.type === 'color' && x.natural) && c.L.color === 'model') {
					c.L.color = 'auto';
					c.extraCtl.color?.set('auto');
				}
			}
			sync();
			save();
		});
		palBtns.set(p.id, b);
		palettes.append(b);
	}
	const COLOR_SOURCES = [{ value: 'model', label: 'Исходный цвет модели', sub: 'Настоящие цвета и текстура модели' }, { value: 'disp', label: 'Палитра', sub: 'Градиент выбранной палитры' }, { value: 'solid', label: 'Один цвет', sub: 'Сплошная заливка выбранным цветом' }, { value: 'normal', label: 'Нормали', sub: 'Цвет по направлению поверхности' }];
	const colorSource = (v) => (['height', 'index'].includes(v) ? 'disp' : v);
	const colorBy = select({ options: COLOR_SOURCES, value: colorSource(st.look.colorBy), onChange: (v) => { engine.setColorBy(v); } });
	const shapeTiles = h('div', { class: 'shape-grid shape-row', role: 'radiogroup', 'aria-label': 'Форма точек' });
	const shapeBtns = new Map();
	for (const sh of POINT_SHAPE_LIST) {
		const b = h('button', { type: 'button', class: 'shape-tile', role: 'radio', 'data-shape': sh.value }, h('span', { class: 'shape-glyph' }), h('span', { class: 'shape-name' }, sh.label));
		b.dataset.tip = sh.label;
		b.addEventListener('click', () => {
			pset.shape = sh.value;
			st.look.glyph = 'off';
			app.saveSettings();
			save();
			sync();
		});
		shapeBtns.set(sh.value, b);
		shapeTiles.append(b);
	}
	for (const g of [{ id: 'ascii', label: 'Символы ASCII: знаки и буквы', ch: '#@' }, { id: 'letters', label: 'Латинские буквы', ch: 'Aa' }, { id: 'digits', label: 'Цифры', ch: '01' }, { id: 'blocks', label: 'Блоки', ch: '▒█' }]) {
		const b = h('button', { type: 'button', class: 'shape-tile', role: 'radio', 'data-shape': g.id, 'data-tip': g.label }, h('span', { class: 'shape-glyph shape-char' }, g.ch), h('span', { class: 'shape-name' }, g.label));
		b.addEventListener('click', () => {
			st.look.glyph = g.id;
			save();
			sync();
		});
		shapeBtns.set(g.id, b);
		shapeTiles.append(b);
	}
	const splatTile = h('button', { type: 'button', class: 'shape-tile', role: 'radio', 'data-shape': 'gsplat', 'data-tip': 'Гауссовы сплаты: мягкие пятна, как в скане' }, h('span', { class: 'shape-glyph' }), h('span', { class: 'shape-name' }, 'Сплаты'));
	splatTile.addEventListener('click', () => {
		st.look.glyph = 'off';
		splatFx.setView('splats');
		save();
		sync();
	});
	shapeTiles.prepend(splatTile);
	for (const [k, b] of shapeBtns) {
		if (k === 'gsplat') continue;
		b.addEventListener('click', () => {
			if (splatFx.targets().some((o) => o.userData.splat.cfg.view === 'splats')) splatFx.setView('points');
		});
	}
	const solidPick = colorField({ value: pset.solidColor, onInput: (v) => { pset.solidColor = v; }, onChange: () => app.saveSettings() });
	const solidRow = field('Свой цвет', solidPick.el);
	const anim = { format: 'gif', seconds: 4 };
	const animFmt = segmented({ options: [{ value: 'gif', label: 'GIF', title: 'Зацикленная анимация, открывается везде' }, { value: 'mp4', label: 'MP4 со звуком', title: 'Видео в хорошем качестве, открывается везде' }], value: anim.format, onChange: (v) => { anim.format = v; } });
	const animSec = slider({ noNorm: true, min: 1, max: 15, step: 1, value: anim.seconds, digits: 0, unit: ' с', onInput: (v) => { anim.seconds = v; } });
	const animBtn = button({ label: 'Записать и сохранить', icon: 'record', variant: 'primary', cls: 'btn-block', onClick: () => engine.saveAnimation({ format: anim.format, seconds: anim.seconds }) });
	const animInfo = h('div', { class: 'field-hint' }, 'Запишется то, что сейчас видно на сцене, вместе со всеми эффектами.');
	const rset = app.settings.render;
	const autoQ = switchRow('Авто-качество', { value: rset.autoQuality, onChange: (v) => { rset.autoQuality = v; app.saveSettings(); } });
	const capSeg = segmented({ cls: 'seg-tight', options: [{ value: 0, label: 'Без лимита' }, { value: 30, label: '30 к/с', title: 'Вдвое меньше нагрузка на видеокарту и нагрев' }], value: rset.fpsCap, onChange: (v) => { rset.fpsCap = Number(v); app.saveSettings(); } });
	const backendSeg = segmented({ cls: 'seg-tight', options: [{ value: 'auto', label: 'Авто' }, { value: 'webgpu', label: 'WebGPU', title: 'Современный движок: быстрее на Windows и без подвисаний при включении эффектов' }, { value: 'webgl', label: 'WebGL', title: 'Проверенный движок: работает везде' }], value: rset.backend || 'auto', onChange: (v) => { rset.backend = v; app.saveSettings(); app.toast('Движок сменится при следующем входе в «Эффекты»', 'info'); } });
	const backendHint = h('div', { class: 'field-hint' }, 'Применится при следующем входе в «Эффекты». «Авто» выбирает WebGPU там, где он быстрее (Windows), и сам возвращается на WebGL, если WebGPU не заработал.');
	const perfHint = h('div', { class: 'field-hint' }, 'Авто-качество снижает чёткость, только пока компьютеру не хватает кадров, и возвращает её, когда запас появляется. Эффекты и цвета не меняются.');
	const hudSw = switchRow('Индикаторы уровней звука', { value: st.look.hud, onChange: (v) => { st.look.hud = v; save(); } });
	const hudSpec = switchRow('Спектр внизу', { value: st.look.hudSpectrum, onChange: (v) => { st.look.hudSpectrum = v; save(); } });
	const attSw = switchRow('Мельче вдали', { value: pset.attenuate, onChange: (v) => { pset.attenuate = v; app.saveSettings(); } });
	const shade = slider({ min: 0, max: 1, step: 0.05, value: st.look.shade || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.shade = v; }, onChange: save });
	const glow = slider({ min: 0, max: 1, step: 0.05, value: st.look.glow, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.glow = v; }, onChange: save });
	const bright = slider({ min: 0, max: 2, step: 0.05, value: st.look.bright, digits: 2, onInput: (v) => { st.look.bright = v; }, onChange: save });
	const bloom = slider({ min: 0, max: 1, step: 0.05, value: st.look.bloom || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.bloom = v; }, onChange: save });
	const fog = slider({ min: 0, max: 1, step: 0.05, value: st.look.fog || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.fog = v; }, onChange: save });
	const soft = slider({ min: 0, max: 1, step: 0.05, value: st.look.soft ?? 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.soft = v; }, onChange: save });
	const spec = slider({ min: 0, max: 1, step: 0.05, value: st.look.spec || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.spec = v; }, onChange: save });
	const rim = slider({ min: 0, max: 1, step: 0.05, value: st.look.rim || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.rim = v; }, onChange: save });
	const pearl = slider({ min: 0, max: 1, step: 0.05, value: st.look.pearl || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.pearl = v; }, onChange: save });
	const twinkle = slider({ min: 0, max: 1, step: 0.05, value: st.look.twinkle || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.twinkle = v; }, onChange: save });
	const sat = slider({ min: 0, max: 2, step: 0.05, value: st.look.sat ?? 1, digits: 2, onInput: (v) => { st.look.sat = v; }, onChange: save });
	const merge = slider({ min: 0, max: 1, step: 0.05, value: st.look.merge || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.merge = v; }, onChange: save });
	const rimOff = slider({ min: 0, max: 1, step: 0.05, value: st.look.rimOff ?? 0.7, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.rimOff = v; }, onChange: save });
	const mergeR = slider({ min: 0, max: 1, step: 0.05, value: st.look.mergeR ?? 0.4, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.mergeR = v; }, onChange: save });
	const aberration = slider({ min: 0, max: 1, step: 0.05, value: st.look.aberration || 0, format: (v) => Math.round(v * 100) + '%', onInput: (v) => { st.look.aberration = v; }, onChange: save });
	const dofOn = switchRow('Глубина резкости (DoF)', { value: st.look.dofOn || false, onChange: (v) => { st.look.dofOn = v; syncDof(); save(); } });
	const dofDist = slider({ noNorm: true, min: 1.5, max: 10, step: 0.1, value: st.look.dofDist || 5.2, digits: 1, unit: ' м', onInput: (v) => { st.look.dofDist = v; }, onChange: save });
	const dofRange = slider({ noNorm: true, min: 0.2, max: 3, step: 0.1, value: st.look.dofRange || 1.4, digits: 1, unit: ' м', onInput: (v) => { st.look.dofRange = v; }, onChange: save });
	const dofBody = h('div', { class: 'sec-body', style: { padding: 0 } }, params.keyed('look.dofDist', 'Дистанция фокуса', dofDist, { min: 1.5, max: 10, step: 0.1, unit: ' м' }), params.keyed('look.dofRange', 'Глубина фокуса', dofRange, { min: 0.2, max: 3, step: 0.1, unit: ' м' }));
	const syncDof = () => { dofBody.hidden = !st.look.dofOn; };
	syncDof();
	const blend = segmented({ options: [{ value: 'normal', label: 'Плотные', title: 'Непрозрачные точки' }, { value: 'add', label: 'Свечение', title: 'Точки складывают свет: ярче в плотных местах' }], value: st.look.blend, onChange: (v) => { st.look.blend = v; glowRow.hidden = v !== 'add'; save(); } });
	const glowRow = params.keyed('look.glow', 'Сила свечения', glow, { min: 0, max: 1, step: 0.01 });
	glowRow.hidden = st.look.blend !== 'add';
	const rotate = switchRow('Вращать форму', { value: st.look.autoRotate, onChange: (v) => { st.look.autoRotate = v; save(); syncRotate(); } });
	const rotSpeed = slider({ noNorm: true, unit: ' рад/с', min: 0.05, max: 1.5, step: 0.01, value: st.look.rotSpeed, digits: 2, onInput: (v) => { st.look.rotSpeed = v; }, onChange: save });
	const rotSpeedRow = field('Скорость вращения', rotSpeed.el);
	const syncRotate = () => { rotSpeedRow.hidden = !st.look.autoRotate; };
	const animTimelineOpenBtn = button({
		label: 'Открыть режим анимации',
		icon: 'film-strip',
		variant: 'primary',
		cls: 'btn-block',
		title: 'Таймлайн, где эффекты, камера и параметры меняются по времени',
		onClick: () => timeline.toggle(true)
	});
	const fovFx = slider({ noNorm: true, min: 10, max: 100, step: 1, value: rset.fov, digits: 0, unit: '°', onInput: (v) => { rset.fov = v; app.nav.applyCamera(); }, onChange: () => app.saveSettings() });
	const fpsFx = switchRow('Показывать FPS', { value: rset.fps, onChange: (v) => { rset.fps = v; app.ui.refreshFps(); app.saveSettings(); } });
	const fxSub = (text) => h('div', { class: 'fx-sub' }, text);
	const lookKey = (key, label, ctl, max = 1) => params.keyed(`look.${key}`, label, ctl, { min: 0, max, step: 0.01 });
	const secLookColor = section('Цвет точек', { key: 'fx-look-color' }, field('Цвет из', colorBy.el), palettes, solidRow);
	const secLookShape = section('Форма точек', { key: 'fx-look-pts' }, field('Форма точек и символы', shapeTiles, { wide: true }), field('Наложение', blend.el, { wide: true }), glowRow, attSw.el, lookKey('soft', 'Мягкость края', soft));
	const secLookShine = section('Блеск точек', { key: 'fx-look-shine' }, lookKey('spec', 'Блик', spec), lookKey('rim', 'Контровый свет', rim), lookKey('pearl', 'Перламутр', pearl), lookKey('twinkle', 'Мерцание', twinkle));
	const secLookMerge = section('Слияние точек', { key: 'fx-look-merge' }, lookKey('merge', 'Слияние', merge), lookKey('mergeR', 'Радиус слияния', mergeR), field('Убрать ободок', rimOff.el), h('div', { class: 'field-hint' }, 'Близкие точки сливаются в гладкие капли, как жидкость.'));
	const secLookLight = section('Свет и фон', { key: 'fx-look-light' }, fxSub('Освещение'), lookKey('bright', 'Яркость', bright, 2), lookKey('sat', 'Насыщенность', sat, 2), lookKey('shade', 'Объём (тень)', shade), lookKey('bloom', 'Свечение', bloom), fxSub('Атмосфера'), lookKey('fog', 'Дымка вдали', fog), lookKey('aberration', 'Хром. аберрация', aberration));
	const secLookCam = section('Камера', { key: 'fx-look-cam' }, field('Поле зрения', fovFx.el), dofOn.el, dofBody, rotate.el, rotSpeedRow);
	const secLookShow = section('Отображение', { key: 'fx-look-show' }, hudSw.el, hudSpec.el);
	const secLookPerf = section('Производительность', { key: 'fx-look-perf', open: false }, autoQ.el, field('Лимит кадров', capSeg.el, { wide: true }), field('Движок отрисовки', backendSeg.el, { wide: true }), backendHint, fpsFx.el, perfHint);
	const secLookRec = section('Запись анимации', { key: 'fx-look-rec', open: false }, animTimelineOpenBtn, field('Формат', animFmt.el, { wide: true }), field('Длина', animSec.el), animBtn, animInfo);

	const secMedia = createMediaPanel(app, null, { fx: true }).section;
	const animInsp = createInspector({ app, engine, params, timeline: () => timeline, onOpenEffect: (id) => openEffect(id) });
	const FX_TABS = [['anim', 'Время', 'film-strip', [animInsp.section]], ['insp', 'Эффект', 'sparkle', [secInsp]], ['source', 'Форма', 'cube', [secSource, secSplatFx, secMorph, secMedia]], ['zone', 'Звук', 'equalizer', [secAudio]], ['look', 'Вид', 'sliders-horizontal', [secLookColor, secLookShape, secLookShine, secLookMerge, secLookLight, secLookCam, secLookShow, secLookPerf, secLookRec]]];
	const tabBar = h('div', { class: 'fx-tabs', role: 'tablist', 'aria-label': 'Разделы настроек' });
	let curTab = 'insp';
	try {
		curTab = localStorage.getItem('objglb.fx.tab') || 'insp';
		if (curTab === 'anim') curTab = 'insp';
	} catch (_) {}
	const tabBtns = new Map();
	let splatsNow = false;
	const showFxTab = (id) => {
		curTab = FX_TABS.some((t) => t[0] === id) && (id !== 'anim' || timeline?.isOpen()) ? id : 'insp';
		if (curTab === 'anim') animInsp.render();
		for (const [k, , , secs] of FX_TABS) {
			secs.forEach((sec) => (sec.el.hidden = k !== curTab || (sec === secSplatFx && !splatsNow)));
			tabBtns.get(k).setAttribute('aria-selected', String(k === curTab));
			if (k === 'anim') tabBtns.get(k).hidden = !timeline?.isOpen();
		}
		try {
			localStorage.setItem('objglb.fx.tab', curTab);
		} catch (_) {}
	};
	for (const [k, label, ic] of FX_TABS) {
		const b = h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': 'false' }, h('span', { class: 'ic', html: icon(ic, 15) }), h('span', { class: 'tab-label' }, label));
		b.addEventListener('click', () => showFxTab(k));
		tabBtns.set(k, b);
		tabBar.append(b);
	}
	root.append(tabBar, ...FX_TABS.flatMap((t) => t[3].map((x) => x.el)));
	showFxTab(curTab);
	fxTabHook = () => showFxTab('insp');
	const openEffect = (id) => {
		select_(id);
		showFxTab('insp');
	};

	const bar = $bar();
	const playBtn = iconButton({ icon: 'speaker-high', title: 'Звук: включить или выключить (Пробел)', onClick: () => engine.toggle().catch(() => {}) });
	const appEl = document.getElementById('app');
	const focusBtn = iconButton({ icon: 'corners-out', title: 'Только сцена: скрыть интерфейс (Esc вернёт)', onClick: () => setFocus(!appEl.classList.contains('fx-focus')) });
	function setFocus(on) {
		appEl.classList.toggle('fx-focus', on);
		focusBtn.classList.toggle('is-active', on);
		if (on) app.toast('Интерфейс скрыт. Esc или эта же кнопка вернут его', 'info');
	}
	app.ui.exitFxFocus = () => setFocus(false);
	const orthoBtn = iconButton({ icon: 'perspective', title: 'Проекция: перспектива или ортогональная', onClick: () => { app.nav.toggleOrtho(); sync(); } });
	const paintBtn = iconButton({ icon: 'paint-brush', title: '', cls: 'fx-paint-lock-btn', onClick: () => { const B = st.layers.brush; B.lock = B.lock === 'off' ? 'on' : 'off'; engine.touch(); engine.emit(); sync(); app.toast(B.lock === 'off' ? 'Камера снова крутится протяжкой' : 'Камера зафиксирована: протяжка рисует. Alt + протяжка вращает сцену', 'info', 2400); } });
	paintBtn.hidden = true;
	const camBtn = iconButton({ icon: 'video-camera', title: 'Камера: управление руками и пальцами', onClick: () => engine.toggleMotionCam().then(sync) });
	const barMeters = makeMeters(true);
	const recBtn = iconButton({ icon: 'record', title: 'Параметры записи видео', cls: 'fx-rec' });
	const recTime = h('span', { class: 'fx-rec-time' });
	const keyAnimBtn = button({
		label: 'Анимация',
		icon: 'film-strip',
		variant: 'secondary',
		cls: 'fx-bar-anim-btn',
		title: 'Режим анимации: эффекты, камера и параметры меняются по времени',
		onClick: () => timeline.toggle()
	});

	let tabBefore = 'insp';
	timeline = createTimeline({
		app,
		engine,
		params,
		shell: appEl,
		onToggle: (on) => {
			keyAnimBtn.classList.toggle('is-active', on);
			if (on) tabBefore = curTab;
			else animInsp.reset();
			showFxTab(on ? 'anim' : curTab === 'anim' ? tabBefore : curTab);
		},
		onSync: () => {
			markAnimated();
			if (curTab === 'anim') animInsp.render();
		},
		onSelect: (any) => {
			if (any) showFxTab('anim');
			else if (curTab === 'anim') animInsp.render();
		},
		onOpenEffect: openEffect,
	});
	for (const c of cards) if (TIMELINE_LAYERS.includes(c.def.id)) timeline.draggable(c.card, c.def.id, c.def.name);
	function markAnimated() {
		const on = timeline.isOpen();
		for (const c of cards) {
			const { id } = c.def;
			const blocks = on && engine.animClips.some((clip) => clip.layerId === id);
			c.card.classList.toggle('has-blocks', blocks);
			c.card.classList.toggle('is-animated', on && engine.animLayerUsed(id));
			c.amountRow.hidden = blocks;
			c.amountNote.hidden = !blocks;
		}
	}
	const BGS = [['', 'Как в редакторе'], ['#0b0d11', 'Чёрный'], ['#14161b', 'Графит'], ['#0d1b2a', 'Ночь'], ['#1a0f2e', 'Сумерки'], ['#2a1208', 'Янтарь'], ['#0f2a1f', 'Хвоя'], ['#ffffff', 'Белый']];
	const bgBtn = h('button', { type: 'button', class: 'btn btn-icon fx-bg-btn', 'aria-label': 'Цвет фона', 'data-tip': 'Цвет фона сцены', 'aria-expanded': 'false' }, h('span', { class: 'fx-bg-dot' }));
	const bgPop = h('div', { class: 'fx-bg-pop popover', hidden: true });
	const bgWrap = bgBtn;
	const bgSw = h('div', { class: 'fx-bg-sw' });
	const bgSwBtns = BGS.map(([c, name]) => {
		const b = h('button', { type: 'button', class: 'fx-bg-chip', 'aria-label': name, 'data-tip': name, style: c ? { background: c } : {} });
		if (!c) b.classList.add('is-default');
		b.addEventListener('click', () => setBg(c));
		bgSw.append(b);
		return [c, b];
	});
	const bgColor = colorField({ value: st.look.bg || '#14161b', onInput: setBg, onChange: save });
	const bgVig = switchRow('Затемнение к краям', { value: st.look.vignette, onChange: (v) => { st.look.vignette = v; engine.applyBg(); save(); } });
	document.getElementById('viewport').append(bgPop);
	const bgGrid = switchRow('Сетка на полу', { value: !!st.look.grid, onChange: (v) => { st.look.grid = v; app.viewport.fxGrid = v; app.viewport.invalidate(); save(); } }, 'Плоскость из квадратов, как в редакторе');
	bgPop.append(h('div', { class: 'fx-bg-title' }, 'Фон и сцена'), bgSw, field('Свой цвет', bgColor.el), bgVig.el, bgGrid.el);
	function setBg(c) {
		st.look.bg = c;
		engine.applyBg();
		syncBg();
		save();
	}
	function syncBg() {
		bgBtn.querySelector('.fx-bg-dot').style.background = st.look.bg || 'var(--bg-sunken)';
		bgSwBtns.forEach(([c, b]) => b.classList.toggle('is-active', c === st.look.bg));
		bgColor.set(st.look.bg || '#14161b');
		bgVig.set(st.look.vignette);
		bgGrid.set(!!st.look.grid);
		app.viewport.fxGrid = !!st.look.grid;
	}
	bgBtn.addEventListener('click', (e) => {
		e.stopPropagation();
		closeRecPop();
		if (!closeBgPop()) bgPop.hidden = false;
		if (!bgPop.hidden) placeAbove(bgPop, bgBtn, document.getElementById('viewport'), 'center');
		bgBtn.setAttribute('aria-expanded', String(!bgPop.hidden));
	});
	document.addEventListener('pointerdown', (e) => {
		if (!bgPop.contains(e.target) && !bgBtn.contains(e.target) && !e.target.closest('.cp-pop')) closeBgPop();
	});
	const closeBgPop = () => closePop(bgPop, bgBtn);
	const closeRecPop = () => closePop(recPop, recBtn);
	function closePop(pop, btn) {
		if (pop.hidden) return false;
		pop.hidden = true;
		btn.setAttribute('aria-expanded', 'false');
		return true;
	}
	syncBg();

	const REC_RES = [
		{ value: 'viewport', label: 'Как на экране', sub: 'Текущий размер сцены' },
		{ value: '1080p', label: '1080p Full HD', sub: '1920 × 1080 (16:9)' },
		{ value: '4k', label: '4K Ultra HD', sub: '3840 × 2160 (16:9)' },
		{ value: '720p', label: '720p HD', sub: '1280 × 720 (16:9)' },
		{ value: 'square', label: '1:1 Квадрат', sub: '1080 × 1080 (посты)' },
		{ value: 'reels', label: '9:16 Вертикальное', sub: '1080 × 1920 (Reels / Shorts)' }
	];

	const recOpts = recDefaults();
	const saveRecOpts = () => saveRecDefaults(recOpts);

	prepChip = h('div', { class: 'fx-prep', role: 'status' }, 'Готовлю эффект…');
	document.getElementById('viewport').append(prepChip);

	const recPop = h('div', { class: 'fx-rec-pop popover', hidden: true });
	document.getElementById('viewport').append(recPop);

	const recResSel = select({
		options: REC_RES,
		value: recOpts.res,
		onChange: (v) => { recOpts.res = v; saveRecOpts(); }
	});

	const recFpsSeg = segmented({
		options: [
			{ value: '60', label: '60' },
			{ value: '30', label: '30' },
			{ value: '24', label: '24' }
		],
		value: String(recOpts.fps),
		onChange: (v) => { recOpts.fps = v; saveRecOpts(); }
	});

	const recDurSeg = segmented({
		options: [
			{ value: '0', label: 'Вручную' },
			{ value: '5', label: '5 с' },
			{ value: '10', label: '10 с' },
			{ value: '30', label: '30 с' }
		],
		value: ['0', '5', '10', '30'].includes(String(recOpts.dur)) ? String(recOpts.dur) : '0',
		onChange: (v) => { recOpts.dur = v; saveRecOpts(); }
	});

	const recQualSeg = segmented({
		options: [
			{ value: 'light', label: 'Лёгкое', title: 'Самый маленький файл, мелкие точки чуть мягче' },
			{ value: 'good', label: 'Среднее', title: 'Небольшой файл, хорошо для соцсетей' },
			{ value: 'high', label: 'Высокое', title: 'Чисто и без ряби, файл средний' },
			{ value: 'max', label: 'Макс.', title: 'Почти без потерь, файл очень большой' }
		],
		value: ['light', 'good', 'high', 'max'].includes(recOpts.quality) ? recOpts.quality : 'high',
		onChange: (v) => { recOpts.quality = v; saveRecOpts(); }
	});

	const recSoundSw = switchRow('Звук', {
		value: recOpts.sound,
		onChange: (v) => { recOpts.sound = v; saveRecOpts(); }
	});

	const startRecBtn = button({
		label: 'Начать запись',
		icon: 'record',
		variant: 'primary',
		cls: 'btn-block fx-start-rec-btn',
		onClick: () => {
			closeRecPop();
			engine.startRecording({
				resolution: recOpts.res,
				fps: parseInt(recOpts.fps, 10) || 60,
				format: 'auto',
				sound: !!recOpts.sound,
				duration: parseInt(recOpts.dur, 10) || 0,
				quality: recOpts.quality
			});
		}
	});

	const recRow = (label, el) => h('div', { class: 'fx-rec-row' }, h('span', { class: 'fx-rec-lab' }, label), el);
	recPop.append(
		h('div', { class: 'fx-rec-title' }, 'Запись видео'),
		recRow('Размер', recResSel.el),
		recRow('Кадров в секунду', recFpsSeg.el),
		recRow('Длительность', recDurSeg.el),
		recRow('Качество', recQualSeg.el),
		recSoundSw.el,
		startRecBtn
	);
	recBtn.addEventListener('click', (e) => {
		e.stopPropagation();
		if (engine.recording) {
			engine.stopRecording();
			return;
		}
		closeBgPop();
		if (!closeRecPop()) recPop.hidden = false;
		if (!recPop.hidden) {
			placeAbove(recPop, recBtn, document.getElementById('viewport'), 'center');
		}
		recBtn.setAttribute('aria-expanded', String(!recPop.hidden));
	});

	document.addEventListener('pointerdown', (e) => {
		if (!recPop.contains(e.target) && !recBtn.contains(e.target) && !e.target.closest('.custom-select-pop')) closeRecPop();
	});

	function dismissTop() {
		if (closeRecPop() || closeBgPop()) return true;
		return timeline.dismiss();
	}

	let shownSound = null;

	const leftBtn = iconButton({ icon: 'stack', title: 'Список эффектов', cls: 'fx-left-btn', onClick: () => document.getElementById('fxLeft').classList.toggle('fx-left-open') });
	bar.append(leftBtn, playBtn, camBtn, paintBtn, barMeters.el, h('span', { class: 'fx-bar-sep' }), bgWrap, orthoBtn, focusBtn, h('span', { class: 'fx-bar-sep' }), recBtn, keyAnimBtn, recTime);

	let formsDirty = false;
	function sync() {
		if (!engine.active) {
			if (prepChip) prepChip.classList.remove('is-on');
			prepT = 0;
			return;
		}
		ensurePicker();
		if (formsDirty) {
			formsDirty = false;
			renderForms();
			syncMorph();
		}
		if (chronoStat) {
			const I = engine.chronoInfo();
			const ai = I.mask === 'person';
			chronoStat.textContent = !I.video
				? 'Откройте видео: шлейф строится по его кадрам.'
				: !ai
					? I.mask === 'motion'
						? 'Выделяется то, что движется в кадре. Подходит, когда камера в ролике стоит на месте.'
						: 'Выделяется ближнее по карте глубины: чем выше чувствительность, тем дальше граница.'
					: I.phase === 'ready'
						? I.kind === 'pose'
							? 'Нейросеть ищет людей в полный рост на каждом кадре шлейфа (до четырёх человек).'
							: 'Нейросеть выделения работает: объект ищется на каждом кадре шлейфа.'
						: I.phase === 'error'
							? `Нейросеть выделения не загрузилась (${I.error}). Шлейфа пока нет.`
							: I.phase === 'loading'
								? I.kind === 'pose'
									? 'Загружаю нейросеть человека (около 9 МБ, один раз). Шлейф появится, когда она будет готова.'
									: 'Загружаю нейросеть выделения (около 3 МБ, один раз). Шлейф появится, когда она будет готова.'
								: 'Нейросеть выделения загрузится при включении (нужен интернет). Кадры никуда не отправляются.';
		}
		const n = engine.geometry ? engine.geometry.attributes.position.count : st.count;
		countHint.textContent = `Сейчас ${formatInt(n)} частиц, около ${Math.round((n * 128) / 1048576)} МБ памяти. Комфортно до ${formatCount(getDevice(app).limits.comfort)}.`;
		const kind = engine.modelProvider ? engine.modelProvider.kind() : 'none';
		modelNote.textContent = kind === 'cloud' ? `Берётся облако точек из редактора (${formatInt(engine.modelProvider.total())} точек). Больше этого частиц не будет.` : kind === 'mesh' ? 'Берутся точки с поверхности вашей модели.' : 'Модели в сцене нет: показана готовая форма. Добавьте модель, и она заменит её.';
		countActive();
		for (const c of cards) {
			if (c.def.group !== 'Видео') continue;
			c.folder.hidden = !engine.pm.ready;
			if (['frames', 'slitscan', 'chrono', 'mrelief', 'stream', 'sculpt'].includes(c.def.id)) c.card.hidden = !engine.videoLoaded;
			else c.card.hidden = !engine.pm.ready;
		}
		{
			const vc = cards.find((c) => c.def.group === 'Видео');
			const nm = vc?.fhead.querySelector('.fx-folder-name');
			if (nm) nm.textContent = engine.pm.ready && !engine.videoLoaded ? 'Фото' : 'Видео';
		}
		for (const c of cards) if (c.def.group === 'Анимация') c.folder.hidden = !engine.animReady;
		markAnimated();
		special.hidden = !cards.some((c) => SPECIAL[c.def.group] && !c.folder.hidden);
		const cur = cards.find((c) => c.def.id === selected);
		if (cur && (cur.folder.hidden || cur.card.hidden)) select_((cards.find((c) => !c.folder.hidden && c.L.on) || cards.find((c) => !c.folder.hidden) || cards[0]).def.id);
		renderReactList();
		cards.forEach((c) => {
			c.card.classList.toggle('is-on', c.L.on);
			c.insp.classList.toggle('is-off', !c.L.on);
			c.sw.set(c.L.on);
			c.amount.set(c.L.amount);
			c.react.set(c.L.react);
			c.band.set(c.L.band);
			c.modeSeg.set(c.L.amode);
			c.thr.set(c.L.thr);
			c.rel.set(c.L.rel);
			c.audioUi();
			c.syncHead();
			for (const [k, ctl] of Object.entries(c.extraCtl)) ctl.set(c.L[k]);
			c.applyWhen();
		});
		palBtns.forEach((b, k) => b.setAttribute('aria-checked', String(k === st.look.palette)));
		colorBy.set(colorSource(st.look.colorBy));
		size.set(pset.size);
		attSw.set(pset.attenuate);
		solidPick.set(pset.solidColor);
		solidRow.hidden = st.look.colorBy !== 'solid';
		palettes.hidden = colorSource(st.look.colorBy) !== 'disp';
		const hasSplats = splatFx.refresh();
		if (hasSplats !== splatsNow) {
			splatsNow = hasSplats;
			showFxTab(curTab);
		}
		splatTile.hidden = !hasSplats;
		const gView = hasSplats && splatFx.targets().some((o) => o.userData.splat.cfg.view === 'splats');
		shapeBtns.forEach((b, k) => b.setAttribute('aria-checked', String(gView ? false : (st.look.glyph && st.look.glyph !== 'off') ? k === st.look.glyph : k === pset.shape)));
		splatTile.setAttribute('aria-checked', String(gView));
		shade.set(st.look.shade || 0);
		glow.set(st.look.glow);
		bright.set(st.look.bright);
		bloom.set(st.look.bloom || 0);
		aberration.set(st.look.aberration || 0);
		fog.set(st.look.fog || 0);
		spec.set(st.look.spec || 0);
		rim.set(st.look.rim || 0);
		pearl.set(st.look.pearl || 0);
		twinkle.set(st.look.twinkle || 0);
		merge.set(st.look.merge || 0);
		mergeR.set(st.look.mergeR ?? 0.4);
		rimOff.set(st.look.rimOff ?? 0.7);
		sat.set(st.look.sat ?? 1);
		soft.set(st.look.soft ?? 0);
		dofOn.set(st.look.dofOn || false);
		dofDist.set(st.look.dofDist || 5.2);
		dofRange.set(st.look.dofRange || 1.4);
		syncDof();
		blend.set(st.look.blend);
		glowRow.hidden = st.look.blend !== 'add';
		const ap = engine.animProgress;
		animBtn.disabled = !!engine.animBusy;
		animBtn.querySelector('.btn-label').textContent = ap ? `${ap.stage}: ${Math.round(ap.v * 100)}%` : 'Записать и сохранить';
		hudSw.set(!!st.look.hud);
		hudSpec.set(st.look.hudSpectrum !== false);
		rotate.set(st.look.autoRotate);
		syncRotate();
		rotSpeed.set(st.look.rotSpeed);
		sourceSeg.set(engine.sourceType);
		styleRow.hidden = engine.sourceType !== 'synth';
		style.set(st.audio.style);
		gain.set(st.audio.gain);
		volume.set(st.audio.volume);
		idle.set(st.audio.idle);
		sceneBand.set(st.look.audioBand || 'bass');
		sceneBright.set(st.look.brightAudio || 0);
		autoQ.set(rset.autoQuality);
		capSeg.set(rset.fpsCap);
		backendSeg.set(rset.backend || 'auto');
		fovFx.set(rset.fov);
		fpsFx.set(rset.fps);
		syncBg();
		count.set(Math.min(st.count, cap()));
		playBtn.hidden = !!engine.videoLoaded;
		if (shownSound !== !!engine.playing) {
			shownSound = !!engine.playing;
			playBtn.replaceChildren(h('span', { class: 'ic-wrap', html: icon(shownSound ? 'speaker-high' : 'speaker-slash', 18) }));
		}
		const pl = document.querySelector('.fx-insp[data-layer="physics"] .btn-label');
		if (pl) pl.textContent = engine.isCollapsed ? 'Собрать форму' : 'Разрушить форму';
		camBtn.classList.toggle('is-active', !!engine.camTracker?.running);
		const cl = document.querySelector('.fx-insp[data-layer="camTrack"] .btn-label');
		if (cl) cl.textContent = engine.camTracker?.running ? 'Выключить камеру' : 'Включить камеру';
		{
			const B = st.layers.brush;
			paintBtn.hidden = !B.on;
			const locked = B.lock !== 'off';
			paintBtn.classList.toggle('is-active', locked);
			paintBtn.dataset.tip = locked ? 'Камера зафиксирована: протяжка рисует, Alt + протяжка вращает сцену. Нажмите, чтобы разрешить вращение протяжкой' : 'Камера крутится протяжкой, рисовать неудобно. Нажмите, чтобы зафиксировать камеру и рисовать';
			const hint = document.getElementById('fxHint');
			if (hint) hint.textContent = B.on && locked ? 'Протяжка: рисовать · Alt + протяжка: вращать · Правая кнопка: сдвинуть · Колесо: приблизить' : 'Колесо мыши: приблизить · Правая кнопка: сдвинуть · Пробел: звук';
		}
		orthoBtn.classList.toggle('is-active', !!app.nav.ortho);
		orthoBtn.dataset.tip = app.nav.ortho ? 'Сейчас: ортогональная проекция. Включить перспективу' : 'Сейчас: перспектива. Включить ортогональную проекцию';
		recBtn.classList.toggle('is-rec', engine.recording);
		recBtn.dataset.tip = engine.recording ? 'Остановить запись и сохранить' : 'Параметры записи видео';
		if (!engine.recording) recTime.textContent = '';
	}
	app.bus.on('fx', () => {
		if (!engine.active) return;
		sync();
		refreshForms();
		syncMorph();
	});
	app.bus.on('media', () => {
		if (!engine.active) {
			formsDirty = true;
			return;
		}
		sync();
		refreshForms();
		setTimeout(sync, 700);
	});
	app.bus.on('device', () => {
		count.setRange(20000, cap());
		sync();
	});
	app.bus.on('scene', () => {
		if (!engine.active) {
			formsDirty = true;
			return;
		}
		renderForms();
		syncMorph();
		sync();
	});

	let recTick = 0;
	engine.onFrame = (lv) => {
		meters.set(lv);
		barMeters.set(lv);
		if (engine.recording && ++recTick % 15 === 0) {
			const s = Math.floor((performance.now() - engine._recT0) / 1000);
			const dur = engine.recOpts?.duration || 0;
			if (dur > 0) {
				recTime.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`;
			} else {
				recTime.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
			}
		}
	};
	sync();
	return { sync, dismissTop };
}

function $bar() {
	return document.getElementById('fxBar');
}

function makeMeters(small = false) {
	const items = [['bass', 'Бас'], ['mid', 'Сер.'], ['high', 'Верх'], ['beat', 'Бит']];
	const bars = {};
	const prev = {};
	const el = h('div', { class: 'fx-meters' + (small ? ' is-small' : '') });
	for (const [k, label] of items) {
		const i = h('i');
		bars[k] = i;
		prev[k] = -1;
		el.append(h('div', { class: 'fx-meter', 'data-tip': label }, h('div', { class: 'fx-meter-track' }, i), small ? null : h('span', {}, label)));
	}
	return {
		el,
		set(lv) {
			for (const k in bars) {
				const v = Math.max(0.03, Math.min(1, lv[k] || 0));
				if (Math.abs(v - prev[k]) > 0.004) {
					prev[k] = v;
					bars[k].style.transform = `scaleY(${v})`;
				}
			}
		},
	};
}
