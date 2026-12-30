import * as THREE from 'three';
import { PointMedia } from './point-media.js';
import { cloudToPoints } from './pointcloud.js';
import { downloadBlob } from '../core/util.js';

const baseName = (n, d) => (n || '').replace(/\.[^.]+$/, '') || d;

export class MediaController {
	constructor(app) {
		this.app = app;
		this.pm = new PointMedia();
		Object.defineProperty(this.pm, 'adjust', { get: () => app.settings.media });
		this.lib = [{ id: 'media', pm: this.pm, want: true }];
		this._mid = 1;
		this.soundKey = 'follow';
		this.live = new Proxy(
			{},
			{
				get: (_, k) => {
					const t = this.pm;
					const v = t[k];
					return typeof v === 'function' ? v.bind(t) : v;
				},
				set: (_, k, v) => {
					this.pm[k] = v;
					return true;
				},
			}
		);
		this.obj = null;
		this.progress = null;
		this._pendingExtras = new Set();
		app.bus.on('scene', () => {
			if (this.obj && !this.present && this.pm.playing && app.ui?.workspace === 'edit') this.pm.pause();
			this.emit();
		});
		app.bus.on('newdoc', () => this._closeDocument());
	}

	get cfg() {
		return this.app.settings.media;
	}

	get ready() {
		return this.pm.ready;
	}

	get present() {
		return this.pm.ready && (this._rebuilding || (!!this.obj && !!this.obj.parent) || this.lib.length > 1);
	}

	entry(keyOrPm) {
		return this.lib.find((e) => e.id === keyOrPm || e.pm === keyOrPm) || null;
	}

	soundEntry() {
		const e = this.soundKey !== 'follow' ? this.entry(this.soundKey) : null;
		return e && e.pm.ready ? e : this.entry(this.pm);
	}

	keepsSound(e) {
		return !!e && this.soundKey !== 'follow' && e.id === this.soundKey;
	}

	passSound(prevPm) {
		const heard = this.soundEntry()?.pm;
		if (this.app.ui?.workspace === 'fx') {
			for (const e of this.lib) if (e.pm.ready && e.pm.kind === 'video') e.pm.setMuted(e.pm !== heard);
			return;
		}
		if (!heard || !prevPm || heard === prevPm) return;
		const on = !prevPm.muted;
		if (heard.muted === on) heard.setMuted(!on);
		if (!prevPm.muted) prevPm.setMuted(true);
	}

	setSoundKey(k) {
		const prev = this.soundEntry()?.pm;
		this.soundKey = k;
		this.passSound(prev);
		const e = this.soundEntry();
		if (e && this.keepsSound(e) && !e.pm.playing) e.pm.play();
		this.app.ui?.effectsEngine?._resyncVideoAudio?.();
		this.emit();
	}

	activeKey() {
		return this.entry(this.pm)?.id || 'media';
	}

	count() {
		return this.lib.filter((e) => e.pm.ready).length;
	}

	applyGrid(pm) {
		if (pm.isRec) return;
		const pts = this.cfg.pts;
		const live = this.lib.filter((e) => e.pm.ready && !e.pm.isRec).length;
		if (live > 1) {
			const s = Math.max(8, Math.round(Math.sqrt(pts)));
			pm.setGridExact(s, s);
		} else pm.setGrid(pts);
	}

	async addExtra(file) {
		const pm = new PointMedia();
		Object.defineProperty(pm, 'adjust', { get: () => this.app.settings.media });
		this._pendingExtras.add(pm);
		try {
			if (!await pm.load(file) || !this._pendingExtras.has(pm)) return null;
		} finally {
			this._pendingExtras.delete(pm);
		}
		pm.pause();
		const id = 'media:' + ++this._mid;
		this.lib.push({ id, pm, want: true });
		this.emit();
		return id;
	}

	emit() {
		this.app.bus.emit('media');
	}

	_muteFx() {
		const eng = this.app.ui?.effectsEngine;
		if (!eng) return;
		eng._muteScene = true;
		clearTimeout(this._muteT);
		this._muteT = setTimeout(() => (eng._muteScene = false), 1500);
	}

