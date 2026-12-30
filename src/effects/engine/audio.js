import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { TouchSynth } from '../audio/touch-synth.js';
import { SYNTH_STYLES } from '../state/options.js';

export class AudioPart {
	_markBeat() {
		this._tb = this._time;
		const g = this.geometry;
		if (g) {
			const t = g.attributes.aTarget.array;
			const i = Math.floor(Math.random() * (t.length / 3)) * 3;
			(this._waveSrc ||= new THREE.Vector3()).set(t[i], t[i + 1], t[i + 2]);
		}
	}

	_ensureCtx() {
		if (this.ctx) return;
		const A = window.AudioContext || window.webkitAudioContext;
		this.ctx = new A();
		this.bus = this.ctx.createGain();
		this.analyser = this.ctx.createAnalyser();
		this.analyser.fftSize = 2048;
		this.analyser.smoothingTimeConstant = 0.6;
		this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
		this.out = this.ctx.createGain();
		this.out.gain.value = this.state.audio.volume;
		this.recDest = this.ctx.createMediaStreamDestination();
		this.bus.connect(this.analyser);
		this.bus.connect(this.out);
		this.out.connect(this.ctx.destination);
		this.bus.connect(this.recDest);
		this.synth = new TouchSynth(this.ctx, this.bus);
	}

	setVolume(v) {
		this.state.audio.volume = v;
		if (this.out && this.sourceType !== 'mic') this.out.gain.value = v;
		this.touch();
	}

	get trackLabel() {
		if (this.sourceType === 'mic') return 'Микрофон';
		if (this.sourceType === 'file') return this.audioName || 'Трек';
		if (this.sourceType === 'video') return this._vidEl && this._vidEl !== this.pm.el ? 'Звук видео «Экрана»' : 'Звук видео';
		return (SYNTH_STYLES.find((s) => s.id === this.state.audio.style) || SYNTH_STYLES[0]).name;
	}

	async play(request = (this._audioRequest = {})) {
		if (this.sourceType === 'mic') {
			if (!this.playing) await this.useMic();
			return;
		}
		this._ensureCtx();
		if (this.ctx.state === 'suspended') {
			try {
				await this.ctx.resume();
			} catch (e) {
			}
		}
		if (this._audioRequest !== request) return;
		if (this.sourceType === 'synth') {
			this.synth.start(this.state.audio.style);
			this.playing = true;
		} else if (this.sourceType === 'video') {
			this._connectVideo();
			this.playing = true;
		} else if (this.sourceType === 'file' && this.audioBuffer) {
			this._stopFile();
			this.source = this.ctx.createBufferSource();
			this.source.buffer = this.audioBuffer;
			this.source.loop = true;
			this.source.connect(this.bus);
			this.source.start(0);
			this.playing = true;
		}
		this.emit();
	}

	pause() {
		this._audioRequest = null;
		this._stopAudio();
		this.emit();
	}

	_stopAudio() {
		this.synth?.stop();
		this._stopFile();
		this._stopMic();
		this._disconnectVideo();
		this.playing = false;
	}

	_audioVideo() {
		const own = this._vidEl;
		if (own && own !== this.pm.el && own === this._scrFile?.media) return own;
		const sp = this._soundPm();
		return sp.ready && sp.kind === 'video' ? sp.el : null;
	}

	_soundPm() {
		return this.app.media.soundEntry?.()?.pm || this.pm;
	}

	_resyncVideoAudio() {
		if (this.sourceType !== 'video' || !this.playing || !this.ctx) return;
		const el = this._audioVideo();
		if (el && el !== this._vidEl) {
			const old = this._vidPm;
			if (old && old.onMute) old.onMute = null;
			this._connectVideo();
		}
	}

	_videoGate(el = this.pm.kind === 'video' ? this.pm.el : null) {
		if (!el || el.tagName !== 'VIDEO') return null;
		this._ensureCtx();
		if (!el._fxNode) {
			el._fxNode = this.ctx.createMediaElementSource(el);
			el._fxGate = this.ctx.createGain();
			el._fxNode.connect(el._fxGate);
			el.muted = false;
		}
		return el._fxGate;
	}

