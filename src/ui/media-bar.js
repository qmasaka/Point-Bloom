import { h } from '../core/util.js';
import { iconButton } from './ui-kit.js';
import { icon } from './icons.js';

const fmt = (t) => {
	const tenths = Math.max(0, Math.round((t || 0) * 10));
	const m = Math.floor(tenths / 600);
	const s = (tenths - m * 600) / 10;
	return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

export function createMediaBar(app, host) {
	const mc = app.media;
	const pm = mc.live;
	const isOn = () => (pm.kind === 'video' && pm.el && !pm.isRec ? pm.playing && !pm.el.paused : pm.playing);
	const eng = () => app.ui.effectsEngine;
	const videoShown = () => (pm.kind === 'video' || pm.kind === 'rec') && mc.present && String(eng()?.curKey || eng()?.state.source).startsWith('media');
	const morphOn = () => app.ui.workspace === 'fx' && eng()?.active && (eng().playlist?.length || 0) >= 2 && !(videoShown() && eng().state.morphCfg.mode !== 'timer');
	const mcfg = () => eng().state.morphCfg;
	const slot = () => Math.max(0.5, mcfg().interval || 4);
	const mTotal = () => slot() * eng().playlist.length;
	const mTime = () => {
		const e = eng();
		const i = Math.max(0, e._pi ?? 0);
		return Math.min(mTotal(), i * slot() + Math.min(slot(), Math.max(0, e._time - (e._lastMorph || 0))));
	};
	const mPlaying = () => mcfg().mode === 'timer';
	const mSeek = (t) => {
		const e = eng();
		const list = e.playlist;
		const i = Math.max(0, Math.min(list.length - 1, Math.floor(t / slot())));
		if (list[i] !== (e.curKey || e.state.source)) e.morphTo(list[i]);
		e._pi = i;
		e._lastMorph = e._time - (t - i * slot());
	};
	const toggle = () => {
		if (morphOn()) {
			const c = mcfg();
			c.mode = mPlaying() ? 'manual' : 'timer';
			eng()._lastMorph = eng()._time - (mTime() % slot());
			eng().touch();
			eng().emit();
		} else if (isOn()) pm.pause();
		else pm.play();
		sync();
		play.blur();
	};
	const play = iconButton({ icon: 'pause', title: 'Играть или пауза (Пробел)', onClick: toggle });
	const time = h('span', { class: 'mb-time' }, '0:00.0');
	const seek = h('input', { type: 'range', class: 'range mb-seek', min: 0, max: 1, step: 0.01, value: 0, 'aria-label': 'Перемотка' });
	let scrubbing = false;
	let wasPlaying = false;
	seek.addEventListener('pointerdown', () => {
		scrubbing = true;
		if (morphOn()) return;
		wasPlaying = pm.playing;
		pm.pause();
	});
	const endScrub = () => {
		if (!scrubbing) return;
		scrubbing = false;
		if (morphOn()) return sync();
		if (wasPlaying) pm.play();
		sync();
	};
	seek.addEventListener('pointerup', endScrub);
	seek.addEventListener('pointercancel', endScrub);
	seek.addEventListener('change', endScrub);
	seek.addEventListener('input', () => {
		const v = parseFloat(seek.value);
		if (morphOn()) {
			mSeek(v);
			paint(v);
			return;
		}
		if (!scrubbing) {
			wasPlaying = pm.playing;
			pm.pause();
			pm.seek(v);
			if (wasPlaying) pm.play();
		} else pm.seek(v);
		paint(v);
	});
	const total = h('span', { class: 'mb-time mb-total' }, '0:00.0');
	const loop = iconButton({ icon: 'repeat', title: 'Повторять', pressed: pm.loop, onClick: () => { pm.setLoop(!pm.loop); sync(); } });
	const mode = h('div', { class: 'mb-mode', role: 'radiogroup', 'aria-label': 'Что показывать' });
	const bLive = h('button', { type: 'button', class: 'mb-seg', role: 'radio' }, 'Видео');
	const bRec = h('button', { type: 'button', class: 'mb-seg', role: 'radio' }, 'Ролик');
	bLive.addEventListener('click', () => switchView('live'));
	bRec.addEventListener('click', () => switchView('rec'));
	mode.append(bLive, bRec);
	const mute = iconButton({ icon: 'speaker-high', title: 'Звук видео', onClick: () => { pm.setMuted(!pm.muted); sync(); } });
	const rec = iconButton({ icon: 'record', title: 'Записать видео в точки', cls: 'mb-rec', onClick: () => mc.record({ fps: app.settings.media.recFps, seconds: Math.min(app.settings.media.recSec, Math.floor(pm.duration) || 10) }) });
	const el = h('div', { class: 'media-bar vp-pill', hidden: true }, play, time, seek, total, mute, loop, mode, rec);
	host.append(el);

	function switchView(v) {
		pm.setView(v);
		const eng = app.ui.effectsEngine;
		if (app.ui.workspace === 'fx') eng.setSource(mc.activeKey());
		else mc.rebuild({ frame: false });
		sync();
	}
	let lastTime = '', lastTotal = '', lastPlay = null, lastMute = null, lastMode = '';
	function paint(overrideTime = null) {
		if (morphOn()) {
			const T = mTotal();
			const cur = overrideTime != null ? overrideTime : mTime();
			const ts = fmt(cur), tot = fmt(T);
			if (ts !== lastTime) { lastTime = ts; time.textContent = ts; }
			if (tot !== lastTotal) { lastTotal = tot; total.textContent = tot; }
			seek.max = T;
			seek.style.setProperty('--p', Math.min(100, (cur / T) * 100) + '%');
			const n = eng().playlist.length;
			seek.style.setProperty('--ticks', n);
			el.classList.add('is-morph');
			return;
		}
		el.classList.remove('is-morph');
		const cur = overrideTime != null ? overrideTime : pm.time;
		const dur = Math.max(0.1, pm.duration);
		const ts = fmt(cur), tot = fmt(pm.duration);
		if (ts !== lastTime) { lastTime = ts; time.textContent = ts; }
		if (tot !== lastTotal) { lastTotal = tot; total.textContent = tot; }
		seek.max = dur;
		seek.style.setProperty('--p', Math.min(100, (cur / dur) * 100) + '%');
	}
	function sync() {
		if (morphOn()) {
			el.hidden = false;
			const p = mPlaying();
			if (lastMode !== 'morph' || lastPlay !== p) {
				lastMode = 'morph';
				lastPlay = p;
				play.innerHTML = '<span class="ic-wrap">' + icon(p ? 'pause' : 'play', 18) + '</span>';
				play.dataset.tip = p ? 'Остановить смену форм' : 'Менять формы по времени';
				play.classList.toggle('is-paused', !p);
			}
			mute.hidden = loop.hidden = mode.hidden = rec.hidden = true;
			paint();
			watch();
			return;
		}
		loop.hidden = false;
		const vid = (pm.kind === 'video' || pm.kind === 'rec') && mc.present;
		el.hidden = !vid;
		if (!vid) {
			watch();
			return;
		}
		const playing = isOn();
		if (lastMode !== 'vid' || lastPlay !== playing) {
			lastMode = 'vid';
			lastPlay = playing;
			play.innerHTML = '<span class="ic-wrap">' + icon(playing ? 'pause' : 'play', 18) + '</span>';
			play.dataset.tip = playing ? 'Пауза' : 'Играть';
			play.classList.toggle('is-paused', !playing);
		}
		loop.setAttribute('aria-pressed', String(pm.loop));
		mute.hidden = pm.kind !== 'video';
		if (lastMute !== pm.muted) {
			lastMute = pm.muted;
			mute.innerHTML = '<span class="ic-wrap">' + icon(pm.muted ? 'speaker-slash' : 'speaker-high', 18) + '</span>';
			mute.dataset.tip = pm.muted ? 'Включить звук видео' : 'Выключить звук видео';
		}
		bLive.setAttribute('aria-checked', String(pm.view === 'live'));
		bRec.setAttribute('aria-checked', String(pm.view === 'rec'));
		mode.hidden = !pm.rec || pm.kind === 'rec';
		rec.hidden = pm.kind !== 'video';
		rec.classList.toggle('is-rec', pm.recording);
		paint();
		watch();
	}
	app.bus.on('media', sync);
	app.bus.on('fx', sync);
	let timer = 0;
	const tick = () => {
		if (document.hidden || pm.recording) return;
		const running = morphOn() ? mPlaying() : isOn();
		if (!scrubbing) seek.value = morphOn() ? mTime() : pm.time;
		if (!running) {
			sync();
			return;
		}
		paint();
	};
	const watch = () => {
		const need = !el.hidden && !document.hidden && (morphOn() ? mPlaying() : isOn());
		if (!need && timer) {
			clearInterval(timer);
			timer = 0;
		} else if (need && !timer) timer = setInterval(tick, 150);
	};
	document.addEventListener('visibilitychange', watch);
	watch();
	return { sync, el, toggle };
}
