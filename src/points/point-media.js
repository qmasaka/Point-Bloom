import { zlibSync, unzlibSync, zipSync } from 'three/addons/libs/fflate.module.js';
import { TGALoader } from 'three/addons/loaders/TGALoader.js';

async function decodeImageFile(file, url, ext) {
	const img = new Image();
	img.src = url;
	try {
		await img.decode();
		if (img.naturalWidth) return { el: img, url };
	} catch (e) {
	}
	let canvas = null;
	if (ext === 'tga') {
		const t = new TGALoader().parse(await file.arrayBuffer());
		canvas = document.createElement('canvas');
		canvas.width = t.width;
		canvas.height = t.height;
		const id = new ImageData(new Uint8ClampedArray(t.data.buffer, t.data.byteOffset, t.data.byteLength), t.width, t.height);
		canvas.getContext('2d').putImageData(id, 0, 0);
	} else {
		try {
			const bmp = await createImageBitmap(file);
			canvas = document.createElement('canvas');
			canvas.width = bmp.width;
			canvas.height = bmp.height;
			canvas.getContext('2d').drawImage(bmp, 0, 0);
			bmp.close();
		} catch (e) {
			canvas = null;
		}
	}
	if (!canvas) throw new Error(`Этот браузер не читает формат .${ext || 'файла'}. Сохраните картинку как JPG или PNG и откройте снова`);
	const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
	const nurl = URL.createObjectURL(blob);
	const out = new Image();
	out.src = nurl;
	try {
		await out.decode();
	} catch (e) {
		URL.revokeObjectURL(nurl);
		throw e;
	}
	URL.revokeObjectURL(url);
	return { el: out, url: nurl };
}

const LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
	const c = i / 255;
	LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

const waitForSeek = (el, signal) =>
	new Promise((res) => {
		const done = () => {
			clearTimeout(t);
			el.removeEventListener('seeked', done);
			signal.removeEventListener('abort', done);
			res();
		};
		const t = setTimeout(done, 2000);
		el.addEventListener('seeked', done);
		signal.addEventListener('abort', done);
	});

async function measureLength(el, signal) {
	el.currentTime = 1e7;
	await waitForSeek(el, signal);
	el.currentTime = 0;
	if (!signal.aborted) await waitForSeek(el, signal);
}

function releaseMedia(el, url) {
	if (el?.tagName === 'VIDEO') {
		el.onloadeddata = el.onerror = el.onseeked = null;
		el.pause();
		el.removeAttribute('src');
		el.load();
	} else if (el) el.removeAttribute('src');
	if (url) URL.revokeObjectURL(url);
}

export class PointMedia {
	constructor() {
		this.kind = null;
		this.view = 'live';
		this.el = null;
		this.url = null;
		this.name = '';
		this.aspect = 1;
		this.cols = 0;
		this.rows = 0;
		this.rec = null;
		this.playing = true;
		this.loop = true;
		this.t = 0;
		this.canvas = document.createElement('canvas');
		this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
		this.dirty = true;
		this._lastKey = -1;
		this._xy = null;
		this.muted = true;
		this.onMute = null;
	}

	get ready() {
		return !!(this.kind && (this.el || this.rec));
	}

	get isRec() {
		return this.view === 'rec' && !!this.rec;
	}

	get recording() {
		return !!this._record;
	}

	get duration() {
		if (this.isRec) return this.rec.frames.length / this.rec.fps;
		return this.kind === 'video' && Number.isFinite(this.el.duration) ? this.el.duration : 0;
	}

	get time() {
		if (this.isRec) return this.t;
		return this.kind === 'video' ? this.el.currentTime : 0;
	}

	seek(t) {
		if (this.recording) return;
		if (this.isRec) {
			this.t = Math.max(0, Math.min(this.duration, t));
			this.dirty = true;
		} else if (this.kind === 'video') {
			const v = this.el;
			const target = Math.max(0, Math.min(this.duration, t));
			if (v.seeking) this._pendingSeek = target;
			else v.currentTime = target;
		}
	}

	_releaseSource() {
		this._record?.abort();
		this._record = null;
		this._pendingSeek = null;
		if (this._frameCallback != null) this.el.cancelVideoFrameCallback(this._frameCallback);
		this._frameCallback = null;
		releaseMedia(this.el, this.url);
		this.el = null;
		this.url = null;
	}

	cancelLoad() {
		this._loading?.abort();
		this._loading = null;
	}