	_connectVideo() {
		const el = this._audioVideo();
		const gate = this._videoGate(el);
		if (!gate) return false;
		if (this._vidGate && this._vidGate !== gate) this._disconnectVideo();
		gate.disconnect();
		gate.gain.value = 1;
		gate.connect(this.bus);
		this._vidGate = gate;
		this._vidEl = el;
		const sp = this._soundPm();
		if (el === sp.el) {
			this._vidPm = sp;
			sp.onMute = (m) => {
				if (this.out) this.out.gain.value = m ? 0 : this.state.audio.volume;
			};
			sp.onMute(sp.muted);
			sp.play();
		} else {
			if (this.out) this.out.gain.value = this.state.audio.volume;
			el.play().catch(() => {});
		}
		return true;
	}

	_vidSink() {
		if (!this._sink) {
			this._sink = this.ctx.createGain();
			this._sink.gain.value = 0;
			this._sink.connect(this.ctx.destination);
		}
		return this._sink;
	}

	_disconnectVideo() {
		if (this._vidGate) {
			const gate = this._vidGate;
			try {
				gate.disconnect();
				gate.connect(this._vidSink());
			} catch (e) {
			}
			this._vidGate = null;
			if (this._vidPm && this._vidEl === this._vidPm.el) this._vidPm.onMute = null;
			if (this.out) this.out.gain.value = this.state.audio.volume;
		}
	}

	_videoToEditor() {
		this._disconnectVideo();
		const gate = this.pm.el?._fxGate;
		if (!gate || !this.ctx) return;
		gate.disconnect();
		gate.gain.value = this.pm.muted ? 0 : 1;
		gate.connect(this.ctx.destination);
		this.pm.onMute = (m) => {
			gate.gain.value = m ? 0 : 1;
		};
	}

	async useVideoAudio(el) {
		const scr = this._scrFile?.media?.tagName === 'VIDEO' ? this._scrFile.media : null;
		el = el || (this.pm.ready && this.pm.kind === 'video' ? this.pm.el : scr);
		if (!el) throw new Error('Откройте видео на вкладке «Медиа» или выберите видео для «Экрана»');
		this._vidEl = el;
		this._ensureCtx();
		this.synth.stop();
		this._stopFile();
		this._stopMic();
		this.sourceType = 'video';
		this.touch();
		await this.play();
	}

	async toggle() {
		return this.playing ? this.pause() : this.play();
	}

	_stopFile() {
		if (this.source) {
			try {
				this.source.stop();
			} catch (e) {
			}
			this.source.disconnect();
			this.source = null;
		}
	}

	_stopMic() {
		if (this.micStream) {
			this.micStream.getTracks().forEach((t) => t.stop());
			this.micStream = null;
			this.micNode?.disconnect();
			this.micNode = null;
			if (this.out) this.out.gain.value = this.state.audio.volume;
		}
	}

	async useSynth(style) {
		if (style) this.state.audio.style = style;
		if (!SYNTH_STYLES.some((x) => x.id === this.state.audio.style)) this.state.audio.style = 'deep';
		this._disconnectVideo();
		this._stopMic();
		this._stopFile();
		this.sourceType = 'synth';
		this.touch();
		await this.play();
	}

	async loadFile(file) {
		const request = this._audioRequest = {};
		this._ensureCtx();
		this._stopAudio();
		try {
			const bytes = await file.arrayBuffer();
			if (this._audioRequest !== request) return;
			const buffer = await this.ctx.decodeAudioData(bytes);
			if (this._audioRequest !== request) return;
			this.audioBuffer = buffer;
		} catch (e) {
			if (this._audioRequest !== request) return;
			this.emit();
			throw e;
		}
		this.sourceType = 'file';
		this.audioName = file.name.replace(/\.[^.]+$/, '');
		await this.play(request);
	}