	async load(file) {
		this._opening?.pm.cancelLoad();
		const pm = this.pm;
		const opening = this._opening = { pm };
		try {
			if (!await pm.load(file) || this._opening !== opening) return false;
			this._finishRecording(pm);
			this.pm = pm;
			this._installing = true;
			try {
				this.rebuild();
			} finally {
				this._installing = false;
			}
			const eng = this.app.ui?.effectsEngine;
			if (eng?.active) await eng.useMedia();
			if (this._opening !== opening) return false;
			this.app.toast(pm.kind === 'image' ? 'Фото превращено в точки' : pm.kind === 'video' ? 'Видео превращено в точки. Его можно записать в точечный ролик' : 'Точечный ролик открыт', 'ok');
			this.emit();
			return true;
		} finally {
			if (this._opening === opening) this._opening = null;
		}
	}

	_releaseCloud(o) {
		if (!o) return;
		const { app } = this;
		const material = app.display.getOriginal(o);
		if (o.parent) app.model.remove(o);
		o.geometry.dispose();
		material.dispose();
		app.display.detach(o);
	}

	_closeDocument() {
		if (this._installing) return;
		this._opening?.pm.cancelLoad();
		this._opening = null;
		for (const pm of this._pendingExtras) pm.close();
		this._pendingExtras.clear();
		const [primary] = this.lib;
		const hadMedia = this.lib.some(({ pm }) => pm.ready);
		for (const { pm } of this.lib) pm.close();
		this.lib = [primary];
		this.pm = primary.pm;
		this.soundKey = 'follow';
		this._recordJob = null;
		this.progress = null;
		const old = this.obj;
		this.obj = null;
		this._releaseCloud(old);
		const eng = this.app.ui?.effectsEngine;
		if (hadMedia && eng?.state.source === 'media') eng.setSource(eng.hasModel ? 'model' : 'sphere');
		this.emit();
	}

	close() {
		const eng = this.app.ui?.effectsEngine;
		this._opening?.pm.cancelLoad();
		this._opening = null;
		const cur = this.entry(this.pm);
		const isPrimary = !cur || cur.id === 'media';
		let o = null;
		if (isPrimary) {
			o = this.obj;
			this.obj = null;
		}
		this.pm.close();
		this._finishRecording(this.pm);
		if (!isPrimary) this.lib = this.lib.filter((e) => e !== cur);
		if (o) this._releaseCloud(o);
		const next = this.lib.find((e) => e.pm.ready);
		if (next) this.pm = next.pm;
		else this.pm = this.lib[0].pm;
		if (eng?.state.source === 'media') eng.setSource(next ? next.id : eng.hasModel ? 'model' : 'sphere');
		this.emit();
	}

	rebuild({ frame = true } = {}) {
		const { app, pm } = this;
		if (!pm.ready || pm.recording) return;
		const c = this.cfg;
		this.applyGrid(pm);
		pm.dirty = true;
		const cloud = pm.buildCloud(pm.sample(), c.relief, c.depth);
		const pts = cloudToPoints(cloud, pm.kind === 'image' ? 'Фото в точках' : pm.kind === 'rec' ? 'Точечный ролик' : 'Видео в точках');
		pts.userData.media = true;
		if (pm.kind === 'video' || pm.kind === 'rec') {
			pts.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
			pts.geometry.attributes.color.setUsage(THREE.DynamicDrawUsage);
			pts.geometry.attributes.aHide?.setUsage(THREE.DynamicDrawUsage);
		}
		this._muteFx();
		const old = this.obj;
		this._rebuilding = true;
		try {
			if (old) this._releaseCloud(old);
			app.model.add(pts, app.viewport.root);
			this.obj = pts;
			this._relief = c.depth && c.relief !== 'none';
			this._hadHide = pm.hidesPoints;
		} finally {
			this._rebuilding = false;
		}
		app.model.select(pts);
		if (frame) app.nav.frameAll(true);
		app.viewport.invalidate();
	}