	async load(file) {
		this.cancelLoad();
		const loading = this._loading = new AbortController();
		const name = file.name || 'медиа';
		const isPCV = /\.pcv$/i.test(name);
		const isVideo = (file.type || '').startsWith('video') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(name);
		let el = null;
		let url = null;
		let rec = null;
		try {
			if (isPCV) {
				const bytes = await file.arrayBuffer();
				if (loading.signal.aborted) return false;
				rec = parsePCV(new Uint8Array(bytes));
			} else {
				url = URL.createObjectURL(file);
				if (isVideo) {
					el = document.createElement('video');
					el.muted = true;
					el.playsInline = true;
					el.preload = 'auto';
					await new Promise((res, rej) => {
						loading.signal.addEventListener('abort', res, { once: true });
						el.onloadeddata = res;
						el.onerror = () => rej(new Error('Не удалось прочитать видео'));
						el.src = url;
					});
					el.onloadeddata = el.onerror = null;
					if (!loading.signal.aborted && !Number.isFinite(el.duration)) await measureLength(el, loading.signal);
				} else {
					const dec = await decodeImageFile(file, url, (name.split('.').pop() || '').toLowerCase());
					el = dec.el;
					url = dec.url;
				}
			}
			if (loading.signal.aborted) {
				releaseMedia(el, url);
				return false;
			}
		} catch (e) {
			releaseMedia(el, url);
			if (loading.signal.aborted) return false;
			throw e;
		} finally {
			if (this._loading === loading) this._loading = null;
		}
		const mw = rec ? 1 : isVideo ? el.videoWidth : el.naturalWidth;
		const mh = rec ? 1 : isVideo ? el.videoHeight : el.naturalHeight;
		if (!mw || !mh) {
			releaseMedia(el, url);
			throw new Error('Некорректный размер изображения или видео');
		}
		this._releaseSource();
		this.url = url;
		this.el = el;
		this.kind = rec ? 'rec' : isVideo ? 'video' : 'image';
		this.view = rec ? 'rec' : 'live';
		this.rec = rec;
		this.aspect = rec ? rec.aspect : mw / mh;
		if (rec) {
			this.cols = rec.cols;
			this.rows = rec.rows;
		}
		this.name = name;
		this.t = 0;
		this._xy = null;
		this.dirty = true;
		this._lastKey = -1;
		this._videoFrame = 0;
		this.muted = true;
		this.onMute = null;
		this.playing = this.kind !== 'image';
		if (this.kind === 'video') {
			el.loop = this.loop;
			el.onseeked = () => {
				if (this.recording) return;
				this.dirty = true;
				const target = this._pendingSeek;
				this._pendingSeek = null;
				if (target != null) this.seek(target);
			};
			if (el.requestVideoFrameCallback) {
				const frame = () => {
					if (this.el !== el) return;
					this._videoFrame++;
					this._frameCallback = el.requestVideoFrameCallback(frame);
				};
				this._frameCallback = el.requestVideoFrameCallback(frame);
			}
			this._tryPlay();
		}
		return true;
	}

	play() {
		if (this.recording || !this.ready) return;
		this.playing = true;
		if (this.kind === 'video' && !this.isRec) this._tryPlay();
	}

	_tryPlay() {
		const el = this.el;
		if (!el) return;
		el.play().catch(() => {
			if (this.el !== el || !this.playing || this.isRec || this.recording) return;
			if (!el._fxNode) el.muted = true;
			el.play().catch(() => {});
		});
	}

	setMuted(v) {
		this.muted = v;
		if (this.onMute) this.onMute(v);
		else if (this.el && !this.el._fxNode) this.el.muted = v;
	}

	pause() {
		this.playing = false;
		if (this.kind === 'video' && this.el) this.el.pause();
	}

	setLoop(v) {
		this.loop = v;
		if (this.kind === 'video' && this.el) this.el.loop = v;
	}

	setGrid(n) {
		const cols = Math.max(8, Math.round(Math.sqrt(n * this.aspect)));
		const rows = Math.max(8, Math.round(n / cols));
		this.setGridExact(cols, rows);
	}

	setGridExact(cols, rows) {
		if (this.isRec || this.recording) return;
		if (cols !== this.cols || rows !== this.rows) {
			this.cols = cols;
			this.rows = rows;
			this._xy = null;
			this.dirty = true;
		}
	}

	get count() {
		return this.cols * this.rows;
	}