	async useMic() {
		const request = this._audioRequest = {};
		this._ensureCtx();
		this._stopAudio();
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
			if (this._audioRequest !== request) {
				stream.getTracks().forEach((t) => t.stop());
				return;
			}
			this.micStream = stream;
			if (this.ctx.state === 'suspended') await this.ctx.resume();
			if (this._audioRequest !== request) return;
			this.micNode = this.ctx.createMediaStreamSource(stream);
			this.micNode.connect(this.bus);
			this.out.gain.value = 0;
			this.sourceType = 'mic';
			this.playing = true;
			this.emit();
		} catch (e) {
			if (this._audioRequest !== request) return;
			this._stopMic();
			this.emit();
			throw e;
		}
	}

	_analyse(dt) {
		const a = this.state.audio;
		const lv = this.levels;
		let bass = 0, mid = 0, high = 0;
		if (this.analyser && this.playing) {
			this._silentFrames = 0;
			this.analyser.getByteFrequencyData(this.freqData);
			const n = this.freqData.length;
			const sr = this.ctx.sampleRate;
			const invBinHz = this.analyser.fftSize / sr;
			const bin = (hz) => Math.min(n, Math.max(0, Math.round(hz * invBinHz)));
			const freq = this.freqData;
			const mean = (i0, i1) => {
				let s = 0;
				for (let i = i0; i < i1; i++) s += freq[i];
				return s / (Math.max(1, i1 - i0) * 255);
			};
			const b30 = bin(30), b250 = bin(250), b4k = bin(4000), b12k = bin(12000);
			const bRaw = mean(b30, Math.max(b30 + 1, b250));
			const mRaw = mean(b250, b4k);
			const hRaw = mean(b4k, b12k);
			const auto = a.auto !== false;
			const g = a.gain;
			const AG = (this._agc ||= {});
			const bN = auto ? clamp(this._follow(AG, 'bass', bRaw, dt, 0.1) * (g / 1.3), 0, 1) : clamp(bRaw * g * 1.15, 0, 1);
			const mN = auto ? clamp(this._follow(AG, 'mid', mRaw, dt, 0.1) * (g / 1.3), 0, 1) : clamp(mRaw * g * 1.15 * 1.2, 0, 1);
			const hN = auto ? clamp(this._follow(AG, 'high', hRaw, dt, 0.1) * (g / 1.3), 0, 1) : clamp(hRaw * g * 1.15 * 1.8, 0, 1);
			const b0 = b30, b1 = Math.max(b0 + 2, bin(220));
			const prev = (this._prevBass ||= new Float32Array(n));
			let flux = 0;
			for (let i = b0; i < b1; i++) {
				const d = freq[i] - prev[i];
				if (d > 0) flux += d;
				prev[i] = freq[i];
			}
			flux /= (b1 - b0) * 255;
			const H = this._beatHist;
			H[this._beatIdx++ % H.length] = flux;
			let avg = 0;
			for (let i = 0; i < H.length; i++) avg += H[i];
			avg /= H.length;
			let varr = 0;
			for (let i = 0; i < H.length; i++) varr += (H[i] - avg) * (H[i] - avg);
			const sd = Math.sqrt(varr / H.length);
			const thr = avg + Math.max(0.012, sd * 1.35);
			const now = performance.now();
			if (flux > thr && bN > 0.12 && now - this._lastBeat > 160) {
				this._lastBeat = now;
				lv.beat = clamp(0.65 + (flux - thr) / Math.max(thr, 0.02), 0.65, 1);
				this._markBeat();
			}
			const kA = 1 - Math.pow(0.001, dt * 9);
			const kR = 1 - Math.pow(0.001, dt * 2.6);
			bass = lv.bass + (bN - lv.bass) * (bN > lv.bass ? kA : kR);
			mid = lv.mid + (mN - lv.mid) * (mN > lv.mid ? kA : kR);
			high = lv.high + (hN - lv.high) * (hN > lv.high ? kA : kR);
			const gs = a.gain * 1.15;
			const spanN = n * 0.55;
			for (let i = 0; i < 64; i++) {
				const q0 = i / 64, q1 = (i + 1) / 64;
				const f0 = Math.floor(q0 * q0 * spanN);
				const f1 = Math.max(f0 + 1, Math.floor(q1 * q1 * spanN));
				let s = 0;
				for (let j = f0; j < f1; j++) s += freq[j];
				const v = Math.min(1, (s / ((f1 - f0) * 255)) * gs * (1 + i / 40));
				this.spec[i] += (v - this.spec[i]) * (v > this.spec[i] ? 0.6 : 0.15);
			}
		} else if (a.idle) {
			this._silentFrames = 0;
			const t = this._time;
			bass = 0.3 + 0.22 * Math.sin(t * 1.3);
			mid = 0.28 + 0.2 * Math.sin(t * 1.9 + 1);
			high = 0.22 + 0.15 * Math.sin(t * 2.7 + 2);
			if (Math.sin(t * 2.2) > 0.96) lv.beat = Math.max(lv.beat, 0.8);
			for (let i = 0; i < 64; i++) this.spec[i] = 0.2 + 0.15 * Math.sin(t * 2 + i * 0.4) * Math.sin(t * 0.7 + i * 0.1);
		} else {
			if (lv.bass < 1e-4 && lv.mid < 1e-4 && lv.high < 1e-4 && lv.beat < 1e-4 && this._silentFrames) return;
			const decay = Math.pow(0.001, dt * 3);
			bass = lv.bass * decay;
			mid = lv.mid * decay;
			high = lv.high * decay;
			let maxS = 0;
			for (let i = 0; i < 64; i++) {
				const v = (this.spec[i] *= decay);
				if (v > maxS) maxS = v;
			}
			if (bass < 1e-4 && mid < 1e-4 && high < 1e-4 && lv.beat < 1e-4 && maxS < 1e-4) {
				bass = mid = high = 0;
				this.spec.fill(0);
				this._silentFrames = 1;
			}
		}
		const beat = lv.beat * Math.pow(0.0008, dt);
		lv.bass = bass;
		lv.mid = mid;
		lv.high = high;
		lv.beat = beat < 1e-4 ? 0 : beat;
		if (!this.specTex) return;
		const d = this.specTex.image.data;
		let changed = false;
		for (let i = 0; i < 64; i++) {
			const v = Math.round(clamp(this.spec[i], 0, 1) * 255);
			if (d[i] === v) continue;
			d[i] = v;
			changed = true;
		}
		if (changed) this.specTex.needsUpdate = true;
	}

	_follow(store, key, raw, dt, floor) {
		let m = store[key];
		if (m === undefined || m === null) m = raw;
		const age = (store[key + '#'] = (store[key + '#'] || 0) + dt);
		m += (raw - m) * Math.min(1, dt / (age < 4 ? 0.7 : 5));
		store[key] = m;
		return raw / Math.max(floor, m * 1.8);
	}

	_bandLevel(l) {
		const envs = (this._bandEnvs ||= new WeakMap());
		let e = envs.get(l);
		if (!e) {
			e = { t: -1, v: 0, pk: {}, hist: new Float32Array(180), hi: 0, n: 0 };
			envs.set(l, e);
		}
		if (e.t === this._time && e.band === l.band && e.lo === l.lo && e.hi2 === l.hi) return e.v;
		const dt = e.t < 0 ? 0.016 : Math.min(0.1, Math.max(0, this._time - e.t));
		let v;
		if (l.band === 'custom') {
			const i0 = Math.max(0, Math.floor(l.lo * 64));
			const i1 = Math.min(64, Math.max(i0 + 1, Math.ceil(l.hi * 64)));
			let s = 0;
			for (let i = i0; i < i1; i++) s += this.spec[i];
			const raw = s / (i1 - i0);
			v = this.state.audio.auto !== false ? Math.min(1, this._follow(e.pk, 'c', raw, dt, 0.08)) : Math.min(1, raw * 1.5);
		} else {
			v = this.levels[l.band] || 0;
		}
		e.t = this._time;
		e.band = l.band;
		e.lo = l.lo;
		e.hi2 = l.hi;
		e.v = v;
		if (dt > 0) {
			e.hist[e.hi++ % e.hist.length] = v;
			e.n = Math.min(e.hist.length, e.n + 1);
		}
		return v;
	}

	autoThreshold(l) {
		const e = this._bandEnvs?.get(l);
		if (!e || e.n < 60) return null;
		const arr = Array.from(e.hist.subarray(0, e.n)).sort((x, y) => x - y);
		const q = (p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
		const lo = q(0.5);
		const hi = q(0.95);
		if (hi < 0.12) return null;
		return clamp(lo + (hi - lo) * 0.6, 0.12, 0.9);
	}

	get soundActive() {
		return !!(this.playing && this.analyser) || !!this.state.audio.idle;
	}

	hzAt(x) {
		const sr = this.ctx?.sampleRate || 44100;
		return Math.round(x * x * 0.275 * sr);
	}
}