	_apply(rgb) {
		const o = this.obj;
		const g = o.geometry;
		const n = this.pm.count;
		if (g.attributes.position.count !== n) return;
		const c = this.cfg;
		const relief = !!c.depth && c.relief !== 'none';
		const pos = relief || this._relief ? g.attributes.position : null;
		const wantHide = this.pm.hidesPoints;
		const hideAttr = (wantHide || this._hadHide) ? g.attributes.aHide : null;
		this.pm.applyTo({ positions: pos?.array, colors: g.attributes.color.array, hide: hideAttr?.array }, rgb, c.relief, c.depth);
		if (hideAttr) hideAttr.needsUpdate = true;
		g.attributes.color.needsUpdate = true;
		if (pos) {
			pos.needsUpdate = true;
			g.boundingBox = null;
			g.boundingSphere = null;
		}
		this._relief = relief;
		this._hadHide = wantHide;
	}

	update(dt) {
		const { pm, app } = this;
		if (!pm.ready || !this.obj || !this.obj.parent || app.ui?.workspace !== 'edit' || pm.recording) return;
		const rgb = pm.advance(dt);
		if (rgb) {
			this._apply(rgb);
			app.viewport.invalidate();
		}
	}

	setPts(n) {
		this.cfg.pts = n;
		this.app.saveSettings();
		if (!this.pm.isRec) this.rebuild({ frame: false });
		this.emit();
	}

	styleChanged() {
		this.pm.dirty = true;
		this.app.saveSettings();
		this.emit();
	}

	async record({ fps, seconds }) {
		const pm = this.pm;
		if (this._recordJob) {
			this._recordJob.cancel = true;
			return;
		}
		const job = this._recordJob = { pm, cancel: false };
		const density = this.cfg.pts;
		this.progress = { i: 0, total: 1 };
		this.emit();
		try {
			const rec = await pm.record({
				fps,
				seconds,
				cancel: () => job.cancel || this._recordJob !== job,
				onProgress: (i, total) => {
					if (this._recordJob !== job) return;
					this.progress = { i, total };
					if (i % 3 === 0) this.emit();
				},
			});
			if (this._recordJob === job && rec) this.app.toast(`Записано кадров: ${rec.frames.length}. Теперь можно сохранить`, 'ok');
		} catch (e) {
			if (this._recordJob === job) this.app.toast(e.message || 'Не удалось записать', 'error');
		} finally {
			if (this._recordJob === job) {
				this._finishRecording(pm);
				pm.dirty = true;
				if (pm === this.pm && !pm.isRec && density !== this.cfg.pts) {
					this.rebuild({ frame: false });
					const eng = this.app.ui?.effectsEngine;
					if (eng?.active && eng.state.source === 'media') await eng.setSource(this.activeKey());
				}
				this.emit();
			}
		}
	}

	_finishRecording(pm) {
		if (this._recordJob?.pm !== pm) return;
		this._recordJob = null;
		this.progress = null;
	}

	snapshot() {
		const { pm, app } = this;
		if (!pm.ready) return;
		const c = this.cfg;
		const cloud = pm.buildCloud(pm.sample(), c.relief, c.depth);
		const pts = cloudToPoints(cloud, 'Кадр в точках');
		this._muteFx();
		app.model.add(pts, app.viewport.root);
		app.toast('Кадр добавлен в сцену отдельным облаком точек', 'ok');
	}

	downloadPCV() {
		if (this.pm.rec) downloadBlob(this.pm.toPCV(), baseName(this.pm.name, 'ролик') + '.pcv');
	}

	downloadPLY() {
		const { pm } = this;
		if (!pm.ready) return;
		const c = this.cfg;
		downloadBlob(new Blob([pm.framePLY(pm.sample(), c.relief, c.depth)], { type: 'application/octet-stream' }), baseName(pm.name, 'кадр') + '.ply');
	}

	downloadPLYZip() {
		const { pm } = this;
		if (!pm.rec) return;
		const c = this.cfg;
		const r = pm.toPLYZip(c.relief, c.depth);
		downloadBlob(r.blob, baseName(pm.name, 'ролик') + '_ply.zip');
		this.app.toast(r.step > 1 ? `Сохранено кадров: ${r.frames} (каждый ${r.step}-й)` : `Сохранено кадров: ${r.frames}`, 'ok');
	}
}