	_grid() {
		if (this._xy) return this._xy;
		const { cols, rows, aspect } = this;
		const W = aspect >= 1 ? 2.2 : 2.2 * aspect;
		const H = W / aspect;
		const xy = new Float32Array(cols * rows * 2);
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++) {
				const i = (r * cols + c) * 2;
				xy[i] = ((c + 0.5) / cols - 0.5) * W;
				xy[i + 1] = (0.5 - (r + 0.5) / rows) * H;
			}
		}
		this._xy = xy;
		return xy;
	}

	sample() {
		if (this.isRec) {
			const f = this.rec.frames;
			return f[Math.max(0, Math.min(f.length - 1, Math.floor(this.t * this.rec.fps)))];
		}
		return this._sampleElement(this.el, this.cols, this.rows, false);
	}

	_sampleElement(el, cols, rows, copy = false) {
		if (this.canvas.width !== cols || this.canvas.height !== rows) {
			this.canvas.width = cols;
			this.canvas.height = rows;
		}
		this.ctx.drawImage(el, 0, 0, cols, rows);
		const d = this.ctx.getImageData(0, 0, cols, rows).data;
		const len = cols * rows * 3;
		const out = copy ? new Uint8Array(len) : (this._rgbBuf && this._rgbBuf.length === len ? this._rgbBuf : (this._rgbBuf = new Uint8Array(len)));
		for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
			out[j] = d[i];
			out[j + 1] = d[i + 1];
			out[j + 2] = d[i + 2];
		}
		return out;
	}

	advance(dt) {
		if (!this.ready || this.recording) return null;
		if (this.isRec) {
			if (this.playing) {
				this.t += dt;
				const d = this.duration;
				if (this.t >= d) {
					if (this.loop) this.t %= d || 1;
					else {
						this.t = Math.max(0, d - 1e-3);
						this.playing = false;
					}
				}
			}
			const key = Math.floor(this.t * this.rec.fps);
			if (key === this._lastKey && !this.dirty) return null;
			this._lastKey = key;
			this.dirty = false;
			return this.sample();
		}
		if (this.kind === 'image') {
			if (!this.dirty) return null;
			this.dirty = false;
			return this.sample();
		}
		if (this.el.readyState < 2) return null;
		const key = this.el.requestVideoFrameCallback ? this._videoFrame : Math.round(this.el.currentTime * 60);
		if (key === this._lastKey && !this.dirty) return null;
		this._lastKey = key;
		this.dirty = false;
		return this.sample();
	}

	buildCloud(rgb, relief, depth) {
		const n = this.cols * this.rows;
		const xy = this._grid();
		const positions = new Float32Array(n * 3);
		const normals = new Float32Array(n * 3);
		const colors = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			positions[i * 3] = xy[i * 2];
			positions[i * 3 + 1] = xy[i * 2 + 1];
			normals[i * 3 + 2] = 1;
		}
		const cloud = { positions, normals, colors, count: n, hide: new Float32Array(n) };
		this.applyTo(cloud, rgb, relief, depth);
		return cloud;
	}

	shown(rgb = null) {
		const own = this._shown;
		if (own && own.length === this.count * 3 && (!rgb || own === rgb || own === this._adjBuf)) return own;
		return rgb || this.sample();
	}

	get hidesPoints() {
		const A = this.adjust;
		return !!A && (A.cutDark > 0 || A.cutLight < 1 || A.keyTol > 0 || A.edges > 0);
	}

	applyTo(cloud, rgb, relief, depth) {
		const n = this.cols * this.rows;
		const pos = cloud.positions;
		const col = cloud.colors;
		const k = relief === 'bright' ? 1 : relief === 'dark' ? -1 : 0;
		const A = this.adjust;
		const hide = cloud.hide;
		const act = !!A && (this.hidesPoints || A.contrast !== 1 || A.sat !== 1 || A.post > 0 || A.invert);
		if (!act) {
			this._shown = rgb;
			if (hide) hide.fill(0);
			for (let i = 0; i < n; i++) {
				const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
				col[i * 3] = LUT[r];
				col[i * 3 + 1] = LUT[g];
				col[i * 3 + 2] = LUT[b];
				if (pos) pos[i * 3 + 2] = k ? (((0.299 * r + 0.587 * g + 0.114 * b) / 255 - 0.5) * 2 * depth * k) : 0;
			}
			return;
		}
		const kc = A.key && A.keyTol > 0 ? [parseInt(A.key.slice(1, 3), 16), parseInt(A.key.slice(3, 5), 16), parseInt(A.key.slice(5, 7), 16)] : null;
		const lum = this._lum?.length === n ? this._lum : (this._lum = new Float32Array(n));
		const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
		const lv = A.post >= 2 ? A.post - 1 : 0;
		const out = this._adjBuf && this._adjBuf.length === n * 3 ? this._adjBuf : (this._adjBuf = new Uint8Array(n * 3));
		this._shown = out;
		for (let i = 0; i < n; i++) {
			let r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
			if (A.invert) {
				r = 255 - r;
				g = 255 - g;
				b = 255 - b;
			}
			if (A.contrast !== 1) {
				r = cl((r - 128) * A.contrast + 128);
				g = cl((g - 128) * A.contrast + 128);
				b = cl((b - 128) * A.contrast + 128);
			}
			if (A.sat !== 1) {
				const l = 0.299 * r + 0.587 * g + 0.114 * b;
				r = cl(l + (r - l) * A.sat);
				g = cl(l + (g - l) * A.sat);
				b = cl(l + (b - l) * A.sat);
			}
			if (lv) {
				r = Math.round((r / 255) * lv) * (255 / lv);
				g = Math.round((g / 255) * lv) * (255 / lv);
				b = Math.round((b / 255) * lv) * (255 / lv);
			}
			r = Math.round(r);
			g = Math.round(g);
			b = Math.round(b);
			out[i * 3] = r;
			out[i * 3 + 1] = g;
			out[i * 3 + 2] = b;
			lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
		}
		const cols = this.cols;
		const rows = this.rows;
		const dark = A.cutDark;
		const light = A.cutLight;
		const tol = A.keyTol * 441.67;
		const tol2 = tol * tol;
		const edgeT = A.edges * 0.5;
		const edge2 = (edgeT * 0.5) ** 2;
		const kcr = kc ? kc[0] : 0, kcg = kc ? kc[1] : 0, kcb = kc ? kc[2] : 0;
		for (let i = 0; i < n; i++) {
			const r = out[i * 3], g = out[i * 3 + 1], b = out[i * 3 + 2];
			col[i * 3] = LUT[r];
			col[i * 3 + 1] = LUT[g];
			col[i * 3 + 2] = LUT[b];
			if (pos) pos[i * 3 + 2] = k ? (lum[i] - 0.5) * 2 * depth * k : 0;
			if (!hide) continue;
			let h = lum[i] < dark || lum[i] > light;
			if (!h && kc) {
				const dr = r - kcr, dg = g - kcg, db = b - kcb;
				h = dr * dr + dg * dg + db * db < tol2;
			}
			if (!h && edgeT > 0) {
				const x = i % cols, y = (i / cols) | 0;
				const xl = x > 0 ? i - 1 : i, xr = x < cols - 1 ? i + 1 : i, yu = y > 0 ? i - cols : i, yd = y < rows - 1 ? i + cols : i;
				const gx = lum[xr] - lum[xl], gy = lum[yd] - lum[yu];
				h = gx * gx + gy * gy < edge2;
			}
			hide[i] = h ? 1 : 0;
		}
	}

	async record({ fps = 15, seconds = 10, onProgress, cancel } = {}) {
		if (this.kind !== 'video' || !this.el) throw new Error('Запись доступна для видео');
		if (this.recording) return null;
		const record = this._record = new AbortController();
		const { el: v, cols, rows, aspect } = this;
		const wasPlaying = this.playing;
		v.pause();
		const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : seconds;
		const total = Math.max(1, Math.floor(Math.min(dur, seconds) * fps));
		const frames = [];
		this._pendingSeek = null;
		try {
			for (let i = 0; i < total; i++) {
				if (record.signal.aborted) return null;
				if (cancel && cancel()) break;
				v.currentTime = Math.max(0, Math.min(dur - 0.001, i / fps));
				if (v.seeking) await waitForSeek(v, record.signal);
				if (record.signal.aborted) return null;
				if (cancel && cancel()) break;
				frames.push(this._sampleElement(v, cols, rows, true));
				onProgress && onProgress(i + 1, total);
				if (i % 4 === 0) await new Promise((r) => setTimeout(r));
			}
		} finally {
			if (this._record === record) this._record = null;
		}
		if (record.signal.aborted) return null;
		if (frames.length < 2) {
			if (wasPlaying) this.play();
			return null;
		}
		this.rec = { cols, rows, aspect, fps, frames };
		this.view = 'live';
		this.setView('rec');
		this.playing = true;
		return this.rec;
	}

	setView(v) {
		if (this.recording) return;
		if (v === 'rec' && !this.rec) return;
		if (v === 'live' && !this.el) return;
		if (v === this.view) return;
		this.view = v;
		if (v === 'rec') {
			this.cols = this.rec.cols;
			this.rows = this.rec.rows;
			this.aspect = this.rec.aspect;
			this.t = 0;
			if (this.el) this.el.pause();
		} else if (this.playing) this._tryPlay();
		this._xy = null;
		this.dirty = true;
		this._lastKey = -1;
	}

	toPCV() {
		const r = this.rec;
		const head = new TextEncoder().encode(JSON.stringify({ v: 1, cols: r.cols, rows: r.rows, aspect: r.aspect, fps: r.fps, frames: r.frames.length }));
		const frameSize = r.cols * r.rows * 3;
		const out = new Uint8Array(8 + head.length + frameSize * r.frames.length);
		out.set([0x50, 0x43, 0x56, 0x31], 0);
		new DataView(out.buffer).setUint32(4, head.length, true);
		out.set(head, 8);
		r.frames.forEach((f, i) => out.set(f, 8 + head.length + i * frameSize));
		return new Blob([zlibSync(out, { level: 6 })], { type: 'application/octet-stream' });
	}

	_plyBuffers() {
		return { positions: new Float32Array(this.count * 3), colors: new Float32Array(this.count * 3), hide: new Uint8Array(this.count) };
	}

	framePLY(rgb, relief, depth, cloud = this._plyBuffers()) {
		const { positions, colors, hide } = cloud;
		this.applyTo(cloud, rgb, relief, depth);
		const xy = this._grid();
		let n = this.count;
		for (const h of hide) n -= h;
		const head = new TextEncoder().encode(`ply\nformat binary_little_endian 1.0\nelement vertex ${n}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n`);
		const out = new Uint8Array(head.length + n * 15);
		out.set(head, 0);
		const dv = new DataView(out.buffer);
		let o = head.length;
		const srgbByte = (c) => Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255);
		for (let i = 0; i < hide.length; i++) {
			if (hide[i]) continue;
			dv.setFloat32(o, xy[i * 2], true);
			dv.setFloat32(o + 4, xy[i * 2 + 1], true);
			dv.setFloat32(o + 8, positions[i * 3 + 2], true);
			for (let c = 0; c < 3; c++) out[o + 12 + c] = srgbByte(colors[i * 3 + c]);
			o += 15;
		}
		return out;
	}

	toPLYZip(relief, depth, maxFrames = 150) {
		const r = this.rec;
		const total = r.frames.length;
		const step = Math.max(1, Math.ceil(total / maxFrames));
		const files = {};
		let k = 0;
		const saved = [this.cols, this.rows, this.aspect, this._xy];
		this.cols = r.cols;
		this.rows = r.rows;
		this.aspect = r.aspect;
		this._xy = null;
		try {
			const cloud = this._plyBuffers();
			for (let i = 0; i < total; i += step, k++) files[`frame_${String(k).padStart(4, '0')}.ply`] = [this.framePLY(r.frames[i], relief, depth, cloud), { level: 3 }];
		} finally {
			[this.cols, this.rows, this.aspect, this._xy] = saved;
		}
		return { blob: new Blob([zipSync(files)], { type: 'application/zip' }), frames: k, step };
	}

	close() {
		this.cancelLoad();
		this._releaseSource();
		this.playing = false;
		this.kind = null;
		this.rec = null;
		this.view = 'live';
		this.cols = this.rows = 0;
		this.canvas.width = this.canvas.height = 0;
		this._xy = null;
		this._lum = this._adjBuf = this._rgbBuf = this._shown = null;
		this.name = '';
		this.onMute = null;
	}

	dispose() {
		this.close();
	}
}

function parsePCV(bytes) {
	let raw;
	let head;
	let start;
	try {
		raw = unzlibSync(bytes);
		if (raw.length < 8 || raw[0] !== 0x50 || raw[1] !== 0x43 || raw[2] !== 0x56 || raw[3] !== 0x31) throw new Error();
		start = 8 + new DataView(raw.buffer, raw.byteOffset).getUint32(4, true);
		if (start > raw.length) throw new Error();
		head = JSON.parse(new TextDecoder().decode(raw.subarray(8, start)));
		const { v, cols, rows, frames, fps, aspect } = head;
		const payload = cols * rows * 3 * frames;
		if (v !== 1 || ![cols, rows, frames].every((n) => Number.isSafeInteger(n) && n > 0) ||
			!Number.isFinite(fps) || fps <= 0 || !Number.isFinite(frames / fps) || !Number.isFinite(aspect) || aspect <= 0 ||
			!Number.isSafeInteger(payload) || raw.length - start !== payload) throw new Error();
	} catch (e) {
		throw new Error('Это не файл точечного видео');
	}
	const size = head.cols * head.rows * 3;
	const frames = [];
	for (let i = 0; i < head.frames; i++) frames.push(raw.subarray(start + i * size, start + (i + 1) * size));
	return { cols: head.cols, rows: head.rows, aspect: head.aspect, fps: head.fps, frames };
}
